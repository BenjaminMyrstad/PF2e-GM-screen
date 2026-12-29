#!/usr/bin/env node
/**
 * Builds normalized PF2e JSON packs into public/data/ from:
 *   1. A local checkout of foundryvtt/pf2e/packs/pf2e (pass --pf2e-dir=/path/to/pf2e/packs/pf2e)
 *   2. Custom PDF-extracted overrides in ./data/custom/*.json
 *
 * Reads pack folder selections from ./foundry-packs.json when present.
 *
 * Usage:
 *   node scripts/build-data.mjs --pf2e-dir=.cache/foundry-pf2e/packs/pf2e
 *   node scripts/build-data.mjs --custom-only
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const pf2eArg = args.find((a) => a.startsWith('--pf2e-dir='));
const refArg = args.find((a) => a.startsWith('--ref='));
const pretty = args.includes('--pretty');

const configPath = path.resolve('foundry-packs.json');
const config = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
  : {
      ref: 'v14-dev',
      packsBase: 'packs/pf2e',
      packs: {
        creatures: [
          'pathfinder-bestiary',
          'pathfinder-bestiary-2',
          'pathfinder-bestiary-3',
          'pathfinder-monster-core',
          'pathfinder-monster-core-2',
          'pathfinder-npc-core',
          'agents-of-edgewatch-bestiary',
        ],
        hazards: ['hazards'],
        spells: ['spells'],
        feats: ['feats'],
        equipment: ['equipment'],
        conditions: ['conditions'],
        actions: ['actions'],
      },
    };

let pf2ePacksDir = pf2eArg ? path.resolve(pf2eArg.split('=').slice(1).join('=')) : null;
// Automatically descend into packs/pf2e if the user passed repo root or packs/
if (pf2ePacksDir) {
  const nestedPf2e = path.join(pf2ePacksDir, 'pf2e');
  const nestedPacksPf2e = path.join(pf2ePacksDir, 'packs', 'pf2e');
  if (fs.existsSync(nestedPacksPf2e)) {
    pf2ePacksDir = nestedPacksPf2e;
  } else if (fs.existsSync(nestedPf2e)) {
    pf2ePacksDir = nestedPf2e;
  }
}

const customDir = path.resolve('data/custom');
const outDir = path.resolve('public/data');
fs.mkdirSync(outDir, { recursive: true });

const VALID_SIZES = new Set(['tiny', 'sm', 'med', 'lg', 'huge', 'grg']);
const VALID_RARITIES = new Set(['common', 'uncommon', 'rare', 'unique']);
const VALID_TRADITIONS = new Set(['arcane', 'divine', 'occult', 'primal']);

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function titleCaseWord(s) {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatTraitSlug(slug) {
  const raw = String(slug || '').trim();
  if (!raw) return '';
  if (raw.startsWith('range-increment-')) {
    return `range increment ${raw.replace('range-increment-', '')} feet`;
  }
  if (raw.startsWith('reach-')) {
    return `reach ${raw.replace('reach-', '')} feet`;
  }
  if (raw.startsWith('thrown-')) {
    return `thrown ${raw.replace('thrown-', '')} feet`;
  }
  if (raw.startsWith('deadly-')) {
    return `deadly ${raw.replace('deadly-', '')}`;
  }
  if (raw.startsWith('fatal-')) {
    return `fatal ${raw.replace('fatal-', '')}`;
  }
  if (raw.startsWith('reload-')) {
    return `reload ${raw.replace('reload-', '')}`;
  }
  if (raw.startsWith('volley-')) {
    return `volley ${raw.replace('volley-', '')} feet`;
  }
  if (raw.startsWith('two-hand-')) {
    return `two-hand ${raw.replace('two-hand-', '')}`;
  }
  if (raw.startsWith('jousting-')) {
    return `jousting ${raw.replace('jousting-', '')}`;
  }
  if (raw.startsWith('modular-')) {
    return `modular ${raw.replace('modular-', '')}`;
  }
  if (raw.startsWith('versatile-')) {
    return `versatile ${raw.replace('versatile-', '')}`;
  }
  return raw;
}

/**
 * Balanced-bracket Foundry enricher replacer supporting nested [...] and optional {label}.
 * Example: @Damage[(3d6+8)[fire]|options:area-damage]{optional label}
 */
function replaceFoundryEnricher(text, tagName, formatter) {
  const prefix = `@${tagName}[`;
  let out = '';
  let i = 0;

  while (i < text.length) {
    const start = text.indexOf(prefix, i);
    if (start === -1) {
      out += text.slice(i);
      break;
    }

    out += text.slice(i, start);
    let cursor = start + prefix.length;
    let depth = 1;

    while (cursor < text.length && depth > 0) {
      const ch = text[cursor];
      if (ch === '[') depth++;
      else if (ch === ']') depth--;
      cursor++;
    }

    if (depth !== 0) {
      // Unclosed tag; emit literally and move on
      out += text.slice(start, start + prefix.length);
      i = start + prefix.length;
      continue;
    }

    const inner = text.slice(start + prefix.length, cursor - 1);
    let label = '';

    if (text[cursor] === '{') {
      const closeBrace = text.indexOf('}', cursor + 1);
      if (closeBrace !== -1) {
        label = text.slice(cursor + 1, closeBrace);
        cursor = closeBrace + 1;
      }
    }

    out += formatter(inner, label, text.slice(cursor));
    i = cursor;
  }

  return out;
}

function splitTopLevel(str, delimiter) {
  const parts = [];
  let current = '';
  let bracketDepth = 0;
  let parenDepth = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

    if (ch === delimiter && bracketDepth === 0 && parenDepth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function unwrapOuterParens(str) {
  let s = str.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let closesAtEnd = true;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') {
        depth--;
        if (depth === 0 && i < s.length - 1) {
          closesAtEnd = false;
          break;
        }
      }
    }
    if (!closesAtEnd || depth !== 0) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function formatDamageComponent(raw) {
  let s = raw.trim();
  if (!s) return '';

  // Clean Foundry formula references like @item.rank or @actor.level
  s = s
    .replace(/@item\.rank/g, 'spell rank')
    .replace(/@item\.level/g, 'item level')
    .replace(/@actor\.level/g, 'level')
    .replace(/@actor\.abilities\.(\w+)\.mod/g, (_, ab) => `${ab.toUpperCase()} mod`);

  // Strip trailing metadata tags like [fire] or [persistent,acid]
  const flavorTags = [];
  while (s.endsWith(']')) {
    let depth = 0;
    let openIdx = -1;
    for (let i = s.length - 1; i >= 0; i--) {
      if (s[i] === ']') depth++;
      else if (s[i] === '[') {
        depth--;
        if (depth === 0) {
          openIdx = i;
          break;
        }
      }
    }
    if (openIdx === -1) break;
    const tagContent = s.slice(openIdx + 1, -1);
    const cleanedTags = tagContent
      .split('|')[0]
      .split(',')
      .map((t) => t.trim().replace(/-/g, ' '))
      .filter(Boolean);
    flavorTags.unshift(...cleanedTags);
    s = s.slice(0, openIdx).trim();
  }

  s = unwrapOuterParens(s);

  // Handle nested inner bracketed expressions such as (3[splash]) inside (3[splash])[acid]
  if (s.includes('[')) {
    s = splitTopLevel(s, ',')
      .map((part) => formatDamageComponent(part))
      .filter(Boolean)
      .join(', ');
  }

  const dedupedTags = [];
  const lowerBody = s.toLowerCase();
  for (const tag of flavorTags) {
    if (!lowerBody.includes(tag.toLowerCase()) && !dedupedTags.includes(tag)) {
      dedupedTags.push(tag);
    }
  }

  return `${s}${dedupedTags.length > 0 ? ` ${dedupedTags.join(' ')}` : ''}`
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDamageEnricher(inner, label) {
  if (label && label.trim()) return label.trim();
  // Top-level pipe separates formula from options (e.g. |options:area-damage|shortLabel)
  const formulaPart = splitTopLevel(inner, '|')[0] || '';
  const components = splitTopLevel(formulaPart, ',')
    .map((part) => formatDamageComponent(part))
    .filter(Boolean);
  return components.join(', ');
}

const ACTION_TITLE_SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'to', 'on', 'in', 'with', 'for']);

function formatActionSlug(slug) {
  return String(slug || '')
    .trim()
    .split('-')
    .filter(Boolean)
    .map((word, idx) =>
      idx > 0 && ACTION_TITLE_SMALL_WORDS.has(word.toLowerCase())
        ? word.toLowerCase()
        : titleCaseWord(word)
    )
    .join(' ');
}

/**
 * Strips Foundry HTML & enriches @UUID/@Check/@Damage/@Template/@Embed/@Localize and [[/act]]/[[/r]] tags
 * into clean prose + [[...]] tooltip links.
 */
function cleanFoundryText(raw) {
  if (!raw) return '';
  let text = String(raw);

  // Remove Foundry @Localize[...] references and @Embed[...] blocks cleanly
  text = replaceFoundryEnricher(text, 'Localize', (_, label) => (label ? label.trim() : ''));
  text = replaceFoundryEnricher(text, 'Embed', (_, label) => (label ? label.trim() : ''));

  // @UUID[Compendium.pf2e.conditionitems.Item.Frightened]{Frightened 1} -> [[Frightened|Frightened 1]]
  text = replaceFoundryEnricher(text, 'UUID', (inner, label) => {
    const cleanTarget = inner.split('.').pop()?.trim() || inner.trim();
    const cleanLabel = label.trim();
    if (!cleanLabel) return `[[${cleanTarget}]]`;
    return cleanTarget.toLowerCase() === cleanLabel.toLowerCase()
      ? `[[${cleanLabel}]]`
      : `[[${cleanTarget}|${cleanLabel}]]`;
  });

  // @Check[reflex|dc:20|basic] or @Check[type:reflex|dc:20|basic:true]{custom}
  text = replaceFoundryEnricher(text, 'Check', (params, label, trailingText) => {
    if (label && label.trim()) return label.trim();
    const segments = params.split('|').map((s) => s.trim()).filter(Boolean);
    let checkType = '';
    let dc = '';
    let isBasic = false;
    for (const seg of segments) {
      if (seg === 'basic' || seg === 'basic:true') {
        isBasic = true;
      } else if (seg.includes(':')) {
        const [k, ...rest] = seg.split(':');
        const v = rest.join(':').trim();
        if (k === 'type') checkType = v;
        else if (k === 'dc') dc = v;
      } else if (!checkType) {
        checkType = seg;
      }
    }
    const dcStr = dc ? `DC ${dc} ` : '';
    const basicStr = isBasic ? 'basic ' : '';
    const formattedType = checkType
      ? checkType
          .split('-')
          .map((w) => titleCaseWord(w))
          .join(' ')
      : 'check';
    const isSave = ['Fortitude', 'Reflex', 'Will'].includes(formattedType);
    const alreadyFollowedBySave = /^\s+saves?\b/i.test(trailingText);
    return `${dcStr}${basicStr}${formattedType}${isSave && !alreadyFollowedBySave ? ' save' : ''}`.trim();
  });

  // @Damage[(3d6+8)[fire]|options:area-damage]{optional label}
  text = replaceFoundryEnricher(text, 'Damage', formatDamageEnricher);

  // @Template[burst|distance:20] or @Template[type:burst|distance:20] -> 20-foot burst
  text = replaceFoundryEnricher(text, 'Template', (params, label) => {
    if (label && label.trim()) return label.trim();
    const segments = params.split('|').map((s) => s.trim()).filter(Boolean);
    let shape = '';
    let distance = '';
    for (const seg of segments) {
      if (seg.includes(':')) {
        const [k, v] = seg.split(':');
        if (k === 'type') shape = v?.trim() || '';
        else if (k === 'distance') distance = v?.trim() || '';
      } else if (!shape) {
        shape = seg;
      }
    }
    return distance && shape ? `${distance}-foot ${shape}` : params;
  });

  // Inline PF2e action checks: [[/act escape dc=24]]{Escapes} -> [[Escape|Escapes]] (DC 24)
  text = text.replace(/\[\[\/act\s+([^\]]+)\]\](?:\{([^}]+)\})?/gi, (_, body, label) => {
    const tokens = body.trim().split(/\s+/);
    const slug = tokens[0] || '';
    const actionName = formatActionSlug(slug);
    const dcMatch = body.match(/\bdc=(\d+)\b/i);
    const dcSuffix = dcMatch && !(label || '').includes(dcMatch[1]) ? ` (DC ${dcMatch[1]})` : '';
    const cleanLabel = label ? label.trim() : '';
    if (cleanLabel) {
      const link =
        cleanLabel.toLowerCase() === actionName.toLowerCase()
          ? `[[${cleanLabel}]]`
          : `[[${actionName}|${cleanLabel}]]`;
      return `${link}${dcSuffix}`;
    }
    return `[[${actionName}]]${dcSuffix}`;
  });

  // Inline dice rolls [[/r 2d6 # comment]]{label} or [[/r 1d4]] -> label or 1d4
  text = text.replace(/\[\[\/(?:gmr|br|r)\s+([^\]]+)\]\](?:\{([^}]+)\})?/gi, (_, rollExpr, label) => {
    if (label) return label.trim();
    return rollExpr.split('#')[0].trim();
  });

  // HTML tags to clean paragraphs
  text = text
    .replace(/<hr\s*\/?>/gi, '\n\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&times;/g, '×')
    .replace(/&minus;/g, '-')
    .replace(/\bsave\s+save\b/gi, 'save')
    .replace(/\bcheck\s+check\b/gi, 'check')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

function summarize(text) {
  if (!text) return '';
  const firstPara = text.split('\n\n')[0] || text;
  const firstSentence = firstPara.match(/^[^.!?]+[.!?]/)?.[0] || firstPara;
  return firstSentence.length > 180 ? `${firstSentence.slice(0, 177)}...` : firstSentence;
}

function readJsonDir(dirPath, rootDir = dirPath) {
  if (!dirPath || !fs.existsSync(dirPath)) return [];
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...readJsonDir(full, rootDir));
    } else if (entry.name.endsWith('.json') && !entry.name.startsWith('_')) {
      try {
        const doc = JSON.parse(fs.readFileSync(full, 'utf8'));
        if (doc && typeof doc === 'object' && typeof doc.name === 'string') {
          const relDir = path.relative(rootDir, dirPath);
          results.push({ doc, relDir: relDir || '' });
        }
      } catch {
        // skip unreadable files
      }
    }
  }
  return results;
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function formatPrice(priceObj) {
  if (!priceObj || typeof priceObj !== 'object') return '0 gp';
  const val = priceObj.value || priceObj;
  const parts = [];
  for (const unit of ['pp', 'gp', 'sp', 'cp']) {
    if (typeof val[unit] === 'number' && val[unit] > 0) {
      parts.push(`${val[unit]} ${unit}`);
    }
  }
  return parts.length > 0 ? parts.join(', ') : '0 gp';
}

function formatBulk(bulkVal) {
  if (bulkVal === null || bulkVal === undefined || bulkVal === 0 || bulkVal === '') return '—';
  if (bulkVal === 0.1 || bulkVal === 'L') return 'L';
  return String(bulkVal);
}

function formatUsage(usageVal) {
  if (!usageVal) return undefined;
  return String(usageVal).replace(/-/g, ' ');
}

function formatStrike(item) {
  const sys = item.system || {};
  const rawTraits = Array.isArray(sys.traits?.value) ? sys.traits.value : [];
  const traits = rawTraits.map(formatTraitSlug).filter(Boolean);

  const rangeObj = sys.range;
  const hasRange = Boolean(
    (rangeObj && (rangeObj.increment || rangeObj.max)) ||
      sys.weaponType?.value === 'ranged' ||
      rawTraits.some((t) => {
        const s = String(t);
        return s.startsWith('range-') || s.startsWith('thrown-');
      })
  );

  if (rangeObj?.increment && !traits.some((t) => t.startsWith('range increment'))) {
    traits.push(`range increment ${rangeObj.increment} feet`);
  } else if (rangeObj?.max && !traits.some((t) => t.startsWith('range '))) {
    traits.push(`range ${rangeObj.max} feet`);
  }

  const damageRolls = Object.values(sys.damageRolls || {});
  const dmgParts = damageRolls
    .map((r) => {
      if (!r || !r.damage) return '';
      const cat = r.category ? `${r.category} ` : '';
      const dt = r.damageType ? ` ${r.damageType}` : '';
      return `${r.damage} ${cat}${dt.trim()}`.replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);

  const attackEffects = Array.isArray(sys.attackEffects?.value) ? sys.attackEffects.value : [];
  for (const eff of attackEffects) {
    const cleanEff = String(eff).replace(/-/g, ' ').trim();
    if (cleanEff) dmgParts.push(cleanEff);
  }
  if (sys.attackEffects?.custom) {
    dmgParts.push(cleanFoundryText(sys.attackEffects.custom));
  }

  return {
    name: item.name,
    type: hasRange ? 'ranged' : 'melee',
    bonus: Number(sys.bonus?.value ?? 0),
    traits,
    damage: dmgParts.join(' plus ') || '0',
  };
}

function formatAbility(item) {
  const sys = item.system || {};
  const rawActionType = sys.actionType?.value;
  let actionType = 'passive';
  let actions;
  if (rawActionType === 'reaction' || rawActionType === 'free' || rawActionType === 'passive') {
    actionType = rawActionType;
  } else if (rawActionType === 'action') {
    actionType = 'action';
    const val = Number(sys.actions?.value);
    if (val === 1 || val === 2 || val === 3) actions = val;
  }

  return {
    name: item.name,
    actionType,
    ...(actions ? { actions } : {}),
    traits: (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug),
    description: cleanFoundryText(sys.description?.value),
  };
}

function normalizeNpc(doc, packName, relDir = '', seenIds = null) {
  const sys = doc.system || {};
  const items = Array.isArray(doc.items) ? doc.items : [];

  const rawSize = sys.traits?.size?.value;
  const size = VALID_SIZES.has(rawSize) ? rawSize : 'med';
  const rawRarity = sys.traits?.rarity;
  const rarity = VALID_RARITIES.has(rawRarity) ? rawRarity : 'common';

  // Perception & senses
  const rawSenses = Array.isArray(sys.perception?.senses) ? sys.perception.senses : [];
  const senses = rawSenses
    .map((s) => {
      if (typeof s === 'string') return s.replace(/-/g, ' ');
      if (!s || !s.type) return '';
      const label = String(s.type).replace(/-/g, ' ');
      const acuity = s.acuity ? ` (${s.acuity})` : '';
      const range = s.range ? ` ${s.range} feet` : '';
      return `${label}${acuity}${range}`;
    })
    .filter(Boolean);
  if (sys.perception?.details) {
    senses.push(cleanFoundryText(sys.perception.details));
  }

  // Languages
  const languages = (Array.isArray(sys.details?.languages?.value) ? sys.details.languages.value : [])
    .map((l) => titleCaseWord(String(l).replace(/-/g, ' ')));
  if (sys.details?.languages?.details) {
    languages.push(cleanFoundryText(sys.details.languages.details));
  }

  // Skills + Lore items
  const skills = {};
  if (sys.skills && typeof sys.skills === 'object') {
    for (const [k, v] of Object.entries(sys.skills)) {
      const mod = typeof v === 'number' ? v : v?.base ?? v?.value;
      if (typeof mod === 'number' && !Number.isNaN(mod)) {
        skills[k] = mod;
      }
    }
  }
  for (const item of items) {
    if (item.type === 'lore') {
      const mod = item.system?.mod?.value;
      if (typeof mod === 'number' && !Number.isNaN(mod)) {
        skills[item.name] = mod;
      }
    }
  }

  // Defenses
  const attrs = sys.attributes || {};
  const immunities = (Array.isArray(attrs.immunities) ? attrs.immunities : [])
    .map((im) => (typeof im === 'string' ? im : im?.type))
    .filter(Boolean)
    .map((s) => String(s).replace(/-/g, ' '));

  const resistances = (Array.isArray(attrs.resistances) ? attrs.resistances : [])
    .filter((r) => r && r.type && typeof r.value === 'number')
    .map((r) => ({
      type: String(r.type).replace(/-/g, ' '),
      value: r.value,
      ...(Array.isArray(r.exceptions) && r.exceptions.length > 0
        ? { exceptions: r.exceptions.map((e) => String(e).replace(/-/g, ' ')) }
        : {}),
    }));

  const weaknesses = (Array.isArray(attrs.weaknesses) ? attrs.weaknesses : [])
    .filter((w) => w && w.type && typeof w.value === 'number')
    .map((w) => ({
      type: String(w.type).replace(/-/g, ' '),
      value: w.value,
    }));

  // Speeds
  const otherSpeeds = (Array.isArray(attrs.speed?.otherSpeeds) ? attrs.speed.otherSpeeds : [])
    .filter((s) => s && s.type && typeof s.value === 'number')
    .map((s) => ({ type: String(s.type), value: s.value }));

  // Strikes
  const strikes = items.filter((i) => i.type === 'melee').map(formatStrike);

  // Abilities (skip empty-description stubs)
  const abilities = items
    .filter((i) => i.type === 'action')
    .map(formatAbility)
    .filter((ab) => ab.name && ab.description);

  // Spellcasting entries + embedded spells
  const actorLevel = Number(sys.details?.level?.value ?? 0);
  const spellEntries = items.filter((i) => i.type === 'spellcastingEntry');
  const embeddedSpells = items.filter((i) => i.type === 'spell');
  const spellcasting = spellEntries
    .map((entry) => {
      const es = entry.system || {};
      const entryId = entry._id;
      const mySpells = embeddedSpells.filter((sp) => sp.system?.location?.value === entryId);
      const spellById = new Map(mySpells.map((sp) => [sp._id, sp]));
      const slots = es.slots || {};
      const isPrepared = es.prepared?.value === 'prepared';
      const autoHeightenRank = Math.max(
        1,
        Number(es.autoHeightenLevel?.value) || Math.ceil(Math.max(1, actorLevel) / 2)
      );

      const groups = new Map();
      const addSpellToGroup = (isCantrip, rank, spellName) => {
        const key = isCantrip ? `cantrip:${rank}` : `rank:${rank}`;
        if (!groups.has(key)) {
          groups.set(key, { isCantrip, rank, counts: new Map() });
        }
        const counts = groups.get(key).counts;
        counts.set(spellName, (counts.get(spellName) || 0) + 1);
      };

      const assignedIds = new Set();

      // For prepared casters, read exact prepared slot assignments first so heightened spells appear at their cast rank
      if (isPrepared) {
        for (let r = 0; r <= 10; r++) {
          const slot = slots[`slot${r}`];
          const preparedArr = Array.isArray(slot?.prepared)
            ? slot.prepared
            : slot?.prepared && typeof slot.prepared === 'object'
            ? Object.values(slot.prepared)
            : [];
          for (const prep of preparedArr) {
            const sp = prep?.id ? spellById.get(prep.id) : null;
            if (!sp) continue;
            assignedIds.add(sp._id);
            const spTraits = Array.isArray(sp.system?.traits?.value) ? sp.system.traits.value : [];
            const isCantrip = r === 0 || spTraits.includes('cantrip');
            const effectiveRank = isCantrip
              ? sp.system?.location?.heightenedLevel ?? autoHeightenRank
              : r;
            addSpellToGroup(isCantrip, effectiveRank, sp.name);
          }
        }
      }

      // Add remaining spells (spontaneous, innate, focus, or unslotted prepared spells)
      for (const sp of mySpells) {
        if (assignedIds.has(sp._id)) continue;
        const spTraits = Array.isArray(sp.system?.traits?.value) ? sp.system.traits.value : [];
        const isCantrip = spTraits.includes('cantrip');
        const isFocus = es.prepared?.value === 'focus' || spTraits.includes('focus');
        const baseRank = sp.system?.level?.value ?? 1;
        const rank =
          sp.system?.location?.heightenedLevel ??
          (isCantrip || isFocus ? Math.max(baseRank, autoHeightenRank) : baseRank);
        addSpellToGroup(isCantrip, rank, sp.name);
      }

      const sortedGroups = Array.from(groups.values()).sort((a, b) => {
        if (a.isCantrip !== b.isCantrip) return a.isCantrip ? 1 : -1;
        return b.rank - a.rank;
      });

      const spellsList = sortedGroups.map((g) => {
        const slotMax = slots[`slot${g.rank}`]?.max;
        const label = g.isCantrip
          ? `Cantrips (${ordinal(g.rank)})`
          : slotMax && slotMax > 0
          ? `${ordinal(g.rank)} (${slotMax} slots)`
          : ordinal(g.rank);
        const list = Array.from(g.counts.entries()).map(([name, count]) =>
          count > 1 ? `${name} (×${count})` : name
        );
        return { label, list };
      });

      const attackVal = es.spelldc?.value;
      return {
        name: entry.name || 'Spells',
        tradition: es.tradition?.value || 'arcane',
        dc: Number(es.spelldc?.dc ?? 10),
        ...(typeof attackVal === 'number' && attackVal !== 0 ? { attack: attackVal } : {}),
        spells: spellsList,
      };
    })
    .filter((sc) => sc.spells.length > 0);

  const acDetails = cleanFoundryText(attrs.ac?.details) || undefined;
  const hpDetails = cleanFoundryText(attrs.hp?.details) || undefined;

  const baseId = slugify(doc.name);
  const isCoreBestiary =
    !packName ||
    packName.startsWith('pathfinder-bestiary') ||
    packName.startsWith('pathfinder-monster-core');
  const packPrefix = isCoreBestiary
    ? ''
    : `${slugify(packName.replace(/^pathfinder-/, '').replace(/-bestiary$/, ''))}-`;
  let id = `${packPrefix}${baseId}`;
  if (seenIds && seenIds.has(id) && relDir) {
    const dirSlug = slugify(relDir);
    id = `${id}-${dirSlug}`;
  }
  if (seenIds) seenIds.add(id);

  const fallbackSource = relDir
    ? relDir
        .split(path.sep)
        .map((seg) => seg.split('-').map(titleCaseWord).join(' '))
        .join(' / ')
    : packName || 'Monster Core';

  return {
    id,
    name: doc.name,
    level: Number(sys.details?.level?.value ?? 0),
    size,
    traits: (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug),
    rarity,
    source: sys.details?.publication?.title || fallbackSource,
    perception: {
      mod: Number(sys.perception?.mod ?? 0),
      senses,
    },
    languages,
    skills,
    attributes: {
      str: Number(sys.abilities?.str?.mod ?? 0),
      dex: Number(sys.abilities?.dex?.mod ?? 0),
      con: Number(sys.abilities?.con?.mod ?? 0),
      int: Number(sys.abilities?.int?.mod ?? 0),
      wis: Number(sys.abilities?.wis?.mod ?? 0),
      cha: Number(sys.abilities?.cha?.mod ?? 0),
    },
    defenses: {
      ac: Number(attrs.ac?.value ?? 10),
      ...(acDetails ? { acDetails } : {}),
      hp: Number(attrs.hp?.max ?? attrs.hp?.value ?? 1),
      ...(hpDetails ? { hpDetails } : {}),
      fort: Number(sys.saves?.fortitude?.value ?? 0),
      ref: Number(sys.saves?.reflex?.value ?? 0),
      will: Number(sys.saves?.will?.value ?? 0),
      immunities,
      resistances,
      weaknesses,
    },
    speeds: {
      land: Number(attrs.speed?.value ?? 0),
      other: otherSpeeds,
    },
    strikes,
    abilities,
    ...(spellcasting.length > 0 ? { spellcasting } : {}),
  };
}

function normalizeHazard(doc, packName, relDir = '', seenIds = null) {
  const sys = doc.system || {};
  const attrs = sys.attributes || {};
  const details = sys.details || {};
  const items = Array.isArray(doc.items) ? doc.items : [];

  const isComplex = Boolean(details.isComplex);
  const rawRarity = sys.traits?.rarity;
  const rarity = VALID_RARITIES.has(rawRarity) ? rawRarity : 'common';

  const stealthVal = attrs.stealth?.value;
  const stealthDetails = cleanFoundryText(attrs.stealth?.details) || undefined;
  const stealth = {};
  if (typeof stealthVal === 'number') {
    if (isComplex) stealth.mod = stealthVal;
    else stealth.dc = 10 + stealthVal;
  }
  if (stealthDetails) stealth.details = stealthDetails;

  const disableText = cleanFoundryText(details.disable);
  const disable = disableText
    ? disableText
        .split(/\n+|;\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const hasHealth = Boolean(attrs.hasHealth || (attrs.hp?.max && attrs.hp.max > 0));
  const hpMax = hasHealth ? Number(attrs.hp?.max ?? attrs.hp?.value ?? 0) : undefined;
  const immunities = (Array.isArray(attrs.immunities) ? attrs.immunities : [])
    .map((im) => (typeof im === 'string' ? im : im?.type))
    .filter(Boolean)
    .map((s) => String(s).replace(/-/g, ' '));

  const fortVal = sys.saves?.fortitude?.value;
  const refVal = sys.saves?.reflex?.value;

  const defenses = hasHealth
    ? {
        ...(typeof attrs.ac?.value === 'number' ? { ac: attrs.ac.value } : {}),
        ...(typeof attrs.hardness === 'number' && attrs.hardness > 0 ? { hardness: attrs.hardness } : {}),
        ...(hpMax && hpMax > 0 ? { hp: hpMax, bt: Math.floor(hpMax / 2) } : {}),
        ...(typeof fortVal === 'number' ? { fort: fortVal } : {}),
        ...(typeof refVal === 'number' ? { ref: refVal } : {}),
        ...(immunities.length > 0 ? { immunities } : {}),
      }
    : undefined;

  const strikes = items.filter((i) => i.type === 'melee').map(formatStrike);
  const abilities = items
    .filter((i) => i.type === 'action')
    .map(formatAbility)
    .filter((ab) => ab.name && ab.description);

  const routine = cleanFoundryText(details.routine) || undefined;
  const reset = cleanFoundryText(details.reset) || undefined;

  const isCoreHazardPack =
    !packName ||
    packName === 'hazards' ||
    packName.startsWith('pathfinder-bestiary') ||
    packName.startsWith('pathfinder-monster-core');
  const packPrefix = isCoreHazardPack
    ? ''
    : `${slugify(packName.replace(/^pathfinder-/, '').replace(/-bestiary$/, ''))}-`;
  let id = `hazard-${packPrefix}${slugify(doc.name)}`;
  if (seenIds && seenIds.has(id) && relDir) {
    const dirSlug = slugify(relDir);
    id = `${id}-${dirSlug}`;
  }
  if (seenIds) seenIds.add(id);

  const fallbackSource = relDir
    ? relDir
        .split(path.sep)
        .map((seg) => seg.split('-').map(titleCaseWord).join(' '))
        .join(' / ')
    : packName || 'GM Core';

  return {
    id,
    name: doc.name,
    level: Number(details.level?.value ?? 0),
    complexity: isComplex ? 'complex' : 'simple',
    traits: (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug),
    rarity,
    source: details.publication?.title || fallbackSource,
    stealth,
    description: cleanFoundryText(details.description) || doc.name,
    disable,
    ...(defenses && Object.keys(defenses).length > 0 ? { defenses } : {}),
    strikes,
    abilities,
    ...(routine ? { routine } : {}),
    ...(reset ? { reset } : {}),
  };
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
    traits: (doc.system?.traits?.value || []).map(formatTraitSlug),
    summary: summarize(desc),
    description: desc,
    source: doc.system?.publication?.title || 'Player Core',
  };
}

function normalizeSpell(doc) {
  const sys = doc.system || {};
  const desc = cleanFoundryText(sys.description?.value);
  const traits = (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug);
  const isCantrip = traits.includes('cantrip');
  const rawTime = sys.time?.value;
  const cast = rawTime === '1' || rawTime === '2' || rawTime === '3' ? Number(rawTime) : rawTime || 2;
  const traditions = (Array.isArray(sys.traits?.traditions) ? sys.traits.traditions : []).filter(
    (t) => VALID_TRADITIONS.has(t)
  );

  return {
    id: `spell-${slugify(doc.name)}`,
    name: doc.name,
    category: 'spell',
    rank: isCantrip ? 0 : Number(sys.level?.value ?? 1),
    ...(traits.includes('focus') ? { isFocus: true } : {}),
    traditions,
    cast,
    traits,
    ...(sys.range?.value ? { range: String(sys.range.value) } : {}),
    ...(sys.area?.value
      ? { area: `${sys.area.value}-foot ${sys.area.type || 'burst'}` }
      : {}),
    ...(sys.target?.value ? { targets: String(sys.target.value) } : {}),
    ...(sys.defense?.save?.statistic
      ? {
          defense: `${sys.defense.save.basic ? 'basic ' : ''}${titleCaseWord(
            sys.defense.save.statistic
          )}`,
        }
      : {}),
    ...(sys.duration?.value ? { duration: String(sys.duration.value) } : {}),
    summary: summarize(desc),
    description: desc,
    source: sys.publication?.title || 'Player Core',
  };
}

function normalizeFeat(doc) {
  const sys = doc.system || {};
  const desc = cleanFoundryText(sys.description?.value);
  const actionType = sys.actionType?.value;
  const actions =
    actionType === 'reaction' || actionType === 'free' || actionType === 'passive'
      ? actionType
      : sys.actions?.value || 'passive';
  const rawCat = sys.category;
  const featType =
    rawCat === 'class' || rawCat === 'ancestry' || rawCat === 'skill' || rawCat === 'general'
      ? rawCat
      : 'general';
  const prerequisites = (Array.isArray(sys.prerequisites?.value) ? sys.prerequisites.value : [])
    .map((p) => p?.value)
    .filter(Boolean)
    .join(', ');

  return {
    id: `feat-${slugify(doc.name)}`,
    name: doc.name,
    category: 'feat',
    level: Number(sys.level?.value ?? 1),
    featType,
    actions,
    traits: (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug),
    ...(prerequisites ? { prerequisites } : {}),
    summary: summarize(desc),
    description: desc,
    source: sys.publication?.title || 'Player Core',
  };
}

const EQUIPMENT_TYPE_MAP = {
  weapon: 'weapon',
  armor: 'armor',
  shield: 'shield',
  consumable: 'consumable',
  ammo: 'consumable',
  equipment: 'worn',
  backpack: 'gear',
  treasure: 'gear',
  kit: 'gear',
};

function normalizeEquipment(doc) {
  const sys = doc.system || {};
  const desc = cleanFoundryText(sys.description?.value);
  const rawRarity = sys.traits?.rarity;
  const rarity = VALID_RARITIES.has(rawRarity) ? rawRarity : 'common';
  const itemType = EQUIPMENT_TYPE_MAP[doc.type] || 'gear';

  const stats = {};
  if (doc.type === 'weapon' && sys.damage?.dice && sys.damage?.die) {
    stats.damage = `${sys.damage.dice}${sys.damage.die} ${sys.damage.damageType || ''}`.trim();
  }
  if (sys.category) stats.category = String(sys.category);
  if (typeof sys.acBonus === 'number' && sys.acBonus > 0) stats.acBonus = sys.acBonus;
  if (typeof sys.hardness === 'number' && sys.hardness > 0) stats.hardness = sys.hardness;
  if (typeof sys.hp?.max === 'number' && sys.hp.max > 0) {
    stats.hp = sys.hp.max;
    stats.bt = Math.floor(sys.hp.max / 2);
  }

  return {
    id: `item-${slugify(doc.name)}`,
    name: doc.name,
    category: 'equipment',
    itemType,
    level: Number(sys.level?.value ?? 0),
    price: formatPrice(sys.price),
    bulk: formatBulk(sys.bulk?.value),
    ...(sys.usage?.value ? { usage: formatUsage(sys.usage.value) } : {}),
    traits: (Array.isArray(sys.traits?.value) ? sys.traits.value : []).map(formatTraitSlug),
    rarity,
    ...(Object.keys(stats).length > 0 ? { stats } : {}),
    summary: summarize(desc),
    description: desc,
    source: sys.publication?.title || 'Player Core',
  };
}

function mergeById(base, custom) {
  const map = new Map();
  for (const item of base) {
    if (item?.id) map.set(item.id, item);
  }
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

  // Creatures packs (recursively traverses nested book/chapter subfolders & captures embedded hazards)
  for (const packName of config.packs?.creatures || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName));
    const seenIdsInPack = new Set();
    const subfolders = new Set();
    let npcCount = 0;
    let hazCount = 0;
    for (const { doc, relDir } of entries) {
      if (relDir) subfolders.add(relDir);
      if (doc.type === 'npc') {
        datasets.creatures.push(normalizeNpc(doc, packName, relDir, seenIdsInPack));
        npcCount++;
      } else if (doc.type === 'hazard') {
        datasets.hazards.push(normalizeHazard(doc, packName, relDir, seenIdsInPack));
        hazCount++;
      }
    }
    const folderNote = subfolders.size > 0 ? ` across ${subfolders.size} nested folder(s)` : '';
    console.log(
      `  ${packName}: ${npcCount} creatures${hazCount ? `, ${hazCount} hazards` : ''}${folderNote}`
    );
  }

  for (const packName of config.packs?.hazards || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type === 'hazard'
    );
    const seenIdsInPack = new Set();
    datasets.hazards.push(
      ...entries.map(({ doc, relDir }) => normalizeHazard(doc, packName, relDir, seenIdsInPack))
    );
    console.log(`  ${packName}: ${entries.length} hazards`);
  }

  for (const packName of config.packs?.spells || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type === 'spell'
    );
    datasets.spells.push(...entries.map(({ doc }) => normalizeSpell(doc)));
    console.log(`  ${packName}: ${entries.length} spells`);
  }

  for (const packName of config.packs?.feats || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type === 'feat'
    );
    datasets.feats.push(...entries.map(({ doc }) => normalizeFeat(doc)));
    console.log(`  ${packName}: ${entries.length} feats`);
  }

  for (const packName of config.packs?.equipment || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type && Object.prototype.hasOwnProperty.call(EQUIPMENT_TYPE_MAP, doc.type)
    );
    datasets.equipment.push(...entries.map(({ doc }) => normalizeEquipment(doc)));
    console.log(`  ${packName}: ${entries.length} equipment`);
  }

  for (const packName of config.packs?.conditions || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type === 'condition'
    );
    datasets.rules.push(...entries.map(({ doc }) => normalizeCondition(doc)));
    console.log(`  ${packName}: ${entries.length} conditions`);
  }

  for (const packName of config.packs?.actions || []) {
    const entries = readJsonDir(path.join(pf2ePacksDir, packName)).filter(
      ({ doc }) => doc.type === 'action'
    );
    datasets.rules.push(...entries.map(({ doc }) => normalizeAction(doc)));
    console.log(`  ${packName}: ${entries.length} actions`);
  }
} else {
  console.log('No --pf2e-dir supplied; building only custom overrides from ./data/custom/ if present.');
}

let written = 0;
const manifestCounts = {};
const hasher = crypto.createHash('sha256');

for (const key of Object.keys(datasets)) {
  const merged = mergeById(datasets[key], readCustom(key));
  if (merged.length > 0) {
    const dest = path.join(outDir, `${key}.json`);
    const payload = pretty ? JSON.stringify(merged, null, 2) : JSON.stringify(merged);
    fs.writeFileSync(dest, payload);
    hasher.update(key).update(payload);
    manifestCounts[key] = merged.length;
    console.log(`Wrote ${merged.length} records -> ${dest} (${(payload.length / 1024).toFixed(0)} KB)`);
    written++;
  }
}

if (written > 0) {
  const manifest = {
    generatedAt: new Date().toISOString(),
    ref: refArg ? refArg.split('=')[1] : config.ref || 'v14-dev',
    packs: config.packs,
    counts: manifestCounts,
    hash: hasher.digest('hex').slice(0, 16),
  };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Wrote manifest.json (hash ${manifest.hash})`);
} else {
  console.log('No external datasets written (app will use built-in Remaster starter data).');
}
