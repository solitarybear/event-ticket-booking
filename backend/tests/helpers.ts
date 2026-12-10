import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

export const app = createApp();

/** Wipes all tables (children first) so every test starts from a clean database. */
export async function resetDatabase() {
  const tables = ['Booking', 'Event', 'User'];
  for (const table of tables) {
    // Tables may not exist yet while a feature is being built.
    await prisma.$executeRawUnsafe(`DELETE FROM "${table}"`).catch(() => undefined);
  }
}

export async function registerUser(
  overrides: Partial<{ name: string; email: string; password: string }> = {},
) {
  const body = {
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { ...res.body, password: body.password } as {
    token: string;
    user: { id: string; email: string; name: string; role: string };
    password: string;
  };
}

/** Registers a user, promotes them to ADMIN in the database, and returns a fresh token. */
export async function registerAdmin() {
  const { user, password } = await registerUser({ name: 'Admin' });
  await prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password });
  return { token: res.body.token as string, user: res.body.user };
}

export { prisma };

const DAY = 24 * 60 * 60 * 1000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

let codeCounter = 0;
export function eventPayload(overrides: Record<string, unknown> = {}) {
  codeCounter += 1;
  return {
    code: `EVT-${codeCounter}`,
    name: 'Rock Night',
    venue: 'Arena Hall',
    category: 'concert',
    startsAt: inDays(10),
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event through the API as an admin and returns its JSON body. */
export async function createEvent(adminToken: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(eventPayload(overrides));
  if (res.status !== 201) throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/**
 * Inserts an event directly in the database. Used for states the API forbids
 * creating, such as events that have already started.
 */
export async function insertEvent(overrides: Record<string, unknown> = {}) {
  const { price, startsAt, ...rest } = eventPayload(overrides) as ReturnType<typeof eventPayload> & {
    price: number;
    startsAt: string;
  };
  return prisma.event.create({
    data: {
      ...(rest as { code: string; name: string; venue: string; category: never; seatsAvailable: number }),
      priceCents: Math.round(price * 100),
      startsAt: new Date(startsAt),
    },
  });
}


/** Books tickets through the API and returns the raw response. */
export function bookTickets(token: string, eventId: string, tickets: unknown) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send({ tickets });
}

export async function seatsOf(eventId: string) {
  return (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
}
