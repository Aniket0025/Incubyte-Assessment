# Marquee Box Office — Visual Screenshot Gallery

A complete walkthrough of all 20 screens across the Patron Box Office and Admin Studio experiences (supporting both **Warm Alabaster Light Mode** and **Velvet Matinee Dark Mode**).

---

## 1. Public & Authentication Experience

### Landing Page (`/` — Velvet Matinee Dark Mode)
Interactive editorial hero, live sample ticket stub (`CON-2026-01`), and 1-click live walkthrough triggers for both **Aniket (USER)** and **Box Office Admin (ADMIN)**.

![Landing Page Hero and Interactive Ticket Preview](<screenshots/Screenshot From 2026-12-12 10-45-58.png>)

### Sign-In Page (`/login` — Light Mode & Quick Demo Credentials)
Split box-office login card with 1-click **Fill** and **Sign In** demo cards for both roles.

![Sign In Page with Quick Demo Credentials](<screenshots/Screenshot From 2026-12-12 10-51-06.png>)

---

## 2. Event Discovery, Search & Season Calendar

### Upcoming Events Dashboard & Active Box Office Promos
Filter & search panel (`q`, venue, category, date range, price range), wishlist/favorite filter chips, and active promo banner (`STAGE250`, `MARQUEE20`).

![Upcoming Events Dashboard](<screenshots/Screenshot From 2026-12-12 10-46-18.png>)

### Event Cards Grid (Availability, Waitlist Badges, Ratings & Social Share)
Ticket-stub event cards displaying live seat badges (`Only 7 left`, `208 seats open`), `Leave Waitlist` on sold-out shows, star ratings, and social sharing actions.

![Event Cards Grid](<screenshots/Screenshot From 2026-12-12 10-46-25.png>)

### Season Calendar & Box Office Playbill (`/calendar`)
Monthly calendar grid with category filters, month jump pills, and a Day/Month Playbill sidebar supporting `.ICS` and Google Calendar exports.

![Season Calendar and Playbill](<screenshots/Screenshot From 2026-12-12 10-47-21.png>)

---

## 3. Seat Selection, Promos & Simulated Checkout

### Reserve Tickets Modal — Interactive Floor Seat Map
Patrons toggle between **Pick Seats on Map** (`A1–F10`) and **Quick Quantity**, with already-booked seats disabled (`A5`, `A6`) to prevent conflicts.

![Interactive Seat Selection Modal](<screenshots/Screenshot From 2026-12-12 10-46-41.png>)

### Simulated Checkout & Box Office Promo Offers
Supports manual promo entry or **Apply Best Deal**, displaying live eligible offers (`MARQUEE20`, `STAGE250`), locked redeemed codes (`DUO15`), and simulated **Card**, **UPI**, **Bank**, and **Wallet** methods.

![Simulated Checkout Modal with Promo Offers](<screenshots/Screenshot From 2026-12-12 10-46-53.png>)

---

## 4. Saved Lists, Waitlist, Bookings & Digital QR Passes

### Wishlist & Favorites (`/saved`)
Dedicated manager for bookmarked and favorited shows with instant booking and share triggers.

![Wishlist and Favorites Page](<screenshots/Screenshot From 2026-12-12 10-47-27.png>)

### My Waitlist & Seat Availability Alerts (`/waitlist`)
Tracks live FIFO queue position (`Queue #1`) alongside automatic seat availability notifications when seats reopen.

![Waitlist and Seat Alerts Page](<screenshots/Screenshot From 2026-12-12 10-47-36.png>)

### My Bookings (`/bookings` — Reservations Tab)
Displays seat labels, promo savings, and one-click actions for **Digital Tickets**, **Rate & Review**, **Share**, and **Cancel Booking**.

![My Bookings Reservations](<screenshots/Screenshot From 2026-12-12 10-47-50.png>)

### Payment Ledger (`/bookings` — Ledger Tab)
Chronological transaction receipts (`PAY-...`) showing masked payment methods, promo discount badges, and total INR settled.

![Patron Payment Ledger](<screenshots/Screenshot From 2026-12-12 10-47-45.png>)

### Digital Box Office Passes Modal
Issues one HMAC-signed QR ticket per booked seat with `Print Passes`, `Copy Code`, `Save QR`, `Share`, and `TAP TO ENLARGE`.

![Digital Box Office Passes Modal](<screenshots/Screenshot From 2026-12-12 10-47-57.png>)

### Fullscreen Gate Scan QR Overlay
High-contrast white quiet-zone QR overlay with `Previous Pass` / `Next Pass` navigation for reliable smartphone gate scanning.

![Fullscreen Gate Scan QR Pass](<screenshots/Screenshot From 2026-12-12 10-47-59.png>)

---

## 5. Admin Operations & Analytics Studio (`/admin`)

### Analytics Overview — KPI Telemetry & Waitlist Alerts
Tracks **Net Revenue (`₹8,735`)**, **Seat Occupancy**, **Cancellation Rate**, **Gate Check-ins**, and **Capacity & Waitlist Alerts** with quick **Replenish Seats**.

![Admin Analytics KPI Summary](<screenshots/Screenshot From 2026-12-12 10-48-29.png>)

### Analytics Breakdown — Category, Payment Mix, 14-Day Activity & Coupons
Visualizes **Revenue by Category**, **Payment Method Mix**, **Daily Booking Activity**, **Promo Coupon Performance**, and **Venue Performance**.

![Admin Analytics Breakdown Charts](<screenshots/Screenshot From 2026-12-12 10-48-35.png>)

### Show Readiness, Top Performing Shows & Patron Transactions
Monitors upcoming show readiness, top-grossing productions, and recent patron transaction logs.

![Admin Show Readiness and Top Shows](<screenshots/Screenshot From 2026-12-12 10-48-40.png>)

### Events & Inventory Management (`8` Shows)
Filterable inventory workspace with unsold value metrics (`₹6,54,850`), `Table` / `Cards` views, `Export CSV`, and per-show `Map`, `Queue`, `+ Seats`, `Edit`, and `Delete` actions.

![Admin Events and Inventory](<screenshots/Screenshot From 2026-12-12 10-48-49.png>)

### Live Gate QR Verifier — Camera Scanner & Seat Verification Map
Uses the live camera reticle or QR photo upload against HMAC-signed passes while updating the **Live Event Seat Verification Map** (`Verified`, `Pending Entry`, `Unsold / Fake if claimed`, `Void / Cancelled`).

![Admin Live Gate QR Verifier and Seat Map](<screenshots/Screenshot From 2026-12-12 10-50-21.png>)

### Live Gate QR Verifier — Duplicate Scan Denial & Audit Log
Automatically flags duplicate pass-back attempts (`ENTRY DENIED · DUPLICATE SCAN`) and logs every scan outcome in the **Gate Audit Log**.

![Admin Gate Verifier Duplicate Scan and Audit Log](<screenshots/Screenshot From 2026-12-12 10-50-27.png>)

### Promo Coupons & Discounts Studio
Launch percentage or fixed INR coupons with presets, usage/per-patron limits, category/event targeting, and live redemption revenue metrics.

![Admin Promo Coupons Studio](<screenshots/Screenshot From 2026-12-12 10-50-39.png>)
