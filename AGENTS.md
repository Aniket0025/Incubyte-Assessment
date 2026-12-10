# AGENTS.md — Engineering & Workflow Contract

This file defines the mandatory engineering rules, architecture boundaries, TDD workflow, security/config standards, UI direction, and Git conventions for the **Event Ticket Booking System** (Incubyte Assessment).

---

## 1. Core Mandate & Assessment Compliance
- **Stack**: MERN (`MongoDB` + `Express.js` + `React` + `Node.js`) with **Tailwind CSS** and **Vite**.
- **Repository Layout**:
  - `server/` — RESTful Backend API
  - `client/` — React + Tailwind Single Page Application (SPA)
  - `prompts/` — Unedited AI chat history exports (mandatory deliverable)
  - `docs/screenshots/` — Final UI screenshots for `README.md`
  - `README.md` — Setup guide, test report, screenshots, and mandatory **My AI Usage** section
- **Fresh Work Only**: All code, tests, docs, and commits must be authored fresh for this project.

---

## 2. Environment Variables & Secrets (`.env` Policy)
- **NEVER hardcode** secrets, database URIs, JWT secrets, ports, CORS origins, or API base URLs in source files.
- **Backend (`server/.env`)**:
  - Must be loaded via `dotenv` inside `server/src/config/env.js`.
  - Required keys: `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`.
  - Fail fast on startup (outside test mocks) if `MONGO_URI` or `JWT_SECRET` is missing.
- **Frontend (`client/.env`)**:
  - Required key: `VITE_API_URL`.
  - Read via `import.meta.env.VITE_API_URL` only inside `client/src/api/axiosClient.js`.
- **Templates**: Keep `server/.env.example` and `client/.env.example` updated whenever a new variable is added.
- **Git**: `.env` files are gitignored and must **never** be committed.

---

## 3. Architecture & Clean Code (SOLID)

### Backend (`server/src/`)
Follow strict separation of concerns:
1. **`routes/`** — Define endpoints and attach auth/role/validation middlewares only. No business logic.
2. **`validators/`** — Validate request body, params, and query inputs before hitting controllers.
3. **`controllers/`** — Parse HTTP request (`req.body`, `req.params`, `req.query`, `req.user`), invoke service, return consistent JSON responses. No DB queries or business logic.
4. **`services/`** — Own **all business rules** (unique `eventCode`, ticket count >= 1 and <= `seatsAvailable`, no booking past events, price calculation at booking time, ownership & before-start check on cancellation, preventing double cancellation).
5. **`repositories/`** — Encapsulate Mongoose database operations (atomic seat decrement/increment, queries) so services remain decoupled and easily unit-testable.
6. **`models/`** — Mongoose schemas with indexes (`eventCode` unique index, `email` unique index) and clean field definitions.
7. **`middlewares/`** — `auth.middleware.js` (JWT verify), `role.middleware.js` (Admin guard), `validate.middleware.js`, `error.middleware.js`.
8. **`utils/`** — `AppError`, `asyncHandler`, `token.util`.

### Frontend (`client/src/`)
- **`api/`** — Centralized Axios instance with JWT request interceptor + API wrappers (`authApi`, `eventApi`, `bookingApi`).
- **`context/`** — `AuthContext` managing token persistence, decoded/fetched user profile, and role (`user` | `admin`).
- **`components/`** — Small, single-responsibility UI components organized by domain (`common`, `auth`, `events`, `bookings`, `admin`).
- **`pages/`** — Route-level views composing components and hooks.
- **`utils/`** — Pure helpers (currency formatting, date formatting, `isSoldOut`, `isEventStarted`, `canCancelBooking`).

### Code Quality Rules
- Keep functions small, cohesive, and single-purpose with shallow nesting and early returns.
- Extract shared logic instead of duplicating code across services or components.
- Handle errors explicitly with meaningful HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`, `500`) and clear, user-readable error messages.
- Add concise JSDoc/docstrings for services, repositories, middlewares, and non-obvious business invariants.

---

## 4. Test-Driven Development (TDD) Workflow
Every backend feature and business rule **must** follow **Red → Green → Refactor**:
1. **RED**: Write failing unit/integration tests for the requirement or edge case first. Run `npm test` and observe the expected failure. Commit the failing test or test+red state clearly if following granular commits, or write test → verify failure → implement.
2. **GREEN**: Write the minimal clean implementation to make the test pass. Run `npm test` and confirm all tests pass.
3. **REFACTOR**: Clean up duplication, improve naming/structure while keeping all tests green.
- **No in-memory DB for production**: Production/dev runtime must connect to a real MongoDB instance via `MONGO_URI`. Tests may use `mongodb-memory-server` (or isolated test DB URI) in `server/tests/setup/testDb.js`.
- **Concurrency/Integrity Check**: Seat booking and cancellation updates must guard against overbooking (e.g., atomic conditional update `seatsAvailable >= tickets` in MongoDB).

---

## 5. UI & Visual Design System (Non-Generic "Editorial Box Office")
Do **not** generate generic AI SaaS aesthetics (no purple/indigo-pink gradients, no glowing dark neon cards, no generic blue Tailwind defaults).
Use a warm, tactile **Editorial Box Office / Cultural Venue** palette:
- **Background Canvas**: Warm Alabaster `#FAF7F2`
- **Secondary Surface / Filters**: Soft Stone `#F2EDE4`
- **Elevated Card Surface**: Crisp Ivory `#FFFFFF` with `1px` border `#E5DDD0`
- **Primary Text (Ink)**: Deep Espresso `#181615`
- **Muted Text**: Warm Umber `#5C554E`
- **Primary Action Accent**: Terracotta Vermilion `#C84B31` (hover `#A83B24`)
- **Confirmation / Availability Accent**: Deep Forest Pine `#1E4D3B`
- **Low-Seat / Warning Accent**: Burnished Amber `#B87314`
- **Sold Out / Cancelled Accent**: Muted Crimson `#9E2A2B` / Slate `#6E6A65`
- **Typography**:
  - Display Headings: Editorial Serif (`Fraunces` or `Instrument Serif`)
  - UI & Body: Clean Humanist Sans (`Plus Jakarta Sans`)
  - Metadata (`eventCode`, price, seats, timestamps): Monospace (`JetBrains Mono`) with `tabular-nums`
- **UX Details**:
  - Ticket-stub visual hierarchy (subtle dashed perforation dividers between event info and booking/price footer).
  - Clear disabled states on "Book" when sold out (`seatsAvailable === 0`) or event already started (`dateTime <= now`).
  - Fully responsive (mobile, tablet, desktop) with accessible contrast and clear feedback toasts/inline errors.

---

## 6. Git & Commit History Rules
- Initialize Git fresh at `/media/Aniket/Incubyte`.
- Commit frequently after each logical step (especially **Red → Green → Refactor** cycles) so the Git log narrates the engineering journey.
- Use Conventional Commits (`chore:`, `test:`, `feat:`, `refactor:`, `fix:`, `docs:`).
- **Mandatory AI Co-Authorship Trailer** (whenever AI assisted in the commit):
  Include **two blank lines** before the trailer at the end of the commit message:
  ```text
  feat: implement event booking service with seat validation

  Added atomic seat decrement and past-event validation in booking service.


  Co-authored-by: Antigravity <AI@users.noreply.github.com>
  ```
- Never commit `.env`, `node_modules/`, `coverage/`, `dist/`, or `*.bundle`.
