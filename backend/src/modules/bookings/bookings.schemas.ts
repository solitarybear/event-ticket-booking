import { z } from 'zod';

import { wholeNumberAtLeastOne } from '../../lib/schemas';

export const bookTicketsSchema = z.object({ tickets: wholeNumberAtLeastOne('Tickets') });
