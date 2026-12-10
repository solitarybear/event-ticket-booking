import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { CreateEventInput, SearchEventsInput } from './events.schemas';

/** API shape: price in decimal units, cents stay internal. */
export function toEventDto({ priceCents, ...event }: Event) {
  return { ...event, price: priceCents / 100 };
}

const isUniqueViolation = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

export async function createEvent({ price, ...input }: CreateEventInput) {
  try {
    // Rely on the unique index rather than a pre-check, so concurrent creates can't both succeed.
    const event = await prisma.event.create({ data: { ...input, priceCents: Math.round(price * 100) } });
    return toEventDto(event);
  } catch (err) {
    if (isUniqueViolation(err)) throw AppError.conflict(`Event code ${input.code} already exists`);
    throw err;
  }
}

export function listUpcomingEvents() {
  return searchEvents({});
}

const toCents = (price?: number) => (price === undefined ? undefined : Math.round(price * 100));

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
