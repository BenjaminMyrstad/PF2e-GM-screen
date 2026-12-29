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

The Vite config uses `base: './'` and includes `.github/workflows/deploy-pages.yml`:

1. Push this repository to GitHub (`main` branch).
2. In your repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` builds `dist/` and deploys automatically to `https://<username>.github.io/<repo>/`.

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

## Populating Full PF2e Datasets (`scripts/build-data.mjs`)

To bundle full Foundry PF2e Remaster packs or custom PDF-extracted JSON files into `public/data/`:

```bash
node scripts/build-data.mjs --pf2e-dir=/path/to/pf2e/packs
```

Place any personal campaign overrides (`creatures.json`, `encounters.json`, etc.) in `./data/custom/` before running `npm run build:data`, or load them directly at runtime via **Import JSON**. Any valid JSON files present in `public/data/*.json` are automatically merged into IndexedDB on boot.
