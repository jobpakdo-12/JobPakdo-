# JobPakdo API (Laravel 12)

REST API for JobPakdo.in — job seekers, employers and admins. Token auth with Laravel Sanctum.
The React frontend (`jobpakdo-frontend`) talks to this API through `VITE_API_URL`.

---

## 1. Requirements

- PHP **8.2+** with extensions: `pdo_mysql` (or `pdo_sqlite`), `mbstring`, `openssl`, `fileinfo`, `gd`, `zip`, `bcmath`
- Composer 2
- MySQL **8.0+** (or MariaDB 10.6+) for production. SQLite works for local development.

## 2. Local setup

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite          # only if using SQLite
php artisan migrate
php artisan db:seed --class=DemoSeeder  # sample companies, jobs, users (local only)
php artisan storage:link
php artisan serve                       # http://localhost:8000
```

Demo logins created by `DemoSeeder` (password for all: `Password@123`):

| Role     | Email                    |
|----------|--------------------------|
| Admin    | admin@jobpakdo.test      |
| Seeker   | seeker@jobpakdo.test     |
| Employer | employer@jobpakdo.test   |

Run the test suite: `php artisan test` (24 feature tests: auth, permissions, hiring flow, admin, CMS, uploads).

## 3. Production deployment

1. **Server**: Nginx (or Apache) + PHP-FPM 8.2+, MySQL 8. Point the web root at `public/`.
2. **Code & dependencies**
   ```bash
   composer install --no-dev --optimize-autoloader
   cp .env.example .env && php artisan key:generate
   ```
3. **Edit `.env`** — the important values:
   ```dotenv
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://api.jobpakdo.in
   FRONTEND_URL=https://jobpakdo.in
   CORS_ALLOWED_ORIGINS=https://jobpakdo.in,https://www.jobpakdo.in

   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_DATABASE=jobpakdo
   DB_USERNAME=jobpakdo
   DB_PASSWORD=********

   QUEUE_CONNECTION=sync        # keep "sync" (see note below)

   MAIL_MAILER=smtp             # needed for verification codes and password-reset emails
   MAIL_HOST=smtp.yourprovider.com
   MAIL_PORT=587
   MAIL_USERNAME=...
   MAIL_PASSWORD=...
   MAIL_FROM_ADDRESS=no-reply@jobpakdo.in

   ADMIN_EMAIL=you@yourcompany.com
   ADMIN_PASSWORD=a-strong-password

   # Optional — each feature switches on only when its keys are set
   TURNSTILE_SITE_KEY=...           # Cloudflare Turnstile bot check on register / forgot-password / contact
   TURNSTILE_SECRET_KEY=...
   RAZORPAY_KEY_ID=rzp_live_...      # online plan payments; without these, plans use the manual "request → admin activates" flow
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...      # Razorpay Dashboard → Webhooks → URL https://api.jobpakdo.in/api/webhooks/razorpay,
                                    # events: payment.captured, order.paid
   ```
4. **Database, storage, caches**
   ```bash
   php artisan migrate --force
   php artisan db:seed --force      # plans, FAQs and the admin account from ADMIN_EMAIL/ADMIN_PASSWORD
   php artisan storage:link
   php artisan optimize             # caches config, routes, views
   ```
   Do **not** run `DemoSeeder` in production (it refuses to run when `APP_ENV=production`).
   You can create more admins any time with `php artisan jobpakdo:create-admin`.
5. **Permissions**: the web server user must be able to write to `storage/` and `bootstrap/cache/`.
6. **Scheduler** (daily job-alert emails 09:00 IST, weekly digest Mondays 09:30 IST, expires subscriptions,
   prunes old tokens) — add one cron entry:
   ```
   * * * * * cd /path/to/api && php artisan schedule:run >> /dev/null 2>&1
   ```
7. **After every deploy**: `php artisan migrate --force && php artisan optimize`.
8. **Before launch, sign in as admin → Settings** and fill in **Company & Legal** (legal name, address, support email,
   grievance officer, GSTIN if registered). The Terms/Privacy pages, footer, contact page and invoices show these values;
   nothing is invented when a field is blank. Optional: AdSense / Google Analytics IDs under *Monetization*
   (they load only after the visitor accepts cookies).
9. **Search engines**: the sitemap is served at `https://api.jobpakdo.in/sitemap.xml`; submit it in Google Search Console.

Example Nginx server block:

```nginx
server {
    server_name api.jobpakdo.in;
    root /var/www/jobpakdo-api/public;
    index index.php;
    client_max_body_size 10M;               # resume / image uploads

    location / { try_files $uri $uri/ /index.php?$query_string; }
    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
    }
    location ~ /\.(?!well-known) { deny all; }
}
```

> **Why `QUEUE_CONNECTION=sync`?** The job-posts table is named `jobs`, which is also Laravel's default
> database-queue table name. If you later need background queues, use Redis (`QUEUE_CONNECTION=redis`).

## Public launch configuration

Host this API using PHP and a persistent database and file storage. Point the web root at `public/`, keep `APP_ENV=production` and `APP_DEBUG=false`, and preserve the existing `APP_KEY` on redeploys. Set `APP_URL` to the backend's public HTTPS origin and `FRONTEND_URL` plus `CORS_ALLOWED_ORIGINS` to the assigned Vercel frontend origin. Verify that `/api/stats` responds from the deployed frontend.

Configure SMTP and test the new-user verification code and password reset with a test account. Set `FRONTEND_URL` to the frontend you are testing. Locally, request a reset from the sign-in page and find the complete link in `storage/logs` when using the log mailer. Open the link, choose a new password, and sign in with it. Run `php artisan test --filter=AuthTest` to exercise the reset flow without sending live mail. With the log mailer, messages are only written to logs. Schedule Laravel's recurring jobs after mail delivery is verified. Set both Turnstile keys before enabling the form challenge.

Leave Razorpay keys empty until the checkout and webhook have passed an end-to-end test in test mode. Analytics and AdSense can remain unconfigured. Use only the production database credentials and named production admin accounts on the live environment.

## Super admin job management

From the backend directory, create a dedicated account with this command.

```bash
php artisan jobpakdo:create-super-admin superadmin@example.com
```

Use an address you control. The command prompts for a password and can also promote an existing admin. Promoting an account resets its password and revokes its API tokens.

Open `/super-admin/jobs` on the React frontend. The page uses the regular sign-in flow and is accessible by direct URL. The server requires an active `super_admin` account for each request to `/api/super-admin/jobs` and `/api/super-admin/jobs/{id}`. Public registration accepts only seeker and employer accounts.

Super admins can list and view any job, edit it, and permanently delete it through the private page. To post a job, select an active employer company. The job is approved on creation and the selected employer owns it and receives its applications. Permanent deletion also removes the job's applications, saved-job links, and reports.

Run the focused tests with `php artisan test --filter=SuperAdminJobsTest`.

## User activity

Run the normal migrations before starting the new release. The `user_activities` table uses the same database as accounts and applications. Local development can keep SQLite. In production, configure the Laravel host to use persistent MySQL and back up the database and résumé storage.

The API records the account ID, event name and time for successful signups, sign-ins, password changes and resets, profile edits, résumé operations, applications, and other supported API actions. The log omits request bodies, credentials and file contents. Account deletion removes its activity records, and the existing data download includes them. Open **User Activity** from the private Super Admin jobs page to review records. Public browsing and failed login attempts do not create these activity records.

Run `php artisan test --filter=UserActivityTest` to check activity logging, role restrictions and résumé replacement. Run `php artisan test` for the broader feature suite. On the deployed instance, use test accounts to check signup verification, password reset, résumé upload, application submission, employer access and Super Admin permissions. Verify live SMTP separately, and test any enabled payments, bot protection and scheduled tasks in their corresponding service environment.

## Local MongoDB activity pilot

This optional setup stores new activity events in MongoDB. SQLite or MySQL continues to handle accounts, authentication, jobs, résumés and applications. Run normal SQL migrations first. Use a separate local copy and a dedicated MongoDB database tied to that copy; user IDs are linked to the matching SQL database. Existing activity events stay in SQL. Successful signups and profile edits also sync account details to the separate MongoDB `users` collection. That collection uses the SQLite account ID as its document `_id`. It stores contact and registration profile fields and excludes passwords and tokens. Run `php artisan jobpakdo:mongo-sync-users` to backfill existing accounts or retry a failed sync. Re-running the command updates records by ID. The Super Admin activity screen shows the selected store. Account exports include activity from both stores when MongoDB mode is active.

1. Start your local MongoDB server and verify PHP can load the matching MongoDB extension with `php --ri mongodb`.
2. Keep `DB_CONNECTION=sqlite` in the copied backend's `.env`. Add the following lines (use your own local credentials in the URI if MongoDB requires authentication):

   ```dotenv
   ACTIVITY_STORE=mongodb
   MONGODB_URI=mongodb://127.0.0.1:27017
   MONGODB_DATABASE=jobpakdo_activity_local
   ```

3. Run `php artisan config:clear`, `php artisan migrate`, and `php artisan jobpakdo:mongo-activity-setup`. The setup command verifies the connection and creates the collection indexes.
4. Restart the backend, sign in once and open **Super Admin → User Activity**. In MongoDB Compass, open `jobpakdo_activity_local.user_activities` to check the event document.
5. To run the focused tests against a running local MongoDB server, set `RUN_MONGO_ACTIVITY_TESTS=1` in your shell and run `php artisan test --filter=MongoUserActivityTest`. The test uses a new temporary MongoDB database and test SQLite configuration.

Keep the original SQL-only copy for regular usage during the pilot. Account deletion cleans MongoDB activity and account documents when the pilot is enabled. Do not switch a deployment that holds real MongoDB activity back to SQL until you have handled those existing records.

## Applicant feedback leads

Candidates use their existing seeker account to apply. The application links to that account and uses the email already stored there. Candidates can opt in to email requests for feedback when they apply, or change the preference under Settings → Notifications.

In Admin → Users, select **Feedback leads** to see active candidates with a verified email, at least one application on file and an enabled feedback preference. The filter uses the current account email and stores no separate copy of the address. It does not send requests automatically.

Run the focused tests with `php artisan test --filter=ApplicationFeedbackTest`.

## 4. How things work

- **Roles**: `seeker`, `employer`, `admin`, `super_admin`. Enforced server-side by the `role:` middleware on every route group.
  Self-registration only allows seeker/employer. Suspended users are blocked immediately (tokens revoked).
- **Auth**: `POST /api/login` returns a Sanctum token → send `Authorization: Bearer <token>`.
  Tokens expire after 1 day (30 days with "remember me"). Login/register/reset are rate-limited.
- **Moderation**: Admin → Settings. With *Auto-approve* off, or *Require verification* on for unverified companies,
  new jobs wait in the moderation queue. User reports on jobs/posts also land there.
- **Plans** (no payment gateway yet): a user requests a plan → it appears as *Pending* in Admin → Subscriptions →
  admin clicks *Activate* after collecting payment. Free employers can keep `free_employer_job_limit` live jobs (default 3);
  free seekers can save `free_saved_jobs_limit` jobs (default 5). Both are editable in Admin → Settings.
- **Files**: resumes are stored privately (`storage/app/private`) and only downloadable by the owner, employers they applied to,
  or admins. Logos, covers, avatars and post/blog images are public (`storage/app/public`).
- **Email verification**: new accounts receive a six-digit code that expires after 10 minutes. Sign in, open `FRONTEND_URL/verify-email`, and enter the code or request a new one. With the local log mailer, look for the code in `storage/logs`. Until verified,
  users can browse but cannot apply, post jobs, post in the feed or message. Toggle in Admin → Settings → Moderation.
- **Premium perks for seekers**: new jobs are visible to Premium seekers first for `premium_early_access_hours` (default 24);
  advanced filters (minimum salary, date posted, verified employers); instant job-alert emails (free seekers get a daily
  email); Premium candidates are listed first for employers with a badge.
- **Payments**: with Razorpay keys set, *Upgrade* opens Razorpay Checkout; the payment is verified by signature and
  by webhook, the plan activates instantly, and a GST-inclusive invoice (`gst_percent`, default 18) is available to print.
- **Privacy**: users can download their data and delete their account from Settings → Privacy.
- **Maintenance mode**: Admin → Settings → General. The public API returns 503; admins keep full access.

## 5. API reference

All routes are prefixed with `/api`. Responses:

```json
{ "success": true, "message": "optional", "data": { }, "meta": { "page": 1, "per_page": 12, "total": 40, "total_pages": 4 } }
{ "success": false, "message": "Human readable error", "errors": { "field": ["..."] } }
```

### Public
| Method | Path | Notes |
|---|---|---|
| POST | /register | `role` (seeker\|employer), name, email, password (8+, letters+numbers), phone, city, experience_level · employer: company_name, company_size, industry |
| POST | /login | email, password, remember |
| POST | /forgot-password, /reset-password | email · token, email, password |
| GET | /jobs | `q`, `location` (comma list, "Remote"), `type` (comma list), `experience`, `category`, `remote=1`, `featured=1`, `company_id`, `sort`=relevance\|recent\|salary, `page`, `per_page` |
| GET | /jobs/{id} | job + company + similar jobs |
| GET | /companies, /companies/{id} | `q`, `industry` · profile with open jobs & posts |
| GET | /feed, /posts/{id}/comments | `company_id`, `page` |
| GET | /blogs, /blogs/{id or slug}, /faqs, /announcements, /plans, /stats, /settings/public | |
| GET | /ads · POST /ads/{id}/click | `placement` |
| POST | /contact, /newsletter | |

### Any signed-in user
| Method | Path |
|---|---|
| POST | /logout |
| GET / PUT | /me (profile incl. skills, experience, education, projects…) |
| PUT | /me/password, /me/preferences · POST /me/avatar |
| GET | /notifications, /notifications/unread-count · PATCH /notifications/{id}/read · POST /notifications/read-all |
| POST / DELETE | /posts, /posts/{id} · POST /posts/{id}/like (toggle), /comments, /share, /report |
| POST | /jobs/{id}/report · POST/DELETE /companies/{id}/follow |
| GET | /candidates/{id} |
| GET / POST | /conversations · GET /conversations/{id} · POST /conversations/{id}/messages |
| GET | /subscription, /subscription/invoices · POST /subscription/request, /subscription/cancel |

### Seeker
`GET /seeker/dashboard` · `GET /seeker/applications` · `POST /applications` · `DELETE /applications/{id}` ·
`GET /saved-jobs` · `POST|DELETE /jobs/{id}/save` · `GET|POST /resume` · `GET /resume/download` · `PATCH /resume/visibility` · `DELETE /resume/{id}`

### Employer
`GET /employer/dashboard` · `GET /employer/jobs` · `POST /jobs` · `PUT /jobs/{id}` · `PATCH /jobs/{id}/status` (live\|paused\|closed) · `DELETE /jobs/{id}` ·
`GET /employer/applications` (`status`, `job_id`, `q`) · `PATCH /employer/applications/{id}/status` (pending\|shortlisted\|interview+interview_at\|offer\|hired\|rejected) ·
`GET /employer/applications/{id}/resume` · `GET|PUT /employer/company` · `POST /employer/company/logo|cover` ·
`GET /candidates/search` (`q`, `experience`, `city`) · `GET /candidates/{id}/resume`

### Admin (`/admin/...`)
`dashboard`, `reports` · `users` (+`PATCH users/{id}/status`) · `employers` (+`PATCH employers/{id}/verify|suspend`) ·
`jobs` (+`PATCH jobs/{id}/feature|remove|restore`) · `moderation` (+`PATCH moderation/{id}` approve\|reject, `POST moderation/bulk-approve`) ·
`subscriptions` (+`POST` grant, `PATCH subscriptions/{id}` activate\|cancel) · `settings` (GET/PUT) · `contacts` ·
CRUD: `blogs`, `faqs`, `announcements`, `ads`

## 6. What changed from the previous version

- **Security**: added the `admin` role and role middleware — previously any logged-in user could call admin endpoints.
  Conversations are now private to their two participants. Resumes moved to private storage.
- **Fixed crashes**: missing `Company` model; `CompanyFollowController` was missing `<?php`; follows pointed at `users`.
- **New**: companies API, saved jobs, notifications, profile & settings, password reset, job edit/pause/close,
  application pipeline with interview scheduling, candidate profiles, plan requests & admin activation, moderation queue,
  reports/analytics, platform settings, contact inbox, ad tracking.
- **Consistency**: every endpoint returns the same JSON envelope; validation errors return 422 with field errors;
  unknown routes and missing records return JSON 404.
- Database changes are **additive migrations** (`2026_10_23_*`), so existing databases upgrade with `php artisan migrate`.
