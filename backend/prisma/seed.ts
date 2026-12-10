/**
 * Creates (or updates) the admin account from environment variables, and adds
 * demo events when the database has none. Admins can't self-register, so this
 * is the supported way to get the first admin.
 *
 * Run with: npm run seed
 */
import bcrypt from 'bcryptjs';
import { Category } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { config } from '../src/lib/config';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in .env before seeding`);
  return value;
}

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number, hour = 19) => {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const demoEvents: { code: string; name: string; venue: string; category: Category; startsAt: Date; priceCents: number; seatsAvailable: number }[] = [
  { code: 'ROCK-NIGHT', name: 'Rock Night Live', venue: 'Arena Hall, Mumbai', category: 'concert', startsAt: inDays(7), priceCents: 149900, seatsAvailable: 250 },
  { code: 'JS-CONF', name: 'JavaScript Conf India', venue: 'Tech Park, Bengaluru', category: 'conference', startsAt: inDays(14, 9), priceCents: 499900, seatsAvailable: 400 },
  { code: 'DERBY-FINAL', name: 'City Derby Final', venue: 'National Stadium, Delhi', category: 'sports', startsAt: inDays(21, 18), priceCents: 89900, seatsAvailable: 1000 },
  { code: 'HAMLET', name: 'Hamlet', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', startsAt: inDays(10, 20), priceCents: 59900, seatsAvailable: 120 },
  { code: 'JAZZ-EVE', name: 'Jazz by the Bay', venue: 'Seaside Lawns, Goa', category: 'concert', startsAt: inDays(30, 18), priceCents: 99900, seatsAvailable: 3 },
  { code: 'AI-SUMMIT', name: 'AI Builders Summit', venue: 'Convention Centre, Hyderabad', category: 'conference', startsAt: inDays(45, 10), priceCents: 299900, seatsAvailable: 0 },
];

async function main() {
  const email = required('ADMIN_EMAIL').trim().toLowerCase();
  const password = required('ADMIN_PASSWORD');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  const name = process.env.ADMIN_NAME ?? 'Admin';

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN', passwordHash, name },
    create: { email, name, passwordHash, role: 'ADMIN' },
  });
  console.log(`Admin ready: ${email}`);

  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({ data: demoEvents });
    console.log(`Added ${demoEvents.length} demo events`);
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
