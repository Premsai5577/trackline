import mongoose from 'mongoose';
import {
  APPLICATION_STATUSES,
  Application,
  PRIORITIES,
  WORK_MODES,
} from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilterQuery(userId, query) {
  const filter = { user: new mongoose.Types.ObjectId(userId) };

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.priority && query.priority !== 'all') {
    filter.priority = query.priority;
  }
  if (query.workMode && query.workMode !== 'all') {
    filter.workMode = query.workMode;
  }

  if (query.followUp === 'overdue') {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    filter.followUpDate = { $ne: null, $lt: startOfToday };
    filter.status = filter.status || { $nin: ['rejected', 'archived'] };
  } else if (query.followUp === 'upcoming') {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const inSevenDays = new Date(startOfToday);
    inSevenDays.setDate(inSevenDays.getDate() + 7);
    filter.followUpDate = { $gte: startOfToday, $lte: inSevenDays };
    filter.status = filter.status || { $nin: ['rejected', 'archived'] };
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { company: regex },
      { role: regex },
      { location: regex },
      { source: regex },
      { tags: regex },
    ];
  }

  return filter;
}

function csvCell(value) {
  const raw = value == null ? '' : String(value);
  // Mitigate spreadsheet formula injection
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const listApplications = asyncHandler(async (req, res) => {
  const { sort, order, page, limit } = req.query;
  const filter = buildFilterQuery(req.user.id, req.query);

  const sortOrder = order === 'asc' ? 1 : -1;
  const sortSpec = { [sort]: sortOrder, _id: -1 };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sortSpec).skip(skip).limit(limit),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((doc) => doc.toJSON()),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const userObjectId = new mongoose.Types.ObjectId(req.user.id);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const sevenDaysAhead = new Date(startOfToday);
  sevenDaysAhead.setDate(sevenDaysAhead.getDate() + 7);

  const sixWeeksAgo = new Date(startOfToday);
  sixWeeksAgo.setDate(sixWeeksAgo.getDate() - 42);

  const [facetResult] = await Application.aggregate([
    { $match: { user: userObjectId } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byWorkMode: [{ $group: { _id: '$workMode', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        appliedThisWeek: [
          {
            $match: {
              status: { $ne: 'wishlist' },
              appliedAt: { $gte: sevenDaysAgo },
            },
          },
          { $count: 'count' },
        ],
        salaryStats: [
          { $match: { salaryMax: { $ne: null, $gt: 0 } } },
          {
            $group: {
              _id: null,
              avgMax: { $avg: '$salaryMax' },
              highestMax: { $max: '$salaryMax' },
            },
          },
        ],
        weeklyTrend: [
          { $match: { appliedAt: { $gte: sixWeeksAgo } } },
          {
            $group: {
              _id: {
                year: { $isoWeekYear: '$appliedAt' },
                week: { $isoWeek: '$appliedAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { '_id.year': 1, '_id.week': 1 } },
        ],
        followUpRadar: [
          {
            $match: {
              followUpDate: { $ne: null, $lte: sevenDaysAhead },
              status: { $nin: ['rejected', 'archived'] },
            },
          },
          { $sort: { followUpDate: 1 } },
          { $limit: 8 },
          {
            $project: {
              id: { $toString: '$_id' },
              _id: 0,
              company: 1,
              role: 1,
              status: 1,
              priority: 1,
              followUpDate: 1,
            },
          },
        ],
      },
    },
  ]);

  const statusMap = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
  for (const row of facetResult.byStatus) {
    if (row._id in statusMap) statusMap[row._id] = row.count;
  }

  const workModeMap = Object.fromEntries(WORK_MODES.map((w) => [w, 0]));
  for (const row of facetResult.byWorkMode) {
    if (row._id in workModeMap) workModeMap[row._id] = row.count;
  }

  const priorityMap = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
  for (const row of facetResult.byPriority) {
    if (row._id in priorityMap) priorityMap[row._id] = row.count;
  }

  const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const submitted = total - statusMap.wishlist;
  const active = statusMap.applied + statusMap.screening + statusMap.interview;
  const responded = statusMap.screening + statusMap.interview + statusMap.offer;
  const reachedInterview = statusMap.interview + statusMap.offer;

  const responseRate = submitted > 0 ? Math.round((responded / submitted) * 100) : 0;
  const interviewRate = submitted > 0 ? Math.round((reachedInterview / submitted) * 100) : 0;
  const offerRate = submitted > 0 ? Math.round((statusMap.offer / submitted) * 100) : 0;

  const followUpRadar = facetResult.followUpRadar.map((item) => ({
    ...item,
    isOverdue: new Date(item.followUpDate) < startOfToday,
  }));

  const overdueFollowUpsCount = followUpRadar.filter((i) => i.isOverdue).length;
  const upcomingFollowUpsCount = followUpRadar.length - overdueFollowUpsCount;

  res.status(200).json({
    success: true,
    data: {
      summary: {
        total,
        submitted,
        active,
        interviews: statusMap.interview,
        offers: statusMap.offer,
        responseRate,
        interviewRate,
        offerRate,
        appliedThisWeek: facetResult.appliedThisWeek[0]?.count || 0,
        weeklyGoal: req.user.weeklyGoal || 5,
        avgTargetSalary: facetResult.salaryStats[0]?.avgMax
          ? Math.round(facetResult.salaryStats[0].avgMax)
          : null,
        overdueFollowUpsCount,
        upcomingFollowUpsCount,
      },
      byStatus: statusMap,
      byWorkMode: workModeMap,
      byPriority: priorityMap,
      weeklyTrend: facetResult.weeklyTrend.map((w) => ({
        label: `W${w._id.week}`,
        count: w.count,
      })),
      followUpRadar,
    },
  });
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const createApplication = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    user: req.user.id,
    appliedAt: req.body.appliedAt || new Date(),
    activityLog: [
      {
        action: 'Created',
        detail: `Added application in ${req.body.status} stage`,
        createdAt: new Date(),
      },
    ],
  };

  const application = await Application.create(payload);

  res.status(201).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const previousStatus = application.status;
  const nextSalaryMin =
    req.body.salaryMin !== undefined ? req.body.salaryMin : application.salaryMin;
  const nextSalaryMax =
    req.body.salaryMax !== undefined ? req.body.salaryMax : application.salaryMax;

  if (nextSalaryMin != null && nextSalaryMax != null && nextSalaryMax < nextSalaryMin) {
    throw new AppError('Maximum salary must be greater than or equal to minimum salary.', 400);
  }

  Object.assign(application, req.body);

  if (req.body.status && req.body.status !== previousStatus) {
    application.activityLog.unshift({
      action: 'Stage changed',
      detail: `Moved from ${previousStatus} to ${req.body.status}`,
      createdAt: new Date(),
    });
  } else {
    application.activityLog.unshift({
      action: 'Updated',
      detail: 'Updated application details',
      createdAt: new Date(),
    });
  }

  if (application.activityLog.length > 30) {
    application.activityLog = application.activityLog.slice(0, 30);
  }

  await application.save();

  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const previousStatus = application.status;
  const { status } = req.body;

  if (previousStatus !== status) {
    application.status = status;
    application.activityLog.unshift({
      action: 'Stage changed',
      detail: `Moved from ${previousStatus} to ${status}`,
      createdAt: new Date(),
    });
    if (application.activityLog.length > 30) {
      application.activityLog = application.activityLog.slice(0, 30);
    }
    await application.save();
  }

  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const deleted = await Application.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!deleted) {
    throw new AppError('Application not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: {
      id: deleted._id.toString(),
      message: 'Application deleted.',
    },
  });
});

export const addInterviewRound = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  application.interviews.push(req.body);
  application.activityLog.unshift({
    action: 'Interview added',
    detail: `Scheduled "${req.body.title}" (${req.body.format})`,
    createdAt: new Date(),
  });
  await application.save();

  res.status(201).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const updateInterviewRound = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const round = application.interviews.id(req.params.roundId);
  if (!round) {
    throw new AppError('Interview round not found.', 404);
  }

  const previousOutcome = round.outcome;
  Object.assign(round, req.body);

  if (req.body.outcome && req.body.outcome !== previousOutcome) {
    application.activityLog.unshift({
      action: 'Interview updated',
      detail: `"${round.title}" marked as ${req.body.outcome}`,
      createdAt: new Date(),
    });
  }

  await application.save();

  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const deleteInterviewRound = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const round = application.interviews.id(req.params.roundId);
  if (!round) {
    throw new AppError('Interview round not found.', 404);
  }

  const roundTitle = round.title;
  round.deleteOne();
  application.activityLog.unshift({
    action: 'Interview removed',
    detail: `Removed round "${roundTitle}"`,
    createdAt: new Date(),
  });
  await application.save();

  res.status(200).json({
    success: true,
    data: { application: application.toJSON() },
  });
});

export const exportApplicationsCsv = asyncHandler(async (req, res) => {
  const filter = buildFilterQuery(req.user.id, req.query);
  const items = await Application.find(filter).sort({ updatedAt: -1 }).lean();

  const headers = [
    'Company',
    'Role',
    'Status',
    'Priority',
    'Work Mode',
    'Location',
    'Salary Min',
    'Salary Max',
    'Currency',
    'Source',
    'Applied Date',
    'Follow-Up Date',
    'Interview Rounds',
    'Job URL',
  ];

  const rows = items.map((item) => [
    item.company,
    item.role,
    item.status,
    item.priority,
    item.workMode,
    item.location,
    item.salaryMin ?? '',
    item.salaryMax ?? '',
    item.currency,
    item.source,
    item.appliedAt ? new Date(item.appliedAt).toISOString().slice(0, 10) : '',
    item.followUpDate ? new Date(item.followUpDate).toISOString().slice(0, 10) : '',
    item.interviews?.length || 0,
    item.jobUrl,
  ]);

  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="trackline-applications.csv"');
  res.status(200).send(csv);
});
