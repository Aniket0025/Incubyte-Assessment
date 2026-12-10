# TASKS.md — Phase-Wise Execution & TDD Roadmap

This roadmap breaks the **Event Ticket Booking System** into structured phases. Every backend feature follows **TDD (Red → Green → Refactor)** with clean commits and AI co-authorship trailers.

---

## Git Commit & Co-Author Standard
For every commit where AI assisted:
```bash
git commit -m "<type>: <concise summary>

<short explanation of what was done>


Co-authored-by: Antigravity <AI@users.noreply.github.com>"
```
> Keep `.env` untracked. All secrets/URLs belong strictly in `server/.env` and `client/.env`.

---

## Phase 0: Repository, Environment & Tooling Setup
**Goal**: Initialize Git, install dependencies, configure `.env` templates, and set up test runners before writing feature code.

- [ ] **0.1 Initialize Git repository** at `/media/Aniket/Incubyte`
  - Run `git init`, verify `.gitignore` excludes `node_modules/`, `.env`, `coverage/`, `dist/`, `*.bundle`.
  - Initial commit of project structure, `AGENTS.md`, `PRD.md`, `TASKS.md`, `README.md`, `.env.example` files.
- [ ] **0.2 Backend dependency & test setup (`server/`)**
  - Install runtime deps: `express`, `mongoose`, `dotenv`, `cors`, `bcryptjs`, `jsonwebtoken`, `helmet`.
  - Install dev deps: `jest`, `supertest`, `mongodb-memory-server`, `nodemon`.
  - Configure `server/package.json` scripts (`start`, `dev`, `test`, `test:coverage`).
  - Create `server/.env` from `server/.env.example` with local `MONGO_URI` and `JWT_SECRET`.
- [ ] **0.3 Frontend dependency & Tailwind setup (`client/`)**
  - Install runtime deps: `react-router-dom`, `axios`, `lucide-react`.
  - Install Tailwind CSS (`tailwindcss`, `@tailwindcss/vite`) and configure fonts (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`) + custom theme palette in `client/src/index.css`.
  - Install frontend test deps: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`.
  - Create `client/.env` from `client/.env.example`.
- **Commit checkpoint**: `chore: configure backend, frontend, and test tooling`

---

## Phase 1: Backend Foundation (`server/src/`)
**Goal**: Build config, database connection, error utilities, and Express app skeleton (separated from `server.js` for Supertest).

- [ ] **1.1 Config & Utilities**
  - `server/src/config/env.js` — Load & validate `.env` keys (`PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`).
  - `server/src/config/db.js` — Mongoose connection helper.
  - `server/src/utils/AppError.js` — Custom error class (`statusCode`, `message`, `isOperational`).
  - `server/src/utils/asyncHandler.js` — Async wrapper to forward errors to Express error middleware.
  - `server/src/utils/token.util.js` — Sign & verify JWT using env config.
- [ ] **1.2 Express App & Error Middleware**
  - `server/src/middlewares/error.middleware.js` — Handle `AppError`, Mongoose validation/duplicate-key (`11000`), and `CastError` cleanly.
  - `server/src/app.js` — Configure JSON parsing, CORS (`CLIENT_URL`), helmet, `/api/health`, `/api` routes, and global error middleware.
  - `server/src/server.js` — Connect DB and listen on `PORT`.
  - `server/tests/setup/testDb.js` — `mongodb-memory-server` lifecycle helpers (`connect`, `clear`, `close`).
- **Commit checkpoint**: `feat(server): add env config, db connection, app skeleton, and error handling`

---

## Phase 2: Authentication Module — TDD (`POST /api/auth/register`, `POST /api/auth/login`)
**Goal**: Implement user registration, password hashing, JWT login, and auth/role middlewares via strict Red-Green-Refactor.

- [ ] **2.1 User Model & Repository**
  - `server/src/models/User.js` (`name`, `email` unique, `password`, `role`: `'user' | 'admin'`).
  - `server/src/repositories/user.repository.js`.
- [ ] **2.2 Auth Service (TDD)**
  - **RED**: Write `server/tests/unit/auth.service.test.js` covering:
    - Register hashes password & creates user.
    - Duplicate email rejected (`409`).
    - Login succeeds with valid credentials & returns JWT + user payload.
    - Login fails with wrong password or unknown email (`401`).
  - **GREEN**: Implement `server/src/services/auth.service.js`.
  - **REFACTOR**: Clean helper extraction & JSDoc.
- [ ] **2.3 Auth Middlewares & Routes (TDD)**
  - **RED**: Write `server/tests/integration/auth.routes.test.js` covering `/api/auth/register`, `/api/auth/login`, validation errors, and protected-route JWT/Admin checks.
  - **GREEN**: Implement `auth.validator.js`, `validate.middleware.js`, `auth.middleware.js`, `role.middleware.js`, `auth.controller.js`, `auth.routes.js`.
  - **REFACTOR**: Verify clean separation & error messages.
- **Commit checkpoints**:
  - `test(auth): add failing unit and integration tests for registration and login`
  - `feat(auth): implement user registration, JWT login, and role middlewares`

---

## Phase 3: Events Module — TDD (`/api/events`)
**Goal**: Implement Admin event CRUD, unique `eventCode` enforcement, upcoming events listing, and multi-criteria search.

- [ ] **3.1 Event Model & Repository**
  - `server/src/models/Event.js` (`eventCode` unique, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`, `createdBy`).
  - `server/src/repositories/event.repository.js` (CRUD + dynamic search query builder).
- [ ] **3.2 Event Service (TDD)**
  - **RED**: Write `server/tests/unit/event.service.test.js` covering:
    - Create event succeeds with valid payload.
    - Reject duplicate `eventCode` on create (`409`).
    - List upcoming events excludes past events (`dateTime <= now`).
    - Search filters by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`.
    - Update event updates fields and rejects duplicate `eventCode` belonging to another event (`409`).
    - Delete event removes existing event or throws `404`.
  - **GREEN**: Implement `server/src/services/event.service.js`.
  - **REFACTOR**: Extract query-filter builder cleanly.
- [ ] **3.3 Event Validators, Controller & Routes (TDD)**
  - **RED**: Write `server/tests/integration/event.routes.test.js` covering Admin-only enforcement (`403` for normal users, `401` unauthenticated), `POST /api/events`, `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id`, `DELETE /api/events/:id`.
  - **GREEN**: Implement `event.validator.js`, `event.controller.js`, `event.routes.js`.
  - **REFACTOR**: Ensure consistent response shape and clean code.
- **Commit checkpoints**:
  - `test(events): add failing tests for event CRUD, unique code, and search`
  - `feat(events): implement event service, repository, validators, and routes`

---

## Phase 4: Bookings & Seat Management Module — TDD (`/api/events/:id/book`, `/add-seats`, `/api/bookings`)
**Goal**: Implement ticket booking, atomic seat updates, admin add-seats, user booking history, and cancellation rules.

- [ ] **4.1 Booking Model & Repository**
  - `server/src/models/Booking.js` (`user`, `event`, `tickets`, `totalPrice`, `bookedAt`, `status`: `'confirmed' | 'cancelled'`).
  - `server/src/repositories/booking.repository.js` + atomic seat helpers in `event.repository.js` (`decrementSeatsIfAvailable`, `incrementSeats`).
- [ ] **4.2 Booking Service (TDD)**
  - **RED**: Write `server/tests/unit/booking.service.test.js` covering every rule:
    - Reject `tickets < 1`, `0`, negative, or non-integer (`1.5`) without changing seats.
    - Reject booking when `tickets > seatsAvailable` without changing seats.
    - Reject booking past events (`dateTime <= now`).
    - Successful booking stores `totalPrice = ticketPrice * tickets`, `status = 'confirmed'`, `bookedAt`, and decrements `seatsAvailable`.
    - Admin `addSeats` rejects invalid counts (`<= 0` or decimal) and increments `seatsAvailable`.
    - `getMyBookings` returns only the logged-in user's bookings.
    - `cancelBooking`:
      - Rejects if another user attempts to cancel (`403`).
      - Rejects if event has already started (`400`).
      - Rejects if booking is already cancelled (`400`/`409`).
      - Marks `status = 'cancelled'` and restores `tickets` to `seatsAvailable`.
  - **GREEN**: Implement `server/src/services/booking.service.js`.
  - **REFACTOR**: Keep validation helpers crisp and single-purpose.
- [ ] **4.3 Booking Validators, Controller & Routes (TDD)**
  - **RED**: Write `server/tests/integration/booking.routes.test.js` covering all 4 booking endpoints and role/ownership guards.
  - **GREEN**: Implement `booking.validator.js`, `booking.controller.js`, `booking.routes.js`, and wire `server/src/routes/index.js`.
  - **REFACTOR**: Run full `npm test` + coverage report.
- **Commit checkpoints**:
  - `test(bookings): add failing unit and integration tests for booking and cancellation rules`
  - `feat(bookings): implement atomic booking, add-seats, and cancellation flows`

---

## Phase 5: Frontend Foundation & Editorial Design System (`client/`)
**Goal**: Establish theme tokens, typography, routing, Axios client, `AuthContext`, and reusable layout components.

- [ ] **5.1 Design Tokens & Global Styles**
  - Configure `Fraunces`, `Plus Jakarta Sans`, and `JetBrains Mono` in `client/index.html` and Tailwind theme variables in `client/src/index.css` (`#FAF7F2` canvas, `#F2EDE4` surface, `#181615` ink, `#C84B31` terracotta CTA, `#1E4D3B` pine, `#B87314` amber).
- [ ] **5.2 API & Auth State Layer**
  - `client/src/api/axiosClient.js` (uses `import.meta.env.VITE_API_URL`, attaches Bearer token).
  - `client/src/api/authApi.js`, `eventApi.js`, `bookingApi.js`.
  - `client/src/context/AuthContext.jsx` + `client/src/hooks/useAuth.js`.
- [ ] **5.3 Common Components & Route Guards**
  - `Navbar.jsx`, `Footer.jsx`, `Button.jsx`, `Modal.jsx`, `StatusBadge.jsx`, `Toast.jsx`, `ProtectedRoute.jsx`, `AdminRoute.jsx`.
  - `client/src/utils/formatters.js` (currency, date/time, `isEventStarted`, `isSoldOut`, `canCancelBooking`).
- **Commit checkpoint**: `feat(client): set up editorial design system, API layer, auth context, and routing`

---

## Phase 6: Frontend User Flows (`client/`)
**Goal**: Build Login, Register, Upcoming Events Dashboard, Search & Filter, Ticket Booking Modal, and My Bookings page.

- [ ] **6.1 Auth Pages**
  - `LoginForm.jsx` / `LoginPage.jsx` and `RegisterForm.jsx` / `RegisterPage.jsx` with client validation and error banners.
- [ ] **6.2 Events Dashboard & Search/Filter**
  - `EventSearchFilter.jsx` (name/venue search, category tabs/select, date range, min/max price, clear filters).
  - `EventCard.jsx` (ticket-stub aesthetic, `eventCode` mono pill, seats badge, disabled **Book** button when sold out or started).
  - `EventList.jsx` & `HomePage.jsx` (loading skeletons, empty state, live filtered results).
- [ ] **6.3 Ticket Booking & My Bookings**
  - `BookTicketModal.jsx` (quantity stepper bounded by `1..seatsAvailable`, live total calculation, instant seat update on success).
  - `BookingCard.jsx`, `BookingList.jsx`, `MyBookingsPage.jsx` (status badge, **Cancel** button on eligible confirmed future bookings with confirmation dialog).
- **Commit checkpoints**:
  - `feat(client): implement login and registration pages`
  - `feat(client): build upcoming events dashboard, search/filter, and booking modal`
  - `feat(client): add my bookings page with cancellation support`

---

## Phase 7: Frontend Admin Console & Frontend Tests (`client/`)
**Goal**: Build Admin event management UI and verify core frontend flows with tests.

- [ ] **7.1 Admin UI**
  - `AdminEventTable.jsx` — Clear tabular management view for all events with seat counters and quick actions.
  - `EventFormModal.jsx` — Reusable create/edit form (`eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable` on create).
  - `AddSeatsModal.jsx` — Add additional seats to an event.
  - `AdminDashboardPage.jsx` — Complete admin workspace with summary metrics & delete confirmation.
- [ ] **7.2 Frontend Tests & Linting**
  - Write Vitest + React Testing Library tests in `client/src/tests/` (login form, event card disabled state when sold out/past, booking modal calculation, my bookings cancel visibility).
  - Run `npm run lint` and `npm run build` in `client/`.
- **Commit checkpoints**:
  - `feat(client): build admin dashboard for event CRUD and seat replenishment`
  - `test(client): add frontend component tests for booking and admin flows`

---

## Phase 8: Verification, Screenshots, AI Logs & Final Deliverables
**Goal**: End-to-end verification against every PDF requirement and prepare submission artifacts.

- [ ] **8.1 Seed / Smoke Verification**
  - Verify against a real local MongoDB database (backend + frontend running together).
  - Capture clean screenshots of Dashboard, Search/Filter, Booking Modal, My Bookings, and Admin Console into `docs/screenshots/`.
- [ ] **8.2 Test Report**
  - Run `cd server && npm run test:coverage` and `cd client && npm test`.
  - Save/embed the exact test report summary in root `README.md`.
- [ ] **8.3 Documentation & AI History**
  - Complete root `README.md` (project overview, setup instructions for `server` & `client`, screenshots, test report, and mandatory **My AI Usage** section).
  - Export unedited AI conversation logs into `prompts/`.
- [ ] **8.4 Final Git Review & Optional Bundle**
  - Verify `git log` reflects Red-Green-Refactor + `Co-authored-by` trailers and zero `.env` / `node_modules` leaks.
  - If submitting via bundle: run `git bundle create <your-full-name>.bundle --all` and `git bundle verify <your-full-name>.bundle`.
- **Commit checkpoint**: `docs: finalize README, test report, screenshots, and AI prompt logs`
