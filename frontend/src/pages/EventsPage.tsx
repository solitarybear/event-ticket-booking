import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, SearchFilters } from '../api';
import { EventTicket } from '../components/EventTicket';
import { Button, ErrorNote, SelectField, TextField } from '../components/ui';
import { plural } from '../lib/format';
import { CATEGORIES, EventItem } from '../types';

const EMPTY = { q: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };
type Form = typeof EMPTY;

/** Date inputs give a day; the API wants instants, so "to" covers the whole day. */
function toFilters(form: Form): SearchFilters {
  return {
    ...form,
    from: form.from && new Date(`${form.from}T00:00:00`).toISOString(),
    to: form.to && new Date(`${form.to}T23:59:59.999`).toISOString(),
  };
}

export function EventsPage() {
  const [form, setForm] = useState<Form>(EMPTY);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const load = useCallback(async (filters: Form) => {
    setError('');
    try {
      setEvents(await api.searchEvents(toFilters(filters)));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load(EMPTY);
  }, [load]);

  const set = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: e.target.value });

  function search(e: FormEvent) {
    e.preventDefault();
    load(form);
  }

  function clear() {
    setForm(EMPTY);
    load(EMPTY);
  }

  async function book(event: EventItem, tickets: number) {
    await api.book(event.id, tickets);
    setBooked(`Booked ${plural(tickets, 'ticket')} for ${event.name}.`);
    await load(form);
  }

  const filtered = Object.values(form).some(Boolean);

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      <aside>
        {/* On small screens the filters fold away so events show first. */}
        <Button
          type="button"
          variant="quiet"
          className="w-full lg:hidden"
          aria-expanded={filtersOpen}
          aria-controls="event-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          {filtersOpen ? 'Hide filters' : filtered ? 'Filters (on)' : 'Filters'}
        </Button>
        <form
          id="event-filters"
          onSubmit={search}
          className={`${filtersOpen ? 'mt-3 block' : 'hidden'} space-y-3 rounded-2xl bg-white p-5 shadow-[0_1px_0_var(--color-line)] lg:sticky lg:top-6 lg:mt-0 lg:block`}
          aria-label="Filter events"
        >
          <h2 className="font-display text-lg font-bold">Find an event</h2>
          <TextField label="Name" type="search" placeholder="e.g. jazz" value={form.q} onChange={set('q')} />
          <TextField label="Venue" placeholder="e.g. Mumbai" value={form.venue} onChange={set('venue')} />
          <SelectField label="Category" value={form.category} onChange={set('category')}>
            <option value="">Any category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="capitalize">
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </SelectField>
          <div className="grid grid-cols-2 gap-2">
            <TextField label="From" type="date" value={form.from} onChange={set('from')} />
            <TextField label="To" type="date" value={form.to} onChange={set('to')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <TextField label="Min ₹" type="number" min={0} inputMode="decimal" value={form.minPrice} onChange={set('minPrice')} />
            <TextField label="Max ₹" type="number" min={0} inputMode="decimal" value={form.maxPrice} onChange={set('maxPrice')} />
          </div>
          <div className="flex gap-2 pt-1">
            <Button type="submit" className="flex-1">
              Search
            </Button>
            {filtered && (
              <Button type="button" variant="quiet" onClick={clear}>
                Clear
              </Button>
            )}
          </div>
        </form>
      </aside>

      <section aria-labelledby="events-heading">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h1 id="events-heading" className="font-display text-3xl font-extrabold tracking-tight">
            Upcoming events
          </h1>
          {events && <p className="text-sm text-ink-soft">{plural(events.length, 'event')}</p>}
        </div>

        {booked && (
          <p role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-go/10 px-4 py-3 text-sm text-go">
            {booked}
            <Link to="/bookings" className="font-semibold underline">
              See my bookings
            </Link>
          </p>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        {!events && !error && <p className="text-ink-soft">Loading events…</p>}
        {events?.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-xl font-bold">No events match</p>
            <p className="mt-1 text-ink-soft">{filtered ? 'Try fewer filters or a wider date range.' : 'New events will show up here.'}</p>
          </div>
        )}
        <div className="space-y-4">
          {events?.map((event) => <EventTicket key={event.id} event={event} onBook={book} />)}
        </div>
      </section>
    </div>
  );
}
