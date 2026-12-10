import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminPage } from './AdminPage';
import { fakeApi, signIn } from '../test/fakeApi';
import { makeEvent } from '../test/fixtures';
import { renderWithApp } from '../test/renderApp';

describe('AdminPage', () => {
  beforeEach(() => signIn('ADMIN'));
  afterEach(() => vi.unstubAllGlobals());

  it('creates an event from the form', async () => {
    let created: Record<string, unknown> | undefined;
    fakeApi({
      'GET /api/events/search': () => [200, []],
      'POST /api/events': (body) => {
        created = body as Record<string, unknown>;
        return [201, {}];
      },
    });
    renderWithApp(<AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    const form = screen.getByRole('form', { name: 'New event' });
    await userEvent.type(within(form).getByLabelText('Name'), 'Indie Night');
    await userEvent.type(within(form).getByLabelText('Event code'), 'INDIE-1');
    await userEvent.selectOptions(within(form).getByLabelText('Category'), 'concert');
    await userEvent.type(within(form).getByLabelText('Venue'), 'Blue Hall');
    await userEvent.type(within(form).getByLabelText('Date and time'), '2030-05-01T19:30');
    await userEvent.type(within(form).getByLabelText('Ticket price (₹)'), '499');
    await userEvent.type(within(form).getByLabelText('Seats available'), '80');
    await userEvent.click(within(form).getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Created Indie Night.');
    expect(created).toMatchObject({ name: 'Indie Night', code: 'INDIE-1', venue: 'Blue Hall', price: 499, seatsAvailable: 80 });
  });

  it("shows the API's field errors next to the fields", async () => {
    fakeApi({
      'GET /api/events/search': () => [200, []],
      'POST /api/events': () => [400, { error: 'Invalid request body', details: [{ field: 'venue', message: 'Venue is required' }] }],
    });
    renderWithApp(<AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Venue is required')).toBeInTheDocument();
  });

  it('adds seats to an event', async () => {
    let seats = 3;
    fakeApi({
      'GET /api/events/search': () => [200, [makeEvent({ name: 'Jazz', seatsAvailable: seats })]],
      'POST /api/events/evt-1/add-seats': (body) => {
        seats += (body as { seats: number }).seats;
        return [200, {}];
      },
    });
    renderWithApp(<AdminPage />);

    await userEvent.type(await screen.findByLabelText('Seats to add for Jazz'), '20');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('cell', { name: '23' })).toBeInTheDocument();
  });

  it('edits an event with its current values filled in', async () => {
    let updated: unknown;
    fakeApi({
      'GET /api/events/search': () => [200, [makeEvent({ name: 'Jazz' })]],
      'PUT /api/events/evt-1': (body) => {
        updated = body;
        return [200, {}];
      },
    });
    renderWithApp(<AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const name = within(screen.getByRole('form', { name: 'Edit event' })).getByLabelText('Name');
    expect(name).toHaveValue('Jazz');
    await userEvent.clear(name);
    await userEvent.type(name, 'Jazz Live');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved changes to Jazz Live.');
    expect(updated).toMatchObject({ name: 'Jazz Live', code: 'ROCK-1', price: 49.99 });
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    fakeApi({
      'GET /api/events/search': () => [200, [makeEvent()]],
      'DELETE /api/events/evt-1': () => [409, { error: 'Event has confirmed bookings and cannot be deleted' }],
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderWithApp(<AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event has confirmed bookings and cannot be deleted');
  });
});
