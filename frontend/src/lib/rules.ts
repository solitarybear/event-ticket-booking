import type { Booking, EventItem } from '../types';

// These mirror the API's rules so the UI can disable actions early; the API still enforces them.
export const hasStarted = (event: EventItem, now = new Date()) => new Date(event.startsAt) <= now;
export const isSoldOut = (event: EventItem) => event.seatsAvailable <= 0;
export const canBook = (event: EventItem, now = new Date()) => !hasStarted(event, now) && !isSoldOut(event);
export const canCancel = (booking: Booking, now = new Date()) =>
  booking.status === 'confirmed' && !hasStarted(booking.event, now);
