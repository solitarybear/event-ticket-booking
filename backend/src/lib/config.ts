/** Reads required configuration once, failing fast with a clear message. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

export const config = {
  get jwtSecret() {
    return required('JWT_SECRET');
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN ?? '1d';
  },
  bcryptRounds: 10,
};

