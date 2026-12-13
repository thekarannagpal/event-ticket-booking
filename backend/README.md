# TicketBox — Backend API

Express + TypeScript REST API for the Event Ticket Booking System, backed by SQLite.

## Scripts

```bash
npm install
npm run dev            # ts-node-dev on http://localhost:4000
npm run build          # compile to dist/
npm start              # run the compiled server
npm test               # Jest + Supertest (isolated temp database)
npm run test:coverage  # tests with coverage report
```

## Configuration

Copy `.env.example` to `.env` and adjust as needed:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `JWT_SECRET` | `dev-secret-change-me` | Secret used to sign JWTs |
| `DB_PATH` | `backend/data/app.db` | SQLite database file |

The first account registered through `POST /api/auth/register` becomes an admin.

See the [root README](../README.md) for the full API reference, business rules, and test report.
