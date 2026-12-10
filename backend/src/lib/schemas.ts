import { z } from 'zod';

/** A count such as tickets or seats: a whole number of at least 1. */
export const wholeNumberAtLeastOne = (label: string) =>
  z
    .number({ message: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`);
