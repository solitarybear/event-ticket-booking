import type { Booking, EventItem, User } from './types';

const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`;
const TOKEN_KEY = 'token';

export class ApiError extends Error {
  constructor(message: string, public status: number, public details?: { field: string; message: string }[]) {
    super(message);
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // An expired session: let the auth layer log the user out.
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status, data.details);
  }
  return data as T;
}

type AuthResponse = { token: string; user: User };
export type EventInput = Omit<EventItem, 'id'>;
export type SearchFilters = Partial<Record<'q' | 'venue' | 'category' | 'from' | 'to' | 'minPrice' | 'maxPrice', string>>;

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: { name, email, password } }),

  searchEvents: (filters: SearchFilters = {}) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
    return request<EventItem[]>(`/events/search?${params}`);
  },
  createEvent: (input: EventInput) => request<EventItem>('/events', { method: 'POST', body: input }),
  updateEvent: (id: string, input: Partial<EventInput>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: input }),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: string, tickets: number) =>
    request<Booking>(`/events/${id}/book`, { method: 'POST', body: { tickets } }),

  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: string) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
