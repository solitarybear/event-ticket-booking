import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from './events.schemas';
import * as eventsService from './events.service';
import * as bookingsService from '../bookings/bookings.service';
import { bookTicketsSchema } from '../bookings/bookings.schemas';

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

eventsRouter.put(
  '/:id',
  requireAdmin,
  validate(updateEventSchema),
  asyncHandler(async (req, res) => {
    res.json(await eventsService.updateEvent(req.params.id, req.body));
  }),
);

eventsRouter.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await eventsService.deleteEvent(req.params.id);
    res.status(204).end();
  }),
);

eventsRouter.post(
  '/:id/book',
  validate(bookTicketsSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await bookingsService.bookTickets(req.user!.sub, req.params.id, req.body.tickets));
  }),
);

eventsRouter.post(
  '/:id/add-seats',
  requireAdmin,
  validate(addSeatsSchema),
  asyncHandler(async (req, res) => {
    res.json(await eventsService.addSeats(req.params.id, req.body.seats));
  }),
);
