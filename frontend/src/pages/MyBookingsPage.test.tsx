import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from './MyBookingsPage';
import { fakeApi, signIn } from '../test/fakeApi';
import { makeBooking, makeEvent } from '../test/fixtures';
import { renderWithApp } from '../test/renderApp';

describe('MyBookingsPage', () => {
  beforeEach(() => signIn());
  afterEach(() => vi.unstubAllGlobals());

  it('invites the user to browse when there are no bookings', async () => {
    fakeApi({ 'GET /api/bookings/me': () => [200, []] });
    renderWithApp(<MyBookingsPage />);

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse upcoming events' })).toHaveAttribute('href', '/');
  });

  it('cancels a booking after confirmation and refreshes the list', async () => {
    let cancelled = false;
    fakeApi({
      'GET /api/bookings/me': () => [200, [makeBooking({ status: cancelled ? 'cancelled' : 'confirmed', event: makeEvent({ name: 'Hamlet' }) })]],
      'POST /api/bookings/bk-1/cancel': () => {
        cancelled = true;
        return [200, {}];
      },
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderWithApp(<MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('keeps the booking when the user changes their mind', async () => {
    const api = fakeApi({ 'GET /api/bookings/me': () => [200, [makeBooking()]] });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithApp(<MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));

    expect(api).toHaveBeenCalledTimes(1);
  });
});
