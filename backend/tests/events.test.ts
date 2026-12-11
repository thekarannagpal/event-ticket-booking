import request from 'supertest';
import { createApp } from '../src/app';
import { resetDb } from '../src/db';

const app = createApp();

async function register(email: string, name = 'User', password = 'secret123') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return res.body;
}

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

const baseEvent = {
  code: 'EVT-001',
  name: 'Rock Concert',
  venue: 'Madison Square Garden',
  category: 'concert',
  dateTime: future,
  price: 50,
  seatsAvailable: 100,
};

describe('Events', () => {
  beforeEach(() => resetDb());

  test('admin can create event', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const res = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    expect(res.status).toBe(201);
    expect(res.body.code).toBe('EVT-001');
    expect(res.body.id).toBeDefined();
    expect(res.body.seatsAvailable).toBe(100);
  });

  test('rejects duplicate event code', async () => {
    const admin = await register('admin@example.com', 'Admin');
    await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const res = await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, name: 'Other' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/code/i);
  });

  test('non-admin cannot create event', async () => {
    await register('admin@example.com', 'Admin'); // first user = admin
    const user = await register('user@example.com', 'User');
    const res = await request(app).post('/api/events').set(auth(user.token)).send(baseEvent);
    expect(res.status).toBe(403);
  });

  test('lists upcoming events', async () => {
    const admin = await register('admin@example.com', 'Admin');
    await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, code: 'EVT-PAST', name: 'Old', dateTime: past });
    const res = await request(app).get('/api/events').set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('EVT-001');
  });

  test('searches events by name/category/venue/date/price', async () => {
    const admin = await register('admin@example.com', 'Admin');
    await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, code: 'EVT-002', name: 'Tech Conf', category: 'conference', venue: 'Convention Center', price: 200 });

    let res = await request(app).get('/api/events/search?name=rock').set(auth(admin.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('EVT-001');

    res = await request(app).get('/api/events/search?category=conference').set(auth(admin.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('EVT-002');

    res = await request(app).get('/api/events/search?venue=madison').set(auth(admin.token));
    expect(res.body).toHaveLength(1);

    res = await request(app).get('/api/events/search?minPrice=100&maxPrice=300').set(auth(admin.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('EVT-002');
  });

  test('admin can update event', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const created = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const res = await request(app).put(`/api/events/${created.body.id}`).set(auth(admin.token)).send({ name: 'Rock Concert Updated', price: 75 });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Rock Concert Updated');
    expect(res.body.price).toBe(75);
  });

  test('rejects update with duplicate code', async () => {
    const admin = await register('admin@example.com', 'Admin');
    await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const second = await request(app).post('/api/events').set(auth(admin.token)).send({ ...baseEvent, code: 'EVT-002', name: 'Other' });
    const res = await request(app).put(`/api/events/${second.body.id}`).set(auth(admin.token)).send({ code: 'EVT-001' });
    expect(res.status).toBe(409);
  });

  test('admin can delete event', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const created = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const res = await request(app).delete(`/api/events/${created.body.id}`).set(auth(admin.token));
    expect(res.status).toBe(200);
    const list = await request(app).get('/api/events').set(auth(admin.token));
    expect(list.body).toHaveLength(0);
  });

  test('admin can add seats', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const created = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const res = await request(app).post(`/api/events/${created.body.id}/add-seats`).set(auth(admin.token)).send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(150);
  });

  test('rejects invalid add-seats', async () => {
    const admin = await register('admin@example.com', 'Admin');
    const created = await request(app).post('/api/events').set(auth(admin.token)).send(baseEvent);
    const res = await request(app).post(`/api/events/${created.body.id}/add-seats`).set(auth(admin.token)).send({ seats: 0 });
    expect(res.status).toBe(400);
  });
});
