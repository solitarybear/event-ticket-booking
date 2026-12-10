import request from 'supertest';
import { app, inDays, insertEvent, prisma, registerUser, resetDatabase } from './helpers';

let token: string;

beforeEach(async () => {
  await resetDatabase();
  token = (await registerUser()).token;
  await insertEvent({ code: 'ROCK', name: 'Rock Night', venue: 'Arena Hall', category: 'concert', startsAt: inDays(5), price: 40 });
  await insertEvent({ code: 'JS', name: 'JS Conf', venue: 'Tech Park', category: 'conference', startsAt: inDays(15), price: 200 });
  await insertEvent({ code: 'DERBY', name: 'City Derby', venue: 'Arena Stadium', category: 'sports', startsAt: inDays(30), price: 75.5 });
  await insertEvent({ code: 'OLD', name: 'Old Rock Show', venue: 'Arena Hall', category: 'concert', startsAt: inDays(-3), price: 10 });
});
afterAll(() => prisma.$disconnect());

const search = (query: Record<string, string | number>) =>
  request(app).get('/api/events/search').query(query).set('Authorization', `Bearer ${token}`);
const codes = (res: request.Response) => res.body.map((e: { code: string }) => e.code);

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/events/search');

    expect(res.status).toBe(401);
  });

  it('returns all upcoming events when no filters are given', async () => {
    const res = await search({});

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['ROCK', 'JS', 'DERBY']);
  });

  it('matches name partially and case-insensitively, never returning past events', async () => {
    expect(codes(await search({ name: 'rOcK' }))).toEqual(['ROCK']);
  });

  it('accepts q as an alias for name', async () => {
    expect(codes(await search({ q: 'conf' }))).toEqual(['JS']);
  });

  it('filters by venue partially and case-insensitively', async () => {
    expect(codes(await search({ venue: 'arena' }))).toEqual(['ROCK', 'DERBY']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'sports' }))).toEqual(['DERBY']);
  });

  it('filters by date range (inclusive)', async () => {
    expect(codes(await search({ from: inDays(10), to: inDays(20) }))).toEqual(['JS']);
  });

  it('filters by price range (inclusive)', async () => {
    expect(codes(await search({ minPrice: 40, maxPrice: 75.5 }))).toEqual(['ROCK', 'DERBY']);
  });

  it('combines filters', async () => {
    expect(codes(await search({ venue: 'arena', maxPrice: 50 }))).toEqual(['ROCK']);
  });

  it.each([
    ['unknown category', { category: 'circus' }],
    ['invalid date', { from: 'yesterday' }],
    ['non-numeric price', { minPrice: 'cheap' }],
    ['negative price', { minPrice: -1 }],
    ['minPrice above maxPrice', { minPrice: 100, maxPrice: 50 }],
    ['from after to', { from: inDays(20), to: inDays(10) }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.any(Array));
  });
});
