import { RequestHandler } from 'express';
import { AppError } from '../lib/errors';
import { TokenPayload, verifyToken } from '../modules/auth/auth.service';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes its payload as req.user. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) return next(AppError.unauthorized());
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    next(err);
  }
};

/** Must run after requireAuth. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  next(req.user?.role === 'ADMIN' ? undefined : AppError.forbidden());
};
