# Divinity-Sync

## Psyche Dive

The Psyche Dive starts with a typed welcome, then moves into a focused quiz view without the app's editing or navigation controls. A guest can take the quiz before signing in; progress stays in memory in that tab until sign-in saves it to the profile. Existing signed-in profiles see the quiz once, while completed users see their saved result and can retake it intentionally. Its 32-question catalog, scoring, and welcome generator use shared modules. To test a fresh run without changing the saved profile, open `/index.html?preview=psyche`; preview answers stay in that tab and are cleared when you exit.

The welcome intro is paced around 150 WPM with gentle variation and natural pauses; reduced-motion preferences skip the typing animation.

After 30 minutes without activity, the app asks whether you are still there. Confirm within 60 seconds to keep working; otherwise it locks and requires sign-in again.

## Notebook layout and settings

The workspace uses a paper-like notebook frame with responsive scrapbook cards, page tabs, and the existing Shantell Sans/Gaegu typography and washi tape. The always-available **Settings** page lets you rearrange and rename pages, adjust colors, fonts, card widths, and page width, save looks, and tune button and keyboard sounds. Keyboard sounds are local Web Audio effects: they do not record or transmit keystrokes, and password fields are excluded.

Psyche Dive applies your chosen aesthetic and palette as a starting look, and the Today page links your selected focus areas to related pages. You can still customize the colors and layout at any time. Today also shows the same local safe-to-spend estimate as Money, including upcoming bills and unpurchased grocery estimates.

The Kitchen page accepts pasted grocery or ingredient lists, processes them on-device, and avoids adding duplicate items. Recipe ingredients use the same import and deduplication behavior. Direct social-site scraping and image OCR are not included.

In Settings → **Account**, you can see the signed-in Supabase email and change the account password. **Forgot password?** on the sign-in screen requests a recovery email; the response is intentionally generic whether or not an account exists. In Supabase Auth URL Configuration, allow the exact app URL that will receive the recovery link (for local testing, include `http://localhost:4173/` and `http://localhost:4173/index.html`; add the deployed app URL when hosted). The account password is separate from the private-vault passphrase: account recovery cannot reset or decrypt a lost vault passphrase.

## Domain-aware sync

Profile sync tracks changes independently for Psyche Dive, routines, journals, finance, kitchen, calendar, missions, wishes, rewards, and workspace settings. Newer edits in separate domains can merge; divergent edits to the same domain with equal timestamps pause sync rather than silently overwrite either copy. Settings now provides a per-domain choice to keep the device or cloud version, with encrypted recovery snapshots saved before applying the selection. Offline changes remain in the encrypted local profile and sync is retried when connectivity returns. Entity-level repositories, deletion tombstones, and account-wide deletion are still planned.

## Private vault and protected data

The private vault encrypts the complete profile before it is written to browser storage or sent to Supabase. Only the app schema version and sync timestamp remain visible outside the encrypted envelope. A separate passphrase (at least 12 characters) derives a non-exportable AES-256-GCM key using PBKDF2-SHA-256; the passphrase and key are not stored or sent to Supabase. Unlocking is required after sign-in and on each device. If the passphrase is lost, the app cannot decrypt the profile.

Settings → Account can change the private-vault passphrase. Rotation re-encrypts the profile and every referenced media item; cloud media is re-uploaded in encrypted form only after local re-encryption succeeds. If any media item cannot be re-encrypted safely, rotation is cancelled and the previous vault stays active.

Account deletion is available in Settings → Account behind two confirmations. The authenticated server function removes the `hq` profile row, the user's private media objects, and the Supabase Auth account. After server confirmation, the app clears its local profile and IndexedDB media database and reloads.

Journal photos, videos, and uploaded stickers are chunk-encrypted with AES-256-GCM before IndexedDB storage, Supabase Storage upload, or backup export. Backups use the encrypted profile and encrypted media; older plaintext backups can be restored and are encrypted as they are imported. Keep a copy of the passphrase and encrypted backups in a secure place.

On the first vault setup, existing local profile data and available local media are migrated without deleting the original state until the encrypted profile write succeeds. A newer/unknown vault format or a failed authentication tag pauses access or sync rather than replacing that data. Previously uploaded media is re-uploaded in encrypted form during sync. Network access may be needed to migrate media that exists only in cloud storage.

The database policy migration at `supabase/migrations/20261228190000_private_vault_policies.sql` makes the profile row and media objects user-scoped and the `media` bucket private. It has been applied to the linked production project and verified. For another linked project, review the migration and apply it from the repository root with `npx supabase db push --remote`. Enter any requested database credentials only in the secure terminal prompt; never send them in chat. The client-side encryption protects content even if stored rows or objects are exposed, but it does not hide object sizes, timestamps, account identifiers, or access patterns.

The local welcome generator and local LifeSync planner work without a provider. The Today plan is recomputed from saved tasks, missions, calendar entries, bill totals, and grocery estimates; each suggestion explains its source and does not change data or make purchases. The LifeStream is a private projection from saved entries, not an immutable event ledger; journal text is not shown in that timeline.

Optional OpenAI features are separate, signed-in Edge Functions. Every request needs a new opt-in. The welcome request sends the selected persona, focus areas, modifiers, dream aesthetic, palette, and tone. The AI life plan sends those preferences plus the safe-to-spend estimate, bill count/total, grocery count/estimate, and counts of open tasks/missions and today's appointments. It never sends bill, task, or grocery names, journal text, wellness notes, or account details. Generated suggestions stay in memory, are not saved, and do not execute actions.

Grocery photo scanning is also an explicit per-image opt-in. The app resizes the selected image locally and sends it to OpenAI through the signed-in Supabase function; the app does not save the image. Review/edit recognized items before adding them. Do not include faces, receipts, addresses, or other private details. OpenAI processes the request under its API terms. Pasted grocery/ingredient text is handled locally. Direct Pinterest/Instagram scraping is not included; paste text you are allowed to use instead.

### Enable the optional AI welcome

The function requires an authenticated Supabase session. Do these steps when you are ready to turn on AI:

1. Go to [OpenAI API keys](https://platform.openai.com/api-keys), sign in, create a key, and copy it. Do not send it in chat and do not paste it into this repository.
2. Open the [Divinity Sync Supabase project](https://supabase.com/dashboard/project/zarvbjkfzlzlevrxczfw).
3. In the left menu, open **Edge Functions → Secrets** (or **Project Settings → Edge Functions → Secrets**, if that is where the dashboard shows it) and add:
   - Name: `OPENAI_API_KEY`; value: paste the key you created at OpenAI.
   - Optional name: `OPENAI_MODEL`; value: `gpt-4.1-mini` (the functions use this default if omitted).
4. On your computer, open a terminal in the project folder—the folder containing `index.html` and `supabase/`.
5. Sign in to the Supabase CLI and connect it to the project. `npx` may ask to download the CLI; allow it. Follow the `login` prompt. If it asks for a personal access token, create one in [Supabase Account → Access Tokens](https://supabase.com/dashboard/account/tokens) and paste it only into the terminal. If linking asks for the database password, use the Supabase project's database password—not the OpenAI key.

   ```bash
   npx supabase login
   npx supabase link --project-ref zarvbjkfzlzlevrxczfw
   ```

6. Deploy the optional functions from that same project folder:

   ```bash
   npx supabase functions deploy psyche-welcome
   npx supabase functions deploy life-plan
   npx supabase functions deploy grocery-scan
   ```

7. Open Divinity Sync, sign in, complete the Psyche Dive, review the exact request information, check the consent box for that request, then generate the welcome/plan or select a grocery photo to scan.

The API key is stored only in Supabase secrets; it does not belong in `index.html`, GitHub, or this chat. You do not need to create an `.env` file when using the dashboard steps above. Local welcomes, local LifeSync plans, and pasted-list imports remain available if setup is incomplete.

The three authenticated Edge Functions are deployed and `OPENAI_API_KEY` is configured in the linked production project. `OPENAI_MODEL` is optional and the functions currently default to `gpt-4.1-mini`. The local plan and pasted-list import remain independent of OpenAI.

## Private dashboard pages

The private workspace includes Today, Psyche Dive, Missions, Calendar, Journal, Wellness, Wishes, Rewards, Money, Kitchen, LifeStream, and Settings. Missions have optional, non-punitive sparkle points; reward redemptions never use real money. Calendar reminders are generic browser notifications, only while the app is open and unlocked, and require an explicit browser permission. Journal and wellness content remain outside AI requests.

Psyche Dive now creates a private adaptation profile that changes the app experience without replacing user controls:

- Encouragement style becomes gentle, direct, playful, or balanced.
- Planning style becomes structured, flexible, or balanced.
- Mission pacing recommends a comfortable active-mission count.
- Mission copy and reward language match fast/fun, gentle/healing, tactical/efficient, or visual/creative preferences.
- Journal prompts reflect the user's communication style.
- Reminder language adapts to soft, direct, or balanced preferences.
- Money and grocery cards use the quiz-derived finance and grocery guardrail.
- Body, beauty, study, spiritual, growth, wellness, and relationship pages show a personalized starting rhythm.
- Today cross-links selected focus areas to the relevant private domains.
- The Settings personalization card exposes the adaptation and explains that it can be overridden or changed.

Additional private pages include Career, Health, Relationships, Legacy, Timers, Dreams, Entertainment, Family, and Homemaking. These do not publish or infer social content. Public EchoFeed, creator commerce, identity verification, and public social moderation are intentionally outside the personal-use scope.

## Formula-based self-driving mode

Divinity Sync also works without AI by analyzing local saved history with deterministic formulas:

- **Recent consistency:** 45 points, from the share of the 28-day window with at least one completed routine or task.
- **Mission follow-through:** 25 points, from completed missions divided by all missions ever created.
- **Today's capacity:** 20 points, from today's completed checklist items divided by today's open checklist load.
- **Load balance:** 10 points, which falls as open missions exceed the Psyche-derived active-mission limit.

The result is a 0-100 efficiency score: thriving, steady, rebuilding, or reset. Recovery mode appears after a 35% or larger week-over-week drop or broad missed-day history. It recommends a smaller list and one doable next action rather than punishment.

The pattern learner compares a 28-day history, counts completions by weekday, identifies stronger habit anchors, detects unusually high active-mission load, and explains every recommendation. It stores no hidden AI inference: every calculation uses state already in the profile. Settings can turn the Smart efficiency card on or off.

The formula is deliberately conservative: it does not infer illness, character, intelligence, hidden intent, or motivation. It is a capacity and consistency guide, and the user remains able to reorder, pause, reopen, edit, or ignore every recommendation.

## Profile sync policy

When a cloud profile already exists at first sign-in, the app keeps a local recovery copy and adopts the cloud profile; if none exists, it seeds the cloud from local data. Later syncs compare the profile's `at` values (client epoch milliseconds); the newer copy wins. Identical timestamp ties are treated as already synced. If both copies have the same timestamp but different content, sync pauses without overwriting either copy. The on-device version stays active; editing and saving it gives it a newer timestamp to choose it. This client-clock policy is a foundation; server timestamps and per-feature conflict resolution remain future work.

## Modular foundation

The app is served directly from the root `index.html`; its original prototype styling and sounds remain in place. The former `index (11).html` URL forwards to the root entry for older bookmarks. Shared, testable modules live under `src/core/`, `src/data/`, and `src/services/`, with a browser feature boundary at `src/browser.js`. App state now carries a schema version; legacy state and backups migrate forward, while unknown newer versions are kept intact and writes are paused rather than downgrading them.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/` or `http://localhost:4173/index.html` to use the app. Add `?preview=psyche` to test the quiz without replacing your saved result. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.

GitHub Actions runs the unit suite and syntax checks on pushes and pull requests.