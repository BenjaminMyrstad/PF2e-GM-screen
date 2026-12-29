# PF2e Digital GM Screen (Remaster)

An offline-first **Pathfinder 2e Remaster Digital GM Screen** built with **Vite + React + TypeScript + Tailwind CSS + Dexie.js (IndexedDB) + MiniSearch**.

Runs purely in the browser with zero server dependencies — deployable directly to **GitHub Pages** or hosted locally on your **LAN**.

## Features
- **Docked Initiative Tracker**: Editable initiative order, HP bars with inline math (`-8`, `+5`, `t5` temp HP, or exact values), automatic round & `Frightened` decrement on **Next Turn**, PC quick-add, and linked creature/hazard statblocks.
- **Active Reference Desk**: Pin Creatures, Hazards (Simple & Complex), Spells, Feats, Equipment, Rules, and interactive GM Tables side-by-side.
- **Stacked Inline Rule Popups**: Hover `[[...]]` tokens or traits for nested popups (conditions and traits display full verbatim text by default).
- **`Ctrl+K` Command Palette (MiniSearch)**: Instant fuzzy + prefix search across all datasets with shorthands (`c:` creatures, `h:` hazards, `s:` spells, `f:` feats, `e:` equipment, `t:` tables, `r:` rules). Press `Enter` to pin or `Shift+Enter` to roll straight into initiative.
- **Encounters Drawer**: Live PF2e XP budget & threat rating (`Trivial` → `Extreme`), save current combat, one-click load (preserves PCs, rolls enemy & complex hazard initiative, pins statblocks), and `encounters.json` export.
- **IndexedDB Persistence + JSON Import**: All imported datasets, encounters, pinned cards, and active combat state persist locally in IndexedDB, with automated Foundry-markup and golden-rule clause auditing.

---

## Deploying to GitHub Pages

This repository includes an official GitHub Pages Actions workflow at `.github/workflows/deploy-pages.yml` using `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`:

1. Push this repository to GitHub (default branch `main`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push to `main` (or trigger **Actions → Deploy PF2e GM Screen to GitHub Pages → Run workflow**).

`actions/configure-pages@v5` automatically passes your site's `base_path` (works for project sites at `https://<username>.github.io/<repo>/`, user/org root sites, and custom domains) to Vite via `VITE_BASE_PATH`, includes `.nojekyll`, and copies `index.html` to `404.html` for SPA fallback.

---

## Running Locally on Your LAN

### Option A: Development Server (LAN-accessible)
```bash
npm install
npm run dev
```
Accessible on your local network at `http://<your-lan-ip>:3000`.

### Option B: Production Static Build (Recommended for Table Use)
```bash
npm install
npm run build
npm run preview
```
Accessible on your local network at `http://<your-lan-ip>:4173`. You can also serve the static `dist/` folder with any static file server (Nginx, Caddy, Python `http.server`, etc.).

---

## Syncing Full Foundry PF2e Packs (`npm run sync:foundry`)

Selected packs from [`foundryvtt/pf2e`](https://github.com/foundryvtt/pf2e) are configured in `foundry-packs.json` (currently `pathfinder-bestiary`, `pathfinder-bestiary-2`, `pathfinder-bestiary-3`, `pathfinder-monster-core`, `pathfinder-monster-core-2`, `agents-of-edgewatch-bestiary`, `hazards`, `spells`, `feats`, `equipment`, `conditions`, and `actions` from `v14-dev`, with Remaster Monster Core entries taking precedence over legacy Bestiary entries on overlapping names).

* **GitHub Pages:** `.github/workflows/deploy-pages.yml` automatically runs `npm run sync:foundry` before building, using a shallow Git sparse-checkout so only the configured pack folders are downloaded and compiled into `dist/data/*.json`.
* **Local / LAN:** Run `npm run sync:foundry` once before `npm run dev` or `npm run build` to populate `public/data/*.json` locally:

```bash
npm run sync:foundry
npm run build
npm run preview
```

To add or remove Foundry packs (or pin a different branch/tag), edit `foundry-packs.json`. You can also place personal PDF-extracted overrides in `./data/custom/*.json` before running `npm run sync:foundry` / `npm run build:data`, or import JSON files at runtime via **Data → Import**.
