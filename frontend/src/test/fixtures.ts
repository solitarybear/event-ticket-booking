import type { Booking, EventItem } from '../types';

const DAY = 24 * 60 * 60 * 1000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena Hall',
  category: 'concert',
  startsAt: inDays(5),
  price: 49.99,
  seatsAvailable: 20,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'bk-1',
  eventId: 'evt-1',
  userId: 'user-1',
  tickets: 2,
  totalPrice: 99.98,
  status: 'confirmed',
  bookedAt: new Date().toISOString(),
  cancelledAt: null,
  event: makeEvent(),
  ...overrides,
});
