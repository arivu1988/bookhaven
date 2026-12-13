import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError } from '../lib/errors';

interface AccessTokenPayload extends jwt.JwtPayload {
  sub: string;
  role: 'customer' | 'admin';
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.header('authorization');
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return next(new HttpError(401, 'Authentication required', 'UNAUTHORIZED'));
  }

  try {
    const token = authorization.slice('Bearer '.length);
    const payload = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
    const id = Number(payload.sub);
    if (!Number.isSafeInteger(id) || id < 1 || !['customer', 'admin'].includes(payload.role)) {
      return next(new HttpError(401, 'Invalid access token', 'UNAUTHORIZED'));
    }
    req.user = { id, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED'));
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new HttpError(403, 'Administrator access required', 'FORBIDDEN'));
  }
  next();
};
