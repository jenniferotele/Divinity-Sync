# Divinity-Sync

## Psyche Dive

The Psyche Dive starts with a typed welcome, then moves into a focused quiz view without the app's editing or navigation controls. A guest can take the quiz before signing in; progress stays in that tab until sign-in saves it to the profile. Existing signed-in profiles see the quiz once, while completed users see their saved result and can retake it intentionally. Its 32-question catalog, scoring, and welcome generator use shared modules. To test a fresh run without changing the saved profile, open `/index.html?preview=psyche`; preview answers stay in that tab and are cleared when you exit.

After 30 minutes without activity, the app asks whether you are still there. Confirm within 60 seconds to keep working; otherwise it locks and requires sign-in again.

The local welcome generator always works. An optional OpenAI welcome is available after the Supabase Edge Function is deployed and configured. It asks for consent each time, sends only the selected persona, focus areas, modifiers, and tone, and keeps the generated text in the current tab. Individual answers and journals are not sent, and no OpenAI secret is stored in this static app.

### Enable the optional AI welcome

The function requires an authenticated Supabase session. Never paste an API key into this repository, `index.html`, or a chat message. In the Supabase dashboard, open the project's **Edge Functions → Secrets** and add `OPENAI_API_KEY` plus `OPENAI_MODEL` (for example, `gpt-4.1-mini`), then deploy `psyche-welcome` with the Supabase CLI. Alternatively, link the CLI to the app's project and set the secrets from a private env file stored outside the repository:

```bash
supabase link --project-ref zarvbjkfzlzlevrxczfw
supabase secrets set --env-file /path/to/private-openai.env
supabase functions deploy psyche-welcome
```

The private env file should define `OPENAI_API_KEY` and `OPENAI_MODEL` (for example, `gpt-4.1-mini`). Never commit that file or paste the key into `index.html`. Without the deployed function and secrets, AI generation fails safely and the deterministic local welcome remains available.

## Modular foundation

The app is served directly from the root `index.html`; its original prototype styling and sounds remain in place. The former `index (11).html` URL forwards to the root entry for older bookmarks. Shared, testable modules live under `src/core/`, `src/data/`, and `src/services/`, with a browser feature boundary at `src/browser.js`. App state now carries a schema version; legacy state and backups migrate forward, while unknown newer versions are kept intact and writes are paused rather than downgrading them.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/` or `http://localhost:4173/index.html` to use the app. Add `?preview=psyche` to test the quiz without replacing your saved result. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.