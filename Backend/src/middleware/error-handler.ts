import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors';

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Invalid request' }
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }

  const parsedError = error as { type?: string; status?: number };
  if (parsedError.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body contains invalid JSON' } });
    return;
  }
  if (parsedError.type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the allowed size' } });
    return;
  }

  const databaseError = error as { code?: string; errno?: number };
  if (databaseError.code === '23505' || databaseError.code === 'ER_DUP_ENTRY') {
    res.status(409).json({ error: { code: 'DUPLICATE_RESOURCE', message: 'A resource with these unique values already exists' } });
    return;
  }
  if (
    databaseError.code === '23503' ||
    databaseError.code === '23514' ||
    databaseError.code === 'ER_NO_REFERENCED_ROW_2' ||
    databaseError.code === 'ER_CHECK_CONSTRAINT_VIOLATED' ||
    databaseError.errno === 3819
  ) {
    res.status(400).json({ error: { code: 'INVALID_REFERENCE_OR_VALUE', message: 'A referenced record or value is invalid' } });
    return;
  }

  console.error('Unhandled request error:', error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
};
