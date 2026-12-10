import request from 'supertest';
import { app, createEvent, prisma, registerAdmin, registerUser, resetDatabase, seatsOf } from './helpers';

let adminToken: string;
let userToken: string;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await registerAdmin()).token;
  userToken = (await registerUser()).token;
});
afterAll(() => prisma.$disconnect());

const addSeats = (token: string, id: string, seats: unknown) =>
  request(app).post(`/api/events/${id}/add-seats`).set('Authorization', `Bearer ${token}`).send({ seats });

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats and returns the updated event', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const res = await addSeats(adminToken, event.id, 50);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 60 });
    expect(await seatsOf(event.id)).toBe(60);
  });

  it('forbids regular users with 403', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const res = await addSeats(userToken, event.id, 5);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['zero', 0],
    ['negative', -5],
    ['fractional', 2.5],
    ['text', 'many'],
  ])('rejects a %s seat count with 400', async (_label, seats) => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const res = await addSeats(adminToken, event.id, seats);

    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for a missing event', async () => {
    const res = await addSeats(adminToken, '00000000-0000-0000-0000-000000000000', 5);

    expect(res.status).toBe(404);
  });
});
