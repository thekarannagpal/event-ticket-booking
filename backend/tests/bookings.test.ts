import request from 'supertest';
import { createApp } from '../src/app';
import { resetDb } from '../src/db';

const app = createApp();

async function register(email: string, name = 'User', password = 'secret123') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return res.body;
}
function auth(token: string) { return { Authorization: `Bearer ${token}` }; }

const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
const baseEvent = { code: 'EVT-001', name: 'Rock Concert', venue: 'MSG', category: 'concert', dateTime: future, price: 50, seatsAvailable: 10 };

describe('Bookings', () => {
  beforeEach(() => resetDb());

  async function setup() {
    const admin = await register('admin@example.com', 'Admin');
    const user = await register('user@example.com', 'User');
    const ev = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    return { admin, user, event: ev.body };
  }

  test('user can book tickets and seats decrease', async () => {
    const { user, event } = await setup();
    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 2 });
    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(2);
    expect(res.body.totalPrice).toBe(100);
    expect(res.body.status).toBe('confirmed');
    expect(res.body.eventId).toBe(event.id);
    const ev = await request(app).get('/api/events').set(auth(user.token));
    expect(ev.body[0].seatsAvailable).toBe(8);
  });

  test('rejects booking more tickets than available', async () => {
    const { user, event } = await setup();
    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 11 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/seats|available|exceed/i);
    const ev = await request(app).get('/api/events').set(auth(user.token));
    expect(ev.body[0].seatsAvailable).toBe(10);
  });

  test('rejects invalid ticket counts', async () => {
    const { user, event } = await setup();
    for (const tickets of [0, -1, 1.5, '2', null]) {
      const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets });
      expect(res.status).toBe(400);
    }
    const ev = await request(app).get('/api/events').set(auth(user.token));
    expect(ev.body[0].seatsAvailable).toBe(10);
  });

  test('cannot book past event', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const user = await register('user@example.com', 'User');
    const ev = await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, code: 'PAST', dateTime: past });
    const res = await request(app).post(`/api/events/${ev.body.id}/book`).set(auth(user.token)).send({ tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past|started/i);
  });

  test('user can view own bookings', async () => {
    const { user, event } = await setup();
    const other = await register('other@example.com', 'Other');
    await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 2 });
    await request(app).post(`/api/events/${event.id}/book`).set(auth(other.token)).send({ tickets: 1 });
    const res = await request(app).get('/api/bookings/me').set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].tickets).toBe(2);
    expect(res.body[0].event.code).toBe('EVT-001');
    expect(res.body[0].totalPrice).toBe(100);
  });

  test('user can cancel own booking and seats return', async () => {
    const { user, event } = await setup();
    const booking = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 3 });
    const res = await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    const ev = await request(app).get('/api/events').set(auth(user.token));
    expect(ev.body[0].seatsAvailable).toBe(10);
  });

  test('cannot cancel someone else booking', async () => {
    const { user, event } = await setup();
    const other = await register('other@example.com', 'Other');
    const booking = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 1 });
    const res = await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(other.token));
    expect(res.status).toBe(403);
  });

  test('cannot cancel twice', async () => {
    const { user, event } = await setup();
    const booking = await request(app).post(`/api/events/${event.id}/book`).set(auth(user.token)).send({ tickets: 2 });
    await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(user.token));
    const res = await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(user.token));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already|cancelled/i);
    const ev = await request(app).get('/api/events').set(auth(user.token));
    expect(ev.body[0].seatsAvailable).toBe(10);
  });

  test('cannot cancel after event starts', async () => {
    const { admin, user } = await setup();
    const ev = await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, code: 'EVT-SOON', dateTime: new Date(Date.now() + 3600000).toISOString() });
    const booking = await request(app).post(`/api/events/${ev.body.id}/book`).set(auth(user.token)).send({ tickets: 1 });
    const { getDb } = require('../src/db');
    getDb().prepare("UPDATE events SET date_time = ? WHERE id = ?").run(new Date(Date.now() - 3600000).toISOString(), ev.body.id);
    const res = await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(user.token));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/started|past/i);
  });

  test('booking requires auth', async () => {
    const { event } = await setup();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });
});
