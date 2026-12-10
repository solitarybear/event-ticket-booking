import { PrismaClient } from '@prisma/client';

/** One shared Prisma client per process. */
export const prisma = new PrismaClient();

