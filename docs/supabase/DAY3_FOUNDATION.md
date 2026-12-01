# EXCELL — Day 3 Supabase Schema, Storage & RLS Foundation

This document describes the database taxonomy, Row-Level Security (RLS) rules, dual storage layout (Supabase Storage + Cloudflare R2), and typed client helper structure added for Phase 2 preparation.

---

## 1. Environment Variables (`.env.example`)

Copy `.env.example` to `.env.local` when connecting a live Supabase project:

- `NEXT_PUBLIC_SUPABASE_URL` — Project URL (`https://<ref>.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anonymous key (safe for browser/RLS reads)
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only admin key (never import in `"use client"` components)
- `R2_*` — Cloudflare R2 credentials for large approved PDF assets (`R2_BUCKET_NAME=excell-resources`)

**Local build resilience:** The helpers in `src/lib/supabase/` validate env values at runtime, ignore `.env.example` placeholder strings, and gracefully fall back when env vars are unset so `npm run build` and local development work out of the box.

---

## 2. Taxonomy & Schema Overview

Migration files live under `supabase/migrations/`:

1. `202612010001_initial_taxonomy_schema.sql`
   - `public.institutions` — Brand-neutral institutional/curriculum profiles (`open_curriculum`, `autonomous_institute`, `technical_university`, `polytechnic`, `regional_board`).
   - `public.streams` — Engineering disciplines (`electronics-engineering`, `electrical-engineering`).
   - `public.profiles` — Linked 1:1 to `auth.users` with role (`student`, `contributor`, `moderator`, `admin`) and auto-provisioned via `on_auth_user_created`.
   - `public.subjects` — Semester- and level-organized courses scoped to a `stream_id` and optional `institution_id`.
   - `public.topics` — Granular syllabus units inside each subject.
   - `public.pyq_papers` — Original/adapted practice question sets with moderation status (`draft`, `pending_review`, `approved`, `rejected`, `archived`), `is_published` invariant, and storage metadata (`storage_provider`, `storage_bucket`, `storage_key`).
   - `public.study_notes` — Unit-wise markdown/PDF notes with key formulas, moderation gate, and storage metadata.
   - `public.resource_bookmarks` — Per-user saved PYQs and notes.

2. `202612010002_rls_and_storage_policies.sql`
   - Security-definer helper functions (`current_user_role()`, `is_moderator_or_admin()`, `is_admin()`) with locked `search_path = public`.
   - Trigger `trg_prevent_profile_role_escalation` blocking non-admin users from altering their own `role`.
   - Storage buckets:
     - `approved-resources` (public read, moderator/admin write, 25 MB limit)
     - `user-submissions` (private, user upload/read/edit strictly inside `{auth.uid()}/...` folder prefix)

3. `supabase/seed.sql`
   - Idempotent seed script for brand-neutral curriculum profiles, Electronics & Electrical streams, and core subjects matching `src/data/categories.ts` and `src/data/subjects.ts`.

---

## 3. Row-Level Security (RLS) Matrix

| Table | Anonymous (`anon`) | Authenticated Owner (`student` / `contributor`) | Moderator / Admin |
| --- | --- | --- | --- |
| `institutions`, `streams`, `subjects`, `topics` | `SELECT` active rows | `SELECT` active rows | `SELECT` all + manage catalog (`admin` deletes) |
| `pyq_papers`, `study_notes` | `SELECT` where `approval_status = 'approved' AND is_published = true` | `SELECT` approved + own rows; `INSERT`/`UPDATE` own rows only while unapproved (`is_published = false`); `DELETE` own `draft`/`rejected` | Full review, approval, publishing, and moderation |
| `profiles` | None | `SELECT`/`UPDATE` own row (`role` locked by trigger) | `moderator` read; `admin` full |
| `resource_bookmarks` | None | Full CRUD strictly where `user_id = auth.uid()` | Own bookmarks only |

---

## 4. Typed Client Structure (`src/lib/supabase/`)

- `src/lib/supabase/types.ts` — Strict TypeScript `Database` schema types matching every enum, table row, insert payload, and update payload (zero `any` types).
- `src/lib/supabase/config.ts` — Safe runtime env parser (`getSupabaseConfig`, `isSupabaseConfigured`, `getR2ConfigStatus`).
- `src/lib/supabase/client.ts` — Browser-safe PostgREST + Storage helper (`createBrowserSupabaseClient`).
- `src/lib/supabase/server.ts` — Server-side public & service-role helpers (`createServerPublicClient`, `createServiceRoleClient`).
- `src/lib/supabase/queries.ts` — Ready-to-use typed query helpers (`fetchApprovedStreams`, `fetchApprovedSubjectsByStream`, `fetchApprovedPyqsForSubject`, `fetchApprovedNotesForSubject`) with graceful unconfigured fallback.

When connecting live auth/SDK features later, you can optionally install `@supabase/supabase-js` and `@supabase/ssr` and swap the transport inside `client.ts` and `server.ts` without changing the exported `Database` types or query contracts.
