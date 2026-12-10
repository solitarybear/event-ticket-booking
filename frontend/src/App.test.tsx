import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { fakeApi, signIn } from './test/fakeApi';

describe('App routing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
  });

  it('sends visitors who are not logged in to the login page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('hides the admin area from regular users', async () => {
    signIn('USER');
    fakeApi({ 'GET /api/events/search': () => [200, []] });
    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
  });

  it('logs the user out when their session expires', async () => {
    signIn('USER');
    fakeApi({ 'GET /api/events/search': () => [401, { error: 'Invalid or expired token' }] });
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('logs out from the header', async () => {
    signIn('ADMIN');
    fakeApi({ 'GET /api/events/search': () => [200, []] });
    render(<App />);

    expect(await screen.findByRole('link', { name: 'Manage events' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});
