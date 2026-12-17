import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'wishlist',
  'applied',
  'screening',
  'interview',
  'offer',
  'rejected',
  'archived',
];

export const PRIORITIES = ['low', 'medium', 'high'];
export const WORK_MODES = ['remote', 'hybrid', 'onsite'];
export const INTERVIEW_FORMATS = ['phone', 'video', 'onsite', 'take-home'];
export const INTERVIEW_OUTCOMES = ['scheduled', 'passed', 'failed', 'cancelled'];

const interviewRoundSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Interview round title is required'],
      trim: true,
      maxlength: [120, 'Round title cannot exceed 120 characters'],
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    interviewer: {
      type: String,
      trim: true,
      maxlength: [100, 'Interviewer name cannot exceed 100 characters'],
      default: '',
    },
    format: {
      type: String,
      enum: INTERVIEW_FORMATS,
      default: 'video',
    },
    outcome: {
      type: String,
      enum: INTERVIEW_OUTCOMES,
      default: 'scheduled',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1500, 'Interview notes cannot exceed 1500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

const activityLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    detail: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [1, 'Company name is required'],
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      minlength: [1, 'Job role is required'],
      maxlength: [120, 'Job role cannot exceed 120 characters'],
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'applied',
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'medium',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'remote',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
      default: '',
    },
    salaryMin: {
      type: Number,
      min: [0, 'Minimum salary cannot be negative'],
      default: null,
    },
    salaryMax: {
      type: Number,
      min: [0, 'Maximum salary cannot be negative'],
      default: null,
      validate: {
        validator(value) {
          if (value == null || this.salaryMin == null) return true;
          return value >= this.salaryMin;
        },
        message: 'Maximum salary must be greater than or equal to minimum salary',
      },
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [6, 'Currency code cannot exceed 6 characters'],
      default: 'USD',
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Job URL cannot exceed 500 characters'],
      default: '',
    },
    source: {
      type: String,
      trim: true,
      maxlength: [60, 'Source cannot exceed 60 characters'],
      default: 'LinkedIn',
    },
    contactName: {
      type: String,
      trim: true,
      maxlength: [80, 'Contact name cannot exceed 80 characters'],
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Contact email cannot exceed 120 characters'],
      default: '',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return arr.length <= 8;
        },
        message: 'You can add up to 8 tags per application',
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Notes cannot exceed 3000 characters'],
      default: '',
    },
    interviews: {
      type: [interviewRoundSchema],
      default: [],
    },
    activityLog: {
      type: [activityLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ user: 1, followUpDate: 1 });
applicationSchema.index({ user: 1, company: 1, role: 1 });

export const Application = mongoose.model('Application', applicationSchema);
