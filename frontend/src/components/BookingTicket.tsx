import { useState } from 'react';
import type { Booking } from '../types';
import { dateParts, formatPrice, plural } from '../lib/format';
import { canCancel, hasStarted } from '../lib/rules';
import { Button, CategoryTag, ErrorNote } from './ui';

interface Props {
  booking: Booking;
  onCancel: (booking: Booking) => Promise<void>;
}

export function BookingTicket({ booking, onCancel }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { event } = booking;
  const date = dateParts(event.startsAt);
  const cancelled = booking.status === 'cancelled';
  const status = cancelled ? 'Cancelled' : hasStarted(event) ? 'Attended' : 'Confirmed';

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      await onCancel(booking);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <article
      className={`grid grid-cols-[5.5rem_1fr] overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_var(--color-line)] md:grid-cols-[6.5rem_1fr_15rem] ${cancelled ? 'opacity-70' : ''}`}
    >
      <div
        className={`perforated row-span-2 flex flex-col items-center justify-center px-2 py-4 text-center md:row-span-1 ${cancelled ? 'bg-line' : 'bg-stub'}`}
      >
        <span className="text-xs font-medium">{date.weekday}</span>
        <span className="font-display text-4xl leading-none font-extrabold">{date.day}</span>
        <span className="text-sm font-semibold">{date.month}</span>
      </div>

      <div className="min-w-0 px-5 py-4">
        <CategoryTag category={event.category} />
        <h3 className={`mt-1 font-display text-xl leading-tight font-bold ${cancelled ? 'line-through decoration-2' : ''}`}>
          {event.name}
        </h3>
        <p className="mt-1 text-sm text-ink-soft">
          {event.venue}, {date.time}
        </p>
        <p className="mt-2 text-xs text-ink-soft">
          Booked {dateParts(booking.bookedAt).full}
          {booking.cancelledAt && `, cancelled ${dateParts(booking.cancelledAt).full}`}
        </p>
      </div>

      <div className="flex flex-col justify-center gap-2 border-t border-dashed border-line px-5 py-4 md:border-t-0 md:border-l">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm">{plural(booking.tickets, 'ticket')}</span>
          <span className="font-display text-xl font-bold">{formatPrice(booking.totalPrice)}</span>
        </div>
        <span
          className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            cancelled ? 'bg-stop/10 text-stop' : status === 'Confirmed' ? 'bg-go/10 text-go' : 'bg-line text-ink-soft'
          }`}
        >
          {status}
        </span>
        {canCancel(booking) && (
          <Button variant="danger" onClick={cancel} disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel booking'}
          </Button>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </article>
  );
}
