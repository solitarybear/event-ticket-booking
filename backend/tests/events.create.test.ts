import request from 'supertest';
import { app, createEvent, eventPayload, inDays, prisma, registerAdmin, registerUser, resetDatabase } from './helpers';

let adminToken: string;
let userToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await registerAdmin()).token;
  userToken = (await registerUser()).token;
});
afterAll(() => prisma.$disconnect());

describe('authentication on event routes', () => {
  it('rejects requests without a token with 401', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/authentication required/i);
  });

  it('rejects a malformed or forged token with 401', async () => {
    const res = await request(app).get('/api/events').set('Authorization', 'Bearer not.a.jwt');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  const post = (token: string, body: object) =>
    request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(body);

  it('lets an admin create an event and returns it with an id', async () => {
    const payload = eventPayload({ code: 'ROCK-2027' });

    const res = await post(adminToken, payload);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      code: 'ROCK-2027',
      name: payload.name,
      venue: payload.venue,
      category: 'concert',
      startsAt: payload.startsAt,
      price: 49.99,
      seatsAvailable: 100,
    });
  });

  it('forbids regular users with 403', async () => {
    const res = await post(userToken, eventPayload());

    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('normalises the event code to upper case', async () => {
    const res = await post(adminToken, eventPayload({ code: ' jazz-01 ' }));

    expect(res.body.code).toBe('JAZZ-01');
  });

  it('rejects a duplicate event code with 409 and a clear error', async () => {
    await createEvent(adminToken, { code: 'DUP-1' });

    const res = await post(adminToken, eventPayload({ code: 'dup-1' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Event code DUP-1 already exists');
    expect(await prisma.event.count()).toBe(1);
  });

  it.each([
    ['missing name', { name: '' }],
    ['missing venue', { venue: '' }],
    ['unknown category', { category: 'circus' }],
    ['invalid date', { startsAt: 'next tuesday' }],
    ['date in the past', { startsAt: inDays(-1) }],
    ['negative price', { price: -5 }],
    ['price with more than 2 decimals', { price: 10.123 }],
    ['fractional seats', { seatsAvailable: 10.5 }],
    ['negative seats', { seatsAvailable: -1 }],
  ])('rejects %s with 400', async (_label, override) => {
    const res = await post(adminToken, eventPayload(override));

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.any(Array));
  });
});

