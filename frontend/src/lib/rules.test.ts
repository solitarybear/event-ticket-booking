import { canBook, canCancel, hasStarted, isSoldOut } from './rules';
import { inDays, makeBooking, makeEvent } from '../test/fixtures';

describe('event rules', () => {
  it('treats an event whose start time has passed as started', () => {
    expect(hasStarted(makeEvent({ startsAt: inDays(-1) }))).toBe(true);
    expect(hasStarted(makeEvent({ startsAt: inDays(1) }))).toBe(false);
  });

  it('treats zero seats as sold out', () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it('allows booking only upcoming events with seats left', () => {
    expect(canBook(makeEvent())).toBe(true);
    expect(canBook(makeEvent({ seatsAvailable: 0 }))).toBe(false);
    expect(canBook(makeEvent({ startsAt: inDays(-1) }))).toBe(false);
  });
});

describe('booking rules', () => {
  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(canCancel(makeBooking())).toBe(true);
  });

  it('does not allow cancelling a booking that is already cancelled', () => {
    expect(canCancel(makeBooking({ status: 'cancelled' }))).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(canCancel(makeBooking({ event: makeEvent({ startsAt: inDays(-1) }) }))).toBe(false);
  });
});
