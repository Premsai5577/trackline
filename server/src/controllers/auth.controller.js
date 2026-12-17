import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDemoWorkspace } from '../utils/seedDemoData.js';

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, targetRole, weeklyGoal } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    ...(targetRole ? { targetRole } : {}),
    ...(weeklyGoal ? { weeklyGoal } : {}),
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

export const demoLogin = asyncHandler(async (_req, res) => {
  const { user } = await ensureDemoWorkspace();
  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  res.status(200).json({
    success: true,
    data: { user: user.toJSON() },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.targetRole !== undefined) updates.targetRole = req.body.targetRole;
  if (req.body.weeklyGoal !== undefined) updates.weeklyGoal = req.body.weeklyGoal;

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { user: user.toJSON() },
  });
});
