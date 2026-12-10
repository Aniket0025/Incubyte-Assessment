# Event Ticket Booking System (MERN)

Full-stack Event Ticket Booking System built using the **MERN** stack (MongoDB, Express.js, React, Node.js) with Tailwind CSS, following **Test-Driven Development (TDD)** and **SOLID** principles.

## Project Structure

```text
.
├── client/                     # React + Vite + Tailwind CSS frontend (SPA)
│   └── src/
│       ├── api/                # Axios client & endpoint modules (auth, events, bookings)
│       ├── components/
│       │   ├── admin/          # Admin event CRUD & add-seats UI
│       │   ├── auth/           # Login & registration forms
│       │   ├── bookings/       # Booking cards & list
│       │   ├── common/         # Shared UI components & route guards
│       │   └── events/         # Event cards, search/filter bar, booking modal
│       ├── context/            # AuthContext (JWT, user, role)
│       ├── hooks/              # Custom React hooks
│       ├── pages/              # Route-level pages (Dashboard, Login, Register, My Bookings, Admin)
│       ├── tests/              # Frontend tests
│       └── utils/              # Formatting & event status helpers
├── server/                     # Node.js + Express + MongoDB backend (REST API)
│   ├── src/
│   │   ├── config/             # DB connection & environment config
│   │   ├── controllers/        # HTTP handlers (thin layer)
│   │   ├── middlewares/        # Auth (JWT), Admin role guard, validation, error handling
│   │   ├── models/             # Mongoose schemas (User, Event, Booking)
│   │   ├── repositories/       # Data access layer
│   │   ├── routes/             # API route definitions (/api/auth, /api/events, /api/bookings)
│   │   ├── services/           # Business logic & rules
│   │   ├── utils/              # Custom errors, async wrapper, JWT helpers
│   │   └── validators/         # Request validation rules
│   └── tests/
│       ├── setup/              # Test DB setup
│       ├── unit/               # Service & business rule unit tests
│       └── integration/        # API endpoint integration tests
├── docs/
│   └── screenshots/            # Application screenshots
├── prompts/                    # Unedited AI chat history exports (assessment deliverable)
└── README.md
```

## Setup & Run Locally

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas URI)

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Update MONGO_URI and JWT_SECRET in .env
npm install
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

## Running Tests & Test Report
```bash
# Backend tests
cd server && npm test

# Frontend tests
cd client && npm test
```
> _Add test suite output/report summary here once tests are implemented._

## Screenshots
> _Add screenshots of the application in `docs/screenshots/` and embed them here._

## My AI Usage
> _Document the AI tools used, how they were used across the workflow, and reflections on their impact._
