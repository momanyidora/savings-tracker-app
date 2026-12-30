# Database backup and restore procedure

## Target

For the hosted MVP, use the managed Postgres provider's automated backups. Treat **24 hours RPO** and **4 hours RTO** as initial operational targets, not provider guarantees. Confirm the actual retention and point-in-time restore window in the selected provider before inviting users.

## Restore drill

Run a restore drill quarterly and after changing database providers:

1. Create a new isolated branch or database from a recent backup in the provider console.
2. Set `DATABASE_URL` for a temporary API process to that restored database.
3. Run the committed migrations, then check `/api/v1/health` and sign in with a designated test account.
4. Compare the account balance, goal allocations, and recent transactions with the expected snapshot.
5. Record the snapshot time, restore start/end time, issues, and measured RPO/RTO here.
6. Delete the temporary database after the drill.

No production restore drill has been performed yet. Record each completed drill below.

| Date | Snapshot time | Restore duration | Data point checked | Notes |
| --- | --- | --- | --- | --- |
| Pending | — | — | — | Complete before production launch |
