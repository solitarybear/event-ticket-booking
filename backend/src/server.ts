import { createApp } from './app';
import { config } from './lib/config';

// Fail at startup, not at the first login, when JWT_SECRET is missing.
void config.jwtSecret;

const port = Number(process.env.PORT ?? 4000);

createApp().listen(port, () => {
  console.log(`API listening on port ${port}`);
});
