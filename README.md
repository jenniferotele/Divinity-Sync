# Divinity-Sync

## Psyche Dive

The Psyche Dive starts with a typed welcome, then moves into a focused quiz view without the app's editing or navigation controls. A guest can take the quiz before signing in; progress stays in that tab until sign-in saves it to the profile. Existing signed-in profiles see the quiz once, while completed users see their saved result and can retake it intentionally. Its 32-question catalog, scoring, and welcome generator use shared modules. To test a fresh run without changing the saved profile, open `/index.html?preview=psyche`; preview answers stay in that tab and are cleared when you exit.

After 30 minutes without activity, the app asks whether you are still there. Confirm within 60 seconds to keep working; otherwise it locks and requires sign-in again.

The current welcome script is generated locally. AI responses are not enabled yet; the next implementation is a privacy-first, opt-in AI assistant behind a server-side provider integration, so no model secret is exposed in the static site.

## Modular foundation

The app is served directly from the root `index.html`; its original prototype styling and sounds remain in place. The former `index (11).html` URL forwards to the root entry for older bookmarks. Shared, testable modules live under `src/core/` and `src/data/`, with a browser feature boundary at `src/browser.js`.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/` or `http://localhost:4173/index.html` to use the app. Add `?preview=psyche` to test the quiz without replacing your saved result. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.