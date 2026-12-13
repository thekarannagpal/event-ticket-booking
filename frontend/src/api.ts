const BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('token');
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}
export function getStoredUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}
export function setStoredUser(user: any) {
  if (user) localStorage.setItem('user', JSON.stringify(user));
  else localStorage.removeItem('user');
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as any || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as any).error || 'Request failed';
    const err: any = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  listEvents: () => request('/events'),
  searchEvents: (params: Record<string, string>) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
    return request('/events/search?' + q.toString());
  },
  createEvent: (body: any) => request('/events', { method: 'POST', body: JSON.stringify(body) }),
  updateEvent: (id: number, body: any) => request('/events/' + id, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEvent: (id: number) => request('/events/' + id, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) => request('/events/' + id + '/add-seats', { method: 'POST', body: JSON.stringify({ seats }) }),
  book: (id: number, tickets: number) => request('/events/' + id + '/book', { method: 'POST', body: JSON.stringify({ tickets }) }),
  myBookings: () => request('/bookings/me'),
  cancelBooking: (id: number) => request('/bookings/' + id + '/cancel', { method: 'POST' }),
};

export type User = { id: number; name: string; email: string; role: string };
export type EventItem = { id: number; code: string; name: string; venue: string; category: string; dateTime: string; price: number; seatsAvailable: number };
export type Booking = { id: number; eventId: number; tickets: number; totalPrice: number; bookedAt: string; status: string; event: EventItem };
