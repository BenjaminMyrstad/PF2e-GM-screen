#!/usr/bin/env node
/**
 * Builds normalized PF2e JSON packs into public/data/ from:
 *   1. A local clone of foundryvtt/pf2e/packs (pass --pf2e-dir=/path/to/pf2e/packs)
 *   2. Custom PDF-extracted overrides in ./data/custom/*.json
 *
 * Usage:
 *   node scripts/build-data.mjs --pf2e-dir=../pf2e/packs
 *   node scripts/build-data.mjs --custom-only
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const pf2eArg = args.find((a) => a.startsWith('--pf2e-dir='));
const pf2ePacksDir = pf2eArg ? path.resolve(pf2eArg.split('=')[1]) : null;
const customDir = path.resolve('data/custom');
const outDir = path.resolve('public/data');

fs.mkdirSync(outDir, { recursive: true });

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Strips Foundry HTML & enriches @UUID/@Check/@Damage tags into plain text + [[...]] links.
 */
function cleanFoundryText(raw) {
  if (!raw) return '';
  let text = String(raw);

  // @UUID[Compendium.pf2e.conditionitems.Item.Frightened]{Frightened 1} -> [[Frightened|Frightened 1]]
  text = text.replace(/@UUID\[[^\]]+\.([^\].]+)\]\{([^}]+)\}/g, (_, target, label) => {
    return target.toLowerCase() === label.toLowerCase() ? `[[${label}]]` : `[[${target}|${label}]]`;
  });
  text = text.replace(/@UUID\[[^\]]+\.([^\].]+)\]/g, (_, target) => `[[${target}]]`);

  // @Check[type:reflex|dc:20|basic:true] -> DC 20 basic Reflex save
  text = text.replace(/@Check\[([^\]]+)\](?:\{([^}]+)\})?/g, (_, params, label) => {
    if (label) return label;
    const parts = Object.fromEntries(
      params.split('|').map((kv) => {
        const [k, v] = kv.split(':');
        return [k?.trim(), v?.trim()];
      })
    );
    const basic = parts.basic === 'true' ? 'basic ' : '';
    const dc = parts.dc ? `DC ${parts.dc} ` : '';
    const type = parts.type ? parts.type.charAt(0).toUpperCase() + parts.type.slice(1) : 'check';
    return `${dc}${basic}${type} save`.trim();
  });

  // @Damage[2d6[fire]] -> 2d6 fire damage
  text = text.replace(/@Damage\[([^\]]+)\](?:\{([^}]+)\})?/g, (_, expr, label) => {
    if (label) return label;
    return expr.replace(/\[([^\]]+)\]/g, ' $1').replace(/\s+/g, ' ').trim();
  });

  // @Template[type:burst|distance:20] -> 20-foot burst
  text = text.replace(/@Template\[([^\]]+)\](?:\{([^}]+)\})?/g, (_, params, label) => {
    if (label) return label;
    const parts = Object.fromEntries(params.split('|').map((kv) => kv.split(':')));
    return parts.distance && parts.type ? `${parts.distance}-foot ${parts.type}` : params;
  });

  // HTML tags to clean paragraphs
  text = text
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

function summarize(text) {
  const firstPara = text.split('\n\n')[0] || text;
  const firstSentence = firstPara.match(/^[^.!?]+[.!?]/)?.[0] || firstPara;
  return firstSentence.length > 180 ? `${firstSentence.slice(0, 177)}...` : firstSentence;
}

function readJsonDir(dirPath) {
  if (!dirPath || !fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...readJsonDir(full));
    } else if (entry.name.endsWith('.json')) {
      try {
        results.push(JSON.parse(fs.readFileSync(full, 'utf8')));
      } catch {
        // skip unreadable files
      }
    }
  }
  return results;
}

function normalizeCondition(doc) {
  const desc = cleanFoundryText(doc.system?.description?.value);
  return {
    id: `condition-${slugify(doc.name)}`,
    name: doc.name,
    category: 'condition',
    traits: [],
    summary: summarize(desc),
    description: desc,
    source: doc.system?.publication?.title || 'Player Core',
  };
}

function normalizeAction(doc) {
  const desc = cleanFoundryText(doc.system?.description?.value);
  const actionType = doc.system?.actionType?.value;
  const actions =
    actionType === 'reaction' || actionType === 'free' || actionType === 'passive'
      ? actionType
      : doc.system?.actions?.value || 1;
  return {
    id: `action-${slugify(doc.name)}`,
    name: doc.name,
    category: 'action',
    actions,
    traits: doc.system?.traits?.value || [],
    summary: summarize(desc),
    description: desc,
    source: doc.system?.publication?.title || 'Player Core',
  };
}

function normalizeSpell(doc) {
  const desc = cleanFoundryText(doc.system?.description?.value);
  const traits = doc.system?.traits?.value || [];
  const isCantrip = traits.includes('cantrip');
  const rawTime = doc.system?.time?.value;
  const cast = rawTime === '1' || rawTime === '2' || rawTime === '3' ? Number(rawTime) : rawTime || 2;
  return {
    id: `spell-${slugify(doc.name)}`,
    name: doc.name,
    category: 'spell',
    rank: isCantrip ? 0 : doc.system?.level?.value ?? 1,
    isFocus: traits.includes('focus') || undefined,
    traditions: doc.system?.traits?.traditions || [],
    cast,
    traits,
    range: doc.system?.range?.value || undefined,
    area: doc.system?.area?.value
      ? `${doc.system.area.value}-foot ${doc.system.area.type || 'burst'}`
      : undefined,
    targets: doc.system?.target?.value || undefined,
    defense: doc.system?.defense?.save?.statistic
      ? `${doc.system.defense.save.basic ? 'basic ' : ''}${doc.system.defense.save.statistic}`
      : undefined,
    duration: doc.system?.duration?.value || undefined,
    summary: summarize(desc),
    description: desc,
    source: doc.system?.publication?.title || 'Player Core',
  };
}

function normalizeFeat(doc) {
  const desc = cleanFoundryText(doc.system?.description?.value);
  const actionType = doc.system?.actionType?.value;
  const actions =
    actionType === 'reaction' || actionType === 'free' || actionType === 'passive'
      ? actionType
      : doc.system?.actions?.value || 'passive';
  return {
    id: `feat-${slugify(doc.name)}`,
    name: doc.name,
    category: 'feat',
    level: doc.system?.level?.value ?? 1,
    featType: doc.system?.category || 'general',
    actions,
    traits: doc.system?.traits?.value || [],
    prerequisites: (doc.system?.prerequisites?.value || []).map((p) => p.value).join(', ') || undefined,
    summary: summarize(desc),
    description: desc,
    source: doc.system?.publication?.title || 'Player Core',
  };
}

function mergeById(base, custom) {
  const map = new Map(base.map((item) => [item.id, item]));
  for (const item of custom) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

function readCustom(name) {
  const file = path.join(customDir, `${name}.json`);
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(`Failed reading ${file}:`, err.message);
    return [];
  }
}

const datasets = {
  creatures: [],
  hazards: [],
  spells: [],
  feats: [],
  equipment: [],
  tables: [],
  rules: [],
  encounters: [],
};

if (pf2ePacksDir && fs.existsSync(pf2ePacksDir)) {
  console.log(`Reading Foundry PF2e packs from ${pf2ePacksDir}...`);
  const conditions = readJsonDir(path.join(pf2ePacksDir, 'conditions')).map(normalizeCondition);
  const actions = readJsonDir(path.join(pf2ePacksDir, 'actions')).map(normalizeAction);
  datasets.rules = [...conditions, ...actions];
  datasets.spells = readJsonDir(path.join(pf2ePacksDir, 'spells')).map(normalizeSpell);
  datasets.feats = readJsonDir(path.join(pf2ePacksDir, 'feats')).map(normalizeFeat);
} else {
  console.log('No --pf2e-dir supplied; building only custom overrides from ./data/custom/ if present.');
}

let written = 0;
for (const key of Object.keys(datasets)) {
  const merged = mergeById(datasets[key], readCustom(key));
  if (merged.length > 0) {
    const dest = path.join(outDir, `${key}.json`);
    fs.writeFileSync(dest, JSON.stringify(merged, null, 2));
    console.log(`Wrote ${merged.length} records -> ${dest}`);
    written++;
  }
}

if (written === 0) {
  console.log('No external datasets written (app will use built-in Remaster starter data).');
}
