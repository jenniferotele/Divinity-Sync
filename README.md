# Divinity-Sync

## Psyche Dive

The app includes a 32-question, on-device Psyche Dive quiz with weighted persona, modifier, focus-area, teaching-style, and tone scoring. Results are saved locally and in the existing cloud sync payload, and the Divine Assistant welcome script is assembled from reusable persona, modifier, and focus templates.

## Modular foundation

The app is served directly from the root `index.html`; its original prototype styling and sounds remain in place. The former `index (11).html` URL forwards to the root entry for older bookmarks. Shared, testable modules live under `src/core/` and `src/data/`, with a browser feature boundary at `src/browser.js`.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/` or `http://localhost:4173/index.html` to use the app. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.