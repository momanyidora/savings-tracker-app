# Deployment notes

## API on Render

Create a Render Blueprint from the repository and set `DATABASE_URL` to the production Postgres connection string. The API uses the `tsx` start command so the current workspace TypeScript imports run as authored.

## Web on Vercel

Set the Vercel root directory to `apps/web`, choose Next.js, and set `NEXT_PUBLIC_API_URL` to `https://<your-api-host>/api/v1`. Set the API's `WEB_ORIGIN` to the exact Vercel origin. For separate Render and Vercel hostnames, `COOKIE_SAME_SITE=none` requires HTTPS and can still be affected by browser third-party-cookie restrictions; a custom API and web domain under the same registrable domain is more reliable.

## Database migrations

The repository includes the generated Drizzle migration files and pnpm lockfile. Commit schema changes together with their generated migrations. Set `DATABASE_URL` locally to the intended database connection and run `pnpm --filter database migrate` to apply pending migrations.

Never run production migrations until the target database and migration changes have been reviewed and a backup is available.

## Scheduled jobs

The `/api/v1/cron/*` endpoints require the Render `CRON_SECRET` value in the `X-Cron-Secret` header. Schedule deadline sweeps and reminder sweeps hourly. The same protected route can accept a manually verified FX rate at `/api/v1/cron/fx-rate`.
