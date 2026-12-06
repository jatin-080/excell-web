# EXCELL v1.2 cleanup

This branch makes the study loop shorter: find a topic, read it, try five questions, review mistakes, and resume later. Existing content and account sign-in remain available. It is based on v1.1 commit `280ebad5928c3b5664ed496f879b66a6c578914d`.

## Product changes

- Four primary destinations: **Study, Practice, Saved, Tools**. Notes and question sets live under Study; flashcards and progress under Practice. Saved connects the formula board and saved questions.
- A quiet home page with search and a return link. Removed the continuous orbital animation, scroll slogan, repeated feature grids and unused dropdown machinery.
- Notes directory cards show a subject, short topic preview and one next step. Search can link directly to matching notes. Credits, course codes, multiple badges and nested unit boxes no longer compete for attention.
- “PYQs” are described accurately as **original question sets**, not past university papers. Existing `/pyqs` URLs keep working. Related practice links disclose that the bank covers broader fundamentals rather than the specific set or subject.
- Five-question, untimed practice needs only a subject choice. Advanced session configuration and exam appearance are folded away. Review opens on missed questions, puts questions before charts and gives the full explanation in one click. Reflection tags, reports and flashcard actions remain available on demand.
- “Readiness” is now a self-reported topics-reviewed count. The UI no longer presents the old blended percentage as an exam prediction.
- `/tools` is an index. Grades and end-term targets share `/tools/grades`; `/tools/predictor` redirects there. Engineering calculators load on demand. Legacy stream URLs redirect to the canonical stream pages.
- `/tools/focus` shares a persisted timer with the reader. It offers 10/25/50 minute sessions, a five-minute break and optional white/brown/pink noise. A small running-session bar follows navigation. Starting a practice test pauses the independent focus timer and mutes its audio.
- Notes remember the last section. Quick checks keep the first response until an explicit retry. Feedback is labeled as a local draft, with an email handoff rather than a false “sent” confirmation.

## Reliability changes

- A missing answer key prevents grading; it no longer creates incorrect answers or negative marks. The exam is checkpointed before submission and remains open when grading or storage fails.
- Completed online results are cached locally without changing their source. New remote submission IDs are persisted before sending, and retrying uses the same ID. The existing grading RPC already returns an existing submitted result idempotently.
- Exam and focus timers use elapsed wall-clock time rather than counting interval callbacks. A focus timer keeps running through tab backgrounding, device sleep and reload. It stops at zero without auto-starting a break or submitting a quiz. Exam time resumes from the saved elapsed value after reload; this is a study simulator, not a proctored exam system.
- Backups restore plain-text scratchpads as well as JSON stores, disclose skipped entries, and queue restored bookmark/mistake changes for sync.
- Local study stores are scoped to guest or account ID. Legacy data migrates to the last recorded account owner, or guest when no owner is recorded. Guest data is not silently imported into an account; export/import is the explicit transfer path. Signing out retains the account's local data for its next sign-in. This is application separation, not encrypted storage or protection from someone with access to the browser profile.
- Bookmarks and mistake lists use queued add/remove operations. The database locks the user's row and records operation IDs so network retries cannot replay an already acknowledged add over a later deletion. Simultaneous devices resolve conflicting changes in server arrival order. New local edits made during a request remain queued. Sync retries on reconnect and every 30 seconds while online.
- Database column grants prevent authenticated users from changing profile roles. Trusted service-side administration remains the route for role changes.

## Offline pack

In **Tools → Download offline pack**, the app downloads the exact production build's client assets and public study routes. `npm run build` generates `public/offline-manifest.json` in the postbuild step; this generated file must ship with that build.

A pack is marked ready only after every file succeeds. A failed update leaves the previous pack active. Offline links use document navigation, and the worker never substitutes HTML for an App Router RSC response or the home page for a missing route. One previous pack is retained for already-open tabs. Offline downloads use public, unauthenticated page responses. Browser storage eviction can still remove downloaded files; download again from Tools if needed.

Local notes, bundled practice questions, flashcards, saved formulas and calculators are included. Account sign-in and remote-only question grading need a connection. Installation alone does not download an offline pack.

## Database rollout

Apply `supabase/migrations/202612050001_safe_study_sync.sql` to a staging database after the existing migrations, then to production as part of a separate deployment. It adds `study_sync_operations` and `apply_study_changes(jsonb)`, and narrows profile UPDATE grants. This work has **not** applied the migration to the hosted database or deployed the website.

Without that migration, new bookmark/mistake sync requests fail safely and stay queued locally. Do not delete queued changes while rolling out the migration. Roll back the application separately from database privileges; restoring broad profile UPDATE grants would restore the original privilege issue.

Cloud sync remains deliberately limited: online graded attempts plus bookmark/mistake operations. Offline-completed attempts are saved locally but are not automatically uploaded later. Flashcard schedules, reader positions, subject checklists, formula boards and scratchpad text remain device-local and can be exported in a backup. Full cross-device progress sync is a follow-up, not a completed claim in this branch.

## Verification

Run:

```sh
npm ci
npm test
npm run lint -- --max-warnings=0
npm run build
npm start
```

The regression suite covers MCQ/MSQ/NAT scoring, unknown keys, repeated numeric signs, mixed-format backups, restored deletion operations, account isolation and legacy migration, queue acknowledgement races, focus timing, reader position, storage failures, atomic offline downloads, and worker document/RSC behaviour. The corrective SQL is executed against PGlite (a local PostgreSQL engine), including authenticated profile privilege checks, account isolation and replayed-operation behaviour. CI runs tests, lint and the production build.

Before a production release, also verify in real browsers at 360px and desktop widths:

1. Guest: find a note, resume its section, answer/retry its quick check, pin a formula and restore a backup.
2. Practice: launch five questions, submit MCQ/MSQ/NAT, inspect the missed-first review and retry a failed submission.
3. Download a pack in production mode; reload and navigate notes/practice/tools in airplane mode. Test a failed update and an update while an old tab is open.
4. On staging Supabase, test guest → A → sign-out → B, two-device bookmark add/remove conflicts, offline deletion → reconnect, and forbidden profile-role updates.
5. Start/pause/resume Focus, reload after backgrounding, mute audio and enter an exam. Check keyboard focus in search, account controls and the feedback dialog.

These real-browser and hosted-Supabase checks are not represented as completed by the local unit tests.
