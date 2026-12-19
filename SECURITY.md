# Security

Wellora stores personal health data in SQLite. These notes describe the scoped auth model and remaining operational limits.

## Authentication

- The app no longer trusts a client-supplied `user_id` as the access-control key.
- `POST /auth/bootstrap` registers a device, stores a SHA-256 hash of a random token, and returns the raw token once.
- User-data routes require `Authorization: Bearer <token>` or the httpOnly `wellora_session` cookie set at bootstrap (used by the web app).
- Native clients keep the token in on-device storage and send it on every API call.
- Local development: run the API, call `/auth/bootstrap`, and pass the returned token. Interactive docs stay off unless `WELLORA_ENABLE_DOCS=true`.

## Network exposure

- `CORS_ORIGINS` defaults to `http://localhost:8080`. Wildcard `*` is rejected.
- Default Compose still publishes API `:8000` for local Expo. Production-like deploys should use `docker-compose.prod.yml`, which keeps the API on the internal network and serves it through nginx `/api`.
- nginx and the API send standard security headers (`nosniff`, `DENY` framing, referrer and permissions policies).

## Abuse controls

- In-memory rate limits apply to bootstrap, `/analyze_query`, export, and delete. They are per process and are not shared across workers.
- `/docs`, `/redoc`, and `/openapi.json` are disabled unless `WELLORA_ENABLE_DOCS` is set.

## Data and backups

- SQLite lives in the `wellora-data` Docker volume (`/data/wellora.db` plus WAL files).
- Back up by stopping writes or using SQLite's backup API, then copy `wellora.db`, `wellora.db-wal`, and `wellora.db-shm` together.
- Restoring an old copy rolls health data back. Device tokens live in the same database, so a restore also restores those sessions.
- `frontend/.env` is gitignored. Keep secrets and machine-specific API URLs out of git.

## Reporting

Report suspected vulnerabilities privately to the repository owner. Do not file public issues that include tokens, database files, or health records.
