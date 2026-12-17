import { AppError } from '../utils/AppError.js';

export const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const fieldErrors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || target,
      message: issue.message,
    }));
    return next(new AppError(fieldErrors[0]?.message || 'Validation failed', 400, fieldErrors));
  }
  req[target] = result.data;
  return next();
};
