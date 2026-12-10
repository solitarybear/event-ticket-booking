import express from 'express';
import cors from 'cors';
import { authRouter } from './modules/auth/auth.routes';
import { eventsRouter } from './modules/events/events.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

/** Builds the Express app without listening, so tests can drive it via Supertest. */
export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CORS_ORIGIN ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

