import request from 'supertest';
import { createApp } from '../src/app';
import { resetDb } from '../src/db';

describe('Auth', () => {
  const app = createApp();

  beforeEach(() => {
    resetDb();
  });

  test('registers a new user and returns token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.password).toBeUndefined();
  });

  test('rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });
    const res = await request(app).post('/api/auth/register').send({ name: 'A2', email: 'alice@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/email/i);
  });

  test('logs in with correct credentials', async () => {
    await request(app).post('/api/auth/register').send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects invalid login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nope@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });
});
