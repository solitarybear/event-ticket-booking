import { useState } from 'react';
import type { EventItem } from '../types';
import { dateParts, formatPrice, plural } from '../lib/format';
import { canBook, hasStarted, isSoldOut } from '../lib/rules';
import { Button, CategoryTag, ErrorNote } from './ui';

const MAX_PER_BOOKING = 10;

interface Props {
  event: EventItem;
  onBook: (event: EventItem, tickets: number) => Promise<void>;
}

/** An event drawn as a paper ticket: date on the tear-off stub, booking on the right. */
export function EventTicket({ event, onBook }: Props) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const date = dateParts(event.startsAt);
  const bookable = canBook(event);
  const blockedLabel = hasStarted(event) ? 'Started' : isSoldOut(event) ? 'Sold out' : null;
  const options = Math.min(MAX_PER_BOOKING, event.seatsAvailable);

  async function book() {
    setBusy(true);
    setError('');
    try {
      await onBook(event, tickets);
      setTickets(1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="ticket-enter grid grid-cols-[5.5rem_1fr] overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_var(--color-line)] md:grid-cols-[6.5rem_1fr_16rem]">
      <div className="perforated row-span-2 flex flex-col items-center justify-center bg-stub px-2 py-4 text-center md:row-span-1">
        <span className="text-xs font-medium">{date.weekday}</span>
        <span className="font-display text-4xl leading-none font-extrabold">{date.day}</span>
        <span className="text-sm font-semibold">{date.month}</span>
      </div>

      <div className="min-w-0 px-5 py-4">
        <CategoryTag category={event.category} />
        <h3 className="mt-1 font-display text-xl leading-tight font-bold text-balance">{event.name}</h3>
        <p className="mt-1 text-sm text-ink-soft">{event.venue}</p>
        <p className="mt-0.5 text-sm text-ink-soft">{date.time}</p>
      </div>

      <div className="flex flex-col justify-center gap-3 border-t border-dashed border-line px-5 py-4 md:border-t-0 md:border-l">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-2xl font-bold">{formatPrice(event.price)}</span>
          <span className={`text-sm ${event.seatsAvailable > 0 && event.seatsAvailable <= 10 ? 'font-semibold text-stop' : 'text-ink-soft'}`}>
            {event.seatsAvailable > 0 ? `${plural(event.seatsAvailable, 'seat')} left` : 'No seats left'}
          </span>
        </div>
        {bookable ? (
          <div className="flex gap-2">
            <label className="sr-only" htmlFor={`tickets-${event.id}`}>
              Tickets
            </label>
            <select
              id={`tickets-${event.id}`}
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="rounded-lg border border-line bg-white px-2 text-sm"
            >
              {Array.from({ length: options }, (_, i) => (
                <option key={i + 1}>{i + 1}</option>
              ))}
            </select>
            <Button className="flex-1" onClick={book} disabled={busy}>
              {busy ? 'Booking…' : 'Book'}
            </Button>
          </div>
        ) : (
          <Button disabled>{blockedLabel}</Button>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </article>
  );
}
