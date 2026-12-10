import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventTicket } from './EventTicket';
import { inDays, makeEvent } from '../test/fixtures';

describe('EventTicket', () => {
  it('shows the event details and price', () => {
    render(<EventTicket event={makeEvent({ name: 'Jazz Eve', venue: 'Blue Hall', price: 12.5 })} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Jazz Eve' })).toBeInTheDocument();
    expect(screen.getByText('Blue Hall')).toBeInTheDocument();
    expect(screen.getByText('₹12.50')).toBeInTheDocument();
  });

  it('books the chosen number of tickets', async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);
    render(<EventTicket event={makeEvent()} onBook={onBook} />);

    await userEvent.selectOptions(screen.getByLabelText('Tickets'), '3');
    await userEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 'evt-1' }), 3);
  });

  it('only offers as many tickets as there are seats', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 2 })} onBook={vi.fn()} />);

    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['1', '2']);
  });

  it('disables booking when the event is sold out', () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables booking when the event has started', () => {
    render(<EventTicket event={makeEvent({ startsAt: inDays(-1) })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('shows the error when booking fails', async () => {
    const onBook = vi.fn().mockRejectedValue(new Error('Only 1 seat available'));
    render(<EventTicket event={makeEvent()} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat available');
  });
});
