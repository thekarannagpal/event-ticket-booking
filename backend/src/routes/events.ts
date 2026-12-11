import { Router } from 'express';
import { getDb } from '../db';
import { authRequired, adminRequired } from '../utils/auth';

const router = Router();

function toEvent(row: any) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    price: row.price_cents / 100,
    seatsAvailable: row.seats_available,
  };
}

function validateEventPayload(body: any, partial = false) {
  const errors: string[] = [];
  const out: any = {};

  if (!partial || body.code !== undefined) {
    if (typeof body.code !== 'string' || !body.code.trim()) errors.push('Event code is required');
    else out.code = body.code.trim();
  }
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) errors.push('Name is required');
    else out.name = body.name.trim();
  }
  if (!partial || body.venue !== undefined) {
    if (typeof body.venue !== 'string' || !body.venue.trim()) errors.push('Venue is required');
    else out.venue = body.venue.trim();
  }
  if (!partial || body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) errors.push('Category is required');
    else out.category = body.category.trim();
  }
  if (!partial || body.dateTime !== undefined) {
    const d = new Date(body.dateTime);
    if (!body.dateTime || isNaN(d.getTime())) errors.push('A valid dateTime is required');
    else out.date_time = d.toISOString();
  }
  if (!partial || body.price !== undefined) {
    const p = Number(body.price);
    if (!Number.isFinite(p) || p < 0) errors.push('Price must be a non-negative number');
    else out.price_cents = Math.round(p * 100);
  }
  if (!partial || body.seatsAvailable !== undefined) {
    const s = body.seatsAvailable;
    if (!Number.isInteger(s) || s < 0) errors.push('Seats available must be a non-negative integer');
    else out.seats_available = s;
  }
  return { errors, out };
}

// List of upcoming events (protected)
router.get('/', authRequired, (_req, res) => {
  const db = getDb();
  const now = new Date().toISOString();
  const rows = db.prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC').all(now);
  res.json(rows.map(toEvent));
});

router.get('/search', authRequired, (req, res) => {
  const db = getDb();
  const { name, venue, category, from, to, minPrice, maxPrice } = req.query as Record<string, string | undefined>;
  const clauses: string[] = ['date_time > ?'];
  const params: any[] = [new Date().toISOString()];
  if (name) { clauses.push('LOWER(name) LIKE ?'); params.push('%' + name.toLowerCase() + '%'); }
  if (venue) { clauses.push('LOWER(venue) LIKE ?'); params.push('%' + venue.toLowerCase() + '%'); }
  if (category) { clauses.push('LOWER(category) LIKE ?'); params.push('%' + category.toLowerCase() + '%'); }
  if (from) { const d = new Date(from); if (!isNaN(d.getTime())) { clauses.push('date_time >= ?'); params.push(d.toISOString()); } }
  if (to) { const d = new Date(to); if (!isNaN(d.getTime())) { clauses.push('date_time <= ?'); params.push(d.toISOString()); } }
  if (minPrice !== undefined && minPrice !== '') { const n = Number(minPrice); if (Number.isFinite(n)) { clauses.push('price_cents >= ?'); params.push(Math.round(n * 100)); } }
  if (maxPrice !== undefined && maxPrice !== '') { const n = Number(maxPrice); if (Number.isFinite(n)) { clauses.push('price_cents <= ?'); params.push(Math.round(n * 100)); } }
  const sql = 'SELECT * FROM events WHERE ' + clauses.join(' AND ') + ' ORDER BY date_time ASC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(toEvent));
});

router.post('/', authRequired, adminRequired, (req, res) => {
  const { errors, out } = validateEventPayload(req.body);
  if (errors.length) return res.status(400).json({ error: errors[0], errors });
  const db = getDb();
  try {
    const info = db.prepare(
      'INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(out.code, out.name, out.venue, out.category, out.date_time, out.price_cents, out.seats_available);
    const row = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json(toEvent(row));
  } catch (e: any) {
    if (String(e.message).includes('UNIQUE') && String(e.message).includes('code')) {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    throw e;
  }
});

router.put('/:id', authRequired, adminRequired, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id) as any;
  if (!existing) return res.status(404).json({ error: 'Event not found' });
  const { errors, out } = validateEventPayload(req.body, true);
  if (errors.length) return res.status(400).json({ error: errors[0], errors });
  const merged = {
    code: out.code ?? existing.code,
    name: out.name ?? existing.name,
    venue: out.venue ?? existing.venue,
    category: out.category ?? existing.category,
    date_time: out.date_time ?? existing.date_time,
    price_cents: out.price_cents ?? existing.price_cents,
    seats_available: out.seats_available ?? existing.seats_available,
  };
  try {
    db.prepare('UPDATE events SET code=?, name=?, venue=?, category=?, date_time=?, price_cents=?, seats_available=? WHERE id=?')
      .run(merged.code, merged.name, merged.venue, merged.category, merged.date_time, merged.price_cents, merged.seats_available, req.params.id);
  } catch (e: any) {
    if (String(e.message).includes('UNIQUE') && String(e.message).includes('code')) {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    throw e;
  }
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json(toEvent(row));
});

router.delete('/:id', authRequired, adminRequired, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Event not found' });
  const booking = db.prepare("SELECT id FROM bookings WHERE event_id = ? AND status = 'confirmed' LIMIT 1").get(req.params.id);
  if (booking) return res.status(409).json({ error: 'Cannot delete an event with confirmed bookings' });
  db.prepare('DELETE FROM bookings WHERE event_id = ?').run(req.params.id);
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/:id/add-seats', authRequired, adminRequired, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id) as any;
  if (!existing) return res.status(404).json({ error: 'Event not found' });
  const seats = req.body?.seats;
  if (!Number.isInteger(seats) || seats < 1) {
    return res.status(400).json({ error: 'Seats must be a whole number of at least 1' });
  }
  db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, req.params.id);
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  res.json(toEvent(row));
});

export default router;
