import request from 'supertest';
import { app, bookTickets, createEvent, inDays, insertEvent, prisma, registerAdmin, registerUser, resetDatabase, seatsOf } from './helpers';

let adminToken: string;
let user: Awaited<ReturnType<typeof registerUser>>;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await registerAdmin()).token;
  user = await registerUser();
});
afterAll(() => prisma.$disconnect());

describe('POST /api/events/:id/book', () => {
  it('books tickets, returns the booking and reduces seats available', async () => {
    const event = await createEvent(adminToken, { price: 49.99, seatsAvailable: 10 });

    const res = await bookTickets(user.token, event.id, 2);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      eventId: event.id,
      userId: user.user.id,
      tickets: 2,
      totalPrice: 99.98,
      status: 'confirmed',
      bookedAt: expect.any(String),
    });
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('can book every remaining seat', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 3 });

    const res = await bookTickets(user.token, event.id, 3);

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const event = await createEvent(adminToken, { price: 20 });
    const booking = (await bookTickets(user.token, event.id, 3)).body;

    await request(app).put(`/api/events/${event.id}`).set('Authorization', `Bearer ${adminToken}`).send({ price: 99 });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(booking.totalPrice).toBe(60);
    expect(stored.totalPriceCents).toBe(6000);
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['text', 'abc'],
    ['missing', undefined],
  ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, tickets) => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });

    const res = await bookTickets(user.token, event.id, tickets);

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.any(Array));
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects more tickets than seats available with 400 and leaves seats unchanged', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 2 });

    const res = await bookTickets(user.token, event.id, 3);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Only 2 seats available');
    expect(await seatsOf(event.id)).toBe(2);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 0 });

    const res = await bookTickets(user.token, event.id, 1);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Event is sold out');
  });

  it('rejects booking an event that has already started', async () => {
    const event = await insertEvent({ startsAt: inDays(-1) });

    const res = await bookTickets(user.token, event.id, 1);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Event has already started');
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 404 for a missing event', async () => {
    const res = await bookTickets(user.token, '00000000-0000-0000-0000-000000000000', 1);

    expect(res.status).toBe(404);
  });

  it('requires authentication', async () => {
    const event = await createEvent(adminToken);

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it('never oversells when many bookings arrive at the same time', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 5 });

    const results = await Promise.all(Array.from({ length: 12 }, () => bookTickets(user.token, event.id, 1)));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 400)).toHaveLength(7);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(5);
  });
});
