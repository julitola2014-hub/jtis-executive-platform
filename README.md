# JTIS Executive Accountability Platform

Executive accountability, KPI reporting, board governance and school operations for Julitola International Schools.

- **Frontend:** React 19, Vite, Tailwind CSS v4 (`src/`)
- **Backend:** Express (`server.ts`, `server/`), JSON-file stores in `server/data/`
- **Shared domain logic:** `shared/` (KPI schema and scoring, board governance types), imported by both sides
- **Identity and database:** Supabase (Auth + Postgres). The server verifies the Supabase JWT and decides every role.
- **Database policies:** `supabase/migrations/`

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (Supabase URL and keys, `APP_URL`, `TERMII_API_KEY`, `AUTOMATION_API_KEY`, `AUDIT_HMAC_KEY`).
3. `npm run dev`. The app is served at http://localhost:3000.

## Checks

- `npm run lint` type-checks the project (`tsc --noEmit`)
- `npm test` runs the test suite
- `npm run build` produces the production bundle

## Accounts and roles

Roles come from Supabase `app_metadata.role` (only the service role can write it) or, for confirmed emails, from the staff directory in `src/data/authCredentials.ts`. Create or update accounts with `scripts/provisionSupabaseUsers.ts` (dry run first, then `--apply`).

See `AUDIT_REPORT.md` for the architecture audit and the change log.
