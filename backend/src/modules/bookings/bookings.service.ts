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

export async function listUserBookings(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
  return bookings.map(toBookingDto);
}

export async function cancelBooking(userId: string, bookingId: string) {
  const booking = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!booking) throw AppError.notFound('Booking not found');
    if (booking.userId !== userId) throw AppError.forbidden('You can only cancel your own bookings');
    if (booking.status === 'cancelled') throw AppError.conflict('Booking is already cancelled');
    if (hasStarted(booking.event)) throw AppError.badRequest('Event has already started');

    // Conditional on status, so two simultaneous cancels can't both return the seats.
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, status: 'confirmed' },
      data: { status: 'cancelled', cancelledAt: new Date() },
    });
    if (count === 0) throw AppError.conflict('Booking is already cancelled');

    await tx.event.update({ where: { id: booking.eventId }, data: { seatsAvailable: { increment: booking.tickets } } });
    return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { event: true } });
  });
  return toBookingDto(booking);
}
