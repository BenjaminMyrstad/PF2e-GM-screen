#!/usr/bin/env node
/**
 * Syncs selected PF2e packs directly from https://github.com/foundryvtt/pf2e
 * using a fast shallow Git sparse-checkout, then builds normalized static JSON
 * bundles into public/data/ via scripts/build-data.mjs.
 *
 * Configure which packs and branch/tag to sync in ./foundry-packs.json.
 *
 * Usage:
 *   npm run sync:foundry
 *   node scripts/sync-foundry.mjs --ref=v14-dev
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const refOverride = args.find((a) => a.startsWith('--ref='))?.split('=')[1];

const configPath = path.resolve('foundry-packs.json');
if (!fs.existsSync(configPath)) {
  console.error('Missing foundry-packs.json at repository root.');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const repo = config.repo || 'https://github.com/foundryvtt/pf2e.git';
const ref = refOverride || process.env.FOUNDRY_PF2E_REF || config.ref || 'v14-dev';
const packsBase = config.packsBase || 'packs/pf2e';

const packNames = Array.from(
  new Set(
    Object.values(config.packs || {})
      .flat()
      .filter((name) => typeof name === 'string' && name.trim().length > 0)
  )
);

if (packNames.length === 0) {
  console.error('No packs configured in foundry-packs.json.');
  process.exit(1);
}

const sparsePaths = packNames.map((name) => `${packsBase}/${name}`);
const cacheDir = path.resolve('.cache/foundry-pf2e');

function runGit(gitArgs, cwd) {
  execFileSync('git', gitArgs, {
    cwd,
    stdio: 'inherit',
  });
}

console.log(`Syncing ${packNames.length} packs from ${repo} (${ref}):`);
console.log(`  ${packNames.join(', ')}`);

if (!fs.existsSync(path.join(cacheDir, '.git'))) {
  fs.mkdirSync(path.dirname(cacheDir), { recursive: true });
  runGit(
    ['clone', '--depth=1', '--filter=blob:none', '--sparse', '--no-checkout', '--branch', ref, repo, cacheDir],
    process.cwd()
  );
  runGit(['sparse-checkout', 'set', ...sparsePaths], cacheDir);
  runGit(['checkout', ref], cacheDir);
} else {
  runGit(['sparse-checkout', 'set', ...sparsePaths], cacheDir);
  runGit(['fetch', '--depth=1', 'origin', ref], cacheDir);
  runGit(['checkout', '-f', 'FETCH_HEAD'], cacheDir);
}

const pf2ePacksDir = path.join(cacheDir, packsBase);
execFileSync(
  process.execPath,
  [path.resolve('scripts/build-data.mjs'), `--pf2e-dir=${pf2ePacksDir}`, `--ref=${ref}`],
  { stdio: 'inherit' }
);
