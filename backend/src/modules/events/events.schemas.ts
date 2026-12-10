import { z } from 'zod';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

// 49.99 * 100 is 4999.000000000001 in floating point, so compare with a tolerance.
const hasAtMostTwoDecimals = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9;

export const createEventSchema = z.object({
  code: z.string().trim().toUpperCase().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.enum(CATEGORIES),
  startsAt: z.coerce
    .date({ message: 'Must be a valid date and time' })
    .refine((d) => d.getTime() > Date.now(), 'Event must be in the future'),
  price: z.number().min(0, 'Price cannot be negative').refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimals'),
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
