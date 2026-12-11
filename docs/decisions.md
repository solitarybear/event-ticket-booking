# Design decisions

Why the system is built the way it is. Each entry states the decision, the reason, and the trade-off.

## Architecture

### 1. Layered modules: routes → service → Prisma
Each feature (`auth`, `events`, `bookings`) is a folder with three files:
- `*.routes.ts` handles HTTP only: which middleware runs, which status code is sent.
- `*.schemas.ts` holds the Zod input rules.
- `*.service.ts` holds the business rules and talks to the database.

Routes stay a few lines long, and every rule lives in exactly one place (single responsibility). I didn't add a separate repository layer: Prisma already is a typed data-access layer, and wrapping it would add code without adding a seam anyone needs yet.

### 2. App factory (`createApp()`) separate from `server.ts`
Tests import the app and drive it with Supertest without opening a port. `server.ts` only calls `listen`.

### 3. One error type and one error handler
Services throw `AppError` (which carries an HTTP status). A single `errorHandler` turns every error into the same shape: `{ error, details? }`. Unknown errors become a generic 500 so stack traces and SQL never leak to clients. `asyncHandler` forwards rejected promises to that handler, because Express 4 doesn't do it on its own.

### 4. Validation at the edge with Zod
`validate(schema, source)` checks the request body or query string before the handler runs, and replaces it with the **parsed** value. It also normalises input:
- trims text and lower-cases emails
- upper-cases event codes
- turns query strings into numbers and dates

Services therefore only ever see clean, typed data. On failure the response is 400 with `details: [{ field, message }]`, which the frontend can show next to the right field.

## Data

### 5. PostgreSQL, also for tests
The tests run against a real Postgres database (`event_booking_test`), not an in-memory fake. That way they exercise the things that matter here: unique constraints, transactions and row locking. Each test wipes the tables first, so tests never depend on each other.

### 6. Money as integer cents
Prices are stored as `priceCents Int` and shown in the API as `price` in decimal units (`49.99`). Floating-point maths can't represent most decimal amounts exactly (`0.1 + 0.2 !== 0.3`), and integer cents can't drift. Prices with more than 2 decimals are rejected.

### 7. A booking stores the price paid
`totalPriceCents = priceCents × tickets` is copied onto the booking when it's made. If an admin later changes the event's price, past bookings still show what was actually paid.

### 8. Lower-case enum values
`category` (`concert`, `conference`, `sports`, `theatre`) and booking `status` (`confirmed`, `cancelled`) use the same spelling in the database and the API, so no mapping code is needed.

## Business rules

### 9. Unique event codes
Codes are upper-cased first, so `dup-1` and `DUP-1` count as the same code. Uniqueness is enforced by a database unique index, not by "check, then insert", because two simultaneous requests could both pass a check. The service turns Prisma's unique-violation error (`P2002`) into **409** `Event code X already exists`. An event can keep its own code when it is updated.

### 10. Booking can't oversell, even under concurrency
Booking runs in a transaction and decrements seats with a **conditional atomic update**:

```ts
updateMany({ where: { id, seatsAvailable: { gte: tickets } },
             data:  { seatsAvailable: { decrement: tickets } } })
```

Postgres locks the row, so simultaneous bookings queue up and each re-checks the condition. If `count === 0`, there weren't enough seats and the request is rejected without changing anything. A test fires 12 parallel bookings at an event with 5 seats and asserts that exactly 5 succeed.

### 11. Ticket count rules
`tickets` must be a whole number ≥ 1 (validated by Zod), and it must not exceed the seats available (checked atomically, as above). Every rejection leaves the seats unchanged. The error messages say what's wrong: `Event is sold out`, or `Only 2 seats available`.

### 12. No booking or cancelling once an event has started
"Started" means `startsAt <= now`. Booking such an event is rejected with 400, and so is cancelling a booking for it.

### 13. Cancellation
- Only the user who made the booking can cancel it. Another user gets **403**. I chose 403 over 404 because booking ids are random UUIDs, so there is little to hide, and the clearer error helps the user.
- The status update is conditional (`where: { status: 'confirmed' }`), so a double cancel, even two at the same moment, returns its seats only once. The second attempt gets **409** `Booking is already cancelled`.
- Returning the seats happens in the same transaction as the status change.

### 14. Deleting an event that has bookings
Deletion is **blocked with 409** while any booking is still confirmed: silently wiping out paid tickets would be worse than asking the admin to deal with them first. Cancelled bookings are deleted along with the event. The check and the delete are one SQL statement (`deleteMany` with a `none` filter).

### 15. Listing and searching only show upcoming events
Past events can't be booked, so `GET /api/events` and `/search` only return events with `startsAt > now`, soonest first. Name and venue filters match part of the text and ignore case. Invalid ranges get 400 (for example `minPrice > maxPrice`, or `from` after `to`). Creating an event in the past is also rejected.

## Security

### 16. Authentication
- Passwords are hashed with bcrypt (10 rounds) and never returned.
- Login gives the **same 401** for an unknown email or a wrong password, so nobody can find out which emails have accounts.
- The JWT holds `{ sub: userId, role }` and is signed with `JWT_SECRET` from the environment. The app refuses to run without it.

### 17. No self-registration as admin
Registration ignores any `role` field. Admins are created by `npm run seed` from `ADMIN_*` environment variables. This closes the most common privilege-escalation hole.

### 18. Secrets stay out of git
Only the `*.example` env files are committed. Real `.env` files are gitignored.

## Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | OK / created / deleted |
| 400 | validation failed, or a business rule was broken (sold out, started) |
| 401 | not logged in, or bad token |
| 403 | logged in but not allowed (not an admin, not the owner) |
| 404 | the event or booking doesn't exist |
| 409 | conflict: duplicate email or code, already cancelled, event has bookings |

## Frontend

### 19. React + Vite + Tailwind, with no state library
Server data is fetched per page with a small `api` client. Login state lives in one `AuthContext`, and the JWT is kept in `localStorage`. The app is small enough that Redux or React Query would be more code than they save.

### 20. The UI mirrors the API rules but doesn't replace them
- The Book button is disabled when an event is sold out or has started.
- Cancel is hidden for cancelled bookings and for events that have started.

The server still enforces every rule, and the UI shows the server's error message whenever a request fails.

## Tooling

### 21. TypeScript 5 and ts-jest 29, pinned
TypeScript 7 doesn't expose the compiler API that ts-jest needs.

## Landing page

### 22. The landing page is static HTML, kept apart from the React app
The page at `/welcome/` lives in `frontend/public/welcome` and is served as is, so it loads fast and needs no JavaScript from the app bundle. Its pictures are the app's real screens (event tickets, filters, My bookings, the admin table) drawn in HTML, not stock images.

Only a first visit to `/` with no saved session goes there (one line in `main.tsx`). Deep links such as `/bookings` still go to the login page and return the user afterwards, and an expired session still lands on the login page.
