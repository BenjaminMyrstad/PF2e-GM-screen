import MiniSearch from 'minisearch';
import type {
  CombatantCondition,
  Creature,
  Encounter,
  Equipment,
  Feat,
  Hazard,
  PinType,
  RuleEntry,
  Spell,
  TableEntry,
  TooltipTarget,
} from '../types/pf2e';

export const fmtMod = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);

export const rollD20 = (mod = 0): number => Math.floor(Math.random() * 20) + 1 + mod;

export interface AcModifierBreakdown {
  baseAc: number;
  effectiveAc: number;
  delta: number;
  statusPenalty: number;
  statusSource: string | null;
  circumstancePenalty: number;
  circumstanceSource: string | null;
  circumstanceBonus: number;
  circumstanceBonusSource: string | null;
  summary: string;
}

const OFF_GUARD_EQUIVALENT_CONDITIONS = new Set([
  'off-guard',
  'off guard',
  'flat-footed',
  'flat footed',
  'prone',
  'grabbed',
  'restrained',
  'paralyzed',
]);

const VALUED_AC_STATUS_PENALTIES = new Set(['frightened', 'clumsy', 'sickened']);

/**
 * Computes a combatant's effective PF2e Remaster AC from base AC and active conditions.
 * Follows PF2e Remaster modifier stacking rules:
 * - Status penalties do not stack (highest applies): Frightened X, Clumsy X, Sickened X, Unconscious (-4).
 * - Circumstance penalties do not stack (highest applies): Off-Guard, Prone, Grabbed, Restrained, Paralyzed, Unconscious (-2).
 * - Status and circumstance penalties stack with each other.
 * - Circumstance bonuses do not stack (highest applies): Cover / Shield Raised.
 */
export function calcEffectiveAc(
  baseAc: number,
  conditions: CombatantCondition[]
): AcModifierBreakdown {
  let statusPenalty = 0;
  let statusSource: string | null = null;
  let circumstancePenalty = 0;
  let circumstanceSource: string | null = null;
  let circumstanceBonus = 0;
  let circumstanceBonusSource: string | null = null;

  for (const cond of conditions || []) {
    const norm = cond.name.trim().toLowerCase();
    const val = Math.max(1, cond.value ?? 1);
    const label = cond.value ? `${cond.name} ${cond.value}` : cond.name;

    if (VALUED_AC_STATUS_PENALTIES.has(norm)) {
      if (val > statusPenalty) {
        statusPenalty = val;
        statusSource = label;
      }
    } else if (norm === 'unconscious') {
      if (4 > statusPenalty) {
        statusPenalty = 4;
        statusSource = cond.name;
      }
      if (2 > circumstancePenalty) {
        circumstancePenalty = 2;
        circumstanceSource = `${cond.name} (Off-Guard)`;
      }
    } else if (OFF_GUARD_EQUIVALENT_CONDITIONS.has(norm)) {
      if (2 > circumstancePenalty) {
        circumstancePenalty = 2;
        circumstanceSource = norm === 'off-guard' || norm === 'off guard' ? cond.name : `${cond.name} (Off-Guard)`;
      }
    } else if (norm === 'lesser cover') {
      if (1 > circumstanceBonus) {
        circumstanceBonus = 1;
        circumstanceBonusSource = cond.name;
      }
    } else if (norm === 'cover' || norm === 'standard cover') {
      const bonus = cond.value ?? 2;
      if (bonus > circumstanceBonus) {
        circumstanceBonus = bonus;
        circumstanceBonusSource = label;
      }
    } else if (norm === 'greater cover') {
      if (4 > circumstanceBonus) {
        circumstanceBonus = 4;
        circumstanceBonusSource = cond.name;
      }
    } else if (norm === 'shield raised' || norm === 'raise a shield') {
      const bonus = cond.value ?? 2;
      if (bonus > circumstanceBonus) {
        circumstanceBonus = bonus;
        circumstanceBonusSource = label;
      }
    }
  }

  const delta = circumstanceBonus - statusPenalty - circumstancePenalty;
  const effectiveAc = baseAc + delta;

  const parts: string[] = [];
  if (circumstanceBonus > 0 && circumstanceBonusSource) {
    parts.push(`+${circumstanceBonus} circumstance (${circumstanceBonusSource})`);
  }
  if (statusPenalty > 0 && statusSource) {
    parts.push(`−${statusPenalty} status (${statusSource})`);
  }
  if (circumstancePenalty > 0 && circumstanceSource) {
    parts.push(`−${circumstancePenalty} circumstance (${circumstanceSource})`);
  }

  const summary =
    parts.length > 0
      ? `Effective AC ${effectiveAc} (Base ${baseAc}: ${parts.join(', ')})`
      : `Armor Class ${baseAc}`;

  return {
    baseAc,
    effectiveAc,
    delta,
    statusPenalty,
    statusSource,
    circumstancePenalty,
    circumstanceSource,
    circumstanceBonus,
    circumstanceBonusSource,
    summary,
  };
}

// PF2e Remaster (GM Core, Tables 10-2 & 10-3) Creature & Complex Hazard XP by (Entity Level - Party Level)
const CREATURE_XP_BY_DIFF: Record<number, number> = {
  [-4]: 10,
  [-3]: 15,
  [-2]: 20,
  [-1]: 30,
  [0]: 40,
  [1]: 60,
  [2]: 80,
  [3]: 120,
  [4]: 160,
};

// PF2e Remaster (GM Core, Table 10-3) Simple Hazard XP (exact 1/5 of Complex Hazard / Creature XP)
const SIMPLE_HAZARD_XP_BY_DIFF: Record<number, number> = {
  [-4]: 2,
  [-3]: 3,
  [-2]: 4,
  [-1]: 6,
  [0]: 8,
  [1]: 12,
  [2]: 16,
  [3]: 24,
  [4]: 32,
};

/**
 * Returns the PF2e Remaster (GM Core) encounter XP value for a creature or hazard.
 * - Entities 5 or more levels below the party (diff <= -5) grant 0 XP.
 * - Entities -4 to +4 follow GM Core Tables 10-2 and 10-3 exactly.
 * - Entities above +4 follow the PF2e geometric doubling every +2 levels.
 */
export function getEntityXp(
  level: number,
  partyLevel: number,
  isSimpleHazard = false
): number {
  const diff = level - partyLevel;
  if (diff <= -5) return 0;

  if (diff <= 4) {
    return isSimpleHazard
      ? (SIMPLE_HAZARD_XP_BY_DIFF[diff] ?? 0)
      : (CREATURE_XP_BY_DIFF[diff] ?? 0);
  }

  // Above Party Level + 4: XP doubles every +2 levels (+5 = 240, +6 = 320, etc.)
  const stepsOfTwo = Math.floor((diff - 3) / 2);
  const baseDiff = diff - stepsOfTwo * 2; // 3 or 4
  const creatureXp = (CREATURE_XP_BY_DIFF[baseDiff] ?? 160) * Math.pow(2, stepsOfTwo);
  return isSimpleHazard ? Math.round(creatureXp / 5) : creatureXp;
}

export interface EncounterThresholds {
  trivial: number;
  low: number;
  moderate: number;
  severe: number;
  extreme: number;
}

/**
 * PF2e Remaster (GM Core, Table 10-1: Encounter Budget) scaled for party size.
 * Uses the 1/4-per-character adjustment (Trivial ±10, Low ±15, Moderate ±20, Severe ±30, Extreme ±40).
 */
export function getEncounterThresholds(partySize = 4): EncounterThresholds {
  const size = Math.max(1, Math.round(partySize));
  const delta = size - 4;
  return {
    trivial: Math.max(10, 40 + delta * 10),
    low: Math.max(15, 60 + delta * 15),
    moderate: Math.max(20, 80 + delta * 20),
    severe: Math.max(30, 120 + delta * 30),
    extreme: Math.max(40, 160 + delta * 40),
  };
}

export interface EncounterBudget {
  /** Total encounter budget XP spent by all creatures and hazards */
  xp: number;
  /** XP awarded to each PC (GM Core: always unadjusted 4-PC equivalent, not scaled by party size) */
  awardXp: number;
  partySize: number;
  thresholds: EncounterThresholds;
  threat: 'Trivial' | 'Low' | 'Moderate' | 'Severe' | 'Extreme';
  badgeClass: string;
  /** True if any creature or hazard is more than 4 levels above the party */
  hasAboveMaxThreat: boolean;
}

export function calcEncounterBudget(
  encounter: Pick<Encounter, 'partyLevel' | 'partySize' | 'creatures' | 'hazards'>,
  creaturesMap: Map<string, Creature>,
  hazardsMap: Map<string, Hazard>,
  partySizeOverride?: number
): EncounterBudget {
  const partyLevel = encounter.partyLevel ?? 1;
  const partySize = Math.max(1, Math.round(partySizeOverride ?? encounter.partySize ?? 4));
  const thresholds = getEncounterThresholds(partySize);

  let xp = 0;
  let hasAboveMaxThreat = false;

  for (const entry of encounter.creatures || []) {
    const c = creaturesMap.get(entry.id);
    if (c) {
      if (c.level - partyLevel > 4) hasAboveMaxThreat = true;
      xp += getEntityXp(c.level, partyLevel, false) * (entry.count || 1);
    }
  }
  for (const entry of encounter.hazards || []) {
    const h = hazardsMap.get(entry.id);
    if (h) {
      if (h.level - partyLevel > 4) hasAboveMaxThreat = true;
      xp += getEntityXp(h.level, partyLevel, h.complexity === 'simple') * (entry.count || 1);
    }
  }

  // GM Core: XP awards remain based on a 4-character party regardless of actual party size
  const awardXp = Math.round((xp * 4) / partySize);

  let threat: EncounterBudget['threat'] = 'Trivial';
  let badgeClass = 'bg-[#EFF6F3] text-[#2B5B4C] border-[#2B5B4C]/25';

  if (xp >= thresholds.extreme) {
    threat = 'Extreme';
    badgeClass = 'bg-[#8C2318] text-[#FAF9F6] border-[#8C2318]';
  } else if (xp >= thresholds.severe) {
    threat = 'Severe';
    badgeClass = 'bg-[#FBF2F0] text-[#8C2318] border-[#8C2318]/35';
  } else if (xp >= thresholds.moderate) {
    threat = 'Moderate';
    badgeClass = 'bg-[#FAF4E6] text-[#6B4A10] border-[#D8BE87]';
  } else if (xp >= thresholds.low) {
    threat = 'Low';
    badgeClass = 'bg-[#EEF2F7] text-[#273E63] border-[#273E63]/25';
  }

  return {
    xp,
    awardXp,
    partySize,
    thresholds,
    threat,
    badgeClass,
    hasAboveMaxThreat,
  };
}

export function lookupRuleTerm(
  rawTerm: string | undefined,
  rulesMap: Map<string, TooltipTarget>
): TooltipTarget | null {
  if (!rawTerm) return null;
  const term = rawTerm.split('|')[0].trim().toLowerCase();
  if (rulesMap.has(term)) return rulesMap.get(term) ?? null;
  const strippedNum = term.replace(/\s+\d+$/, '');
  if (rulesMap.has(strippedNum)) return rulesMap.get(strippedNum) ?? null;
  const firstWord = term.split(/\s+/)[0];
  if (rulesMap.has(firstWord)) return rulesMap.get(firstWord) ?? null;
  return null;
}

const REQUIRED_RULE_CLAUSES: Record<string, string[]> = {
  'condition-wounded': ['dying', 'increase', 'treat wounds', '10 minutes'],
  'condition-dying': ['recovery check', 'dying 4', 'wounded'],
  'condition-frightened': ['status penalty', 'end of each of your turns', 'decreases by 1'],
  'condition-off-guard': ['-2 circumstance penalty to ac'],
  'condition-prone': ['off-guard', '-2 circumstance penalty', 'crawl', 'stand'],
};

export function auditRulesDataset(
  rulesList: { id?: string; name?: string; summary?: string; description?: string }[]
): string[] {
  const warnings: string[] = [];
  const leftoverSyntaxRe = /@(?:UUID|Check|Damage|Template)|<[^>]+>|\{[^}]+\}/;

  for (const rule of rulesList) {
    const desc = rule.description || '';
    const label = rule.name || rule.id || 'Unnamed entry';
    if (!desc.trim()) {
      warnings.push(`${label}: empty description.`);
      continue;
    }

    if (leftoverSyntaxRe.test(desc) || leftoverSyntaxRe.test(rule.summary || '')) {
      warnings.push(`${label}: contains unparsed Foundry markup or HTML tags.`);
    }

    if (rule.id && REQUIRED_RULE_CLAUSES[rule.id]) {
      const lowerDesc = desc.toLowerCase();
      const missing = REQUIRED_RULE_CLAUSES[rule.id].filter((clause) => !lowerDesc.includes(clause));
      if (missing.length > 0) {
        warnings.push(`${label}: missing expected clause(s): ${missing.join(', ')}.`);
      }
    }
  }

  return warnings;
}

export interface SearchDocument {
  uid: string;
  pinType: PinType;
  kind: string;
  name: string;
  subtitle: string;
  traitsText: string;
  metaText: string;
  data: Creature | Hazard | Spell | Feat | Equipment | TableEntry | RuleEntry;
}

export interface SearchIndexBundle {
  miniSearch: MiniSearch<SearchDocument>;
  docs: SearchDocument[];
  docMap: Map<string, SearchDocument>;
}

export function buildSearchIndex(params: {
  creatures: Creature[];
  hazards: Hazard[];
  spells: Spell[];
  feats: Feat[];
  equipment: Equipment[];
  tables: TableEntry[];
  rules: RuleEntry[];
}): SearchIndexBundle {
  const { creatures, hazards, spells, feats, equipment, tables, rules } = params;

  const docs: SearchDocument[] = [
    ...creatures.map((c) => ({
      uid: `creature:${c.id}`,
      pinType: 'creature' as const,
      kind: 'creature',
      name: c.name,
      subtitle: `Creature ${c.level} · ${(c.traits || []).join(', ')}`,
      traitsText: (c.traits || []).join(' '),
      metaText: `creature level ${c.level} ${c.source}`,
      data: c,
    })),
    ...hazards.map((h) => ({
      uid: `hazard:${h.id}`,
      pinType: 'hazard' as const,
      kind: 'hazard',
      name: h.name,
      subtitle: `Hazard ${h.level} (${h.complexity}) · ${(h.traits || []).join(', ')}`,
      traitsText: (h.traits || []).join(' '),
      metaText: `hazard trap ${h.complexity} level ${h.level} ${h.source}`,
      data: h,
    })),
    ...spells.map((s) => ({
      uid: `spell:${s.id}`,
      pinType: 'spell' as const,
      kind: s.rank === 0 ? 'cantrip' : `spell ${s.rank}`,
      name: s.name,
      subtitle: `${(s.traditions || []).join(', ')} · ${s.summary}`,
      traitsText: `${(s.traditions || []).join(' ')} ${(s.traits || []).join(' ')}`,
      metaText: `spell cantrip rank ${s.rank} ${s.summary} ${s.source}`,
      data: s,
    })),
    ...feats.map((f) => ({
      uid: `feat:${f.id}`,
      pinType: 'feat' as const,
      kind: `feat ${f.level}`,
      name: f.name,
      subtitle: `${f.featType} feat · ${f.summary}`,
      traitsText: (f.traits || []).join(' '),
      metaText: `feat ${f.featType} level ${f.level} ${f.summary} ${f.source}`,
      data: f,
    })),
    ...equipment.map((eq) => ({
      uid: `equipment:${eq.id}`,
      pinType: 'equipment' as const,
      kind: eq.itemType === 'consumable' ? 'consumable' : `item ${eq.level}`,
      name: eq.name,
      subtitle: `${eq.price || ''} · Bulk ${eq.bulk ?? '—'} · ${eq.summary}`,
      traitsText: (eq.traits || []).join(' '),
      metaText: `equipment item ${eq.itemType || ''} level ${eq.level} ${eq.summary} ${eq.source}`,
      data: eq,
    })),
    ...tables.map((t) => ({
      uid: `table:${t.id}`,
      pinType: 'table' as const,
      kind: 'table',
      name: t.name,
      subtitle: t.summary,
      traitsText: (t.tags || []).join(' '),
      metaText: `table gm-screen ${t.summary} ${t.source}`,
      data: t,
    })),
    ...rules.map((r) => ({
      uid: `rule:${r.id}`,
      pinType: 'rule' as const,
      kind: r.category,
      name: r.name,
      subtitle: r.summary,
      traitsText: (r.traits || []).join(' '),
      metaText: `${r.category} ${r.summary} ${r.source}`,
      data: r,
    })),
  ];

  const miniSearch = new MiniSearch<SearchDocument>({
    idField: 'uid',
    fields: ['name', 'traitsText', 'metaText', 'subtitle'],
    storeFields: ['uid'],
    searchOptions: {
      boost: { name: 4, traitsText: 2, metaText: 1.5, subtitle: 1 },
      prefix: true,
      fuzzy: 0.2,
    },
  });

  miniSearch.addAll(docs);

  const docMap = new Map(docs.map((d) => [d.uid, d]));
  return { miniSearch, docs, docMap };
}
