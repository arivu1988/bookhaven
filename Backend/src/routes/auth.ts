import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, type RowDataPacket } from '../db/pool';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';

const router = Router();
const refreshCookieName = 'raga_refresh';
const refreshCookiePath = `${env.API_BASE_PATH.replace(/\/+$/, '') || '/api/v1'}/auth`;
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(6).max(128)
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128)
});

function createAccessToken(user: { id: number; role: 'customer' | 'admin' }): string {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn']
  });
}

function createRefreshToken(user: { id: number; role: 'customer' | 'admin' }): string {
  return jwt.sign({ role: user.role, tokenUse: 'refresh' }, env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn']
  });
}

function setRefreshCookie(res: Response, token: string): void {
  const decoded = jwt.decode(token) as jwt.JwtPayload;
  const maxAge = Math.max(0, (decoded.exp ?? 0) * 1000 - Date.now());
  res.cookie(refreshCookieName, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: refreshCookiePath,
    maxAge
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(refreshCookieName, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: refreshCookiePath
  });
}

function getRefreshCookie(req: Request): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;
  const prefix = `${refreshCookieName}=`;
  const value = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  if (!value) return undefined;
  try {
    return decodeURIComponent(value.slice(prefix.length));
  } catch {
    return undefined;
  }
}

router.post('/register', validateBody(registerSchema), asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body as z.infer<typeof registerSchema>;
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const [result] = await pool.execute<{ insertId: number }>(
      'INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?) RETURNING id',
      [email, passwordHash, fullName]
    );
    const user = { id: Number(result.insertId), role: 'customer' as const };
    setRefreshCookie(res, createRefreshToken(user));
    res.status(201).json({
      message: `Welcome to Raga Books, ${fullName}!`,
      user: { id: user.id, fullName, email, role: user.role },
      accessToken: createAccessToken(user)
    });
  } catch (error: any) {
    if (error?.code === '23505' || error?.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }
    throw error;
  }
}));

router.post('/login', validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;

  const [rows] = await pool.execute<(RowDataPacket & {
    id: string;
    full_name: string;
    email: string;
    password_hash: string;
    role: 'customer' | 'admin';
    status: 'active' | 'disabled';
  })[]>(
    'SELECT id, full_name, email, password_hash, role, status FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect', 'INVALID_CREDENTIALS');
  }
  if (user.status !== 'active') {
    throw new HttpError(403, 'This account is disabled', 'ACCOUNT_DISABLED');
  }

  const publicUser = { id: Number(user.id), role: user.role };
  setRefreshCookie(res, createRefreshToken(publicUser));
  res.json({
    message: `Welcome back, ${user.full_name}!`,
    user: { id: publicUser.id, fullName: user.full_name, email: user.email, role: user.role },
    accessToken: createAccessToken(publicUser)
  });
}));

router.post('/refresh', asyncHandler(async (req, res) => {
  const token = getRefreshCookie(req);
  if (!token) throw new HttpError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');

  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  } catch {
    clearRefreshCookie(res);
    throw new HttpError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');
  }
  const id = Number(payload.sub);
  if (payload.tokenUse !== 'refresh' || !Number.isSafeInteger(id) || id < 1) {
    clearRefreshCookie(res);
    throw new HttpError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');
  }

  const [rows] = await pool.execute<(RowDataPacket & {
    id: string;
    full_name: string;
    email: string;
    role: 'customer' | 'admin';
  })[]>(
    'SELECT id, full_name, email, role FROM users WHERE id = ? AND status = ? LIMIT 1',
    [id, 'active']
  );
  const user = rows[0];
  if (!user) {
    clearRefreshCookie(res);
    throw new HttpError(401, 'Account is unavailable. Please sign in again.', 'SESSION_EXPIRED');
  }

  const publicUser = { id: Number(user.id), role: user.role };
  setRefreshCookie(res, createRefreshToken(publicUser));
  res.json({
    user: { id: publicUser.id, fullName: user.full_name, email: user.email, role: user.role },
    accessToken: createAccessToken(publicUser)
  });
}));

router.post('/logout', (_req, res) => {
  clearRefreshCookie(res);
  res.status(204).end();
});

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute<(RowDataPacket & {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    role: 'customer' | 'admin';
  })[]>(
    'SELECT id, full_name, email, phone, role FROM users WHERE id = ? AND status = ?',
    [req.user!.id, 'active']
  );
  const user = rows[0];
  if (!user) throw new HttpError(401, 'Account is unavailable', 'ACCOUNT_DISABLED');
  res.json({
    id: Number(user.id),
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role
  });
}));

export default router;
