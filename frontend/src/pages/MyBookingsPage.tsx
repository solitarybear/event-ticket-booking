import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { BookingTicket } from '../components/BookingTicket';
import { ErrorNote } from '../components/ui';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(booking: Booking) {
    if (!window.confirm(`Cancel your booking for ${booking.event.name}? Your seats go back on sale.`)) return;
    await api.cancelBooking(booking.id);
    await load();
  }

  return (
    <section aria-labelledby="bookings-heading" className="mx-auto max-w-3xl">
      <h1 id="bookings-heading" className="mb-5 font-display text-3xl font-extrabold tracking-tight">
        My bookings
      </h1>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!bookings && !error && <p className="text-ink-soft">Loading your bookings…</p>}
      {bookings?.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="font-display text-xl font-bold">No bookings yet</p>
          <p className="mt-1 text-ink-soft">
            <Link to="/" className="font-medium text-cobalt hover:underline">
              Browse upcoming events
            </Link>{' '}
            and book your first seat.
          </p>
        </div>
      )}
      <div className="space-y-4">
        {bookings?.map((booking) => <BookingTicket key={booking.id} booking={booking} onCancel={cancel} />)}
      </div>
    </section>
  );
}
