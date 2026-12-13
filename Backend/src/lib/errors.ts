export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code = 'REQUEST_ERROR'
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function assertFound<T>(value: T | null | undefined, message = 'Resource not found'): T {
  if (value === null || value === undefined) {
    throw new HttpError(404, message, 'NOT_FOUND');
  }
  return value;
}
