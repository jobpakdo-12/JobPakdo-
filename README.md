# JobPakdo

JobPakdo has a React/Vite frontend in `jobpakdo-frontend` and a Laravel API in `jobpakdo-backend`. This package starts from a fresh database and includes configuration templates.

## Push to GitHub

Extract the ZIP and open a terminal inside `jobpakdo-production`, where this README is located. Initialize Git and inspect the staged files before committing.

```sh
git init -b main
git add .
git status --short
git commit -m "Prepare JobPakdo for deployment"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

Keep real environment variables in hosting dashboards. If any secrets have already been committed or shared, rotate them before deploying.

## Laravel API on Render

1. Provision a persistent MySQL database accessible to Render. Use a fresh database and use the database provider's TLS settings when required.
2. Create a Render Docker Web Service from the repo with root directory `jobpakdo-backend`, Dockerfile path `./Dockerfile`, port `10000` (set `PORT=10000`), and health check path `/up`.
3. Add the settings from `jobpakdo-backend/.env.production.example` in the Render dashboard. Set real database credentials, a new production `APP_KEY`, and the current Google App Password in `MAIL_PASSWORD`. Generate the key with `php artisan key:generate --show` in a local backend with dependencies installed. Keep the same key on subsequent deployments.
4. Use a paid Render instance for Gmail SMTP on port 587. Attach a persistent disk at `/var/www/html/storage/app` for public uploads and private résumés. Set the pre-deploy command to `php artisan migrate --force`.
5. After the first deployment, use Render Shell to run `php artisan db:seed --force` and `php artisan jobpakdo:create-super-admin "support@jobpakdo.in"`. Use a new, private password at the prompt. Skip the demo seeder. Leave `ADMIN_EMAIL` and `ADMIN_PASSWORD` unset if you only want the Super Admin from the command.

## React frontend on Vercel

Import the same repository with root directory `jobpakdo-frontend`, framework preset **Vite**, and `VITE_API_URL=https://YOUR-BACKEND.onrender.com/api`. Keep the included Vercel configuration. Deploy, then set Laravel's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to the exact deployed frontend origin. Set `APP_URL` to the exact API origin. Update these values when attaching custom domains.

## Verify after deployment

Check `/up` and `/api/stats` on the API. Register from the deployed frontend, test validation, confirm the email code and password-reset link arrive, and verify that a regular account cannot access traffic reporting while the Super Admin can. Upload a test résumé and check it remains accessible after a redeploy. Enable additional provider settings only when ready to use them.

For local setup and the full configuration reference, see the frontend and backend READMEs.
# Job-Pakdo-
# JobPakdo-
