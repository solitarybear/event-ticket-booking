import request from 'supertest';
import { app, bookTickets, createEvent, inDays, insertEvent, prisma, registerAdmin, registerUser, resetDatabase, seatsOf } from './helpers';

let adminToken: string;
let alice: Awaited<ReturnType<typeof registerUser>>;
let bob: Awaited<ReturnType<typeof registerUser>>;

beforeEach(async () => {
  await resetDatabase();
  adminToken = (await registerAdmin()).token;
  alice = await registerUser({ name: 'Alice' });
  bob = await registerUser({ name: 'Bob' });
});
afterAll(() => prisma.$disconnect());

const myBookings = (token: string) => request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
const cancel = (token: string, id: string) =>
  request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', `Bearer ${token}`);

/** A confirmed booking on an event that has since started (the API can't create one directly). */
async function bookingOnStartedEvent(userId: string) {
  const event = await insertEvent({ startsAt: inDays(-1), seatsAvailable: 8 });
  return prisma.booking.create({ data: { userId, eventId: event.id, tickets: 2, totalPriceCents: 1000 } });
}

describe('GET /api/bookings/me', () => {
  it("returns only the caller's bookings, newest first, with event details", async () => {
    const first = await createEvent(adminToken, { name: 'First' });
    const second = await createEvent(adminToken, { name: 'Second' });
    await bookTickets(alice.token, first.id, 1);
    await bookTickets(bob.token, first.id, 4);
    await bookTickets(alice.token, second.id, 2);

    const res = await myBookings(alice.token);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((b: { event: { name: string } }) => b.event.name)).toEqual(['Second', 'First']);
    expect(res.body[0]).toMatchObject({ tickets: 2, status: 'confirmed', event: { id: second.id, price: 49.99 } });
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and returns its tickets to the event', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const booking = (await bookTickets(alice.token, event.id, 3)).body;

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'cancelled', cancelledAt: expect.any(String) });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling twice and does not return seats twice', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const booking = (await bookTickets(alice.token, event.id, 3)).body;
    await cancel(alice.token, booking.id);

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Booking is already cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns seats only once when the same cancel arrives twice at the same time', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const booking = (await bookTickets(alice.token, event.id, 3)).body;

    const results = await Promise.all([cancel(alice.token, booking.id), cancel(alice.token, booking.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("forbids cancelling someone else's booking with 403", async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const booking = (await bookTickets(alice.token, event.id, 3)).body;

    const res = await cancel(bob.token, booking.id);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('rejects cancelling after the event has started', async () => {
    const booking = await bookingOnStartedEvent(alice.user.id);

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Event has already started');
    expect(await seatsOf(booking.eventId)).toBe(8);
  });

  it('returns 404 for a missing booking', async () => {
    const res = await cancel(alice.token, '00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
  });
});

describe('deleting an event that has bookings', () => {
  const del = (id: string) => request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`);

  it('is blocked with 409 while confirmed bookings exist', async () => {
    const event = await createEvent(adminToken);
    await bookTickets(alice.token, event.id, 1);

    const res = await del(event.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Event has confirmed bookings and cannot be deleted');
    expect(await prisma.event.count()).toBe(1);
  });

  it('is allowed once every booking is cancelled', async () => {
    const event = await createEvent(adminToken);
    const booking = (await bookTickets(alice.token, event.id, 1)).body;
    await cancel(alice.token, booking.id);

    const res = await del(event.id);

    expect(res.status).toBe(204);
    expect(await prisma.booking.count()).toBe(0);
  });
});
