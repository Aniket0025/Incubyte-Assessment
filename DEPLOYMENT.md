# Production Deployment & CI/CD Guide

Deploy **Marquee Box Office** with the **React + Vite SPA on Vercel**, **Express API on Render**, **MongoDB Atlas**, and automated **GitHub Actions CI/CD**.

---

## 1. Prerequisites
1. **MongoDB Atlas** cluster (M0 Free Tier works):
   - Create a database user with read/write access.
   - Under **Network Access**, allow `0.0.0.0/0` (required for Render's dynamic outbound IPs).
   - Copy your connection string (`MONGO_URI`).
2. **Cloudinary Account** (for Admin event banner uploads).
3. GitHub repository connected (`origin` -> `main`).

---

## 2. Deploy Backend on Render (`server/`)

You can either click **New -> Blueprint** on Render (which automatically reads [`render.yaml`](./render.yaml)), or create a **Web Service** manually with:
- **Root Directory**: `server`
- **Runtime**: `Node`
- **Build Command**: `npm ci`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`

### Required Render Environment Variables
| Key | Example / Notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `10000` (assigned automatically by Render) |
| `MONGO_URI` | `mongodb+srv://...` |
| `JWT_SECRET` | Random 64-char hex string (auto-generated via Blueprint) |
| `JWT_EXPIRES_IN` | `1d` |
| `CLIENT_URL` | `https://your-app.vercel.app` (supports comma-separated origins & wildcards like `https://*.vercel.app`) |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |
| `CLOUDINARY_UPLOAD_FOLDER` | `marquee-events` |
| `SEED_ADMIN_NAME` | `Box Office Admin` |
| `SEED_ADMIN_EMAIL` | `admin@boxoffice.local` |
| `SEED_ADMIN_PASSWORD` | Strong password for seeded admin |
| `SEED_USER_NAME` | `Aniket` |
| `SEED_USER_EMAIL` | `aniket@boxoffice.local` |
| `SEED_USER_PASSWORD` | Strong password for seeded demo user |

### Seed Initial Events & Demo Accounts on Render
Once the service is live, open **Render -> Shell** and run once:
```bash
npm run seed
```
Verify the API is healthy at `https://<your-render-service>.onrender.com/api/health`.

---

## 3. Deploy Frontend on Vercel (`client/`)

1. Import your GitHub repo in **Vercel -> Add New Project**.
2. Configure Build & Output settings:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. [`client/vercel.json`](./client/vercel.json) automatically handles SPA routing (`/(.*) -> /index.html`), immutable caching, and `Permissions-Policy: camera=(self)` for Gate QR scanning.

### Required Vercel Environment Variables
| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` |
| `VITE_DEMO_USER_NAME` | `Aniket` *(optional)* |
| `VITE_DEMO_USER_EMAIL` | `aniket@boxoffice.local` *(optional)* |
| `VITE_DEMO_USER_PASSWORD` | Matches `SEED_USER_PASSWORD` *(optional)* |
| `VITE_DEMO_ADMIN_EMAIL` | `admin@boxoffice.local` *(optional)* |
| `VITE_DEMO_ADMIN_PASSWORD` | Matches `SEED_ADMIN_PASSWORD` *(optional)* |

4. After Vercel deploys, copy your live `https://<your-app>.vercel.app` URL and set it as `CLIENT_URL` in Render's environment variables.

---

## 4. GitHub Actions CI/CD Setup

This repository includes two workflows:
- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml): Runs on every push/PR to `main` — executes backend syntax checks & Jest suite (`server/`) + `oxlint`, Vitest suite, and `vite build` (`client/`).
- [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml): Runs the full CI verification gate on pushes to `main` and automatically triggers Render + Vercel production deploys.

### Required GitHub Repository Secrets
Add these under **GitHub Repo -> Settings -> Secrets and variables -> Actions**:
- `RENDER_DEPLOY_HOOK_URL`: Found in **Render -> Service -> Settings -> Deploy Hook**.
- `VERCEL_TOKEN`: Create under **Vercel -> Account Settings -> Tokens**.
- `VERCEL_ORG_ID`: Found in Vercel Team/Account settings (or `.vercel/project.json` after running `vercel link` inside `client/`).
- `VERCEL_PROJECT_ID`: Found in **Vercel -> Project Settings -> General**.
