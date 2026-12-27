# Divinity Sync - Professional Implementation Plan

The root `index.html` is the canonical app entry and retains the original prototype styling and sounds. New work will be added in small, reversible slices and promoted only after tests and browser checks pass.

## Delivery principles

1. **Prototype first, rewrite never first.** Preserve the working HTML and its sound effects.
2. **Privacy before public features.** Personal growth data stays private until publishing is explicit.
3. **One source of truth.** Profile, quiz, mission, calendar, health, and social features publish typed events instead of duplicating state.
4. **Backend compatibility.** Database and API changes support old clients before UI changes roll out.
5. **Progressive unlock.** Locking, verification, glow gates, and public access use explicit, tested policy.
6. **No shame mechanics.** Rebuild-trust and streak systems provide support, never public embarrassment.
7. **Measurable delivery.** Each phase has acceptance checks and rollback criteria.

## Target structure

- `src/core/` - pure quiz, script, validation, and scheduling logic.
- `src/domain/` - profile, mission, habit, journal, wish, cycle, health, and social entities.
- `src/ui/` - reusable cards, dialogs, forms, navigation, and transitions.
- `src/services/` - Supabase, IndexedDB, sync, notifications, analytics, and feature flags.
- `src/data/` - quiz catalog, personas, modifiers, focus areas, and locale assets.
- `tests/unit/` - deterministic behavior tests.
- `tests/browser/` - critical onboarding and navigation flows.
- `docs/` - product decisions, privacy rules, threat model, and rollout notes.

Plain JavaScript modules are the first implementation layer. The framework remains open until core modules are stable.

## Phase 0 - foundation

- Tag or copy the current prototype as the fallback.
- Inventory existing storage fields and backup compatibility.
- Add test runner and CI checks.
- Move quiz scoring and script assembly into shared modules.
- Add data validation and feature-version fields.

**Acceptance:** prototype opens, backup/restore passes, module tests pass, and no credentials are committed.

## Phase 1 - Psyche Dive and onboarding

- Add stable IDs for all 32 questions and answers.
- Validate every required answer and the exactly-three-focus limit.
- Return ranked personas, modifier candidates, focus areas, hidden axes, teaching style, and tie-break choices.
- Store quiz progress incrementally.
- Make welcome reveal replayable and deterministic.
- Add keyboard, reduced-motion, and screen-reader support.

**Acceptance:** back/continue works, ties are visible, result is saved, welcome has five readable slots, and malformed state recovers safely.

## Phase 2 - data and synchronization

### Versioned state foundation

- [x] Add an app-state schema version and migrate legacy local, cloud, and backup data forward.
- [x] Preserve unrecognized state fields and pause writes when stored data uses an unsupported schema.
- [x] Route local profile reads and writes through a schema-validating repository.
- [x] Route signed-in cloud profile reads and writes through a user-scoped repository.
- [x] Define profile sync conflict policy: initial sync preserves local data and adopts cloud; later sync uses the newer client epoch-millisecond timestamp, treats identical ties as already synced, and pauses on divergent ties.
- [ ] Define domain-specific repositories, timestamps, conflict resolution, offline states, and sensitive-data deletion.

- Expand the versioned app envelope with entity-specific migrations.
- Move media and feature-specific writes behind validated repository operations.
- Make media uploads resumable and retryable.
- Add offline, sync-paused, conflict, and maintenance states.
- Define sensitive-data encryption and deletion behavior.

**Acceptance:** backup/restore round trip passes and device changes never lose progress.

## Phase 3 - LifeStream and LifeSync

- Add typed events for missions, journals, mood, sleep, cycle, finances, study, and calendar.
- Build an append-only LifeStream timeline.
- Build normalization and cross-feature scheduling in LifeSync.
- Add explainable "why" metadata to missions.
- Add manual overrides and undo.

**Acceptance:** derived state can be replayed after a clean rebuild.

## Phase 4 - missions and trust

- Define tiers 0-5, schedules, dependencies, proof, rewards, and rollback rules.
- Start with in-app photo/video proof and manual confirmation.
- Add rebuild-trust arcs only after evidence-based detection.
- Keep proof and trust private by default.
- Add streak, due-date, tips, and completion receipt rules.

**Acceptance:** every reward is auditable, missed missions do not shame users, and deletion rules work.

## Phase 5 - private dashboard

P0: Today, Psyche Dive, Journal, Missions, Calendar, Profile, Reward Store, Wishes, Wellness, backups.

P1: Finance, Kitchen, Study, Career, Beauty, Health, Relationships, Legacy, timers.

P2: Dreams, entertainment, family, homemaking, creator studio.

**Acceptance:** tabs are feature-gated, layouts are customizable, and mission items explain their source.

## Phase 6 - public safety

- Separate public and private account policy.
- Complete age, ID, selfie, and report verification flows.
- Build block, mute, report, pre-moderation, warning, suspension, ban, and appeal states.
- Build EchoFeed, Echo, Heart, and collection models.
- Add CharmCommons interest taxonomy and cross-format posting.

**Acceptance:** private actions never publish accidentally and moderation decisions are reviewable.

## Phase 7 - creator and commerce

- Add creator studio, portfolios, analytics, and collaboration matching.
- Add secure, auditable payment splits.
- Separate LB/VP entitlements from real-money rewards.
- Add wish fulfillment gates and budget safeguards.
- Complete legal, tax, refund, fraud, and payout review boundaries.

**Acceptance:** no real payment is available before compliance review.

## Phase 8 - mobile and integrations

- Mobile companion shell.
- HealthKit, Health Connect, Fitbit, Oura, Garmin, WHOOP, and Strava connectors.
- Source, confidence, consent, and deletion metadata for every health record.
- Offline media and journal queue.
- Push notification categories and quiet-hour rules.

**Acceptance:** inferred data is disclosed and device/manual provenance is visible.

## Phase 9 - production readiness

- CI, preview deployments, observability, and backups.
- Data export, account deletion, support tickets, and incident response.
- Accessibility, security, dependency, and load testing.
- Beta cohort, rollout percentage, rollback flag, and migration rehearsal.

**Acceptance:** rollback does not lose progress and public beta can be enabled or disabled independently.

## Completed implementation slice - Psyche Dive integration

- [x] Extract and version all 32 questions with stable IDs, preserving the original question and answer order.
- [x] Connect the live quiz to the shared scoring engine and welcome generator.
- [x] Validate required answers and exactly three focus areas; show close persona matches and support persona switching.
- [x] Preserve legacy quiz progress, regenerate completed results during migration, and validate restored Psyche Dive backup data.
- [x] Keep the original HTML prototype and sound effects as the fallback.
- [x] Cover scoring, tie handling, preference mapping, migration, and script generation with unit tests; verify the quiz flow in a browser.

## AI Divine Assistant - implementation ready, deployment pending

- [x] Add an authenticated Supabase Edge Function that calls OpenAI without exposing the provider key in the browser.
- [x] Require per-generation consent and disclose the provider and exact quiz-derived fields sent.
- [x] Exclude raw answers and unrelated journal, finance, and health data from the request.
- [x] Preserve the local deterministic welcome on failure; keep generated AI text in memory only.
- [x] Validate request/response shapes and add unit coverage for minimization and malformed output.
- [ ] Configure the OpenAI secrets in Supabase and deploy `psyche-welcome`.

**Acceptance:** user choices are explicit; the model credential stays server-side; requests contain only consented Psyche Dive preferences; timeouts and provider errors leave the local app usable.

## Foundation slice status

- [x] Reusable quiz scoring module added.
- [x] Reusable welcome script module added.
- [x] Persona, modifier, and focus catalogs extracted.
- [x] Unit tests cover rankings, ties, invalid answers, deterministic scripts, and unknown personas.
- [x] Browser module boundary is loaded without changing the existing prototype behavior.
- [x] Inline quiz integrated with the shared catalog, scoring engine, and welcome generator.
- [x] Psyche Dive saved-state migration and backup validation added.
- [x] Begin Phase 2 with a versioned app-state envelope; AI service deployment remains a separate setup prerequisite.
- [x] Add a local app-state repository for validated reads and writes.
- [x] Add a user-scoped cloud profile repository for the `hq` record.
- [x] Define and test timestamp-based profile conflict handling.
- [ ] Broader domain schema migrations and synchronization policies.
