# Product Requirements Document (PRD)
# Event Ticket Booking System (MERN Stack)

## 1. Product Overview
The **Event Ticket Booking System** is a full-stack web application enabling users to discover upcoming events, search and filter by multiple criteria, book tickets safely within seat limits, and manage or cancel their bookings. Administrators have privileged controls to create, update, delete events, and replenish seat capacity.

The system is built as a **TDD Kata** using the **MERN** stack (MongoDB, Express.js, React, Node.js) with **Tailwind CSS**, emphasizing strict business-rule enforcement, clean SOLID architecture, high test coverage, and transparent Git + AI usage history.

---

## 2. User Roles & Personas
1. **Standard User (`user`)**
   - Registers and logs in using JWT authentication.
   - Browses upcoming events and searches/filters events.
   - Books 1 or more tickets for upcoming events with available seats.
   - Views personal booking history ("My Bookings") and cancels eligible bookings before the event starts.
2. **Administrator (`admin`)**
   - Has all Standard User capabilities plus event inventory management:
     - Create new events with a unique `eventCode`.
     - Edit existing event details (preventing duplicate `eventCode`).
     - Delete events.
     - Add seats to an existing event.

---

## 3. Functional Requirements

### 3.1 Authentication & Authorization
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/auth/register` | `POST` | Public | Register a new user (`name`, `email`, `password`, optional role handling via controlled seed/admin rule). Returns user info + JWT or confirmation. |
| `/api/auth/login` | `POST` | Public | Authenticate user with `email` and `password`, returning JWT token + user profile (`id`, `name`, `email`, `role`). |

- Passwords must be hashed securely (e.g., `bcryptjs`).
- JWT tokens are signed using `JWT_SECRET` and expiry `JWT_EXPIRES_IN` from `.env`.
- Protected routes reject missing/invalid/expired tokens with `401 Unauthorized`.
- Admin-only routes reject non-admin users with `403 Forbidden`.

---

### 3.2 Events Management & Discovery (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/events` | `POST` | Admin | Create a new event. |
| `/api/events` | `GET` | Authenticated | List all upcoming events (`dateTime > now`), sorted chronologically. |
| `/api/events/search` | `GET` | Authenticated | Search/filter events by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`. |
| `/api/events/:id` | `PUT` | Admin | Update an event's details. |
| `/api/events/:id` | `DELETE` | Admin | Delete an event. |

#### Event Data Model (`Event`)
- `_id`: Unique MongoDB ObjectId
- `eventCode`: String, required, unique, trimmed (e.g., `CON-2026-01`)
- `name`: String, required
- `venue`: String, required
- `category`: String, required (`concert`, `conference`, `sports`, `theatre`, or extensible list)
- `dateTime`: Date, required (ISO 8601 date + time)
- `ticketPrice`: Number, required, `>= 0`
- `seatsAvailable`: Number, required, integer `>= 0`
- `createdBy`: ObjectId ref `User`
- `timestamps`: `createdAt`, `updatedAt`

---

### 3.3 Ticket Bookings & Seat Management (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/events/:id/book` | `POST` | Authenticated | Book tickets (`{ "tickets": 2 }` or `{ "seatNumbers": ["A1", "A2"] }`). Atomically reduces `seatsAvailable`. |
| `/api/events/:id/seats` | `GET` | Authenticated | Retrieve event seat map (`available` / `booked` per seat label). |
| `/api/events/:id/add-seats` | `POST` | Admin | Add seats (`{ "seats": 50 }`). Increases `seatsAvailable`. |
| `/api/bookings/me` | `GET` | Authenticated | View logged-in user's bookings (populated with event summary). |
| `/api/bookings/:id/cancel` | `POST` | Owner only | Cancel booking, restore seats to `seatsAvailable`. |

#### Booking Data Model (`Booking`)
- `_id`: Unique MongoDB ObjectId
- `user`: ObjectId ref `User`, required
- `event`: ObjectId ref `Event`, required
- `tickets`: Number, required, integer `>= 1`
- `totalPrice`: Number, required (`ticketPrice` at booking time × `tickets`)
- `bookedAt`: Date, required, defaults to booking timestamp
- `status`: Enum `['confirmed', 'cancelled']`, defaults to `'confirmed'`
- `cancelledAt`: Date, optional

---

### 3.4 Wishlist & Favorites (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/preferences` | `GET` | Authenticated | Retrieve logged-in user's populated `wishlist` and `favorites` arrays. |
| `/api/preferences/:type/:eventId` | `POST` | Authenticated | Idempotently add an event to `wishlist` or `favorites`. |
| `/api/preferences/:type/:eventId` | `DELETE` | Authenticated | Remove an event from `wishlist` or `favorites`. |

---

### 3.5 Event Reviews & Ratings (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/events/:id/reviews` | `GET` | Authenticated | Retrieve reviews, average rating, and 5-star breakdown for an event. |
| `/api/events/:id/reviews` | `POST` | Authenticated | Submit a review (`1–5` rating, optional `title`, `comment`; max 1 per user per event). |
| `/api/reviews/:reviewId` | `PUT` | Author | Edit an existing review authored by the user. |
| `/api/reviews/:reviewId` | `DELETE` | Author / Admin | Delete a review and recalculate event rating aggregates. |

---

### 3.6 Waitlist Management & Notifications (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/events/:id/waitlist` | `POST` | Authenticated | Join FIFO waitlist (`{ ticketsRequested }`) when sold out. |
| `/api/events/:id/waitlist` | `DELETE` | Authenticated | Leave waitlist for an event. |
| `/api/events/:id/waitlist` | `GET` | Admin | View FIFO waitlist queue for an event. |
| `/api/waitlist/me` | `GET` | Authenticated | List logged-in user's active waitlist entries with queue position. |
| `/api/notifications` | `GET` | Authenticated | Retrieve seat-availability notifications and unread count. |
| `/api/notifications/:id/read` | `PATCH` | Owner | Mark notification as read. |
| `/api/notifications/read-all` | `PATCH` | Authenticated | Mark all notifications as read. |

---

### 3.7 QR Code Digital Tickets & Verification (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/bookings/:id/tickets` | `GET` | Owner / Admin | Retrieve issued per-ticket QR digital passes for a booking. |
| `/api/tickets/verify` | `POST` | Admin | Validate scanned `qrToken` or `ticketCode` and mark pass `checked_in`. |

---

### 3.8 Admin Analytics (Protected — Admin Only)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/admin/analytics` | `GET` | Admin | Aggregate revenue, seat occupancy, cancellation rate, category breakdown, top events, daily trends, waitlist demand, and gate check-ins. |

---

### 3.9 Simulated Payments & Refunds (Protected)
| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/payments/simulate` | `POST` | Authenticated | Simulate Card, UPI, NetBanking, or Wallet checkout (`Approve` or `Decline`). |
| `/api/payments/me` | `GET` | Authenticated | View logged-in patron's payment and automatic refund ledger. |

---

### 3.10 Mandatory Business Rules
1. **Unique Event Code**:
   - No two events may share `eventCode` (case-normalized or exact trimmed uniqueness enforced in service + DB unique index).
   - Creating or updating an event with an existing `eventCode` must fail with `409 Conflict` and a clear error message.
2. **Ticket Count Validation**:
   - `tickets` must be a whole integer `>= 1` and `<= seatsAvailable`.
   - Fractional values (`1.5`), `0`, negative numbers, non-numeric inputs, or counts exceeding `seatsAvailable` must be rejected (`400` / `409`) with a clear error, leaving `seatsAvailable` unchanged.
3. **No Past Events Booking**:
   - Events whose `dateTime <= current time` cannot be booked (`400 Bad Request`).
4. **Booking Record Snapshot**:
   - Every booking persists `user`, `event`, `tickets`, `totalPrice` (`event.ticketPrice * tickets` captured at booking time so later price edits don't alter past invoices), `bookedAt`, and `status: 'confirmed'`.
5. **Cancellation Integrity**:
   - Only the user who created the booking can cancel it (`403 Forbidden` for other users).
   - Cannot cancel once the event has already started (`event.dateTime <= now` -> `400 Bad Request`).
   - Cannot cancel an already-cancelled booking (`400` / `409`).
   - Cancelling sets `status = 'cancelled'` and restores `tickets` back to `event.seatsAvailable`.
6. **Add Seats Validation (Admin)**:
   - `seats` must be a whole integer `>= 1`.

---

## 4. Frontend Requirements (React + Tailwind SPA)

### 4.1 Pages & Core Flows
1. **Login & Registration (`/login`, `/register`)**
   - Clean validation, clear API error banners, role-aware redirect to dashboard after auth.
2. **Upcoming Events Dashboard (`/`)**
   - Displays all upcoming events in responsive grid cards.
   - Multi-criteria Search & Filter bar: keyword (`name` / `venue`), `category`, date range (`startDate`–`endDate`), price range (`minPrice`–`maxPrice`), plus quick reset.
   - Each event card shows: `eventCode` badge, `category` tag, `name`, `venue`, formatted `dateTime`, `ticketPrice`, `seatsAvailable` indicator, and **"Book"** button.
   - **"Book" button disabled** with clear label (`Sold Out` or `Event Started`) when `seatsAvailable === 0` or `dateTime <= now`.
   - Clicking **Book** opens a two-step Ticket Booking Modal: Step 1 offers **Pick Seats on Map** and **Quick Quantity** selection; Step 2 runs the **Simulated Box Office Payment** (`Card`, `UPI`, `NetBanking`, `Wallet` with Approve/Decline simulation) before confirming the booking.
3. **My Bookings (`/bookings`)**
   - Lists logged-in user's bookings (event name, code, venue, event date, booked date, ticket count, total price, `Confirmed` / `Cancelled` badge).
   - **"Cancel" button** shown/enabled only when `status === 'confirmed'` and event has not started yet, with confirmation prompt.
   - **"Digital Tickets" button** opens `DigitalTicketsModal` showing each individual seat/pass QR code, ticket code, and download/print controls.
   - **Payment Ledger tab** lists all simulated payments, declines, and automatic refunds with `PAY-...` transaction IDs.
4. **Wishlist & Favorites (`/saved`)**
   - Heart (`favorites`) and Bookmark (`wishlist`) toggles on every `EventCard` + quick filters on Dashboard.
   - Dedicated **Wishlist & Favorites** page (`/saved`) with tabs, live counts, direct booking modal, and empty states.
5. **Event Reviews & Ratings Modal (`EventReviewsModal`)**
   - Accessible from every `EventCard` (rating summary pill) and `BookingCard` ("Rate & Review").
   - Displays 5-star rating breakdown, interactive 1–5 star selector, edit/delete for review authors, and Admin moderation delete.
6. **Waitlist & Seat Alerts (`/waitlist` & Navbar Bell)**
   - Sold-out cards offer **Join Waitlist** (`JoinWaitlistModal`) and **Leave Waitlist** actions with queue position badges.
   - Navbar notification bell displays unread seat-availability alerts triggered automatically on Admin `add-seats` or patron booking cancellations.
7. **Admin Console (`/admin`)**
   - Protected by `AdminRoute`.
   - Tabbed Executive Studio: **Analytics Overview** (`AdminAnalyticsSection` with KPIs, category revenue bars, 14-day trend, top shows, recent ledger), **Events & Inventory** (CRUD, Add Seats, Waitlist Queue viewer), and **Gate QR Verifier** (`TicketVerifierPanel`).

### 4.2 Visual Design Direction ("Editorial Box Office")
To ensure a polished, original, human-crafted look:
- **Color Palette**:
  - Primary Background: `#FAF7F2` (Warm Alabaster)
  - Secondary Surface: `#F2EDE4` (Soft Stone)
  - Card Surface: `#FFFFFF` with `#E5DDD0` hairline borders
  - Primary Text: `#181615` (Deep Espresso), Muted Text: `#5C554E`
  - Primary Brand CTA: `#C84B31` (Terracotta Vermilion) / Hover `#A83B24`
  - Positive / Available / Confirmed: `#1E4D3B` (Deep Forest Pine)
  - Low-Seat Warning: `#B87314` (Burnished Amber)
  - Cancelled / Sold Out: `#9E2A2B` (Muted Crimson) & `#6E6A65` (Warm Slate)
- **Typography**:
  - Display: `Fraunces` (editorial serif for page titles & event names)
  - Body/UI: `Plus Jakarta Sans`
  - Codes/Prices/Dates/Seats: `JetBrains Mono` (`tabular-nums`)
- **Layout & Craft**:
  - Sticky minimal top navigation bar with brand mark, navigation links, user role pill, and logout.
  - Tactile ticket-stub event cards with subtle dashed perforation divider separating details from price/CTA footer.
  - Clear empty states, loading skeletons, and inline/toast notifications.

---

## 5. Non-Functional Requirements
- **Security**: All sensitive config via `.env`; password hashing; JWT verification; parameterized Mongoose queries; CORS restricted via `CLIENT_URL`.
- **Reliability**: Atomic seat updates (`findOneAndUpdate` with `seatsAvailable: { $gte: tickets }`) to prevent race-condition overbooking.
- **Testability**: High backend unit + integration test coverage (`Jest` + `Supertest` + `mongodb-memory-server`), plus frontend component tests (`Vitest` + `React Testing Library`).
- **Documentation & Deliverables**:
  - Comprehensive root `README.md` with setup guide, screenshots, test report, and **My AI Usage** section.
  - Unedited AI conversation transcripts inside `prompts/`.
  - Complete Red-Green-Refactor Git history with `Co-authored-by` trailers.
