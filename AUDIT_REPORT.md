# JTIS Executive Accountability Platform: Architecture & Codebase Audit

Audit date: 23 November 2026. Source: `jtis-executive-clean.zip`.

Method: static inspection only (unzip, read key files, import graph). `tsc --noEmit` was run later, during Phase 0, and passed cleanly at baseline (TypeScript 7.0.2, exit 0). "Unreachable" below means "not reachable by import from `src/main.tsx` or `server.ts`", not "proven unused at runtime". Verify before deleting.

> **Corrections since the first version of this audit**
> - The "broken import" `server/studentStore.ts -> ../types` was a false positive. It sits inside a template string that generates a file, not in a real import. `tsc` is clean.
> - The first install failed with an `ERESOLVE` peer conflict: `esbuild@^0.25` (devDependency, also pinned by `drizzle-kit`) conflicts with `vite@8`'s optional peer `esbuild ^0.27 || ^0.28`. Removing `drizzle-kit` (Phase 1) and the pinned `esbuild` resolves it.
> - `typescript ^7.0.2` does exist (7.0.2 installs).
> - Extra findings from the deeper Phase 1 read are marked **(new)** below.
> - **`pg` is not Drizzle-only.** `OperationsMetricsEngine.js` (a plain `.js` file at the repo root, mounted by `server.ts`) talks to Postgres directly through `pg` and a `DATABASE_URL`. I removed `pg` by mistake in Phase 1 and the real server boot caught it (`tsc` cannot see `.js` files). `pg` is restored. (Corrected in Phase 4: the pool was never queried; `pg` has since been removed.)
> - **Mongoose was not just a dead dependency.** About 20 files imported it, with ~45 `readyState` branches. It never connected (so those branches never ran), but removing it was a real refactor, not a `package.json` edit.

---

## 1. Directory & module map

**Root:** `server.ts` (Express, 341 KB, 8,335 lines), `server/` (domain backend), `src/` (React 19 + Vite + Tailwind v4), `supabase/`, `data/`, `public/`, plus AI Studio leftovers (`.aistudio/`, `metadata.json`, the README banner, `DISABLE_HMR` in `vite.config.ts`).

| Folder | What it actually does |
|---|---|
| `src/db` | Optional Cloud SQL (Postgres via Drizzle). `schema.ts` has `users`, a JSONB `institutional_stores` mirror of `server/data/*.json`, and normalized `school_reports`, `budget_vouchers`, `accountability_issues`. `cloudSqlSync.ts` hydrates and writes through only if `SQL_HOST`, `SQL_USER`, `SQL_DB_NAME` are set. `users.ts` upserts by Firebase UID. |
| `src/frontend` | Two one-line re-export shims pointing at `components/auth/*`. Nothing imports them. |
| `src/lib` | `firebase.ts` (client Auth + Google provider) and `firebase-admin.ts` (verifies ID tokens). |
| `src/middleware/auth.ts` | `requireAuth`, a Firebase bearer-token check. Used by only 3 routes. |
| `server/middleware` | `auth.ts` (`extractAuthSession`, overseer scoping) and `deleteGuard.ts`. |
| `src/services` | `complianceStorage.ts` (Supabase Storage upload of roster archives) and `web3forms.ts` (contact form). |
| `server/services` | `smsGateway`, `reportNotifier`, `weeklyDigestGenerator`, `audioTranscriptionService`, `emailMigrationScraper`. |
| `src/types` | `index.ts` (41 KB shared types), `boardGovernance.ts`, and a `kpiSchema.ts` that re-exports from `server/`. |
| `src/utils` | Frontend helpers (section 3). |
| `server/utils` | `safeScrubHOD.ts` only. |
| `supabase/migrations` | One migration: `compliance_logs` plus the private `roster-compliance-archives` bucket and its policies. |
| `src/context` | `SchoolContext.tsx`, 7,931 lines. All client state, login, localStorage persistence and API hydration (78 fetch calls). |
| `src/data` | 714 KB of mock and seed data (`mockLearners.ts` alone is 380 KB) plus `authCredentials.ts`. |
| `src/components` | About 25 feature folders: executive, operations, people, hr, healingbay, academic, accountability, and more. |
| `server/routes`, `controllers`, `models`, `scripts` | Express route modules, form handlers, Mongoose models, seed and sync scripts. |

Rough size: 319 files outside `node_modules`; 156 reachable from `main.tsx`, 68 from `server.ts`.

---

## 2. Backend & dependency conflict check

There was no single backend. Three auth layers and three persistence layers overlapped.

**Auth (as received)**

| Layer | Status |
|---|---|
| Credential directory in `data/authCredentials.ts` plus `SchoolContext.login()` | Primary. SHA-256 hash check in the browser. |
| Supabase Auth `signInWithPassword` | Wired into `login()`, additive: success on either Supabase or the local hash let you in. |
| Firebase Google Sign-In | Wired via the Google button in `LoginPage.tsx`. |
| Firebase Admin `requireAuth` | Guarded only `/api/auth/session` and the two `/api/cloudsql/*` routes. |

**Persistence (as received)**

| Layer | Status |
|---|---|
| JSON files (`server/data/*.json`, `data/*.json`) | The real system of record. |
| Browser localStorage | Heavily used as cache and source. |
| Cloud SQL / Drizzle | Optional mirror, dormant unless `SQL_*` env vars exist. |
| Supabase | Auth and Storage (roster compliance archives) only. |
| Mongoose | Effectively dead: `mongoose.connect` appears only in a seed script. |

**Dependency status (by import search)**
- Unused: `motion`, `@resvg/resvg-js`, `autoprefixer` (no PostCSS config; Tailwind v4 uses the Vite plugin).
- Removable once a stack is chosen: `mongoose` (+ `server/models`), and Firebase or Supabase.
- Misplaced: `drizzle-kit` is a dev tool in `dependencies`.
- Still needed: `@google-cloud/storage` (`medicalRecords.ts`), `@google/genai`, document/mail/PDF libraries.

**Problems found (from reading the code, not exploited)**

1. **Server authorization trusted client input.** `extractAuthSession` read role and ID from headers (`x-user-role`), body, or query string. `?bypass=true` / `?preview=true` promoted a request to Chairman, and **a request with no identity at all defaulted to Chairman**. **(new)** `requireExecutiveIngestionAuthority` defaulted unknown callers to "Admin Officer", which is on the ingestion-authorized list.
2. **Hardcoded backdoor passwords in the client bundle.** `SchoolContext.login()` accepted about 14 literal passwords (`chairman2026`, `admin2026`, and others). **(new)** The browser also treated every request from `localhost`, an iframe, or `*.run.app` as Chairman (`getStoredAuthContext`), and sent `bypass=true`, `preview=true` and `Bearer <role>` on every call.
3. **`dispatchCrisisSmsAlert` marked `DELIVERED` without sending.** It only did a `console.log`.
4. **Supabase RLS was wide open.** Policies on `compliance_logs` and the storage bucket used `USING (true)`; the anon key was committed in `.env.example` and as a code fallback.
5. **Student and medical data in `public/`.** `public/assets/aistudio/` held a 3.4 MB live backup (includes medical archive endpoints), the student register CSV and a results CSV. Vite copies `public/` into the build.
6. **Sensitive-looking files in the repo.** `data/auth_passwords_store.json`, `password_reset_tokens.json`, `server/data/n8n_config.json` (has an `apiKey` field), and three roughly 1.2 MB recovery checkpoints.
7. **Termii key in the browser.** `smsService.ts` read `VITE_TERMII_API_KEY` and fell back to calling Termii directly.
8. **Frontend and server are coupled both ways.** `src/types/kpiSchema.ts` re-exports `server/kpiSchema`; `server/boardGovernanceStore` imports from `src/`.
9. **(new) Hardcoded automation keys.** `authVisibilityMiddleware.ts` accepted `jtos_n8n_sec_9f8b4e72a1d6c8e3` as a literal fallback, plus a fourth key (`jtos_live_sec_prod_n8n_77a9c2`) that was always valid. Keys were also accepted in the `?apiKey=` query string.
10. **(new) Password reset was an account-takeover path.** `/api/auth/forgot-password` returned the reset token in its response and the UI auto-filled it, so anyone who knew a staff email could reset that account's password.
11. **(new) Board minutes could be ratified through the generic update route.** `updateBoardMeeting` spread arbitrary fields, so `PUT /api/governance/board-meetings/:id` with `ratification` or `status: "Minutes Ratified"` bypassed the ratify endpoint entirely.
12. **(new) CORS reflected any `Origin` with credentials allowed.**
13. **(new) `/api/export-code` and `/api/download-code`** export source code and were reachable without a verified identity.
14. **(new) Dashboards substituted hardcoded counts (301 students, 63 staff)** when `isGoogleAiStudioPreview()` was true, which includes any `*.run.app` production host. Not an auth issue, but it means a live deployment can show invented headcounts. The `<= 14 → 301` masking in three dashboards is still present after Phase 1 and needs a decision.

---

## 3. Domain logic inventory (preserve all of this)

**Board governance** (`src/types/boardGovernance.ts`, `server/boardGovernanceStore.ts`, 8 `/api/governance/*` routes)
- `BoardMeeting` model: status (Scheduled → In Session → Adjourned → Minutes Ratified → Archived), meeting types, confidentiality levels, quorum, agenda, resolutions with vote breakdowns, action items, attendance.
- Ratification generates a SHA-256-based digital seal and a `GOV-CERT-YYYY-####` reference.
- The 8 official board members are hardcoded, including contact details.

**kpiSchema** (`server/kpiSchema.ts`, 1,735 lines, Zod)
- Framework version `2026.10-Q4-DECISION-FIRST`, Africa/Lagos date resolution, accountable-metrics catalog.
- Six daily-log schemas with validate-and-score: Admin Officer, Fleet Ops, Fleet Data, Academic Lead/HOD, Ops Support, Head of School. Thresholds in the `*_STANDARDS` constants (internal pass rate ≥ 0.85–0.90, external ≥ 0.75, attendance ≥ 0.70).
- Double-loop teacher appraisal, multi-department aggregation, and the **Master Performance Index**: 40% daily KPI + 40% observation rubrics (5-point score normalized to 100) + 20% compliance timeline. Bands: ≥90 Exemplary, ≥80 Commendable, ≥70 Satisfactory, below 70 Executive Intervention Required.

**WhatsApp** (`src/utils/whatsappService.ts`): phone validation and sanitization, `wa.me` deep links only. No WhatsApp Business API; it cannot send or track delivery.

**SMS**
- `src/utils/smsService.ts`: Nigerian number normalization, bulk and welcome SMS via Termii.
- `server/services/smsGateway.ts`: emergency routing to ED, Chairman and Proprietress from env vars, with a placeholder-number safeguard.
- `/api/sms/send` and `/api/sms/bulk` in `server.ts` call Termii server-side.

**PrintLayout**: `src/index.css` imports `src/PrintLayout.css`. `src/styles/PrintLayout.css` is an unused duplicate. The five `.print-*` logo classes are not referenced by any component, so the file looks like a leftover. Print output is handled by `PrintExecutiveHeader.tsx` and `printExecutiveEngine.ts`.

**utils/***
- Live: `apiResolution` (`appFetch`; 35 importers), `authVisibility` (role-based redaction; 14), `executiveBriefingGenerator` (WAT dates, academic week from 2026-09-20; 10), `dataIntegrity` (60-minute edit window), `academicSessionUtils` (term hardcoded to First Term), `retentionForecast`, `retentionPdfExport`, `cryptoAuth`.
- Unreachable: `medicalReferralPdf.ts`, `timeUtils.ts` (duplicates `server/timeUtils.ts`).

**Server domain also to keep:** `executiveAccountability.ts`, `authVisibilityMiddleware.ts`, `deleteGuard.ts`, `unifiedApprovals` / `unifiedSubmissions` routes, `hrSuite`, `medicalRecords`, `fleet`, `vouchers`, `reportNotifier`, `weeklyDigestGenerator`.

---

## 4. Refactor & UI plan

"Hallmark" and "UI-UX Pro Max" were not specified in enough detail to apply directly; the plan uses the standing design rules (no purple/violet/indigo, display + body font pairing, Lucide icons, no glassmorphism blobs, asymmetric layouts, GSAP + Lenis motion respecting `prefers-reduced-motion`, a 320–1440 px / focus / WCAG / 8-state check per screen).

**Phase 0: safety net**
1. Git baseline, `npm install`, `tsc --noEmit`.
2. Smoke tests for `kpiSchema` scoring, board ratification, phone/SMS normalization.
3. Move sensitive files out of the repo and `public/`; rotate any real secrets.

**Phase 1: auth**
4. Supabase JWT verified by the Express server only; server decides the role.
5. Remove hardcoded passwords and client-supplied identity overrides.
6. Crisis SMS sends for real and logs the true status; no browser-side Termii key.
7. Quorum and role enforcement on ratification.
8. Tighten Supabase RLS.

**Phase 2: dead weight**
9. Delete `src/frontend`, `src/kpiSchema.ts`, `src/styles/PrintLayout.css`, `Login.tsx`, `ContactInquiryModule`, `Web3ContactModal`, `ExamClearanceGateModule`, duplicate root HTML/JS files, `.aistudio/`, and unused `motion`, `@resvg`, `autoprefixer`.
10. Archive seed scripts; move `kpiSchema` and `boardGovernance` types to a `shared/` folder.

**Phase 3: UI re-skin on `#0a3a26` green and gold**
11. Rework tokens in `src/index.css` first. It remaps `indigo` to plum-violet, with about 1,670 `indigo-*` and 610 `purple-*` class uses, which conflicts with the no-purple rule. Replace with a green primary and a gold accent.
12. Keep Fraunces + Plus Jakarta Sans; cut `font-mono` (about 824 uses) back to numeric and code contexts.
13. Reduce the 84 gradients and 127 `backdrop-blur` uses; replace hardcoded badge colors with tokens.
14. Redesign by surface: login, then Chairman and Executive dashboards, then board governance, then HR and people. Keep every route, form and handler.
15. Per-screen check: 320–1440 px, focus states, WCAG contrast, the eight component states, and a 1–5 score on Philosophy / Hierarchy / Execution / Specificity / Restraint / Variety.

---


---

## 5. Phase 0 and Phase 1 change log (24 November 2026)

Verification at the end of Phase 1: `tsc --noEmit` clean (exit 0), `npm test` 37 of 37 passing, `vite build` succeeds, a clean `npm install` works with no `--legacy-peer-deps`, the RLS migration was executed and exercised in an embedded Postgres, and the real server was booted and probed over HTTP. **Not verified:** anything against your real Supabase project (no network access to it from here), so a signed-in login with a real JWT has not been exercised end to end.

### Phase 0: safety net and hygiene
- Git baseline commit, then one commit per step.
- Characterization tests for KPI scoring (Master Performance Index and Admin Officer log) and SMS/WhatsApp number handling, run **before** any change.
- Moved to the gitignored, never-served `_archive_private/`: `public/assets/aistudio/` (live backup, student register CSV, results CSV, report files), `data/auth_passwords_store.json`, `data/password_reset_tokens.json`, `server/data/n8n_config.json`, the three recovery checkpoints and the roster CSV. `.gitignore` now covers them and the runtime copies. `studentStore.ts` and the roster sync script were repointed so recovery still works.
- **Rotate:** the live `n8n_config.json` apiKey was identical to a literal hardcoded in source. Treat it as public.

### Phase 1: identity, governance and messaging
**Identity (server is the only authority)**
- New `server/auth/identity.ts`. Every `/api` request is scrubbed of client-supplied identity, then verified: a Supabase JWT (checked with Supabase, cached 60 s) or a configured automation key. Role order of trust: `app_metadata.role` (only the service role can write it), then the staff directory matched on the **confirmed** email, then least-privilege `Staff`. No identity means 401. There is no default role.
- Removed: the "no identity means Chairman" default, `?bypass`, `?preview`, `x-user-role`/`x-user-*` headers, `Bearer <role>`, the "unknown caller means Admin Officer" default, `?apiKey=` query keys.
- Public allowlist only: `GET /api/health` and the website form POSTs. Everything else needs a verified caller.
- Automation keys are environment-only (`AUTOMATION_API_KEY`). The three literal keys and the always-valid fourth key are gone. n8n outbound broadcasting is off until `N8N_WEBHOOK_URL` and `N8N_API_KEY` are set.
- Client: `appFetch` sends only the Supabase Bearer token (no role, id, preview or bypass). Browser sessions are no longer read from localStorage. `isGoogleAiStudioPreview()` is now always false, so there is no preview/auto-Chairman mode. The app remounts on sign-in or sign-out, so data loaders always run with the right token.
- All 13 hardcoded client passwords removed, along with the 13 SHA-256 password hashes in `authCredentials.ts`. Login is Supabase only. Google sign-in now goes through Supabase OAuth (the provider must be enabled in the dashboard).
- Password recovery rebuilt on Supabase's emailed link. The old flow that returned the reset token to the requester (account takeover by email address) is deleted. Self-service password change re-checks the current password. Changing another person's password from the browser is no longer possible.
- Raw `fetch('/api/...')` in 10 components was converted to `appFetch`. They only worked before because the server treated everyone as Chairman.

**Removed stacks:** Firebase (`firebase`, `firebase-admin`, `src/lib`, `src/middleware`, config file), Drizzle and Cloud SQL (`src/db`, `drizzle-orm`, `drizzle-kit`), Mongoose (`server/models` Schemas, ~45 dead `readyState` branches, 2 seed scripts), plus the unused `motion`, `@resvg/resvg-js`, `autoprefixer` and the pinned `esbuild` that caused the install conflict.

**Governance**
- Ratification requires the verified role **Chairman** (assumption: confirm with the Board, edit `BOARD_RATIFIER_ROLES`) and quorum: voting members recorded present (in person or virtual) at least `quorumRequired`. It cannot be repeated. `ratifiedBy` comes from the session, not the request.
- Closed a bypass: `PUT /api/governance/board-meetings/:id` used to accept `ratification` and `status: "Minutes Ratified"` directly. System fields are now stripped, and creation cannot start ratified.
- Ratified minutes are sealed: only action items and archiving can change; attendance is locked.
- All board routes require a board-access role (Chairman, Executive Director, Proprietress, Head of School). Dockets are marked "Strictly Confidential - Board Only".
- The screen used to mark minutes ratified locally and say "success" even if the server refused. It now shows ratified only when the server accepts, and surfaces the refusal reason.

**SMS**
- New `server/services/termiiClient.ts`. The key and sender ID are server-only (`TERMII_API_KEY`). Statuses are honest: `SENT` (accepted by Termii, **not** a handset receipt), `FAILED`, `NOT_CONFIGURED`. `DELIVERED` is reserved for a real delivery receipt, which is **not implemented**.
- `dispatchCrisisSmsAlert` now really sends. The **live** crisis path (`triggerCrisisAlert`, which `dispatchCrisisSmsAlert` was never wired into) also faked `DELIVERED`; it now records `QUEUED`, sends, and writes the real per-recipient result back to the crisis record.
- `/api/sms/send` and `/bulk`: admin-level roles only, server key and sender only, at most 500 recipients and 1,000 characters. The browser no longer reads `VITE_TERMII_API_KEY` or calls Termii directly.
- Numbers are normalized to `234XXXXXXXXXX` before sending (local `0803…` would have been rejected). Also fixed `+234 (0) 803…` producing an invalid number.

**Other hardening found on the way**
- `/api/export-code` zipped the whole tree (including `.env`, student and medical data) into `public/downloads`, which was served without authentication. Disabled (410), and the `/downloads` static mount removed.
- `/api/compliance/download/:fileName` had a path-traversal hole (`../` could read files such as `.env`). Fixed and restricted to ingestion roles.
- CORS no longer reflects any origin; it allows only `APP_URL`, `ALLOWED_ORIGINS` and localhost outside production.
- Audit-tamper simulation, automation config and test-broadcast routes restricted to top-tier roles.
- RLS (`supabase/migrations/20261124_tighten_rls.sql`): `compliance_logs` and the `roster-compliance-archives` bucket are readable and insertable only by signed-in ingestion authorities (role read from `app_metadata`), with no update or delete (append-only). Tested as anon, Teacher, a user-editable `user_metadata` role claim, and Chairman.
- `.env.example` rewritten with no real values and every variable the code reads.

### Before you deploy (required)
1. **Provision users.** Run `scripts/provisionSupabaseUsers.ts` (dry run first, then `--apply`) from a trusted machine with `SUPABASE_SERVICE_ROLE_KEY`. Without it, people who have no Supabase account (the old local-hash login worked without one) are locked out, and the RLS policies see no role. New accounts get an unusable random password; each person uses "Forgot password".
2. In Supabase: turn off public sign-ups, enable the Google provider if you want it, set the redirect URL to `APP_URL`, and apply the migration.
3. Set the new environment variables, rename `VITE_TERMII_*` to `TERMII_*`, and rotate the n8n key.
4. If production had `SQL_HOST` set, Cloud SQL data was being mirrored. That mirror is now gone; confirm before deploying that the JSON files are current.
5. Existing n8n workflows that sent the key as `?apiKey=` must send the `X-API-KEY` header.

### Open items and decisions for you
- **Role management is still static.** The server resolves roles from `app_metadata` or the directory in code. Accounts added through the Settings UI exist only in the browser, so they get `Staff` on the server until a role-admin endpoint (service role) is built.
- **Persistence is still JSON files.** Supabase Postgres is the chosen target, but no data migration was done in Phase 1.
- **`AUDIT_HMAC_KEY` default is public.** Still the fallback (with a startup warning) so existing ledger seals keep verifying. Set it and re-seal to make the ledger tamper-evident.
- **Seed data in the crisis history.** A fabricated resolved incident (Lekki corridor, 2026-10-11) is seeded into the crisis log. Not removed.
- **Headcount masking** (`<= 14 → 301`) remains in three dashboards.
- `OperationsMetricsEngine.js` falls back to `postgres:postgres@127.0.0.1` when no `DATABASE_URL` is set. Point it at Supabase Postgres and drop the default.
- The public website form POST writes to disk without authentication (intended) and has no rate limit.
- `server.ts` ignores the `PORT` variable and listens on 3000.
- Components still build legacy `x-user-role` headers (about 75 occurrences); `appFetch` strips them. Remove in Phase 2.
- `switchRole`/`switchUser` remain (blocked while signed in) and role-badge colors are still violet/indigo (Phase 3).

---

## 6. Phase 2 and Phase 3 change log (25 November 2026)

Verification: `tsc --noEmit` clean, `npm test` 39 of 39, `npm run build` succeeds. The three redesigned screens were rendered in headless Chromium (with a mocked signed-in session and API) at 1440, 768 and 320 px: no horizontal overflow and no runtime errors. **Not verified:** a real login against Supabase in a browser, and the other ~190 screens (see "Left for later").

### Phase 2: cleanup and decisions
- Removed (each is recoverable from git history, and a copy of the removed files is in `_archive_private/removed_in_phase2/`): `.aistudio/`, `metadata.json`, `src/frontend`, `src/kpiSchema.ts`, `src/types/kpiSchema.ts`, `src/styles/PrintLayout.css`, `src/utils/timeUtils.ts`, `src/components/auth/Login.tsx`, `ContactInquiryModule`, `Web3ContactModal`, `ExamClearanceGateModule`, the root `BeautifiedExecutiveConsole.html`, `LatenessDashboardChart.{html,js}`, `VoucherProcessor.js` (and the two copies in `public/`), `server/index.ts`, `server/models/User.ts`, and four one-off seed/sync scripts. `motion`, `@resvg/resvg-js`, `autoprefixer` and the pinned `esbuild` were already gone in Phase 1; `depcheck` reports no unused packages.
- New `shared/` folder holds `kpiSchema.ts` and `boardGovernance.ts`, imported by both `src/` and `server/`. The Mongoose-named export in `kpiSchema` is now `AccountableMetricRecordDefinition`.
- `BOARD_RATIFIER_ROLES` is now **Chairman and Executive Director** (quorum still required). Tests cover both roles, the roles that remain refused, and ED-plus-no-quorum.
- The Executive Director's directory email is now `julitola2014@gmail.com` (directory, mock data, alert-email defaults, `users_store.json`). Tests confirm that account resolves to `usr-director` with or without `app_metadata`, and that matching ignores case.
- README rewritten (the AI Studio banner is gone); the AI Studio `DISABLE_HMR` block is gone from `vite.config.ts`.

### Phase 3: green and gold
- **Tokens.** `src/index.css` now defines `jtis-50…950` (dark green; 800 is `#064e3b`, 900 is `#0a3a26`) and `gold-50…950`. The default `indigo`, `purple`, `violet` and `fuchsia` palettes are switched off, so those classes cannot return by accident. The plum override, plum crown, body gradient washes, blurred glass header and gradient text are gone. Each step from 500 up has at least the contrast of the indigo or purple step it replaced (jtis-600 is 6.6:1 and gold-600 is 5.0:1 on white).
- **Migration.** 1,575 `indigo-*` classes became `jtis-*`, 611 `purple-*` became `gold-*`, 68 gradient stops became `jtis-*`, 22 violet hex colours were remapped, and 0 violet-family classes remain. The only violet hex values left are in `src/assets/school-logo.svg`, which is the school crest artwork and was not recoloured.
- **Badges.** Role and avatar colours in `authCredentials` and `boardGovernance` use the new tokens, and any that failed AA with white text (amber, orange, emerald, teal, sky) were replaced.
- **Type.** Fraunces, Plus Jakarta Sans and JetBrains Mono are now **self-hosted** (`@fontsource-variable`), replacing the Google Fonts link, so typography no longer depends on a third party being reachable. `font-mono` was removed from 367 elements that contain words (labels, names, headings, prose) and kept on 436 that hold figures, dates and codes (the cert reference `GOV-CERT-*` is explicitly mono). It was decided by an AST rule, not by hand, so expect a few misses.
- **Login.** New markup, all state and handlers kept: solid forest panel with one gold spine, 44 px fields, sentence-case labels, `role="alert"`/`role="status"` messages, labelled password toggles, no blur, no gradient orbs, no glass card. Stale copy about "reset tickets" is corrected.
- **Executive Accountability Dashboard.** Header rebuilt: one filled primary action (Run compliance audit), the rest outlined; lens switcher is a real tablist; the governance sub-navigation uses Lucide icons instead of emoji. 84 class strings were cleaned (tracked uppercase labels, oversized radii, stacked shadows, blur).
- **Board Governance.** Four identical metric cards became one ruled summary strip. New **quorum meter**: one seat per voting member with a gold tick at the quorum threshold. The section nav is a tablist. Registry rows are keyboard-operable. The Ratify button is disabled, with the reason written beside it, when quorum is not met or the user is not the Chairman or ED (the server still enforces both). "Ratified Resolutions" was relabelled "Resolutions logged", because it counted every resolution.

### Found while redesigning (needs your decision)
1. **The three executive lenses show hardcoded figures** (`edExecutionMetrics`, `chairmanGovernanceMetrics`, `proprietressHealthMetrics`: 100%, 96.5%, 98.2%, 6.8%, 96.2%… plus fixed 7-day trend arrays), presented as live compliance. The lens tabs themselves carried invented figures; those were removed. A one-line notice now sits above the lens panels saying they are fixed reference figures. Delete it once the panels are wired to real KPI data. The "Live Fleet Operations" tiles (100% Ready, 1 Incident, 14 Minutes) look hardcoded the same way and were not changed.
2. **Impossible attendance in the Automated Executive Briefing.** It computed "staff attendance 133.3% (84 of 63 expected)" and "298 of 301 learners" from the hardcoded `OFFICIAL_REGISTRY_*` constants (63 and 301) instead of the real roster, while the navigation next to it said 84/87 on duty. Not changed: the correct source for "expected staff" is your call.

### Left for later
- 942 lines app-wide still use tracked uppercase labels, 117 lines in 43 files still use emoji as icons, and `blue/sky/teal` accents were left where they carry data meaning. Only the three screens above were cleaned.
- Class-string whitespace in the two big screens was normalized by a script, so a few multi-line template literals lost their indentation. It is valid and renders correctly; run a formatter when convenient.
- Roughly 75 legacy `x-user-role` header constructions remain in components (stripped by `appFetch`).
- Other screens now carry the new palette and tokens but not the new structure.

---

## 7. Phase 4 change log (wiring real operational data)

Verification: `tsc --noEmit` clean, `npm test` 60 of 60, `npm run build` succeeds. The dashboard was rendered in headless Chromium against (a) the overview computed from your real data stores and (b) an empty database, at 1440 and 320 px. **Not verified:** a signed-in session against the real Supabase project in a browser.

**Your message had two unfilled placeholders** (`[INSERT YOUR EXPECTED STAFF COUNT]` and `[INSERT YOUR CURRENT STUDENT COUNT]`). No number was substituted. Counts are now read from the rosters. For reference, the live stores currently hold 301 active learners and 63 active staff, so the old constants happened to match the rosters; they were not the cause of the bad percentages.

### 1. Briefing headcounts and attendance
- **The real cause of "133.3% (84 of 63)"** was not only the constant. The old code invented attendance: 98.0% student attendance and 298 present when nothing was logged, and staff present as `0.966 × total` whenever the record was small, then divided one record's numerator by a different record's denominator. All of that is removed.
- New `server/executiveMetrics.ts` computes the census from the stores. `src/utils/census.ts` does the same for the three dashboards that work from the in-session attendance record. Rules: roster counts are real; attendance comes only from a logged record; each rate uses the numerator and denominator of the same record, so it cannot exceed 100% (an inconsistent record is capped and flagged); no record means `null` and the screen shows "—".
- The briefing is rebuilt (`buildExecutiveBriefing`). It no longer says operations are "verified", no longer projects retention ("95.8% baseline, 97.6% with route optimization" was a constant), and says plainly what has not been reported.
- Same fix applied to `DailyBriefingSummary`, `GeneralSchoolDashboard` and `ChairmanExecutiveDashboard`: roster counts, real current-term retention (registered minus inactive), and the invented retention forecasts, trajectory sparkline and "97.3%" strings removed. `OFFICIAL_REGISTRY_*`, `isGoogleAiStudioPreview` and the 301/63 cache-staleness rules in `SchoolContext` are gone.

### 2. Lenses and fleet tiles on real data
- New `GET /api/executive/overview` (Chairman, Executive Director, Proprietress, Head of School). Money figures are masked for roles without financial authority. The temporary reference-data banner is removed.
- Every figure is either computed from records or shown as "—" with "No records synced yet" and the reason. Computed from real stores: on-time staff arrival (07:45 WAT, last 7 days), fee collection, vouchers awaiting decision, learners with a balance, learners on the roster, issues resolved, vehicles/pending logs/trips (last 30 days), and Healing Bay counts. Targets are the ones your original code stated (fee ≥ 95%, punctuality ≥ 95%, observation 100%, budget corridor ±5–10%, geo-fence 100%, clinic ≤ 10 min).
- **Not connected, shown as awaiting:** classroom observation coverage, fleet route/GPS compliance, budget variance, clinic response time, statutory audit and ministry accreditation, year-on-year growth, parent satisfaction, teacher retention, meal-service inspection. There is no stored data behind them.
- The drill-down no longer shows invented 7-day trends, personal names or a hardcoded "Compliant"; it shows the figure, target, equation, source and newest record date.
- **First real finding:** the dashboard said fee collection was 96.2% and "Compliant". The learner records give **75.9%** (₦54.4M of ₦71.7M invoiced, 250 learners), flagged Below target. Confirm that `invoiceAmount` on the learner records is the figure you consider "invoiced" for the current term.
- **Supabase Postgres:** the lenses are *not* backed by Postgres. All operational data is in JSON stores; `compliance_logs` is an audit trail of roster-archive uploads and holds none of these metrics. Moving the stores to Postgres is still undone. Only `loadExecutiveInputs()` would need to change.

### Correction
The Phase 1 audit said `OperationsMetricsEngine.js` "talks to Postgres directly". It created a `pg` Pool but nothing ever queried it (every handler reads JSON). The pool, its default `postgres:postgres@127.0.0.1` connection string and the `pg` package are removed.

### Critical finding fixed: real personal data was shipped to every browser
- `server/studentStore.ts` rewrote `src/data/mockLearners.ts` with the live roster on every save, so each build compiled all learners (names, parents, phone numbers, fee balances) into the public JavaScript bundle. `src/data/mockStaffMembers.ts` held all 63 staff. Before the fix, all 317 learner/parent names and all 109 parent phone numbers were in the bundle verbatim.
- Fixed: both files now export empty arrays, the write-back is removed, and the originals are in `_archive_private/removed_in_phase4/`. After the fix, 0 of 109 parent phone numbers and none of the learner or staff-roster entries are in the bundle.
- **Do this:** if any build from before this fix has been deployed, treat that data as exposed. Notify according to your data-protection obligations (for Nigeria, the NDPA), and clear CDN and browser caches.
- **Still in the bundle:** `authCredentials.ts` lists about 13 senior leaders (names, emails, phone numbers, roles) because the client uses it for tab permissions. 18 real names remain. Serving that profile from `/api/auth/me` instead is the right fix and is not done.
- **Related, not changed:** the client caches the learner and staff rosters in `localStorage`, and logout does not clear them, so the next person at a shared computer could read them. Clearing on logout risks losing unsynced local-only work, so it needs a decision.

### 3. Polish
- Prettier added (`.prettierrc.json`, `npm run format`) and run on the two large screens and the new tile component. The class-string indentation damage is gone.
- Emoji replaced: 41 with Lucide icons and 16 stripped from strings, across 22 files. Two emoji remain, in source comments. The arrows and ✓/✕ glyphs are typography and were kept.

### Still open
- The document parser and the form submission handler invent attendance defaults on ingest (`isPrimary ? 109 : 253/301`, `staffPresent = 27 : 87`, `|| 18`). They write fabricated numbers into reports. Not changed.
- About 940 tracked-uppercase label lines remain outside the three redesigned screens.
- "Target capacity 350" appears in `DailyBriefingSummary`; it looks like a configured capacity, not a measurement, and was left.
- `restoreDefaultStaff` in `SchoolContext` now restores an empty list.
