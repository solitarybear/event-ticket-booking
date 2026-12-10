import { FormEvent, useState } from 'react';
import { ApiError, EventInput } from '../api';
import { toLocalInput } from '../lib/format';
import { CATEGORIES, Category, EventItem } from '../types';
import { Button, ErrorNote, SelectField, TextField } from './ui';

type Form = Record<'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'price' | 'seatsAvailable', string>;

const blank: Form = { code: '', name: '', venue: '', category: 'concert', startsAt: '', price: '', seatsAvailable: '' };

const fromEvent = (e: EventItem): Form => ({
  code: e.code,
  name: e.name,
  venue: e.venue,
  category: e.category,
  startsAt: toLocalInput(e.startsAt),
  price: String(e.price),
  seatsAvailable: String(e.seatsAvailable),
});

interface Props {
  event?: EventItem;
  onSave: (input: EventInput) => Promise<void>;
  onCancel: () => void;
}

/** Create and edit form. The API validates everything; its field errors are shown inline. */
export function EventForm({ event, onSave, onCancel }: Props) {
  const [form, setForm] = useState<Form>(event ? fromEvent(event) : blank);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setServerError('');
    try {
      await onSave({
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category as Category,
        // An empty or invalid date is sent as-is so the API reports it.
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : '',
        price: form.price === '' ? NaN : Number(form.price),
        seatsAvailable: form.seatsAvailable === '' ? NaN : Number(form.seatsAvailable),
      });
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      } else setServerError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2" aria-label={event ? 'Edit event' : 'New event'}>
      <TextField label="Name" value={form.name} onChange={set('name')} error={errors.name} className="sm:col-span-2" />
      <TextField label="Event code" value={form.code} onChange={set('code')} error={errors.code} hint="Unique, e.g. ROCK-2027" />
      <SelectField label="Category" value={form.category} onChange={set('category')} error={errors.category}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c[0].toUpperCase() + c.slice(1)}
          </option>
        ))}
      </SelectField>
      <TextField label="Venue" value={form.venue} onChange={set('venue')} error={errors.venue} className="sm:col-span-2" />
      <TextField label="Date and time" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} error={errors.startsAt} className="sm:col-span-2" />
      <TextField label="Ticket price (₹)" type="number" min={0} step="0.01" value={form.price} onChange={set('price')} error={errors.price} />
      <TextField label="Seats available" type="number" min={0} step="1" value={form.seatsAvailable} onChange={set('seatsAvailable')} error={errors.seatsAvailable} />
      {serverError && (
        <div className="sm:col-span-2">
          <ErrorNote>{serverError}</ErrorNote>
        </div>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Discard
        </Button>
      </div>
    </form>
  );
}
