# Stubs: event ticket booking

A full-stack event ticket booking system, built test-first. People sign up, browse and search upcoming concerts, conferences, sports matches and plays, book tickets, and cancel bookings. Admins create, edit and delete events and add seats.

**Live demo:** https://event-ticket-booking-tan.vercel.app (the API runs on Render's free plan, so the first request after a quiet spell can take up to a minute while it wakes up).

- **Backend:** Node.js, TypeScript, Express, Prisma, PostgreSQL, JWT. Tested with Jest and Supertest against a real Postgres database.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router. Tested with Vitest and React Testing Library.

![Upcoming events](docs/screenshots/events.png)

## Features

- **Accounts:** register and log in. Passwords are hashed with bcrypt, and sessions use a JWT.
- **Events:** see upcoming events, soonest first. Search by name or venue (any part of the text, any case), and filter by category, date range and price range.
- **Booking:** choose how many tickets you want. The Book button is disabled when an event is sold out or has started. The server rejects bad ticket counts without touching the seat count, and it can't oversell, even when many people book at the same moment.
- **My bookings:** every booking with its tickets, the total paid and its status. You can cancel up to the moment the event starts, and the seats go back on sale.
- **Admin:** create, edit and delete events, and add seats. Event codes are unique. An event with confirmed bookings can't be deleted.
- **Landing page:** a first visit to `/` without a session opens `/welcome/`, a static page that shows the app's own screens and leads to sign-up.

The reasoning behind each of these choices is in [docs/decisions.md](docs/decisions.md).

## Screenshots

![Landing page](docs/screenshots/landing.png)

| Log in | My bookings |
|---|---|
| ![Log in](docs/screenshots/login.png) | ![My bookings](docs/screenshots/my-bookings.png) |

| Manage events (admin) | Mobile |
|---|---|
| ![Manage events](docs/screenshots/admin.png) | ![Events on mobile](docs/screenshots/events-mobile.png) |

## Running it locally

You need **Node.js 20+** and **PostgreSQL 14+**.

### 1. Databases

Create one database for the app and a separate one for the tests:

```bash
sudo -u postgres createdb event_booking
sudo -u postgres createdb event_booking_test
```

### 2. Backend (port 4000)

```bash
cd backend
npm install
cp .env.example .env            # set DATABASE_URL, JWT_SECRET and ADMIN_* values
cp .env.test.example .env.test  # set DATABASE_URL for the test database
npx prisma migrate deploy       # create the tables
npm run seed                    # create the admin account and some demo events
npm run dev
```

The admin account comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. Self-registration always creates a regular user.

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to the backend. If the API runs somewhere else, set `VITE_API_URL` (see `frontend/.env.example`).

## Deploying

The repo is ready to deploy for free: the database on Neon, the API on Render (`render.yaml`) and the frontend on Vercel (`frontend/vercel.json`). The steps are in [docs/deploy.md](docs/deploy.md).

## Tests

```bash
cd backend && npm test           # 90 tests; resets and uses the event_booking_test database
cd frontend && npm test          # 38 tests
npm run test:coverage            # in either folder
```

Saved test reports with coverage: [backend](docs/test-report/backend.txt) (98% of lines) and [frontend](docs/test-report/frontend.txt) (94% of lines).

The backend tests run against real PostgreSQL, so they also check the database's own guarantees: unique event codes, transactions, and a concurrency test that fires 12 bookings at once at an event with 5 seats.

The git history follows red, green, refactor: a `test:` commit adds failing tests, a `feat:` commit makes them pass, and `refactor:` commits clean up.

## API

All routes are under `/api`. Every route except register and login needs an `Authorization: Bearer <token>` header. Errors always look like `{ "error": "...", "details": [{ "field", "message" }] }`.

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/auth/register` | anyone | `{ name, email, password }`; returns `{ token, user }` |
| POST | `/auth/login` | anyone | `{ email, password }`; returns `{ token, user }` |
| GET | `/events` | logged in | upcoming events, soonest first |
| GET | `/events/search` | logged in | `q` (or `name`), `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/events` | admin | `{ code, name, venue, category, startsAt, price, seatsAvailable }` |
| PUT | `/events/:id` | admin | any of the fields above |
| DELETE | `/events/:id` | admin | 409 while the event has confirmed bookings |
| POST | `/events/:id/book` | logged in | `{ tickets }` |
| POST | `/events/:id/add-seats` | admin | `{ seats }` |
| GET | `/bookings/me` | logged in | your bookings, newest first, with event details |
| POST | `/bookings/:id/cancel` | the booking's owner | only before the event starts |

`category` is one of `concert`, `conference`, `sports` or `theatre`. `price` is in rupees, with up to 2 decimals.

## Project layout

```
backend/
  prisma/            schema, migrations, seed script
  src/
    middleware/      auth guards, validation, error handler
    modules/         auth, events, bookings (routes, schemas, service)
  tests/             API tests (Jest + Supertest)
frontend/
  src/
    components/      tickets, forms, layout
    pages/           events, my bookings, admin, login, register
    lib/             booking rules and formatting
  public/welcome/    static landing page (plain HTML and CSS, no build step)
docs/                design decisions, screenshots, test reports
```

## My AI Usage

**Tools:** Claude (Anthropic), through Claude Code in a cloud session and then the Claude desktop app on my machine.

**How I used it:**
- **Planning:** I gave Claude the assignment and agreed the stack, the order of work and the design decisions with it. Examples are storing money in cents, the conditional update that stops overselling, and blocking the deletion of events that have bookings. These are recorded in `docs/decisions.md`.
- **Test-first development:** for each feature, Claude wrote the failing tests first, I reviewed them, and then it wrote the code to make them pass. These are the `test:` and `feat:` commit pairs in the history.
- **Recovery:** the first cloud session's work was never pushed. Claude wrote a handoff file containing the full source, and a second session rebuilt the same commit history on my machine from it.
- **Frontend:** Claude built the React pages and component tests, then checked the app in a browser and fixed issues it found there, such as the filters taking up the first screen on mobile.
- **Landing page:** Claude built the public page at `/welcome/` with a design skill that checks layout, copy and speed in a headless browser, and fixed what those checks reported.
- **Deployment:** Claude prepared the repo for free hosting (Neon, Render, Vercel) and wrote `docs/deploy.md`. I create the accounts and enter the secrets myself.
- **Commits:** every AI-assisted commit has Claude as a co-author. I set the rules: commits only with my approval, every push confirmed by me, and no secrets, `.env` files or personal notes in the repo.

**Reflection:** AI made the biggest difference in speed. A full API and React app with 128 tests took a few days, and writing the tests first kept that speed safe: every feature arrived with a failing test I could read before any code existed.

It still needed checking. Passing tests didn't prove everything worked. The backend's `npm start` pointed at the wrong file, and that only came out when we prepared the deployment. A type error in the Vite config also broke the production build while every test was green. I learned to run the real build and start commands early, not just the test suite.

I also had to own the decisions AI can't make for me: which secrets stay off GitHub, what gets pushed and when, and entering passwords myself. The part I learned most from was the booking logic. A conditional update inside a transaction, with a test that fires 12 bookings at once, is a simple way to make sure seats are never oversold.

I asked Claude to draft this reflection from our sessions, then checked it against what I actually did.
