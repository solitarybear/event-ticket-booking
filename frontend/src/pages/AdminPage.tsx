import { useCallback, useEffect, useState } from 'react';
import { api, EventInput } from '../api';
import { EventForm } from '../components/EventForm';
import { Button, CategoryTag, ErrorNote } from '../components/ui';
import { dateParts, formatPrice } from '../lib/format';
import type { EventItem } from '../types';

type Editing = { mode: 'new' } | { mode: 'edit'; event: EventItem } | null;

function AddSeats({ event, onAdded }: { event: EventItem; onAdded: () => Promise<void> }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');

  async function add() {
    setError('');
    try {
      await api.addSeats(event.id, Number(seats));
      setSeats('');
      await onAdded();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div>
      <div className="flex gap-1">
        <label htmlFor={`seats-${event.id}`} className="sr-only">
          Seats to add for {event.name}
        </label>
        <input
          id={`seats-${event.id}`}
          type="number"
          min={1}
          step={1}
          placeholder="+ seats"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          className="w-20 rounded-lg border border-line px-2 py-1.5 text-sm"
        />
        <Button variant="quiet" onClick={add} disabled={!seats}>
          Add seats
        </Button>
      </div>
      {error && <p className="mt-1 text-xs text-stop">{error}</p>}
    </div>
  );
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setEvents(await api.searchEvents());
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(input: EventInput) {
    if (editing?.mode === 'edit') {
      await api.updateEvent(editing.event.id, input);
      setNotice(`Saved changes to ${input.name}.`);
    } else {
      await api.createEvent(input);
      setNotice(`Created ${input.name}.`);
    }
    setEditing(null);
    await load();
  }

  async function remove(event: EventItem) {
    if (!window.confirm(`Delete ${event.name}? This can't be undone.`)) return;
    setError('');
    try {
      await api.deleteEvent(event.id);
      setNotice(`Deleted ${event.name}.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section aria-labelledby="admin-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 id="admin-heading" className="font-display text-3xl font-extrabold tracking-tight">
          Manage events
        </h1>
        {!editing && <Button onClick={() => setEditing({ mode: 'new' })}>New event</Button>}
      </div>

      {editing && (
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-[0_1px_0_var(--color-line)]">
          <h2 className="mb-4 font-display text-xl font-bold">{editing.mode === 'edit' ? `Edit ${editing.event.name}` : 'New event'}</h2>
          <EventForm
            key={editing.mode === 'edit' ? editing.event.id : 'new'}
            event={editing.mode === 'edit' ? editing.event : undefined}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-go/10 px-4 py-3 text-sm text-go">
          {notice}
        </p>
      )}
      {error && (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {!events && !error && <p className="text-ink-soft">Loading events…</p>}
      {events?.length === 0 && <p className="text-ink-soft">No upcoming events. Create the first one.</p>}

      {!!events?.length && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_1px_0_var(--color-line)]">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b border-line text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Seats</th>
                <th className="px-4 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-ink-soft">
                      {event.code}, {event.venue}
                    </p>
                    <CategoryTag category={event.category} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateParts(event.startsAt).full}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{formatPrice(event.price)}</td>
                  <td className="px-4 py-3 text-right">{event.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2 whitespace-nowrap">
                      <AddSeats event={event} onAdded={load} />
                      <Button variant="quiet" onClick={() => setEditing({ mode: 'edit', event })}>
                        Edit
                      </Button>
                      <Button variant="danger" onClick={() => remove(event)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
