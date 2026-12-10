import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createEventSchema, searchEventsSchema } from './events.schemas';
import * as eventsService from './events.service';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await eventsService.listUpcomingEvents());
  }),
);

// Registered before any '/:id' route so "search" is never read as an id.
eventsRouter.get(
  '/search',
  validate(searchEventsSchema, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await eventsService.searchEvents(req.query));
  }),
);

eventsRouter.post(
  '/',
  requireAdmin,
  validate(createEventSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await eventsService.createEvent(req.body));
  }),
);
