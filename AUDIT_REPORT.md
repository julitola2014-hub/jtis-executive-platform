# JTIS Executive Accountability Platform: Architecture & Codebase Audit

Audit date: 23 November 2026. Source: `jtis-executive-clean.zip`.

Method: static inspection only (unzip, read key files, import graph). `tsc --noEmit` was run later, during Phase 0, and passed cleanly at baseline (TypeScript 7.0.2, exit 0). "Unreachable" below means "not reachable by import from `src/main.tsx` or `server.ts`", not "proven unused at runtime". Verify before deleting.

> **Corrections since the first version of this audit**
> - The "broken import" `server/studentStore.ts -> ../types` was a false positive. It sits inside a template string that generates a file, not in a real import. `tsc` is clean.
> - The first install failed with an `ERESOLVE` peer conflict: `esbuild@^0.25` (devDependency, also pinned by `drizzle-kit`) conflicts with `vite@8`'s optional peer `esbuild ^0.27 || ^0.28`. Removing `drizzle-kit` (Phase 1) and the pinned `esbuild` resolves it.
> - `typescript ^7.0.2` does exist (7.0.2 installs).
> - Extra findings from the deeper Phase 1 read are marked **(new)** below.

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

_Phase 0 and Phase 1 change log is appended below once those phases are complete._
