# Divinity-Sync

## Psyche Dive

The Psyche Dive starts with a typed welcome, then moves into a focused quiz view without the app's editing or navigation controls. A guest can take the quiz before signing in; progress stays in that tab until sign-in saves it to the profile. Existing signed-in profiles see the quiz once, while completed users see their saved result and can retake it intentionally. Its 32-question catalog, scoring, and welcome generator use shared modules. To test a fresh run without changing the saved profile, open `/index.html?preview=psyche`; preview answers stay in that tab and are cleared when you exit.

After 30 minutes without activity, the app asks whether you are still there. Confirm within 60 seconds to keep working; otherwise it locks and requires sign-in again.

The local welcome generator always works. An optional OpenAI welcome is available after the Supabase Edge Function is deployed and configured. It asks for consent each time, sends only the selected persona, focus areas, modifiers, and tone, and keeps the generated text in the current tab. Individual answers and journals are not sent, and no OpenAI secret is stored in this static app.

### Enable the optional AI welcome

The function requires an authenticated Supabase session. Do these steps when you are ready to turn on AI:

1. Go to [OpenAI API keys](https://platform.openai.com/api-keys), sign in, create a key, and copy it. Do not send it in chat and do not paste it into this repository.
2. Open the [Divinity Sync Supabase project](https://supabase.com/dashboard/project/zarvbjkfzlzlevrxczfw).
3. In the left menu, open **Edge Functions → Secrets** (or **Project Settings → Edge Functions → Secrets**, if that is where the dashboard shows it) and add two secrets:
   - Name: `OPENAI_API_KEY`; value: paste the key you created at OpenAI.
   - Name: `OPENAI_MODEL`; value: `gpt-4.1-mini`.
4. On your computer, open a terminal in the project folder—the folder containing `index.html` and `supabase/`.
5. Sign in to the Supabase CLI and connect it to the project. `npx` may ask to download the CLI; allow it. Follow the `login` prompt. If it asks for a personal access token, create one in [Supabase Account → Access Tokens](https://supabase.com/dashboard/account/tokens) and paste it only into the terminal. If linking asks for the database password, use the Supabase project's database password—not the OpenAI key.

   ```bash
   npx supabase login
   npx supabase link --project-ref zarvbjkfzlzlevrxczfw
   ```

6. Deploy the function from that same project folder:

   ```bash
   npx supabase functions deploy psyche-welcome
   ```

7. Open Divinity Sync, sign in, complete the Psyche Dive, check the consent box, and select **Generate with AI**.

The API key is stored only in Supabase secrets; it does not belong in `index.html`, GitHub, or this chat. You do not need to create an `.env` file when using the dashboard steps above. The local deterministic welcome remains available if setup is incomplete.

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