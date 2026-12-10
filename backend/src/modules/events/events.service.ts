import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas';

/** API shape: price in decimal units, cents stay internal. */
export function toEventDto({ priceCents, ...event }: Event) {
  return { ...event, price: priceCents / 100 };
}

const hasPrismaCode = (err: unknown, code: string) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;

/** Maps database errors to domain errors: P2002 = unique code clash, P2025 = row not found. */
function translateWriteError(err: unknown, code?: string): never {
  if (hasPrismaCode(err, 'P2002')) throw AppError.conflict(`Event code ${code} already exists`);
  if (hasPrismaCode(err, 'P2025')) throw AppError.notFound('Event not found');
  throw err;
}

const toCents = (price?: number) => (price === undefined ? undefined : Math.round(price * 100));

export async function createEvent({ price, ...input }: CreateEventInput) {
  try {
    // Rely on the unique index rather than a pre-check, so concurrent creates can't both succeed.
    const event = await prisma.event.create({ data: { ...input, priceCents: Math.round(price * 100) } });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, input.code);
  }
}

export async function updateEvent(id: string, { price, ...input }: UpdateEventInput) {
  try {
    const event = await prisma.event.update({ where: { id }, data: { ...input, priceCents: toCents(price) } });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, input.code);
  }
}

/**
 * Deletes an event only if nobody holds a confirmed booking for it (cancelled
 * bookings are removed with it). The check and delete are one SQL statement.
 */
export async function deleteEvent(id: string) {
  const { count } = await prisma.event.deleteMany({
    where: { id, bookings: { none: { status: 'confirmed' } } },
  });
  if (count === 1) return;
  const exists = await prisma.event.count({ where: { id } });
  if (exists) throw AppError.conflict('Event has confirmed bookings and cannot be deleted');
  throw AppError.notFound('Event not found');
}

export function listUpcomingEvents() {
  return searchEvents({});
}

/** Searches upcoming events only: past events can't be booked, so they are never listed. */
export async function searchEvents(filters: SearchEventsInput) {
  const name = filters.name ?? filters.q;
  const events = await prisma.event.findMany({
    where: {
      // Prisma skips undefined conditions, so absent filters simply don't apply.
      name: name ? { contains: name, mode: 'insensitive' } : undefined,
      venue: filters.venue ? { contains: filters.venue, mode: 'insensitive' } : undefined,
      category: filters.category,
      startsAt: { gt: new Date(), gte: filters.from, lte: filters.to },
      priceCents: { gte: toCents(filters.minPrice), lte: toCents(filters.maxPrice) },
    },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(toEventDto);
}

/** Increments atomically, so seats added while bookings are in flight are never lost. */
export async function addSeats(id: string, seats: number) {
  try {
    const event = await prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err);
  }
}
