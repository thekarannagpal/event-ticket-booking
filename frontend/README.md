# TicketBox — Frontend

React + TypeScript + Vite single-page app for the Event Ticket Booking System.

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173 (proxies /api to http://localhost:4000)
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build
npm run lint     # oxlint
```

## Configuration

Copy `.env.example` to `.env` if you want to point the app at a remote API:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL; unset uses the Vite dev proxy |

See the [root README](../README.md) for full setup, API reference, and screenshots.
