import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { CreateEventInput } from './events.schemas';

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

export async function listUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(toEventDto);
}
