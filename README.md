# Divinity-Sync

## Psyche Dive

The app opens the Psyche Dive once for a signed-in profile that has not completed it; after that, the saved result is shown and the quiz can be retaken intentionally. Its 32-question catalog, scoring, and welcome generator use shared modules. To test a fresh run without changing the saved profile, open `/index.html?preview=psyche`; preview answers stay in that tab and are cleared when you exit.

After 30 minutes without activity, the app asks whether you are still there. Confirm within 60 seconds to keep working; otherwise it locks and requires sign-in again.

## Modular foundation

The app is served directly from the root `index.html`; its original prototype styling and sounds remain in place. The former `index (11).html` URL forwards to the root entry for older bookmarks. Shared, testable modules live under `src/core/` and `src/data/`, with a browser feature boundary at `src/browser.js`.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/` or `http://localhost:4173/index.html` to use the app. Add `?preview=psyche` to test the quiz without replacing your saved result. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.