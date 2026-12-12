# Marquee Box Office — Event Ticket Booking System (MERN)

Full-stack **Event Ticket Booking System** built using the **MERN** stack (MongoDB, Express.js, React, Node.js) with **Tailwind CSS** and **Vite**, developed with **Test-Driven Development (TDD)** and **SOLID** architectural principles.

## Documentation

| Guide | Purpose |
| --- | --- |
| [docs/README.md](docs/README.md) | Documentation hub and role-based index |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System topology, 8-layer SOLID backend, React SPA/PWA architecture, MongoDB schemas & security invariants |
| [docs/API_REFERENCE.md](docs/API_REFERENCE.md) | Complete REST API endpoints, auth/role guards, and error contracts |
| [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) | Full 20-screenshot visual tour across Patron and Admin Studio flows |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production deployment guide (Render, Vercel, Atlas, Cloudinary, GitHub Actions) |
| [PRD.md](PRD.md) / [TASKS.md](TASKS.md) | Product Requirements Document & phase-wise roadmap |
| [AGENTS.md](AGENTS.md) | Engineering, TDD, environment variable, UI, and Git rules |

---

## Features & Business Rules

### Patron & Authentication Flows
- JWT-based user registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing.
- Role-based access control separating standard patrons (`user`) and administrators (`admin`).

### Events Management & Discovery
- **Upcoming Events Dashboard**: Lists upcoming events (`dateTime > now`) sorted chronologically.
- **Multi-Criteria Search (`GET /api/events/search`)**: Filter by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
- **Unique Event Code Enforcement**: Rejects creating or updating an event with a duplicate `eventCode` (`409 Conflict`).
- **Admin Studio (`/admin`)**: Create, update, and delete events, plus replenish seats (`POST /api/events/:id/add-seats`).

### Ticket Bookings, Cancellations & Saved Lists
- **Whole-Number Seat Validation**: Rejects fractional, zero, negative, or over-capacity ticket requests (`400` / `409`) without mutating `seatsAvailable`.
- **Past-Event Guard**: Rejects bookings for events whose `dateTime` has already passed.
- **Atomic Seat Inventory**: Uses conditional MongoDB updates (`seatsAvailable >= tickets`) to prevent overbooking.
- **Booking Ledger Snapshot**: Records `user`, `event`, `tickets`, `totalPrice` (`ticketPrice` at booking time × `tickets`), `bookedAt`, and `status` (`confirmed` | `cancelled`).
- **Pre-Event Owner Cancellation**: Only the booking owner can cancel, only before the event begins; marks booking `cancelled`, restores seats to `seatsAvailable`, and prevents double cancellation.
- **Wishlist & Favorites (`/saved`)**: Patrons can bookmark upcoming events to a Wishlist, heart events as Favorites, filter the main schedule by saved lists, and manage both tabs from a dedicated **Wishlist & Favorites** page (automatically cleaned up if an Admin deletes an event).
- **Event Reviews & Ratings**: Patrons can rate events (`1–5` stars), write headlines/comments (one review per user per event), edit or delete their own reviews, view 5-star rating breakdowns, and see live `averageRating` & `reviewCount` totals on event cards (with Admin moderation support).
- **Waitlist & Seat Notifications (`/waitlist`)**: When an upcoming event sells out (`seatsAvailable === 0`), patrons can join a FIFO waitlist (`Join Waitlist`), track queue position, leave at any time, receive automatic in-app seat alerts when an Admin adds seats or another patron cancels a booking, and book immediately from their alert or waitlist queue (Admin Studio also includes live queue inspection).
- **Interactive Seat Selection**: Patrons can inspect a live row-and-seat floor map (`GET /api/events/:id/seats`) inside the booking modal, select specific seat numbers (`A1`, `B3`, etc.) or use quick-quantity mode, see conflict-free atomic seat reservation, view booked seat labels in **My Bookings**, and release those exact seat labels on cancellation.
- **QR Code Digital Tickets & Admin Verification**: Every confirmed booking generates one unique digital pass per ticket (`ticketCode`, HMAC-SHA256 signed `qrToken`, and PNG QR code Data URL). Patrons can view, copy, download, or print passes from **My Bookings**; Admins can validate and check in passes via **Gate QR Ticket Verifier** (`POST /api/tickets/verify`), preventing ticket reuse or entry with cancelled passes.
- **Admin Analytics & Operations Studio (`/admin`)**: Tabbed executive workspace featuring live KPIs (Net Revenue, Refunded Total, Seat Occupancy %, Cancellation Rate, Gate Check-ins & Waitlist Demand), **Capacity & Waitlist Alerts** with one-click seat replenishment, **Payment Method Mix** segmented chart, **Revenue by Category** bars, **14-Day Booking Activity** chart, **CSV Report Export**, Top Performing Shows, Recent Patron Transactions, searchable/filterable Event & Seat Inventory CRUD, Waitlist Queue viewer, and Gate QR Verifier.
- **Simulated Booking Payments & Automatic Refunds**: Two-step checkout supporting Card, UPI, NetBanking, and Wallet payment simulation (`POST /api/payments/simulate`) with bank-decline testing (`402`), server-side price verification, transaction receipts (`PAY-...`), automatic refund on booking cancellation, and a **Payment Ledger** tab in **My Bookings**.

---

## Project Structure

```text
.
├── AGENTS.md                   # Engineering, TDD, .env, UI, and Git rules
├── PRD.md                      # Product Requirements Document
├── TASKS.md                    # Phase-wise execution roadmap
├── client/                     # React + Vite + Tailwind CSS SPA
│   ├── .env.example
│   └── src/
│       ├── api/                # Axios client (VITE_API_URL + JWT interceptor)
│       ├── components/         # admin/, auth/, bookings/, common/, events/
│       ├── context/            # AuthContext, PreferencesContext, WaitlistContext
│       ├── hooks/              # useAuth, usePreferences, useWaitlist
│       ├── pages/              # HomePage, SavedEventsPage, WaitlistPage, LoginPage, RegisterPage, MyBookingsPage, AdminDashboardPage
│       ├── tests/              # Vitest + React Testing Library component tests
│       └── utils/              # Formatters & event/booking state guards
├── server/                     # Node.js + Express + MongoDB REST API
│   ├── .env.example
│   ├── src/
│   │   ├── config/             # Centralized dotenv validation & Mongoose connection
│   │   ├── controllers/        # Thin HTTP request/response handlers
│   │   ├── middlewares/        # JWT auth, Admin role guard, validation, error handler
│   │   ├── models/             # Mongoose schemas (User, Event, Booking, Review, WaitlistEntry, Notification, Ticket, Payment)
│   │   ├── repositories/       # Data access & atomic MongoDB operations
│   │   ├── routes/             # /api/auth, /api/events, /api/bookings, /api/preferences, /api/reviews, /api/waitlist, /api/notifications, /api/tickets, /api/admin, /api/payments
│   │   ├── scripts/            # Env-driven seed script (`npm run seed`)
│   │   ├── services/           # Pure business rules
│   │   ├── utils/              # AppError, asyncHandler, token.util
│   │   └── validators/         # Payload validation
│   └── tests/
│       ├── setup/              # Jest globalSetup/globalTeardown + testDb isolation
│       ├── unit/               # AuthService, EventService, BookingService, PreferenceService, ReviewService, WaitlistService, SeatSelection, TicketService, AnalyticsService, PaymentService tests
│       └── integration/        # Supertest API endpoint integration tests
├── docs/                       # Architecture, API Reference, Documentation Hub & Screenshot Gallery
│   ├── README.md
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── SCREENSHOTS.md
│   └── screenshots/            # 20 UI screenshots (Patron & Admin Studio workflows)
└── prompts/                    # Unedited AI chat history exports (mandatory deliverable)
```

---

## API Reference

| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/auth/register` | `POST` | Public | Register a new patron account |
| `/api/auth/login` | `POST` | Public | Authenticate user and receive JWT |
| `/api/events` | `GET` | Authenticated | List upcoming events (`?includePast=true` for Admin) |
| `/api/events/search` | `GET` | Authenticated | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `/api/events` | `POST` | Admin | Create a new event |
| `/api/events/:id` | `PUT` | Admin | Update event details |
| `/api/events/:id` | `DELETE` | Admin | Delete an event |
| `/api/events/:id/book` | `POST` | Authenticated | Book `{ "tickets": N }` or explicit `{ "seatNumbers": ["A1", "A2"] }` |
| `/api/events/:id/seats` | `GET` | Authenticated | Retrieve event seat map (`available` / `booked` per seat) |
| `/api/events/:id/add-seats` | `POST` | Admin | Add `{ "seats": N }` seats |
| `/api/bookings/me` | `GET` | Authenticated | Get logged-in user's bookings |
| `/api/bookings/:id/cancel` | `POST` | Owner | Cancel booking and restore seats |
| `/api/preferences` | `GET` | Authenticated | Get logged-in user's populated `wishlist` and `favorites` |
| `/api/preferences/:type/:eventId` | `POST` | Authenticated | Idempotently add event to `wishlist` or `favorites` |
| `/api/preferences/:type/:eventId` | `DELETE` | Authenticated | Remove event from `wishlist` or `favorites` |
| `/api/events/:id/reviews` | `GET` | Authenticated | List event reviews + rating summary & star breakdown |
| `/api/events/:id/reviews` | `POST` | Authenticated | Submit a `1–5` star review (max 1 per user per event) |
| `/api/reviews/:reviewId` | `PUT` | Author | Update your own review |
| `/api/reviews/:reviewId` | `DELETE` | Author / Admin | Delete a review and recalculate event rating |
| `/api/events/:id/waitlist` | `POST` | Authenticated | Join FIFO waitlist when upcoming event is sold out |
| `/api/events/:id/waitlist` | `DELETE` | Authenticated | Leave event waitlist |
| `/api/events/:id/waitlist` | `GET` | Admin | Inspect event waitlist queue |
| `/api/waitlist/me` | `GET` | Authenticated | View logged-in user's waitlist entries and queue positions |
| `/api/notifications` | `GET` | Authenticated | List seat-availability alerts and unread count |
| `/api/notifications/:id/read` | `PATCH` | Owner | Mark a notification as read |
| `/api/notifications/read-all` | `PATCH` | Authenticated | Mark all notifications as read |
| `/api/bookings/:id/tickets` | `GET` | Owner / Admin | Fetch issued QR digital tickets for a booking |
| `/api/tickets/verify` | `POST` | Admin | Verify QR token or ticket code and mark pass checked in |
| `/api/admin/analytics` | `GET` | Admin | Aggregate revenue, occupancy, cancellation rate, trends, and check-ins |
| `/api/payments/simulate` | `POST` | Authenticated | Simulate Card/UPI/NetBanking/Wallet payment (`Approve` or `Decline`) |
| `/api/payments/me` | `GET` | Authenticated | List logged-in patron's payments and refunds |

---

## Setup & Run Locally

### Prerequisites
- Node.js `v18+` (verified on `v24.18.0`)
- Running MongoDB instance (`mongodb://localhost:27017` or MongoDB Atlas)

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit server/.env and configure MONGO_URI, JWT_SECRET, and SEED_ADMIN_* values
npm install
npm run seed   # Optional: seeds admin user + 5 sample events using server/.env values
npm run dev    # Starts API on http://localhost:5001
```

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5001/api in client/.env
npm install
npm run dev    # Starts Vite SPA on http://localhost:5173
```

---

## Deployment & CI/CD (Render + Vercel + GitHub Actions)

- **Backend (Render)**: [`render.yaml`](./render.yaml) configures the `server/` Node service, `/api/health` check, and environment variables.
- **Frontend (Vercel)**: [`client/vercel.json`](./client/vercel.json) configures Vite build settings, SPA fallback rewrites, asset caching, and security/camera headers.
- **CI/CD Workflows**:
  - [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) — Runs backend Jest tests + syntax checks and frontend `oxlint`, Vitest suite, and production `vite build` on every push/PR to `main`.
  - [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) — Triggers automated Render & Vercel production deployments after verification passes on `main`.
- See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for exact environment variable lists and GitHub Secrets setup.

---

## Test Report

### Backend Suite (`cd server && npm run test:coverage`)
- **Test Suites**: **21 passed, 21 total**
- **Tests**: **126 passed, 126 total**
  - Unit suites: `auth.service.test.js`, `event.service.test.js`, `booking.service.test.js`, `preference.service.test.js`, `review.service.test.js`, `waitlist.service.test.js`, `seatSelection.service.test.js`, `ticket.service.test.js`, `analytics.service.test.js`, `payment.service.test.js`
  - Integration suites: `health.test.js`, `auth.routes.test.js`, `event.routes.test.js`, `booking.routes.test.js`, `preference.routes.test.js`, `review.routes.test.js`, `waitlist.routes.test.js`, `seatSelection.routes.test.js`, `ticket.routes.test.js`, `analytics.routes.test.js`, `payment.routes.test.js`
- **Coverage Summary**:
  - Statements: **90.92%**
  - Branches: **72.76%**
  - Functions: **96.47%**
  - Lines: **91.76%** (`models`: **100%**, `routes`: **100%**, `controllers`: **98.78%**, `utils`: **96.55%**)

### Frontend Suite (`cd client && npm test`)
- **Test Files**: **16 passed, 16 total** (`EventCard.test.jsx`, `BookTicketModal.test.jsx`, `BookingCard.test.jsx`, `SavedEventsPage.test.jsx`, `EventReviewsModal.test.jsx`, `WaitlistPage.test.jsx`, `SeatMapSelector.test.jsx`, `DigitalTicketsModal.test.jsx`, `TicketVerifierPanel.test.jsx`, `AdminAnalyticsSection.test.jsx`, `PaymentCheckoutStep.test.jsx`, `calendar.test.js`, `EventCalendar.test.jsx`, `Navbar.test.jsx`, `ShareEventModal.test.jsx`, `ThemeContext.test.jsx`)
- **Tests**: **38 passed, 38 total**
- **Production Build (`npm run build`)**: Passed cleanly (`dist/` generated)

---

## Screenshots

Explore the highlights below directly from the repository root, or view all **20 annotated screens** in the [Full Visual Gallery](docs/SCREENSHOTS.md) (all originals are stored in [`docs/screenshots/`](docs/screenshots/)).

### Patron Experience

| Landing & Demo Entry (`/`) | Sign-In & Quick Demo Cards (`/login`) |
| --- | --- |
| ![Landing Page](<docs/screenshots/Screenshot From 2026-12-12 10-45-58.png>) | ![Sign In Page](<docs/screenshots/Screenshot From 2026-12-12 10-51-06.png>) |

| Upcoming Events & Promo Offers | Season Calendar & Playbill (`/calendar`) |
| --- | --- |
| ![Upcoming Events Dashboard](<docs/screenshots/Screenshot From 2026-12-12 10-46-18.png>) | ![Season Calendar](<docs/screenshots/Screenshot From 2026-12-12 10-47-21.png>) |

| Interactive Seat Map Selection | Simulated Checkout & Coupons |
| --- | --- |
| ![Seat Selection Modal](<docs/screenshots/Screenshot From 2026-12-12 10-46-41.png>) | ![Simulated Checkout](<docs/screenshots/Screenshot From 2026-12-12 10-46-53.png>) |

| My Bookings & Payment Ledger (`/bookings`) | Fullscreen Gate Scan QR Pass |
| --- | --- |
| ![My Bookings](<docs/screenshots/Screenshot From 2026-12-12 10-47-50.png>) | ![Fullscreen QR Pass](<docs/screenshots/Screenshot From 2026-12-12 10-47-59.png>) |

### Admin Studio (`/admin`)

| Analytics & Telemetry Overview | Events & Inventory Management |
| --- | --- |
| ![Admin Analytics](<docs/screenshots/Screenshot From 2026-12-12 10-48-29.png>) | ![Admin Inventory](<docs/screenshots/Screenshot From 2026-12-12 10-48-49.png>) |

| Live Camera Gate QR Verifier & Seat Map | Promo Coupons & Discounts Studio |
| --- | --- |
| ![Admin QR Verifier](<docs/screenshots/Screenshot From 2026-12-12 10-50-21.png>) | ![Admin Promo Coupons](<docs/screenshots/Screenshot From 2026-12-12 10-50-39.png>) |

> See all 20 screens (including Wishlist & Favorites, Waitlist & Seat Alerts, Digital Passes modal, Revenue Charts, Show Readiness, and Duplicate-Scan Denial Audit Log) in **[docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)**.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind coding assistant)** inside the local workspace.

### How AI Was Used
1. **Requirements & Architecture Planning**: Analyzed `Event Ticket Booking System Incubyte Assessment.pdf` and authored `AGENTS.md`, `PRD.md`, and `TASKS.md` to define the layered backend (`routes` → `validators` → `controllers` → `services` → `repositories` → `models`), `.env` security boundaries, and a custom **Editorial Box Office** visual palette (`#FAF7F2`, `#181615`, `#C84B31`, `#1E4D3B`).
2. **TDD Red-Green-Refactor Implementation**: Generated failing unit and Supertest integration tests first for Authentication, Events, and Bookings (`test(...)` commits), verified the expected RED failures, implemented minimal SOLID services/repositories/controllers to turn tests GREEN, and refactored Mongoose queries to remove deprecation warnings.
3. **Frontend Implementation & Component Tests**: Built the React + Tailwind SPA (`AuthContext`, Axios `.env` client, ticket-stub event cards, multi-criteria search/filters, booking modal, cancellation ledger, and Admin Studio) alongside Vitest + React Testing Library component tests.
4. **Debugging Environment Issues**: Diagnosed and fixed the Jest VM realm cross-context BSON error with Mongoose 9 on Node 24 by configuring `--experimental-vm-modules` and Jest `globalSetup`/`globalTeardown` for fast isolated `mongodb-memory-server` execution.

### Reflection on AI Impact
- Using AI structured through an explicit `AGENTS.md` + `PRD.md` + `TASKS.md` workflow accelerated boilerplate setup while preserving strict TDD discipline—every backend business rule was verified by a failing test before implementation.
- Reviewing AI-generated code and test output caught real integration issues early (such as a relative import path bug in `BookingCard.jsx` caught immediately by Vitest, and Mongoose 9 deprecation warnings caught by Jest output).
