import type { RequestHandler } from 'express';
import type { ZodSchema } from 'zod';
import { HttpError } from '../lib/errors';

export function validateBody(schema: ZodSchema): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new HttpError(400, result.error.issues[0]?.message ?? 'Invalid request body', 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    next();
  };
}
