import request from 'supertest';
import { app, inDays, insertEvent, prisma, registerUser, resetDatabase } from './helpers';

let token: string;

beforeEach(async () => {
  await resetDatabase();
  token = (await registerUser()).token;
});
afterAll(() => prisma.$disconnect());

describe('GET /api/events', () => {
  const list = () => request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

  it('returns only upcoming events, soonest first', async () => {
    await insertEvent({ code: 'LATER', startsAt: inDays(20) });
    await insertEvent({ code: 'PAST', startsAt: inDays(-1) });
    await insertEvent({ code: 'SOON', startsAt: inDays(2) });

    const res = await list();

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('exposes price in decimal units and hides internal cents', async () => {
    await insertEvent({ price: 12.5 });

    const [event] = (await list()).body;

    expect(event.price).toBe(12.5);
    expect(event).not.toHaveProperty('priceCents');
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const res = await list();

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
