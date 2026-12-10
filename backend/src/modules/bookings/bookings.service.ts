import { Booking, Event } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { toEventDto } from '../events/events.service';

export function toBookingDto({ totalPriceCents, event, ...booking }: Booking & { event?: Event }) {
  return { ...booking, totalPrice: totalPriceCents / 100, ...(event && { event: toEventDto(event) }) };
}

const hasStarted = (event: Event) => event.startsAt.getTime() <= Date.now();

export async function bookTickets(userId: string, eventId: string, tickets: number) {
  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw AppError.notFound('Event not found');
    if (hasStarted(event)) throw AppError.badRequest('Event has already started');

    // Conditional atomic decrement: the row lock makes concurrent bookings queue up,
    // and the seat check is re-evaluated for each, so seats can never go negative.
    const { count } = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (count === 0) {
      const { seatsAvailable } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      if (seatsAvailable === 0) throw AppError.badRequest('Event is sold out');
      throw AppError.badRequest(`Only ${seatsAvailable} seat${seatsAvailable === 1 ? '' : 's'} available`);
    }

    return tx.booking.create({
      data: { userId, eventId, tickets, totalPriceCents: event.priceCents * tickets },
    });
  });
  return toBookingDto(booking);
}
