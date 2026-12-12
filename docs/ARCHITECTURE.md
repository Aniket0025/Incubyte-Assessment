# System Architecture — Marquee Box Office

This document describes the end-to-end system design, backend and frontend module boundaries, database schemas, and key operational invariants of **Marquee Box Office**.

---

## High-Level System Topology

```mermaid
flowchart LR
    U["Patron / Admin Browser & PWA"] -->|"HTTPS / REST + Bearer JWT"| API["Express 5 REST API (server/)"]
    API -->|"Mongoose ODM"| DB[("MongoDB Atlas / Local")]
    API -->|"Signed Banner Uploads"| CLD["Cloudinary Media Storage"]
    U -.->|"Service Worker + Manifest"| PWA["client/public/sw.js & offline.html"]
```

- **Frontend (`client/`)**: React + Vite + Tailwind CSS Single Page Application with route-level `React.lazy()` code splitting, Vite `manualChunks` vendor bundling (`react-vendor`, `router-vendor`, `icons-vendor`, `network-vendor`, `qr-scanner-vendor`), dark/light theming (`ThemeContext`), responsive `MobileBottomNav`, and installable PWA assets (`client/public/manifest.webmanifest`, `sw.js`, `offline.html`, `favicon.svg`).
- **Backend (`server/`)**: Node.js + Express REST API using Helmet security headers, gzip `compression`, proxy-aware rate/trust settings (`app.set('trust proxy', 1)`), strict CORS origin whitelisting (`CLIENT_URL` comma-separated patterns), and centralized error normalization.

---

## Backend Architecture (`server/src/`)

The backend enforces strict separation of concerns across 8 layers:

| Layer | Directory | Responsibility |
| --- | --- | --- |
| **Routes** | `server/src/routes/` | Mount endpoints under `/api` and attach `auth`, `role`, and `validate` middlewares only |
| **Validators** | `server/src/validators/` | Validate request payloads (`req.body`, query parameters, params) before reaching controllers |
| **Controllers** | `server/src/controllers/` | Parse HTTP request context (`req.user`, params, body) and format JSON responses |
| **Services** | `server/src/services/` | Own all business rules, atomic invariants, coupon math, HMAC QR issuance/verification, and analytics aggregation |
| **Repositories** | `server/src/repositories/` | Encapsulate Mongoose queries and conditional atomic updates |
| **Models** | `server/src/models/` | Define Mongoose schemas, field constraints, and unique/compound indexes |
| **Middlewares** | `server/src/middlewares/` | `auth.middleware.js` (JWT), `role.middleware.js` (Admin guard), `validate.middleware.js`, `error.middleware.js` |
| **Config & Utils** | `server/src/config/`, `server/src/utils/` | Fail-fast `dotenv` validation (`env.js`), DB connector, `AppError`, `asyncHandler`, `token.util`, `seatMap.util` |

### Route Modules Mounted at `/api` (`server/src/routes/index.js`)

- `GET /api/health` — Public health check (`{ success: true, status: "ok" }`)
- `/api/auth` (`auth.routes.js`)
- `/api/events` (`event.routes.js`)
- `/api/bookings` (`booking.routes.js`)
- `/api/preferences` (`preference.routes.js`)
- `/api/reviews` (`review.routes.js`)
- `/api/waitlist` (`waitlist.routes.js`)
- `/api/notifications` (`notification.routes.js`)
- `/api/tickets` (`ticket.routes.js`)
- `/api/admin` (`admin.routes.js`)
- `/api/payments` (`payment.routes.js`)
- `/api/coupons` (`coupon.routes.js`)

---

## Frontend Architecture (`client/src/`)

### Lazy-Loaded Pages (`client/src/App.jsx`)

| Route | Component | Guard |
| --- | --- | --- |
| `/` | `LandingPage` (guest) / `HomePage` (authenticated) | Public / Adaptive |
| `/login` | `LoginPage` | Public |
| `/register` | `RegisterPage` | Public |
| `/calendar` | `CalendarPage` | `ProtectedRoute` |
| `/saved` | `SavedEventsPage` | `ProtectedRoute` |
| `/waitlist` | `WaitlistPage` | `ProtectedRoute` |
| `/bookings` | `MyBookingsPage` | `ProtectedRoute` |
| `/admin` | `AdminDashboardPage` | `AdminRoute` |
| `*` | `NotFoundPage` | Public |

### Context Providers & API Layer
- **`AuthContext`**: JWT token persistence, user session/role (`user` | `admin`), and 1-click demo sign-in integration.
- **`ThemeContext`**: Light (*Warm Alabaster*) / Dark (*Velvet Matinee*) editorial theme toggle.
- **`PreferencesContext`**: Syncs patron `wishlist` and `favorites` state across event cards and `/saved`.
- **`WaitlistContext`**: Polls/syncs waitlist entries and unread seat-availability notification counts in the navigation bar.
- **`client/src/api/`**: Centralized Axios instance reading `import.meta.env.VITE_API_URL` and attaching the `Authorization: Bearer <token>` header.

---

## Database Schema & Index Design (`server/src/models/`)

| Collection / Model | Key Fields | Critical Indexes & Constraints |
| --- | --- | --- |
| `User` (`User.js`) | `name`, `email`, `password` (bcrypt hash), `role` (`user` \| `admin`), `wishlist[]`, `favorites[]` | `email` unique index |
| `Event` (`Event.js`) | `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`, `bookedSeats[]`, `bannerImage`, `bannerPublicId`, `averageRating`, `reviewCount`, `createdBy` | `eventCode` unique uppercase index; `dateTime: 1`; `category: 1` |
| `Booking` (`Booking.js`) | `user`, `event`, `tickets`, `seatNumbers[]`, `subtotalPrice`, `discountAmount`, `couponCode`, `totalPrice`, `payment{}`, `bookedAt`, `status` (`confirmed` \| `cancelled`), `cancelledAt` | `{ user: 1, bookedAt: -1 }` |
| `Ticket` (`Ticket.js`) | `booking`, `event`, `user`, `ticketCode`, `qrToken`, `qrCodeDataUrl`, `seatNumber`, `status` (`valid` \| `checked_in` \| `cancelled`), `checkedInAt`, `checkedInBy` | `ticketCode` unique uppercase; `qrToken` unique; `booking: 1` |
| `Payment` (`Payment.js`) | `user`, `event`, `booking`, `subtotalAmount`, `discountAmount`, `couponCode`, `amount`, `currency` (`INR`), `method` (`card` \| `upi` \| `netbanking` \| `wallet`), `maskedDetails`, `transactionId`, `status` (`succeeded` \| `failed` \| `refunded`), `refundedAt` | `transactionId` unique uppercase; `{ user: 1, createdAt: -1 }` |
| `Coupon` (`Coupon.js`) | `code`, `description`, `discountType` (`percentage` \| `fixed`), `discountValue`, `maxDiscountAmount`, `minOrderAmount`, `minTickets`, `applicableCategories[]`, `applicableEvents[]`, `usageLimit`, `usedCount`, `perUserLimit`, `expiresAt`, `isActive` | `code` unique uppercase |
| `Review` (`Review.js`) | `event`, `user`, `rating` (`1–5`), `title`, `comment` | `{ event: 1, user: 1 }` unique compound index (1 review per patron per event) |
| `WaitlistEntry` (`WaitlistEntry.js`) | `event`, `user`, `ticketsRequested`, `status` (`waiting` \| `notified` \| `fulfilled` \| `cancelled`), `notifiedAt` | `{ event: 1, user: 1 }` unique; `{ event: 1, status: 1, createdAt: 1 }` FIFO index |
| `Notification` (`Notification.js`) | `user`, `event`, `type` (`waitlist_available`), `title`, `message`, `seatsAvailable`, `read`, `readAt` | `{ user: 1, read: 1, createdAt: -1 }` |

---

## Key Security & Concurrency Invariants

1. **Fail-Fast Environment Validation (`server/src/config/env.js`)**: Outside `NODE_ENV === 'test'`, startup immediately throws if `MONGO_URI` or `JWT_SECRET` is omitted. No database credentials or secrets are hardcoded.
2. **Atomic Seat Inventory & Conflict Guard**: Event booking uses conditional MongoDB updates (`seatsAvailable >= tickets` and unbooked seat checks on `bookedSeats`) so concurrent bookings cannot oversell capacity or double-assign seats.
3. **Tamper-Evident Digital QR Passes (`server/src/services/ticket.service.js`)**: Each issued ticket receives a `TKT-...` code and dot-delimited `qrToken` signed with HMAC-SHA256 using `JWT_SECRET`. Gate verification validates signatures with `crypto.timingSafeEqual` and prevents reuse of already `checked_in` or `cancelled` passes.
4. **Centralized Error Normalization (`server/src/middlewares/error.middleware.js`)**: Normalizes `AppError`, Mongo duplicate keys (`11000` -> `409`), Mongoose validation/cast errors (`400`), and JWT failures (`401`) into `{ success: false, message }`. Stack traces are suppressed outside `development`.
5. **Origin & Payload Hardening (`server/src/app.js`)**: CORS supports exact origins and wildcard preview patterns configured via `CLIENT_URL`; JSON body limit is capped at `6mb` to support controlled admin Cloudinary banner uploads.
