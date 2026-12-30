# SaveMate production runbook

## Deploy

1. Merge the reviewed change to `main`.
2. Watch Render build and API logs for a successful start.
3. Check the Vercel deployment and its configured `NEXT_PUBLIC_API_URL`.
4. Check `https://<api-host>/api/v1/health`.
5. Sign in with a designated test account and verify dashboard and transaction reads.

## Restore database

1. Follow [BACKUPS.md](./BACKUPS.md) to restore a provider snapshot to an isolated database.
2. Update the temporary API's `DATABASE_URL` to that database.
3. Run migrations and verify health, login, balances, and transaction history.
4. Only redirect production to the restore after confirming the restored data and recording the incident decision.

## Rotate secrets

- `SESSION_SECRET`: generate a fresh secret and redeploy. Existing sessions become invalid.
- `CRON_SECRET`: generate a fresh secret and update every scheduled caller.
- `DATABASE_URL`: rotate credentials in the database provider and update Render.
- `RESEND_API_KEY`: rotate with the mail provider and update Render.

## API returns 500

1. Check Render logs for the first stack trace and timestamp.
2. Check database-provider status and connection health.
3. If the issue tracks with the latest deploy, roll back the API release.
4. Confirm `/api/v1/health`, login, and a read-only dashboard request before closing the incident.

## Scheduled jobs

- GitHub Actions runs `/api/v1/cron/reminder-sweep` hourly. Configure repository secrets `SAVEMATE_API_URL` (API origin, without `/api/v1`) and `CRON_SECRET` (same value as the API service).
- The Render Cron service runs `/api/v1/cron/deadline-sweep` daily at 08:00 UTC. Its API URL and `CRON_SECRET` reference the web service through `render.yaml`.
- After changing either schedule, check the workflow or Render run log and confirm a successful response. These schedulers run different sweeps to avoid duplicate calls.
