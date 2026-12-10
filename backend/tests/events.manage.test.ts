import request from 'supertest';
import { app, createEvent, inDays, prisma, registerAdmin, registerUser, resetDatabase } from './helpers';

let adminToken: string;
let userToken: string;
const MISSING_ID = '00000000-0000-0000-0000-000000000000';

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await registerAdmin()).token;
  userToken = (await registerUser()).token;
});
afterAll(() => prisma.$disconnect());

describe('PUT /api/events/:id', () => {
  const put = (token: string, id: string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${token}`).send(body);

  it('lets an admin partially update an event', async () => {
    const event = await createEvent(adminToken, { name: 'Old Name', price: 10 });

    const res = await put(adminToken, event.id, { name: 'New Name', price: 15.5 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'New Name', price: 15.5, venue: event.venue, code: event.code });
  });

  it('allows an event to keep its own code', async () => {
    const event = await createEvent(adminToken, { code: 'KEEP-1' });

    const res = await put(adminToken, event.id, { code: 'keep-1', name: 'Renamed' });

    expect(res.status).toBe(200);
    expect(res.body.code).toBe('KEEP-1');
  });

  it("rejects changing the code to another event's code with 409", async () => {
    await createEvent(adminToken, { code: 'TAKEN' });
    const event = await createEvent(adminToken, { code: 'MINE' });

    const res = await put(adminToken, event.id, { code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Event code TAKEN already exists');
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).code).toBe('MINE');
  });

  it('forbids regular users with 403', async () => {
    const event = await createEvent(adminToken);

    const res = await put(userToken, event.id, { name: 'Hacked' });

    expect(res.status).toBe(403);
  });

  it('returns 404 for a missing event', async () => {
    const res = await put(adminToken, MISSING_ID, { name: 'Ghost' });

    expect(res.status).toBe(404);
  });

  it.each([
    ['an empty body', {}],
    ['a past date', { startsAt: inDays(-1) }],
    ['negative seats', { seatsAvailable: -2 }],
  ])('rejects %s with 400', async (_label, body) => {
    const event = await createEvent(adminToken);

    const res = await put(adminToken, event.id, body);

    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  const del = (token: string, id: string) =>
    request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);

  it('lets an admin delete an event with 204', async () => {
    const event = await createEvent(adminToken);

    const res = await del(adminToken, event.id);

    expect(res.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  it('forbids regular users with 403', async () => {
    const event = await createEvent(adminToken);

    const res = await del(userToken, event.id);

    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 404 for a missing event', async () => {
    const res = await del(adminToken, MISSING_ID);

    expect(res.status).toBe(404);
  });
});
