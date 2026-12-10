import { z } from 'zod';
import { wholeNumberAtLeastOne } from '../../lib/schemas';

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
  price: z.number({ message: 'Enter a price' }).min(0, 'Price cannot be negative').refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimals'),
  seatsAvailable: z.number({ message: 'Enter the number of seats' }).int('Seats must be a whole number').min(0, 'Seats cannot be negative'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** Query strings arrive as text; blank values (e.g. an empty form field) mean "no filter". */
const optionalQuery = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

export const searchEventsSchema = z
  .object({
    q: optionalQuery(z.string().trim()),
    name: optionalQuery(z.string().trim()),
    venue: optionalQuery(z.string().trim()),
    category: optionalQuery(z.enum(CATEGORIES)),
    from: optionalQuery(z.coerce.date({ message: 'Must be a valid date' })),
    to: optionalQuery(z.coerce.date({ message: 'Must be a valid date' })),
    minPrice: optionalQuery(z.coerce.number({ message: 'Must be a number' }).min(0, 'Price cannot be negative')),
    maxPrice: optionalQuery(z.coerce.number({ message: 'Must be a number' }).min(0, 'Price cannot be negative')),
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: 'from cannot be after to',
    path: ['from'],
  });

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;

export const addSeatsSchema = z.object({ seats: wholeNumberAtLeastOne('Seats') });
