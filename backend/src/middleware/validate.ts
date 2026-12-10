import { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';

type Source = 'body' | 'query';

/**
 * Validates and normalises req[source] against a Zod schema. On success the
 * parsed value replaces the raw input, so handlers only ever see clean,
 * correctly typed data (e.g. numbers instead of query strings).
 */
export function validate(schema: z.ZodType, source: Source = 'body'): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return next(AppError.badRequest(`Invalid request ${source}`, details));
    }
    req[source] = result.data as never;
    next();
  };
}

