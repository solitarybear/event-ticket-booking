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
