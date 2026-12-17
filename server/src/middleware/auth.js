import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Invalid or expired session. Please sign in again.', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }

  req.user = {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    weeklyGoal: user.weeklyGoal,
    targetRole: user.targetRole,
  };
  next();
});
