# AI Usage Log / Prompt History

This file is the prompt/export record for this assessment.

## Session 1 (2026-12-12)

### User request
- Build the "Event Ticket Booking System" TDD kata as specified (full-stack: backend API + React frontend, tests, TDD commit history, AI co-authorship, README, prompts folder).

### Assistant actions (summary of work performed)
1. Inspected workspace and toolchain (Node v26.13.1, npm 11.20.0, Python 3.12.10, git 2.56.0).
2. Created new project folder event-ticket-booking with backend/, frontend/, prompts/ and initialized git repo.
3. Backend (Node.js + TypeScript + Express + SQLite via node:sqlite) built with TDD:
   - RED: wrote failing auth tests (register/login/validation/duplicate email).
   - GREEN: implemented DB layer (node:sqlite), auth utils (bcrypt+jwt), auth routes, app wiring. Fixed issues (BOM from PowerShell Out-File, jest config ESM/CJS mismatch, missing express install, SQL migration string fix). Auth tests passed.
   - RED: wrote failing events tests (create/list/search/update/delete/add-seats, admin-only, duplicate code).
   - GREEN: implemented events routes with validation, unique-code conflict handling, search filters, add-seats. Fixed template-string escaping issue in route file and test file. Events tests passed.
   - RED: wrote failing booking tests (book, seat decrement, invalid counts, past event, my bookings, cancel, ownership, double-cancel, cancel-after-start).
   - GREEN: implemented booking routes with transactional seat decrement/booking creation and cancel-with-seat-return. Fixed SQL template literal issue. All backend tests passed (3 suites, 24 tests).
   - Adjusted GET /events and /events/search to require auth to match "Events (Protected)" spec; updated tests accordingly. All tests still passing.
4. Frontend (React + TypeScript + Vite + Tailwind CSS v4):
   - Scaffolded with create-vite (react-ts).
   - Added react-router-dom and tailwindcss.
   - Implemented API client, auth context-like state in App, pages: Login/Register, Events (search/filter/book), My Bookings (cancel), Admin (create/update/delete/add seats).
   - Built successfully with npm run build.
5. Added README, .gitignore, and this prompt log. Prepared git commits with AI co-author trailer.

### Notes
- AI tool used: OpenCode (Big Pickle model) as the coding agent.
- No credentials were used. Local file paths in this log reflect the local Windows workspace.
