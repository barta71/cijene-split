# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is
The only app here is **Forma** (`trening-app/`). It is an offline PWA for training, mobility, calendar and nutrition, used on an iPhone from the home screen. The UI is in Croatian. The user does not program: reply in Croatian, briefly and step by step.

**Read `trening-app/HANDOFF.md` first.** It has the user profile: health limits (C5–C6 disc herniation, so no neck loading), equipment, shifts and diet. It also lists the current state, the color decisions and the "Štedi tokene" rules. Update it briefly after each change.

## Commands (run in `trening-app/`)
- `npm install`: needed on a fresh machine.
- `npm run build`: runs `tsc --noEmit && vite build`. This is the only type check; there is no linter and no test suite.
- `npx vite --port 5173`: dev server.
- Testing is ad-hoc: a short Playwright script against `http://localhost:5173` with `devices['iPhone 13']`. Chromium is preinstalled; do not run `playwright install`. On the first run, click „Spremi i otvori kalendar“, then navigate by hash (`#/prehrana`, `#/start/BW_A`, …).

## Deploy
- `vite build` writes to `../docs` with `emptyOutDir: true`. GitHub Pages serves `/docs` from branch `claude/training-mobility-image-app-of4bd3`.
- Always commit the rebuilt `docs/` together with the source change, then push to that branch.
- Other sessions may push to the same branch. On merge conflicts in `docs/`, do not hand-merge the hashed assets: merge the sources, delete `docs/assets`, rebuild, and commit.
- PWA caching means the user often sees an old version. Tell them to close and reopen the app 2–3×.

## Architecture
- **Routing**: hash router in `src/App.tsx` (`#/<screen>/<arg>`). Screens live in `src/screens/`. The Runner renders full-screen, outside the tab shell.
- **Data**: Dexie (IndexedDB database `forma`) in `src/db.ts`. It holds the types, the schema version, and `Settings` with `DEFAULT_SETTINGS` (stored in table `kv`). Components read data reactively through `useLive` (a Dexie `liveQuery` hook). Schema changes need a version bump in `db.ts`. Persistent data must be included in the ZIP backup (`lib/backup.ts`).
- **Content as data**: exercises live in `data/exercises*.ts`. Each exercise carries parameters for a procedural SVG figure (`anim/figure.tsx`). Workout templates are in `data/sessions.ts` (`TPL`, keyed like `BW_A`, `MOB`, `R_*`). Foods are in `data/foods.ts` (values per 100 g). Goals are in `data/goals.ts`.
- **Logic in `engine/`** (pure functions):
  - `build.ts` adapts a template to a variant (full/short/min) and an energy level;
  - `planner.ts` suggests today's workout;
  - `calendar.ts` handles events and free time slots (`EV_META` holds the event types and their hex colors);
  - `nutrition.ts` handles targets, the eating window by shift, and fasting status.
- **Custom workouts**: `lib/custom.ts` stores them in kv `customTpl`. `loadCustom()` in `App.tsx` injects them into `TPL` as `U_*` keys, so they work with `#/start/<key>` and the Runner.
- **No AI calls in the app.** The Gemini features are copy-a-prompt, paste-the-reply flows, parsed tolerantly (`lib/gemini.ts` for meals, `lib/custom.ts` for workouts).
- **Styling**: everything is in `src/styles.css`, driven by CSS variables. `:root` holds the dark theme; `:root[data-theme="light"]` holds the light theme, switched by `lib/theme.ts`. A "Dime OLED" block at the bottom overrides shapes (radii, pills, tab bar). Use variables and never hardcode colors. Do not change the palette unless the user explicitly asks (see HANDOFF).
- **iOS quirk**: the document never scrolls; only `.scroller` does. Fixed overlays (`Sheet`, FAB) are rendered via `createPortal` into `<body>`, because fixed elements inside the scroller receive taps incorrectly on iOS.

## Conventions
- Commit messages are in Croatian and end with the trailers the environment specifies.
- Save tokens: don't read whole large files; use `grep -n`, then `sed -n 'a,bp'`. Test only what you changed.
