import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { config } from '../../lib/config';
import { AppError } from '../../lib/errors';
import { LoginInput, RegisterInput } from './auth.schemas';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export type PublicUser = Omit<User, 'passwordHash'>;

const INVALID_CREDENTIALS = 'Invalid email or password';

function toPublicUser({ passwordHash: _omit, ...user }: User): PublicUser {
  return user;
}

function signToken(user: User): string {
  const payload: TokenPayload = { sub: user.id, role: user.role };
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw AppError.conflict('Email is already registered');

  const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
  // Role is never taken from input: admins are created by seeding, not self-registration.
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash },
  });
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  // Same error whether the email or the password is wrong, to avoid account enumeration.
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw AppError.unauthorized(INVALID_CREDENTIALS);
  }
  return { token: signToken(user), user: toPublicUser(user) };
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, config.jwtSecret) as unknown as TokenPayload;
  } catch {
    throw AppError.unauthorized('Invalid or expired token');
  }
}

