import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingTicket } from './BookingTicket';
import { inDays, makeBooking, makeEvent } from '../test/fixtures';

describe('BookingTicket', () => {
  it('shows the tickets, total paid and status', () => {
    render(<BookingTicket booking={makeBooking({ tickets: 2, totalPrice: 99.98 })} onCancel={vi.fn()} />);

    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹99.98')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('cancels a confirmed upcoming booking', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    render(<BookingTicket booking={makeBooking()} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));

    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ id: 'bk-1' }));
  });

  it('hides Cancel for a cancelled booking', () => {
    render(<BookingTicket booking={makeBooking({ status: 'cancelled' })} onCancel={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('hides Cancel once the event has started', () => {
    render(<BookingTicket booking={makeBooking({ event: makeEvent({ startsAt: inDays(-1) }) })} onCancel={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });
});
