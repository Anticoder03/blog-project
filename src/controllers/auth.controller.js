import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { conflict, unauthorized } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeUser } from '../utils/serializers.js';

const signToken = (userId) =>
  jwt.sign({ id: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    throw conflict('An account with this email already exists');
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user: serializeUser(user), token: signToken(user._id) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw unauthorized('Incorrect email or password');
  }

  res.json({
    success: true,
    message: 'Logged in successfully',
    data: { user: serializeUser(user), token: signToken(user._id) },
  });
});
