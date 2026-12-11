import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { api, getStoredUser, setStoredUser, setToken } from './api';
import type { User, EventItem, Booking } from './api';

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
function isPast(iso: string) { return new Date(iso) <= new Date(); }
function money(n: number) { return '$' + n.toFixed(2); }

function Layout({ user, onLogout, children }: { user: User | null; onLogout: () => void; children: any }) {
  return (
    <div className="min-h-screen bg-[#0b1020] text-slate-100">
      <header className="border-b border-white/10 bg-[#0f1730]/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center font-bold text-[#0b1020]">T</div>
            <div>
              <div className="font-semibold text-lg leading-tight tracking-tight">TicketBox</div>
              <div className="text-xs text-slate-400">Event ticket booking</div>
            </div>
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link to="/" className="px-3 py-2 rounded-md hover:bg-white/5 text-slate-200">Events</Link>
            {user && <Link to="/bookings" className="px-3 py-2 rounded-md hover:bg-white/5 text-slate-200">My Bookings</Link>}
            {user?.role === 'admin' && <Link to="/admin" className="px-3 py-2 rounded-md hover:bg-white/5 text-amber-300">Admin</Link>}
            {!user ? (
              <>
                <Link to="/login" className="px-3 py-2 rounded-md hover:bg-white/5">Log in</Link>
                <Link to="/register" className="px-4 py-2 rounded-md bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300">Sign up</Link>
              </>
            ) : (
              <div className="flex items-center gap-3 ml-2">
                <span className="text-slate-400 hidden sm:inline">Hi, <span className="text-slate-200">{user.name}</span>{user.role === 'admin' && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">admin</span>}</span>
                <button onClick={onLogout} className="px-3 py-2 rounded-md border border-white/15 hover:bg-white/5">Log out</button>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      <footer className="border-t border-white/10 mt-10">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-slate-500 flex justify-between gap-4">
          <span>TicketBox &mdash; built with React, Express &amp; SQLite</span>
          <span>Book with confidence</span>
        </div>
      </footer>
    </div>
  );
}

function AuthPage({ mode, onAuth }: { mode: 'login' | 'register'; onAuth: (d: any) => void }) {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e: any) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const data = mode === 'login' ? await api.login({ email, password }) : await api.register({ name, email, password });
      onAuth(data); nav('/');
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };
  return (
    <div className="max-w-md mx-auto mt-8">
      <div className="bg-[#141c36] border border-white/10 rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-bold mb-1">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="text-slate-400 mb-6 text-sm">{mode === 'login' ? 'Log in to book tickets and manage your bookings.' : 'Sign up to start booking events. The first account becomes an admin.'}</p>
        {error && <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <label className="block">
              <span className="text-sm text-slate-300">Full name</span>
              <input value={name} onChange={e => setName(e.target.value)} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="Alex Morgan" />
            </label>
          )}
          <label className="block">
            <span className="text-sm text-slate-300">Email</span>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="you@example.com" />
          </label>
          <label className="block">
            <span className="text-sm text-slate-300">Password</span>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="At least 6 characters" />
          </label>
          <button disabled={loading} className="w-full py-2.5 rounded-lg bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300 disabled:opacity-60">{loading ? 'Please wait...' : (mode === 'login' ? 'Log in' : 'Create account')}</button>
        </form>
        <p className="mt-5 text-sm text-slate-400 text-center">
          {mode === 'login' ? <>New here? <Link to="/register" className="text-amber-300 hover:underline">Create an account</Link></> : <>Already have an account? <Link to="/login" className="text-amber-300 hover:underline">Log in</Link></>}
        </p>
      </div>
    </div>
  );
}

function EventsPage({ user }: { user: User | null }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState({ name: '', venue: '', category: '', minPrice: '', maxPrice: '', from: '', to: '' });
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [tickets, setTickets] = useState<Record<number, number>>({});
  const [msg, setMsg] = useState('');

  const load = async (search = false) => {
    if (!user) { setLoading(false); setEvents([]); return; }
    setLoading(true); setError('');
    try {
      const hasFilter = Object.values(q).some(Boolean);
      const data = search || hasFilter ? await api.searchEvents(q) : await api.listEvents();
      setEvents(data);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [user]);

  const onBook = async (ev: EventItem) => {
    const count = tickets[ev.id] || 1;
    setBookingId(ev.id); setMsg(''); setError('');
    try {
      await api.book(ev.id, count);
      setMsg('Booked ' + count + ' ticket(s) for "' + ev.name + '".');
      await load(Object.values(q).some(Boolean));
    } catch (e: any) { setError(e.message); }
    finally { setBookingId(null); }
  };

  const categories = useMemo(() => Array.from(new Set(events.map(e => e.category))), [events]);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-amber-300 text-sm font-medium mb-1">Discover what's on</p>
          <h1 className="text-3xl font-bold tracking-tight">Upcoming events</h1>
          <p className="text-slate-400 mt-1">Find your next experience and book tickets in seconds.</p>
        </div>
        {user && <div className="text-sm text-slate-400">{events.length} event{events.length !== 1 ? 's' : ''} found</div>}
      </div>

      {!user ? (
        <div className="bg-[#141c36] border border-white/10 rounded-2xl p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-400/15 text-amber-300 flex items-center justify-center mx-auto mb-4 text-2xl">&#127915;</div>
          <h2 className="text-xl font-semibold mb-2">Log in to browse and book events</h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">Create an account or log in to see upcoming events, search by what you love, and book your seats.</p>
          <div className="flex gap-3 justify-center">
            <Link to="/register" className="px-5 py-2.5 rounded-lg bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300">Get started</Link>
            <Link to="/login" className="px-5 py-2.5 rounded-lg border border-white/15 hover:bg-white/5">Log in</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-[#141c36] border border-white/10 rounded-2xl p-5 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input placeholder="Search by name" value={q.name} onChange={e => setQ({ ...q, name: e.target.value })} className="px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm" />
              <input placeholder="Venue" value={q.venue} onChange={e => setQ({ ...q, venue: e.target.value })} className="px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm" />
              <input placeholder="Category (e.g. concert)" value={q.category} onChange={e => setQ({ ...q, category: e.target.value })} className="px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm" />
              <div className="flex gap-2">
                <input placeholder="Min $" value={q.minPrice} onChange={e => setQ({ ...q, minPrice: e.target.value })} className="w-1/2 px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm" />
                <input placeholder="Max $" value={q.maxPrice} onChange={e => setQ({ ...q, maxPrice: e.target.value })} className="w-1/2 px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm" />
              </div>
              <label className="block text-xs text-slate-400">From<input type="date" value={q.from} onChange={e => setQ({ ...q, from: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm text-slate-200" /></label>
              <label className="block text-xs text-slate-400">To<input type="date" value={q.to} onChange={e => setQ({ ...q, to: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-sm text-slate-200" /></label>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-2 items-end">
                <button onClick={() => load(true)} className="px-5 py-2.5 rounded-lg bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300 text-sm">Search</button>
                <button onClick={() => { setQ({ name: '', venue: '', category: '', minPrice: '', maxPrice: '', from: '', to: '' }); setTimeout(() => load(false), 0); }} className="px-5 py-2.5 rounded-lg border border-white/15 hover:bg-white/5 text-sm">Clear</button>
              </div>
            </div>
            {categories.length > 0 && <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400"><span className="text-slate-500">Categories:</span>{categories.map(c => <button key={c} onClick={() => { const nq = { ...q, category: c }; setQ(nq); api.searchEvents(nq).then(setEvents).catch((e:any)=>setError(e.message)); }} className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300">{c}</button>)}</div>}
          </div>

          {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
          {error && <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

          {loading ? <div className="text-slate-400 py-16 text-center">Loading events...</div> : events.length === 0 ? (
            <div className="bg-[#141c36] border border-white/10 rounded-2xl p-10 text-center text-slate-400">
              <p className="text-lg text-slate-200 mb-1">No upcoming events found</p>
              <p className="text-sm">Try adjusting your search, or ask an admin to add events.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {events.map(ev => {
                const soldOut = ev.seatsAvailable <= 0;
                const started = isPast(ev.dateTime);
                const disabled = soldOut || started;
                return (
                  <div key={ev.id} className="bg-[#141c36] border border-white/10 rounded-2xl p-5 flex flex-col hover:border-amber-400/30 transition-colors">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-amber-400/10 text-amber-300 capitalize">{ev.category}</span>
                      <span className="text-xs text-slate-500 font-mono">{ev.code}</span>
                    </div>
                    <h3 className="text-lg font-semibold leading-snug mb-1">{ev.name}</h3>
                    <p className="text-slate-400 text-sm mb-4">{ev.venue}</p>
                    <div className="space-y-2 text-sm text-slate-300 mb-5">
                      <div className="flex justify-between"><span className="text-slate-500">Date & time</span><span>{formatDate(ev.dateTime)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Price</span><span className="text-amber-300 font-semibold">{money(ev.price)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Seats available</span><span className={soldOut ? 'text-rose-300' : 'text-emerald-300'}>{ev.seatsAvailable}</span></div>
                    </div>
                    <div className="mt-auto pt-4 border-t border-white/10 flex items-center gap-2">
                      <input type="number" min={1} max={Math.max(1, ev.seatsAvailable)} value={tickets[ev.id] || 1}
                        onChange={e => setTickets({ ...tickets, [ev.id]: Math.max(1, parseInt(e.target.value || '1', 10)) })}
                        disabled={disabled} className="w-20 px-2 py-2 rounded-lg bg-[#0b1020] border border-white/10 text-sm disabled:opacity-40" />
                      <button onClick={() => onBook(ev)} disabled={disabled || bookingId === ev.id}
                        className="flex-1 py-2 rounded-lg font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed bg-amber-400 text-[#0b1020] hover:bg-amber-300">
                        {started ? 'Event started' : soldOut ? 'Sold out' : bookingId === ev.id ? 'Booking...' : 'Book tickets'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}


function BookingsPage({ user }: { user: User | null }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try { setBookings(await api.myBookings()); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (user) load(); }, [user]);

  const cancel = async (id: number) => {
    setError(''); setMsg('');
    try { await api.cancelBooking(id); setMsg('Booking cancelled. Seats have been returned.'); await load(); }
    catch (e: any) { setError(e.message); }
  };

  if (!user) return <Navigate to="/login" />;
  return (
    <div>
      <div className="mb-6">
        <p className="text-amber-300 text-sm font-medium mb-1">Your tickets</p>
        <h1 className="text-3xl font-bold tracking-tight">My bookings</h1>
        <p className="text-slate-400 mt-1">View your bookings and cancel ones that haven't started yet.</p>
      </div>
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {error && <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
      {loading ? <div className="text-slate-400 py-16 text-center">Loading bookings...</div> : bookings.length === 0 ? (
        <div className="bg-[#141c36] border border-white/10 rounded-2xl p-10 text-center text-slate-400">
          <p className="text-lg text-slate-200 mb-1">No bookings yet</p>
          <p className="text-sm mb-4">When you book tickets, they'll show up here.</p>
          <Link to="/" className="inline-block px-5 py-2.5 rounded-lg bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300">Browse events</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(b => {
            const started = isPast(b.event.dateTime);
            const canCancel = b.status === 'confirmed' && !started;
            return (
              <div key={b.id} className="bg-[#141c36] border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-slate-400 font-mono">{b.event.code}</span>
                    <span className={'text-xs px-2 py-0.5 rounded-full ' + (b.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-slate-500/10 text-slate-400')}>
                      {b.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{b.event.name}</h3>
                  <p className="text-slate-400 text-sm">{b.event.venue} &middot; {formatDate(b.event.dateTime)}</p>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300">
                    <span><span className="text-slate-500">Tickets:</span> {b.tickets}</span>
                    <span><span className="text-slate-500">Total:</span> <span className="text-amber-300 font-medium">{money(b.totalPrice)}</span></span>
                    <span><span className="text-slate-500">Booked:</span> {formatDate(b.bookedAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {b.status === 'confirmed' && started && <span className="text-xs text-slate-500">Event has started</span>}
                  {canCancel && (
                    <button onClick={() => cancel(b.id)} className="px-4 py-2 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/10 text-sm font-medium">
                      Cancel booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AdminPage({ user }: { user: User | null }) {
  const empty = { code: '', name: '', venue: '', category: '', dateTime: '', price: '', seatsAvailable: '' };
  const [form, setForm] = useState<any>(empty);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [seatInputs, setSeatInputs] = useState<Record<number, number>>({});

  const load = async () => {
    try { setEvents(await api.listEvents()); } catch (e: any) { setError(e.message); }
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  if (!user) return <Navigate to="/login" />;
  if (user.role !== 'admin') return <div className="text-slate-400">Admin access required.</div>;

  const submit = async (e: any) => {
    e.preventDefault(); setError(''); setMsg('');
    const payload = {
      code: form.code, name: form.name, venue: form.venue, category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      price: Number(form.price), seatsAvailable: Number(form.seatsAvailable),
    };
    try {
      if (editingId) { await api.updateEvent(editingId, payload); setMsg('Event updated.'); }
      else { await api.createEvent(payload); setMsg('Event created.'); }
      setForm(empty); setEditingId(null); await load();
    } catch (e: any) { setError(e.message); }
  };

  const edit = (ev: EventItem) => {
    setEditingId(ev.id);
    const local = new Date(ev.dateTime);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dt = local.getFullYear() + '-' + pad(local.getMonth()+1) + '-' + pad(local.getDate()) + 'T' + pad(local.getHours()) + ':' + pad(local.getMinutes());
    setForm({ code: ev.code, name: ev.name, venue: ev.venue, category: ev.category, dateTime: dt, price: String(ev.price), seatsAvailable: String(ev.seatsAvailable) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const del = async (id: number) => {
    if (!confirm('Delete this event?')) return;
    setError(''); setMsg('');
    try { await api.deleteEvent(id); setMsg('Event deleted.'); await load(); }
    catch (e: any) { setError(e.message); }
  };

  const addSeats = async (id: number) => {
    const n = seatInputs[id] || 0;
    setError(''); setMsg('');
    try { await api.addSeats(id, n); setMsg('Seats added.'); setSeatInputs({ ...seatInputs, [id]: 0 }); await load(); }
    catch (e: any) { setError(e.message); }
  };

  return (
    <div>
      <div className="mb-6">
        <p className="text-amber-300 text-sm font-medium mb-1">Admin</p>
        <h1 className="text-3xl font-bold tracking-tight">Manage events</h1>
        <p className="text-slate-400 mt-1">Create, update, and manage events and seating.</p>
      </div>
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {error && <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

      <div className="bg-[#141c36] border border-white/10 rounded-2xl p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">{editingId ? 'Edit event' : 'Add new event'}</h2>
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-sm text-slate-300">Event code<input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="EVT-001" /></label>
          <label className="block text-sm text-slate-300">Name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="Rock Concert" /></label>
          <label className="block text-sm text-slate-300">Venue<input value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="Madison Square Garden" /></label>
          <label className="block text-sm text-slate-300">Category<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="concert / conference / sports / theatre" /></label>
          <label className="block text-sm text-slate-300">Date & time<input type="datetime-local" value={form.dateTime} onChange={e => setForm({ ...form, dateTime: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none text-slate-200" /></label>
          <label className="block text-sm text-slate-300">Ticket price ($)<input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="50.00" /></label>
          <label className="block text-sm text-slate-300">Seats available<input type="number" min="0" step="1" value={form.seatsAvailable} onChange={e => setForm({ ...form, seatsAvailable: e.target.value })} required className="mt-1 w-full px-3 py-2.5 rounded-lg bg-[#0b1020] border border-white/10 focus:border-amber-400 outline-none" placeholder="100" /></label>
          <div className="flex items-end gap-2">
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-amber-400 text-[#0b1020] font-semibold hover:bg-amber-300">{editingId ? 'Save changes' : 'Create event'}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(empty); }} className="px-5 py-2.5 rounded-lg border border-white/15 hover:bg-white/5">Cancel</button>}
          </div>
        </form>
      </div>

      <h2 className="text-lg font-semibold mb-4">All upcoming events</h2>
      <div className="space-y-3">
        {events.length === 0 ? <div className="text-slate-400 text-sm">No upcoming events.</div> : events.map(ev => (
          <div key={ev.id} className="bg-[#141c36] border border-white/10 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs text-slate-500">{ev.code}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-300 capitalize">{ev.category}</span>
              </div>
              <div className="font-semibold">{ev.name} <span className="text-slate-400 font-normal">- {ev.venue}</span></div>
              <div className="text-sm text-slate-400 mt-1">{formatDate(ev.dateTime)} &middot; {money(ev.price)} &middot; <span className={ev.seatsAvailable > 0 ? 'text-emerald-300' : 'text-rose-300'}>{ev.seatsAvailable} seats</span></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" min={1} placeholder="Add seats" value={seatInputs[ev.id] || ''} onChange={e => setSeatInputs({ ...seatInputs, [ev.id]: parseInt(e.target.value || '0', 10) })} className="w-28 px-2 py-2 rounded-lg bg-[#0b1020] border border-white/10 text-sm" />
              <button onClick={() => addSeats(ev.id)} className="px-3 py-2 rounded-lg border border-white/15 hover:bg-white/5 text-sm">Add seats</button>
              <button onClick={() => edit(ev)} className="px-3 py-2 rounded-lg border border-white/15 hover:bg-white/5 text-sm">Edit</button>
              <button onClick={() => del(ev.id)} className="px-3 py-2 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/10 text-sm">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const login = (data: { token: string; user: User }) => { setToken(data.token); setStoredUser(data.user); setUser(data.user); };
  const logout = () => { setToken(null); setStoredUser(null); setUser(null); };

  return (
    <BrowserRouter>
      <Layout user={user} onLogout={logout}>
        <Routes>
          <Route path="/" element={<EventsPage user={user} />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage mode="login" onAuth={login} />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <AuthPage mode="register" onAuth={login} />} />
          <Route path="/bookings" element={<BookingsPage user={user} />} />
          <Route path="/admin" element={<AdminPage user={user} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
