import { Router } from 'express';
import { getDb } from '../db';
import { authRequired } from '../utils/auth';

const router = Router();

function toBooking(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_cents / 100,
    bookedAt: row.booked_at,
    status: row.status,
    event: row.event_name ? {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      dateTime: row.event_date_time,
      price: row.event_price_cents / 100,
    } : undefined,
  };
}

router.post('/events/:id/book', authRequired, (req, res) => {
  const tickets = req.body?.tickets;
  if (!Number.isInteger(tickets) || tickets < 1) {
    return res.status(400).json({ error: 'Number of tickets must be a whole number of at least 1' });
  }
  const db = getDb();
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id) as any;
  if (!event) return res.status(404).json({ error: 'Event not found' });
  const now = new Date();
  const eventTime = new Date(event.date_time);
  if (eventTime <= now) {
    return res.status(400).json({ error: 'Cannot book a past event or an event that has already started' });
  }
  if (tickets > event.seats_available) {
    return res.status(400).json({ error: 'Only ' + event.seats_available + ' seat(s) available; cannot book ' + tickets });
  }
  const bookTx = db.prepare("INSERT INTO bookings (user_id, event_id, tickets, total_cents, booked_at, status) VALUES (?, ?, ?, ?, ?, 'confirmed')");
  const decTx = db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?');
  db.exec('BEGIN IMMEDIATE');
  try {
    const updated = decTx.run(tickets, event.id, tickets);
    if (Number(updated.changes) !== 1) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: 'Only ' + event.seats_available + ' seat(s) available; cannot book ' + tickets });
    }
    const totalCents = event.price_cents * tickets;
    const info = bookTx.run(req.user!.id, event.id, tickets, totalCents, now.toISOString());
    db.exec('COMMIT');
    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json(toBooking(row));
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
});

router.get('/bookings/me', authRequired, (req, res) => {
  const db = getDb();
  const rows = db.prepare(
    'SELECT b.*, e.code as event_code, e.name as event_name, e.venue as event_venue, ' +
    'e.category as event_category, e.date_time as event_date_time, e.price_cents as event_price_cents ' +
    'FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.user_id = ? ORDER BY b.booked_at DESC'
  ).all(req.user!.id);
  res.json(rows.map(toBooking));
});

router.post('/bookings/:id/cancel', authRequired, (req, res) => {
  const db = getDb();
  const booking = db.prepare('SELECT b.*, e.date_time as event_date_time FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?').get(req.params.id) as any;
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.user_id !== req.user!.id) return res.status(403).json({ error: 'You can only cancel your own booking' });
  if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking is already cancelled' });
  if (new Date(booking.event_date_time) <= new Date()) {
    return res.status(400).json({ error: 'Cannot cancel a booking after the event has started' });
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'").run(booking.id);
    db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(booking.tickets, booking.event_id);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
  res.json(toBooking(row));
});

export default router;
