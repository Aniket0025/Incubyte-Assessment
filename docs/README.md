# Marquee Box Office — Project Documentation

Welcome to the documentation hub for **Marquee Box Office** (Event Ticket Booking System — MERN + Tailwind CSS + Vite).

---

## Documentation Index

| Document | Description |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System topology, 8-layer SOLID backend, React SPA & PWA architecture, MongoDB schemas, and security/concurrency invariants |
| [API_REFERENCE.md](API_REFERENCE.md) | Complete REST API reference across all `/api/*` route modules, auth guards, request payloads, and error format |
| [SCREENSHOTS.md](SCREENSHOTS.md) | Visual gallery covering all 20 captured screens across Patron and Admin Studio workflows |
| [Root README](../README.md) | Quickstart setup, feature overview, test summary, screenshot highlights, and AI usage disclosure |
| [PRD](../PRD.md) | Product Requirements Document and acceptance criteria |
| [TASKS](../TASKS.md) | Phase-wise implementation roadmap |
| [DEPLOYMENT](../DEPLOYMENT.md) | Production deployment guide for Render (API), Vercel (SPA), MongoDB Atlas, Cloudinary, and GitHub Actions |
| [AGENTS](../AGENTS.md) | Engineering, TDD, environment variable, Editorial Box Office UI, and Git commit standards |

---

## Quick Navigation by Role

- **Patrons & Evaluators**: Start with [SCREENSHOTS.md](SCREENSHOTS.md) for the end-to-end UI tour (`/` Landing -> Events Dashboard -> Seat Map -> Simulated Checkout -> Digital QR Passes).
- **Backend / API Consumers**: See [API_REFERENCE.md](API_REFERENCE.md) for endpoint paths, authentication headers, and error contracts.
- **Engineers & Reviewers**: Review [ARCHITECTURE.md](ARCHITECTURE.md) for layer separation, database indexes, HMAC-SHA256 QR verification, and atomic inventory handling.
