import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { RegisterPage } from './RegisterPage';
import { fakeApi } from '../test/fakeApi';
import { renderWithApp } from '../test/renderApp';

const renderRegister = () =>
  renderWithApp(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<p>Events page</p>} />
    </Routes>,
    '/register',
  );

describe('RegisterPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('checks every field before calling the API', async () => {
    const api = fakeApi({});
    renderRegister();

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();
  });

  it('creates the account and signs the user in', async () => {
    fakeApi({
      'POST /api/auth/register': () => [201, { token: 't', user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'USER' } }],
    });
    renderRegister();

    await userEvent.type(screen.getByLabelText('Name'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Events page')).toBeInTheDocument();
  });

  it('shows when the email is already registered', async () => {
    fakeApi({ 'POST /api/auth/register': () => [409, { error: 'Email is already registered' }] });
    renderRegister();

    await userEvent.type(screen.getByLabelText('Name'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
  });
});
