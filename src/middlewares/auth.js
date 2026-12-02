import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, unauthorized } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

async function userFromToken(token) {
  const payload = jwt.verify(token, config.jwtSecret);
  if (!payload.id) throw new Error('Invalid token payload');
  const user = await User.findById(payload.id);
  if (!user) throw new Error('Account no longer exists');
  return user;
}

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw unauthorized('You are not logged in. Please provide a token.');

  try {
    req.user = await userFromToken(token);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  next();
});

/** Attaches req.user when a valid token is present, without blocking anonymous requests. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = await userFromToken(token);
    } catch {
      // Anonymous request with a bad token: ignore it instead of failing the read.
    }
  }
  next();
});
