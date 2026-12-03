# JobPakdo.in — Frontend (React + Vite)

The web app for JobPakdo.in. Every screen is connected to the Laravel API (`jobpakdo-backend`) —
there is no mock data left in the app.

## Getting started

```bash
npm install
cp .env.example .env        # set VITE_API_URL to your API, e.g. http://localhost:8000/api
npm run dev                 # http://localhost:5173
npm run build               # production build → dist/
npm run lint
```

Requires Node.js 18+. Start the API first (see the backend README); with its `DemoSeeder` you can log in as
`seeker@jobpakdo.test`, `employer@jobpakdo.test` or `admin@jobpakdo.test` (password `Password@123`).

## Vercel deployment

Import the React project into Vercel. If the repository contains both projects, set **Root Directory** to `jobpakdo-frontend`. Set the production `VITE_API_URL` to the public HTTPS Laravel endpoint ending in `/api`. The Vercel build enforces this setting and includes SPA rewrites for direct links and page refreshes.

Start with the assigned `.vercel.app` domain. Add that exact origin to Laravel's `CORS_ALLOWED_ORIGINS` and use it for `FRONTEND_URL` so emails open the right site. When the custom domain is connected, update both backend settings. Use the Laravel backend README for database, file storage, and mail configuration.

## Configuration

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `https://api.jobpakdo.in/api` | Base URL of the Laravel API (baked in at build time) |

The API must allow the frontend's origin in its `CORS_ALLOWED_ORIGINS`.

Everything else (company details, legal pages, Turnstile site key, Razorpay key id, AdSense / Google Analytics IDs)
is loaded at runtime from the API's public settings (`GET /api/settings`), so changing them in Admin → Settings needs
no rebuild. `robots.txt` is generated at build time and points to the API's `/sitemap.xml`.

## Deploying

`npm run build` produces static files in `dist/`. Upload them to any static host. Because this is a
single-page app, every unknown path must fall back to `index.html`:

- **Apache / cPanel**: `public/.htaccess` is copied into `dist/` automatically — nothing else to do.
- **Nginx**: `location / { try_files $uri /index.html; }`
- **Vercel / Netlify**: add a rewrite of `/*` to `/index.html`.

**GitHub Actions**: `.github/workflows/build.yml` runs `npm ci`, lint and build on every push and uploads `dist/`
as a build artifact. Set the repository variable `VITE_API_URL` (Settings → Secrets and variables → Actions → Variables).

## How it's wired

```
src/
  lib/api.js            fetch wrapper: base URL, Bearer token, JSON/FormData, error normalisation, file downloads
  lib/format.js         currency/number formatting, status labels, helpers
  context/AuthContext   session (login/register/logout, /me, unread counts polling)
  hooks/useApi.js       GET + loading/error/reload state for any endpoint
  hooks/useJobActions   save job, follow company, start conversation, require-login helper
  components/RequireAuth.jsx   route guard (by role) + GuestOnly for auth pages
  components/ui/State.jsx      loaders, skeletons, error-with-retry
  components/AccountSettings   shared account / notification / password forms
  pages/ …              public pages + Messages, BlogDetail, ResetPassword
  dashboards/ …         seeker, employer and admin dashboards
  data/static.js        marketing copy that intentionally isn't in the database (testimonials, categories)
```

- **Auth & roles**: tokens are stored in `localStorage` ("Remember me") or `sessionStorage`. Seeker, employer and
  admin dashboards are protected by role; guests are sent to `/login?next=…` and returned afterwards.
  An expired or revoked token signs the user out automatically.
- **Errors**: API validation errors are shown next to the relevant form fields; everything else shows a toast.
  Lists show skeletons while loading and a "Try again" state on failure.
- **Search & lists**: filtering, sorting and pagination happen on the server, so they scale to any number of jobs.

## Feature map

| Area | What works |
|---|---|
| Public | Home (live jobs/companies/feed/stats), job search with filters & salary sort, job detail (apply with cover note, save, share, follow, report, message recruiter), companies, company pages, blog + articles, pricing (plan requests), contact, help center (FAQs from CMS), announcement banner |
| Auth | Register (seeker/employer), login, logout, forgot & reset password |
| Seeker | Dashboard (stats, tracker, interview reminders, recommendations), applied jobs (filter/withdraw), saved jobs, resume upload/download/visibility, full profile editor, notifications, settings, messages, feed |
| Employer | Dashboard (live stats + 7-day chart), job posts (create/edit/pause/close/delete), applications (status pipeline, interview scheduling, resume download, message), candidate search, company profile (logo/cover upload), company posts, subscription, notifications, settings |
| Admin | Overview, users, employers (verify/suspend), jobs (feature/remove/restore), moderation queue, ads, subscriptions (activate/cancel plan requests), CMS (blogs, FAQs, announcements, contact inbox), reports, platform settings |

## Design system

Unchanged from the original UI: Inter, primary `#2563EB`, accent `#F97316`, 16px card radius, mobile bottom nav,
`prefers-reduced-motion` support. Tokens live in `tailwind.config.js`.
