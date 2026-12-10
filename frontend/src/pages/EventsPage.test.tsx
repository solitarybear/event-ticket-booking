import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsPage } from './EventsPage';
import { fakeApi, signIn } from '../test/fakeApi';
import { makeEvent } from '../test/fixtures';
import { renderWithApp } from '../test/renderApp';

describe('EventsPage', () => {
  beforeEach(() => signIn());
  afterEach(() => vi.unstubAllGlobals());

  it('lists upcoming events', async () => {
    fakeApi({ 'GET /api/events/search': () => [200, [makeEvent({ name: 'Rock Night' }), makeEvent({ id: 'e2', name: 'Hamlet' })]] });
    renderWithApp(<EventsPage />);

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hamlet' })).toBeInTheDocument();
    expect(screen.getByText('2 events')).toBeInTheDocument();
  });

  it('sends the chosen filters to the search API', async () => {
    const api = fakeApi({ 'GET /api/events/search': () => [200, []] });
    renderWithApp(<EventsPage />);
    await screen.findByText('No events match');

    const filters = screen.getByRole('form', { name: 'Filter events' });
    await userEvent.type(within(filters).getByLabelText('Name'), 'jazz');
    await userEvent.selectOptions(within(filters).getByLabelText('Category'), 'concert');
    await userEvent.type(within(filters).getByLabelText('Max ₹'), '500');
    await userEvent.click(within(filters).getByRole('button', { name: 'Search' }));

    const url = new URL(api.mock.calls.at(-1)![0] as string, 'http://localhost');
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'jazz', category: 'concert', maxPrice: '500' });
    expect(screen.getByText('Try fewer filters or a wider date range.')).toBeInTheDocument();
  });

  it('books tickets and confirms it', async () => {
    let booked: unknown;
    fakeApi({
      'GET /api/events/search': () => [200, [makeEvent({ name: 'Rock Night' })]],
      'POST /api/events/evt-1/book': (body) => {
        booked = body;
        return [201, {}];
      },
    });
    renderWithApp(<EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 1 ticket for Rock Night.');
    expect(booked).toEqual({ tickets: 1 });
  });

  it('shows an error when events cannot load', async () => {
    fakeApi({ 'GET /api/events/search': () => [500, { error: 'Internal server error' }] });
    renderWithApp(<EventsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
  });
});
