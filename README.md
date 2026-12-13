# TicketBox — Event Ticket Booking System

[![CI](https://github.com/thekarannagpal/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/thekarannagpal/event-ticket-booking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A full-stack event ticket booking application built with **TDD** as part of the Event Ticket Booking System kata. It pairs a robust REST API with a responsive React single-page application for discovering events, booking tickets, and managing bookings.

> **Stack:** Node.js · TypeScript · Express · SQLite · JWT · React · Vite · Tailwind CSS

---

## Table of contents

- [Highlights](#highlights)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo flow](#demo-flow)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Testing](#testing)
- [TDD approach](#tdd-approach)
- [Project structure](#project-structure)
- [My AI Usage](#my-ai-usage)
- [License](#license)

---

## Highlights

- **Authentication** — Register/login with hashed passwords and JWT-based authorization.
- **Role-based access** — The first registered account is an admin; admin-only routes are protected by middleware.
- **Event discovery** — Browse upcoming events and search by name, venue, category, date range, or price range.
- **Booking** — Book a chosen number of tickets; seat availability is decremented atomically in a database transaction.
- **My bookings** — View your booking history and cancel eligible bookings; cancellation returns seats to inventory.
- **Admin console** — Create, edit, delete events, and add seats from the UI.
- **Responsive UI** — A polished, mobile-friendly dark interface built with Tailwind CSS.
- **Tested** — 24 API tests across auth, events, and bookings using Jest + Supertest.

---

## Screenshots

| Events dashboard | Booking confirmed |
| --- | --- |
| ![Events dashboard](screenshots/events.png) | ![Booking confirmed](screenshots/booking-success.png) |

| My bookings | Admin console |
| --- | --- |
| ![My bookings](screenshots/bookings.png) | ![Admin console](screenshots/admin.png) |

| Register | Login |
| --- | --- |
| ![Register](screenshots/register.png) | ![Login](screenshots/login.png) |

| Mobile responsive layout |
| --- |
| ![Mobile events](screenshots/mobile-events.png) |

---

## Architecture

```text
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  React SPA (Vite + Tailwind)│  HTTP  │  Express API (TypeScript)     │
│                             │ ─────► │                              │
│  Auth · Events · Bookings   │        │  Auth middleware · Routes    │
│  Admin console              │        │  Validation · Business rules │
└─────────────────────────────┘        └──────────────┬───────────────┘
                                                       │
                                                       ▼
                                        ┌──────────────────────────────┐
                                        │  SQLite (file-backed DB)     │
                                        │  users · events · bookings   │
                                        └──────────────────────────────┘
```

The backend owns validation and business rules. The frontend is intentionally thin: it calls the API, renders state, and disables actions that are invalid (for example, sold-out or already-started events).

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend runtime | Node.js, TypeScript |
| API framework | Express |
| Database | SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) |
| Authentication | JWT (`jsonwebtoken`) + `bcryptjs` |
| Validation | Explicit request validation in route handlers |
| Tests | Jest, ts-jest, Supertest |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| CI | GitHub Actions |

### Why SQLite?

SQLite is a real, file-backed relational database and keeps local setup simple. It satisfies the persistence requirement without requiring a database server. The database file is created automatically at `backend/data/app.db` (configurable with `DB_PATH`).

---

## Getting started

### Prerequisites

- **Node.js 24+** (tested with Node 26)
- npm 10+

### 1. Clone the repository

```bash
git clone https://github.com/thekarannagpal/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env   # optional; defaults work for local development
npm run dev
```

The API starts on **http://localhost:4000**. A SQLite database is created automatically at `backend/data/app.db`.

Production build:

```bash
npm run build
npm start
```

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app starts on **http://localhost:5173** and proxies `/api` requests to `http://localhost:4000` via Vite.

### 4. Run the tests

```bash
cd backend
npm test
```

With coverage:

```bash
npm run test:coverage
```

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `JWT_SECRET` | `dev-secret-change-me` | Secret used to sign JWTs. **Set a strong value in production.** |
| `DB_PATH` | `backend/data/app.db` | SQLite database file path |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Optional API base URL when the frontend is hosted separately |

---

## Demo flow

1. **Register** — The first registered user automatically becomes an **admin**.
2. **Create events** — Open **Admin** and add events with a unique event code, venue, category, date/time, price, and seat count.
3. **Browse and book** — Search/filter events on the home page, choose a ticket quantity, and book.
4. **Manage bookings** — Open **My Bookings** to view bookings and cancel ones that have not started.
5. **Test permissions** — Register a second account; it will be a regular user and cannot access admin-only endpoints.

> The first-user-admin behaviour is a deliberate convenience for local evaluation. In a production system, admin assignment would be managed separately.

---

## API reference

All event and booking routes require an `Authorization: Bearer <token>` header.

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register with `{ name, email, password }` |
| `POST` | `/api/auth/login` | Public | Log in with `{ email, password }` |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Authenticated | List upcoming events |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event (blocked if confirmed bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets with `{ tickets }` |
| `GET` | `/api/bookings/me` | Authenticated | List the current user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel own booking before the event starts |

### Example

```bash
# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Karan","email":"karan@example.com","password":"password123"}'

# Book two tickets
curl -X POST http://localhost:4000/api/events/1/book \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"tickets":2}'
```

### Event payload

```json
{
  "code": "EVT-1001",
  "name": "Midnight Rock Live",
  "venue": "Madison Square Garden",
  "category": "concert",
  "dateTime": "2026-12-20T20:00:00.000Z",
  "price": 79,
  "seatsAvailable": 120
}
```

---

## Business rules

- **Unique event code** — Creating or updating an event with an existing code returns `409`.
- **Ticket count** — Must be a whole number `>= 1` and must not exceed available seats. Invalid requests return `400` and do not change seats.
- **No past events** — Events whose date/time has passed cannot be booked.
- **Booking record** — Stores user, event, ticket count, total price at booking time, booking timestamp, and status (`confirmed` / `cancelled`).
- **Cancellation** — Only the booking owner can cancel, only before the event starts, and only once. Cancelled bookings return their seats.
- **Transactions** — Booking and cancellation update seats and booking records inside SQLite transactions.

---

## Testing

The backend is covered by **24 tests** across three suites:

| Suite | Coverage areas |
| --- | --- |
| `tests/auth.test.ts` | Registration, validation, duplicate email, login, invalid credentials |
| `tests/events.test.ts` | Admin event CRUD, unique codes, upcoming-only listing, search filters, add seats |
| `tests/bookings.test.ts` | Booking + seat decrement, invalid counts, overbooking, past events, my bookings, ownership, double cancellation, cancellation after start |

Final run:

```text
PASS tests/auth.test.ts
PASS tests/events.test.ts
PASS tests/bookings.test.ts

Test Suites: 3 passed, 3 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        ~6 s
```

The raw run is available in [`test-report.txt`](test-report.txt).

Tests use an isolated temporary SQLite database (`backend/tests/setup.ts`) so the development database is never touched.

---

## TDD approach

The backend was built in a red-green-refactor loop:

1. **Red** — Write failing API tests for the next behaviour.
2. **Green** — Implement the smallest amount of code required to pass.
3. **Refactor** — Clean up validation, wiring, and shared helpers while keeping tests green.

The commit history documents the progression from auth, through events, to booking and cancellation, followed by the frontend and documentation.

---

## Project structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── db/                 # SQLite connection + schema migrations
│   │   ├── routes/             # auth, events, bookings
│   │   ├── utils/              # JWT, password hashing, middleware
│   │   ├── app.ts              # Express app wiring
│   │   └── index.ts            # server entrypoint
│   ├── tests/                  # Jest + Supertest API tests
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api.ts              # typed API client
│   │   ├── App.tsx             # routes + UI
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
├── screenshots/                # application screenshots
├── prompts/                    # AI prompt/session records
├── .github/workflows/ci.yml    # CI: backend tests/build + frontend build
├── README.md
├── test-report.txt
└── LICENSE
```

---

## My AI Usage

### Which AI tools I used

- **OpenCode** coding agent, powered by the **Big Pickle** model (`opencode/big-pickle`).

### How I used them

- I used OpenCode to scaffold the project, generate the initial Express/React/TypeScript boilerplate, and draft Jest + Supertest tests for auth, events, and bookings.
- I used it to implement the API endpoints, database layer, JWT middleware, and the React + Tailwind UI, then iterated against failing tests and runtime errors.
- I asked it to help with the README, screenshots, CI workflow, and the prompt/session record in `prompts/`.
- I reviewed the generated output against the kata requirements, especially:
  - protected event endpoints,
  - unique event-code handling,
  - atomic seat updates,
  - cancellation ownership and timing rules,
  - and the exact booking record fields.

### Reflection on impact

AI significantly accelerated the boilerplate and test scaffolding, which made it practical to follow a red-green-refactor loop within the timebox. The most useful pattern was fast feedback: write a failing test, implement the smallest passing change, run the suite, then fix the concrete failure. AI was less reliable on environment-specific issues (encoding, module formats, shell escaping), so I verified those directly and corrected them. I treated generated code as a draft and relied on the test suite plus manual review of the business rules before considering a feature complete.

The complete prompt/session record is in [`prompts/opencode-conversation.md`](prompts/opencode-conversation.md).

---

## License

This project is licensed under the [MIT License](LICENSE).

---

Built with care by [Karan Nagpal](https://github.com/thekarannagpal).
