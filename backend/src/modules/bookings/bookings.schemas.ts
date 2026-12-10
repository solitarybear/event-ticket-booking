import { z } from 'zod';

const wholeNumberAtLeastOne = (label: string) =>
  z
    .number({ message: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`);

export const bookTicketsSchema = z.object({ tickets: wholeNumberAtLeastOne('Tickets') });
export const addSeatsSchema = z.object({ seats: wholeNumberAtLeastOne('Seats') });

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
