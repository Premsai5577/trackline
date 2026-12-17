import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  INTERVIEW_FORMATS,
  INTERVIEW_OUTCOMES,
  PRIORITIES,
  WORK_MODES,
} from '../models/Application.js';

const optionalNumber = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
  z.number().min(0, 'Value must be 0 or greater').nullable()
);

const optionalDate = z.preprocess(
  (val) => {
    if (val === '' || val === null || val === undefined) return null;
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? val : parsed;
  },
  z.date({ invalid_type_error: 'Please provide a valid date' }).nullable()
);

const optionalUrl = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? '' : val),
  z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => val === '' || /^https?:\/\/.+/i.test(val),
      'Job URL must start with http:// or https://'
    )
);

const optionalEmail = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? '' : val),
  z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .refine(
      (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Contact email must be a valid email address'
    )
);

const baseApplicationShape = {
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(1, 'Company name is required')
    .max(100, 'Company name cannot exceed 100 characters'),
  role: z
    .string({ required_error: 'Job role is required' })
    .trim()
    .min(1, 'Job role is required')
    .max(120, 'Job role cannot exceed 120 characters'),
  status: z.enum(APPLICATION_STATUSES).default('applied'),
  priority: z.enum(PRIORITIES).default('medium'),
  workMode: z.enum(WORK_MODES).default('remote'),
  location: z.string().trim().max(100).optional().default(''),
  salaryMin: optionalNumber.optional().default(null),
  salaryMax: optionalNumber.optional().default(null),
  currency: z.string().trim().toUpperCase().max(6).optional().default('USD'),
  jobUrl: optionalUrl.optional().default(''),
  source: z.string().trim().max(60).optional().default('LinkedIn'),
  contactName: z.string().trim().max(80).optional().default(''),
  contactEmail: optionalEmail.optional().default(''),
  appliedAt: optionalDate.optional(),
  followUpDate: optionalDate.optional().default(null),
  tags: z
    .array(z.string().trim().min(1).max(28))
    .max(8, 'You can add up to 8 tags')
    .optional()
    .default([]),
  notes: z.string().trim().max(3000, 'Notes cannot exceed 3000 characters').optional().default(''),
};

export const createApplicationSchema = z
  .object(baseApplicationShape)
  .refine(
    (data) =>
      data.salaryMin == null || data.salaryMax == null || data.salaryMax >= data.salaryMin,
    {
      message: 'Maximum salary must be greater than or equal to minimum salary',
      path: ['salaryMax'],
    }
  );

export const updateApplicationSchema = z
  .object({
    company: z.string().trim().min(1).max(100).optional(),
    role: z.string().trim().min(1).max(120).optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    workMode: z.enum(WORK_MODES).optional(),
    location: z.string().trim().max(100).optional(),
    salaryMin: optionalNumber.optional(),
    salaryMax: optionalNumber.optional(),
    currency: z.string().trim().toUpperCase().max(6).optional(),
    jobUrl: optionalUrl.optional(),
    source: z.string().trim().max(60).optional(),
    contactName: z.string().trim().max(80).optional(),
    contactEmail: optionalEmail.optional(),
    appliedAt: optionalDate.optional(),
    followUpDate: optionalDate.optional(),
    tags: z.array(z.string().trim().min(1).max(28)).max(8).optional(),
    notes: z.string().trim().max(3000).optional(),
  })
  .refine(
    (data) =>
      data.salaryMin == null || data.salaryMax == null || data.salaryMax >= data.salaryMin,
    {
      message: 'Maximum salary must be greater than or equal to minimum salary',
      path: ['salaryMax'],
    }
  );

export const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
});

export const createInterviewSchema = z.object({
  title: z
    .string({ required_error: 'Round title is required' })
    .trim()
    .min(1, 'Round title is required')
    .max(120, 'Round title cannot exceed 120 characters'),
  scheduledAt: optionalDate.optional().default(null),
  interviewer: z.string().trim().max(100).optional().default(''),
  format: z.enum(INTERVIEW_FORMATS).optional().default('video'),
  outcome: z.enum(INTERVIEW_OUTCOMES).optional().default('scheduled'),
  notes: z.string().trim().max(1500).optional().default(''),
});

export const updateInterviewSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  scheduledAt: optionalDate.optional(),
  interviewer: z.string().trim().max(100).optional(),
  format: z.enum(INTERVIEW_FORMATS).optional(),
  outcome: z.enum(INTERVIEW_OUTCOMES).optional(),
  notes: z.string().trim().max(1500).optional(),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum([...APPLICATION_STATUSES, 'all']).optional().default('all'),
  priority: z.enum([...PRIORITIES, 'all']).optional().default('all'),
  workMode: z.enum([...WORK_MODES, 'all']).optional().default('all'),
  followUp: z.enum(['all', 'overdue', 'upcoming']).optional().default('all'),
  sort: z
    .enum(['updatedAt', 'appliedAt', 'followUpDate', 'salaryMax', 'company'])
    .optional()
    .default('updatedAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
