# REST API Reference — Marquee Box Office

Base path: `/api` (plus root health probe `GET /` returning service status).

All protected routes require an `Authorization: Bearer <jwt>` header. Admin routes additionally enforce `role === 'admin'` via `authorizeRoles('admin')`.

---

## 1. System & Health

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Service metadata (`service`, `status`, `health`) |
| `GET` | `/api/health` | Public | Health check (`{ success: true, status: "ok" }`) |

---

## 2. Authentication (`/api/auth`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new patron (`name`, `email`, `password`) and return JWT + user profile |
| `POST` | `/api/auth/login` | Public | Authenticate credentials (`email`, `password`) and return JWT + user profile |
| `GET` | `/api/auth/demo-accounts` | Public | Return configured demo credential previews (`user` / `admin`) when enabled in env |
| `POST` | `/api/auth/demo-login` | Public | Perform 1-click sign-in for a configured demo role (`user` or `admin`) |

---

## 3. Events, Inventory, Seats, Reviews & Event Waitlists (`/api/events`)

All routes under `/api/events` require authentication.

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Authenticated | List upcoming events (`dateTime > now`), or all events with `?includePast=true` (Admin) |
| `GET` | `/api/events/search` | Authenticated | Filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events/upload-banner` | Admin | Upload an event banner image to Cloudinary |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique uppercase `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event fields (`name`, `venue`, `category`, `dateTime`, `ticketPrice`, banner, etc.) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `GET` | `/api/events/:id/seats` | Authenticated | Retrieve generated row/column seat floor map and booked seat status |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets via `{ tickets }` or `{ seatNumbers: [...] }` (with optional `paymentId` / `couponCode`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Replenish event seat capacity (`{ seats: N }`) and notify waitlisted patrons |
| `GET` | `/api/events/:id/reviews` | Authenticated | List reviews, `averageRating`, `reviewCount`, and star breakdown |
| `POST` | `/api/events/:id/reviews` | Authenticated | Create a 1–5 star review (`rating`, optional `title`, `comment`; max 1 per user per event) |
| `GET` | `/api/events/:id/waitlist` | Admin | Inspect waitlisted queue entries for an event |
| `POST` | `/api/events/:id/waitlist` | Authenticated | Join FIFO waitlist for a sold-out upcoming event (`ticketsRequested`) |
| `DELETE` | `/api/events/:id/waitlist` | Authenticated | Leave the event waitlist |

---

## 4. Bookings (`/api/bookings`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/bookings/me` | Authenticated | List the authenticated patron's bookings (`confirmed` and `cancelled`) |
| `GET` | `/api/bookings/:id/tickets` | Owner / Admin | Fetch issued digital QR passes for a booking |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel booking prior to event start, restore seats, void passes, and mark payment refunded |

---

## 5. Digital QR Tickets & Gate Verification (`/api/tickets`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tickets/event/:eventId/gate-map` | Admin | Fetch live per-seat gate check-in map (`verified`, `pending`, `unsold`, `cancelled`) |
| `POST` | `/api/tickets/verify` | Admin | Verify signed `qrToken` or manual `ticketCode` and mark pass `checked_in` (blocks duplicates/cancelled passes) |

---

## 6. Promo Coupons & Discounts (`/api/coupons`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/coupons/active` | Authenticated | List currently active promotional offers eligible for checkout display |
| `POST` | `/api/coupons/validate` | Authenticated | Preview/validate a promo code against event, seat count, and subtotal |
| `GET` | `/api/coupons` | Admin | List all created coupons with redemption stats |
| `POST` | `/api/coupons` | Admin | Create a percentage or fixed-amount coupon with caps, limits, category/event restrictions |
| `PATCH` | `/api/coupons/:id` | Admin | Update coupon configuration |
| `PATCH` | `/api/coupons/:id/status` | Admin | Toggle coupon active/paused state |
| `DELETE` | `/api/coupons/:id` | Admin | Delete a promo coupon |

---

## 7. Payments (`/api/payments`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/payments/simulate` | Authenticated | Simulate checkout payment (`card`, `upi`, `netbanking`, `wallet`) with server-computed pricing & coupon discount (`402` on simulated decline) |
| `GET` | `/api/payments/me` | Authenticated | List authenticated patron's payment & refund ledger |

---

## 8. Wishlist & Favorites (`/api/preferences`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/preferences` | Authenticated | Retrieve populated `wishlist` and `favorites` event arrays |
| `POST` | `/api/preferences/:type/:eventId` | Authenticated | Add event (`type`: `wishlist` or `favorites`) |
| `DELETE` | `/api/preferences/:type/:eventId` | Authenticated | Remove event from `wishlist` or `favorites` |

---

## 9. Reviews Moderation (`/api/reviews`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `PUT` | `/api/reviews/:reviewId` | Author | Update your own review rating, title, or comment |
| `DELETE` | `/api/reviews/:reviewId` | Author / Admin | Delete a review and recalculate event average rating |

---

## 10. Waitlist & Notifications (`/api/waitlist`, `/api/notifications`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/waitlist/me` | Authenticated | Retrieve user's active waitlist entries and live FIFO queue position |
| `GET` | `/api/notifications` | Authenticated | List seat-availability notifications and unread count |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all user notifications as read |
| `PATCH` | `/api/notifications/:id/read` | Owner | Mark an individual notification as read |

---

## 11. Admin Analytics (`/api/admin`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/analytics` | Admin | Return aggregated KPI telemetry, category revenue, payment mix, 14-day trend, capacity alerts, venue metrics, and recent transactions |

---

## Standard Error Response Format

All error responses from `server/src/middlewares/error.middleware.js` follow a uniform JSON contract:

```json
{
  "success": false,
  "message": "Human-readable error explanation"
}
```

Common HTTP status codes:
- `400` — Invalid request payload, fractional/invalid seat count, or Mongoose cast/validation error
- `401` — Missing, invalid, or expired JWT
- `402` — Simulated payment declined
- `403` — Unauthorized role (`admin` required) or disallowed CORS origin
- `404` — Resource or route not found
- `409` — Duplicate unique value (`eventCode`, `email`, duplicate review/waitlist entry), insufficient seats, or duplicate gate scan
