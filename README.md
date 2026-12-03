# SMA REALESTATE AND BUILDERS — Real Estate Platform for Tamil Nadu

A public real-estate website for SMA REALESTATE AND BUILDERS. The repository is split into two independent applications:

- `frontend/` — Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Vitest, Playwright.
- `backend/` — Express + TypeScript API backed by MongoDB, with admin/session/auth APIs and Cloudinary uploads.

The public site has no accounts or sign-in. Admin routes are protected by the backend session API.

---

## Repository layout

```text
real-web/
  frontend/
    src/                 App Router pages, API routes, components, and libraries
    public/              Brochure images/PDFs and other static assets
    tests/               Vitest unit tests
    e2e/                 Playwright end-to-end tests
    data/                Locally persisted enquiries and site visits (gitignored)
    .env.example         Frontend environment template
    .env.local           Local frontend environment (gitignored)
    package.json
    package-lock.json
    next.config.ts
    playwright.config.ts
    tsconfig.json
    vercel.json
  backend/
    src/                 Express app, routes, controllers, services, models
    scripts/             Seed, admin bootstrap, and index maintenance scripts
    tests/               Backend Vitest tests
    .env                 Local backend environment (gitignored)
    .env.example         Backend environment template
    package.json
    package-lock.json
    tsconfig.json
  docs/
  .github/workflows/ci.yml
  README.md
```

There is no root `package.json`; install and run each app from its own directory.

---

## Local development

Requirements: Node.js 20+ and npm. Use `npm.cmd` on Windows PowerShell if `npm.ps1` is blocked by execution policy.

Terminal 1 — backend:

```bash
cd backend
npm install
npm run dev
```

The backend runs with `nodemon` on <http://localhost:5000> by default.

Terminal 2 — frontend:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on <http://localhost:3000> by default and rewrites `/api/v1/*` to the backend URL.

From the repository root, the same commands are:

```bash
npm --prefix backend run dev
npm --prefix frontend run dev
```

Keep both terminals running. Property pages need the backend API to be reachable.

---

## Scripts

### Frontend (`cd frontend`)

| Command                 | Description                                |
| ----------------------- | ------------------------------------------ |
| `npm run dev`           | Start Next.js dev server on port 3000      |
| `npm run build`         | Production build                           |
| `npm run start`         | Run the production build                   |
| `npm run lint`          | ESLint                                     |
| `npm run typecheck`     | TypeScript, no emit                        |
| `npm run test`          | Vitest unit tests                          |
| `npm run test:watch`    | Vitest watch mode                          |
| `npm run test:e2e`      | Playwright e2e (boots its own port 3100)   |
| `npm run test:e2e:ui`   | Playwright interactive UI mode             |

### Backend (`cd backend`)

| Command                    | Description                              |
| -------------------------- | ---------------------------------------- |
| `npm run dev`              | Start API with nodemon on port 5000      |
| `npm run build`            | Compile TypeScript to `dist/`            |
| `npm run start`            | Run compiled API                         |
| `npm run lint`             | ESLint                                   |
| `npm run typecheck`        | TypeScript, no emit                      |
| `npm run test`             | Vitest unit tests                        |
| `npm run seed`             | Seed official properties into MongoDB    |
| `npm run bootstrap:admin`  | Create/refresh an admin user             |
| `npm run indexes:audit`    | Inspect MongoDB indexes                  |
| `npm run indexes:cleanup`  | Drop stale MongoDB indexes               |

---

## Environment variables

Never commit `.env`, `.env.local`, or any file containing real credentials.

### Frontend

Copy `frontend/.env.example` to `frontend/.env.local`.

- `NEXT_PUBLIC_API_BASE_URL` — backend origin used by the `/api/v1/*` rewrite; defaults to `http://localhost:5000`.
- `BACKEND_API_URL` — optional server-side override for the rewrite.
- `NEXT_PUBLIC_SITE_URL` — canonical URL for SEO metadata and sitemap.
- `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_BUSINESS_EMAIL` — public business details.
- `NEXT_PUBLIC_CLARITY_PROJECT_ID`, `NEXT_PUBLIC_META_PIXEL_ID` — optional analytics integrations.
- `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` — email delivery/admin copy.
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` — optional WhatsApp notifications.
- `REVALIDATE_SECRET` — must match the backend value; protects `POST /api/internal/revalidate`.

### Backend

Copy `backend/.env.example` to `backend/.env` and fill real values locally.

Key settings:

- `PORT=5000`, `FRONTEND_ORIGIN=http://localhost:3000`
- `MONGODB_URI`, `MONGODB_DB_NAME` — MongoDB is the runtime source of truth.
- `SESSION_SECRET`, `JWT_SECRET`, `SESSION_COOKIE_NAME`, `CSRF_COOKIE_NAME` — auth/session security.
- `CLOUDINARY_*` — image upload configuration.
- `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL` — email delivery.
- `REVALIDATE_URL`, `REVALIDATE_SECRET` — frontend cache invalidation; secret must match the frontend.
- `TRUST_PROXY=true` when deployed behind Vercel or another reverse proxy.

Rotate any credentials that have previously appeared in chat, logs, or commits.

---

## Data and caching

- Official properties are read from MongoDB through the backend `/api/v1/properties` endpoints. No hardcoded fallback catalogue is served to the public site.
- Enquiries, leads, and site visits are persisted in MongoDB through the Express API; `frontend/data/*.json` is legacy local backup data only and is not used by live submissions.
- Public GET responses are cacheable via `s-maxage`/stale-while-revalidate headers and Next.js tags.
- Admin mutations notify the frontend at `/api/internal/revalidate` using the shared `REVALIDATE_SECRET`.
- Legacy JSON records can be reviewed with `npm run migrate:dry-run` from `backend/` and imported only with explicit confirmation via `npm run migrate:execute -- --confirm`.

---

## Testing and CI

```bash
cd frontend
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e

cd ../backend
npm run lint
npm run typecheck
npm run test
npm run build
```

`.github/workflows/ci.yml` runs frontend quality/build, backend quality/build, and frontend Playwright e2e on pushes and pull requests to `main`/`master`. E2E boots the production frontend on port 3100 so it does not clash with port 3000.

---

## Deployment

### Vercel (frontend)

Import the repository with these settings:

- Framework Preset: **Next.js**
- Root Directory: **frontend**
- Build Command: **npm run build**
- Output Directory: **default** (`.next`)
- Install Command: **npm ci**
- Node.js Version: **20.x**

Set all required frontend environment variables in the Vercel project. Set `NEXT_PUBLIC_API_BASE_URL` to the deployed backend origin before the build, because the rewrite is generated at build time. `frontend/vercel.json` is picked up automatically when Root Directory is `frontend`.

### Backend

Deploy `backend/` as a separate Node service. Run `npm ci`, `npm run build`, then `npm run start` (default port 5000). Configure all backend environment variables, MongoDB access, CORS via `FRONTEND_ORIGIN`, and `TRUST_PROXY=true` behind a proxy.

### Self-hosted frontend

```bash
cd frontend
npm ci
npm run build
npm run start
```

Run behind a reverse proxy with TLS. `frontend/data/` is legacy backup data only; production submissions use the MongoDB-backed Express API and do not require writable frontend storage.

---

## Notes

- Prices are shown as “Price on request” because the supplied brochures do not state prices.
- No latitude/longitude was supplied, so third-party map embeds are not used.
- Layout and site images are original extracted brochure assets.
- Generated root artifacts such as `.next/`, `node_modules/`, `playwright-report/`, and `test-results/` are not application source and should not be committed.
