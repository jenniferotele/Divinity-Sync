# Divinity-Sync

## Psyche Dive

The app includes a 32-question, on-device Psyche Dive quiz with weighted persona, modifier, focus-area, teaching-style, and tone scoring. Results are saved locally and in the existing cloud sync payload, and the Divine Assistant welcome script is assembled from reusable persona, modifier, and focus templates.

## Modular foundation

The prototype remains the fallback implementation in `index (11).html`. Shared, testable modules now live under `src/core/` and `src/data/`, with a browser feature boundary at `src/browser.js`.

```bash
npm test
npm run check
npm run serve
```

Open `http://localhost:4173/index%20(11).html` to review the prototype. See `PROJECT_PLAN.md` for the phase-by-phase production roadmap.