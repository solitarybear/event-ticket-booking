import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import * as bookingsService from './bookings.service';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.listUserBookings(req.user!.sub));
  }),
);

bookingsRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.cancelBooking(req.user!.sub, req.params.id));
  }),
);
