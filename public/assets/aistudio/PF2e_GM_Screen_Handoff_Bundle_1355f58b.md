# PF2e Digital GM Screen — Project Handoff Bundle

This file combines the **Active References Expansion Plan** and the **Normalized JSON Schemas** for migrating or continuing the Pathfinder 2e Digital GM Screen in Google AI Studio or a local Vite + TypeScript + IndexedDB build.

**Quick Context for AI Studio / New Chat:**
- **Prototype File:** `pf2e-gm-screen.jsx` (single-file React + Tailwind app)
- **Design System:** *Modern Rulebook* editorial aesthetic (`Barlow Condensed` bold uppercase headers, `Source Sans 3` with `tabular-nums`, Warm Alabaster `#F6F4EE` canvas, Crisp Paper `#FFFFFF` cards, Charcoal `#1C1B19` ink, Oxblood `#8C2318` and Forest `#2B5B4C` semantic accents).
- **Core Features Implemented:** `Ctrl+K` prefix search (`c:`, `h:`, `s:`, `f:`, `e:`, `t:`, `r:`), pinned statblocks/spells/feats/equipment/hazards/tables, stacked inline `[[...]]` hover popups (verbatim by default for conditions & traits), initiative tracker with HP math & condition timers, Encounters drawer (`encounters.json` import/export), and JSON dataset import with automated markup/golden-rule auditing.

---

# Part 1: Normalized JSON Schemas

Use these schemas as the strict output contract for any PDF-to-JSON conversion script or LLM prompt. Every JSON file imported into the GM Screen is an **array** of objects matching one of the interfaces below.

**Shared Formatting Conventions:**
- **Inline tooltip links:** Wrap references to conditions, actions, traits, spells, feats, or equipment in `[[Term]]` or `[[Target Term|Display Text]]` (e.g., `[[Off-Guard]]`, `[[Frightened 1]]`, `[[Step|Steps]]`, `[[Fireball]]`, `[[Heal]]`).
- **Traits:** Lowercase strings (e.g., `"agile"`, `"consumable"`, `"humanoid"`, `"manipulate"`).
- **IDs:** Unique kebab-case slugs (e.g., `"goblin-warrior"`, `"item-healing-potion-minor"`, `"condition-wounded"`, `"enc-goblin-ambush"`).
- **No raw HTML or Foundry markup:** Do not include `<p>`, `@UUID[...]`, `@Check[...]`, or `@Damage[...]`. Use `\n\n` for paragraph breaks.

## 1. `creatures.json` (`Creature[]`)

```typescript
export interface Creature {
  id: string; // e.g., "goblin-warrior"
  name: string;
  level: number; // e.g., -1, 0, 1, 3
  size: "tiny" | "sm" | "med" | "lg" | "huge" | "grg";
  traits: string[]; // lowercase, e.g., ["goblin", "humanoid"]
  rarity: "common" | "uncommon" | "rare" | "unique";
  source: string; // e.g., "Monster Core"
  perception: {
    mod: number;
    senses: string[]; // e.g., ["darkvision"]
  };
  languages: string[];
  skills: Record<string, number>; // lowercase keys, e.g., { "acrobatics": 5, "stealth": 5 }
  attributes: {
    str: number;
    dex: number;
    con: number;
    int: number;
    wis: number;
    cha: number;
  };
  defenses: {
    ac: number;
    acDetails?: string;
    hp: number;
    hpDetails?: string; // e.g., "void healing"
    fort: number;
    ref: number;
    will: number;
    immunities: string[];
    resistances: { type: string; value: number; exceptions?: string[] }[];
    weaknesses: { type: string; value: number }[];
  };
  speeds: {
    land: number;
    other: { type: string; value: number }[]; // e.g., [{ type: "fly", value: 40 }]
  };
  strikes: {
    name: string;
    type: "melee" | "ranged";
    bonus: number;
    traits: string[]; // e.g., ["agile", "backstabber", "finesse"]
    damage: string; // e.g., "1d6 slashing"
  }[];
  abilities: {
    name: string;
    actionType: "action" | "reaction" | "free" | "passive";
    actions?: 1 | 2 | 3;
    traits: string[];
    description: string; // Supports [[...]] tooltip tokens
  }[];
  spellcasting?: {
    name: string; // e.g., "Arcane Spontaneous Spells"
    tradition: string; // e.g., "arcane"
    dc: number;
    attack?: number;
    spells: {
      label: string; // e.g., "1st (3 slots)", "Cantrips (1st)"
      list: string[]; // Spell names matched against spells.json, e.g., ["Breathe Fire", "Fear"]
    }[];
  }[];
}
```

## 2. `hazards.json` (`Hazard[]`)

```typescript
export interface Hazard {
  id: string; // e.g., "spinning-blade-pillar"
  name: string;
  level: number;
  complexity: "simple" | "complex";
  traits: string[]; // e.g., ["mechanical", "trap"]
  rarity: "common" | "uncommon" | "rare" | "unique";
  source: string; // e.g., "GM Core"
  stealth: {
    dc?: number; // Used for Simple hazards (or spot DC on Complex)
    mod?: number; // Used for Complex hazards rolling Initiative
    minProficiency?: string; // e.g., "trained"
    details?: string; // e.g., "(DC 22 to spot before triggering)"
  };
  description: string;
  disable: string[]; // e.g., ["Thievery DC 18 (trained) on the floor tile"]
  defenses?: {
    ac?: number;
    hardness?: number;
    hp?: number;
    bt?: number; // Broken Threshold
    fort?: number;
    ref?: number;
    immunities?: string[]; // e.g., ["critical hits", "object immunities", "precision damage"]
  };
  strikes: {
    name: string;
    type: "melee" | "ranged";
    bonus: number;
    traits: string[];
    damage: string;
  }[];
  abilities: {
    name: string;
    actionType: "action" | "reaction" | "free" | "passive";
    actions?: 1 | 2 | 3;
    traits: string[];
    description: string; // Supports [[...]] tooltip tokens
  }[];
  routine?: string; // Complex hazards only; supports [[...]] tokens
  reset?: string;
}
```

## 3. `spells.json` (`Spell[]`)

```typescript
export interface Spell {
  id: string; // e.g., "spell-fireball"
  name: string;
  category: "spell";
  rank: number; // 0 for Cantrips, 1–10 for ranked spells
  isFocus?: boolean;
  traditions: ("arcane" | "divine" | "occult" | "primal")[];
  cast: 1 | 2 | 3 | "reaction" | "free" | string; // e.g., 2 or "1 to 3 actions"
  traits: string[]; // e.g., ["concentrate", "fire", "manipulate"]
  range?: string;
  area?: string;
  targets?: string;
  defense?: string; // e.g., "basic Reflex", "Will", "AC"
  duration?: string;
  summary: string; // 1-sentence tactical summary for search results
  description: string; // Full verbatim text; supports [[...]] and \n\n
  heightened?: {
    interval: string; // e.g., "+1", "3rd", "5th"
    text: string;
  }[];
  source: string; // e.g., "Player Core"
}
```

## 4. `feats.json` (`Feat[]`)

```typescript
export interface Feat {
  id: string; // e.g., "feat-reactive-strike"
  name: string;
  category: "feat";
  level: number;
  featType: "class" | "ancestry" | "skill" | "general" | "archetype";
  actions: 1 | 2 | 3 | "reaction" | "free" | "passive";
  traits: string[]; // e.g., ["general", "skill"]
  prerequisites?: string;
  frequency?: string;
  requirements?: string;
  trigger?: string;
  summary: string; // 1-sentence tactical summary for search results
  description: string; // Full verbatim text; supports [[...]] and \n\n
  source: string; // e.g., "Player Core"
}
```

## 5. `equipment.json` (`Equipment[]`)

```typescript
export interface Equipment {
  id: string; // e.g., "item-healing-potion-minor"
  name: string;
  category: "equipment";
  itemType: "weapon" | "armor" | "shield" | "gear" | "consumable" | "worn" | "held";
  level: number; // e.g., 0, 1, 3
  price: string; // e.g., "4 gp", "1 sp"
  bulk: string; // e.g., "L", "1", "—"
  usage?: string; // e.g., "held in 1 hand", "worn"
  activate?: {
    actions: 1 | 2 | 3 | "reaction" | "free" | string; // e.g., 1 or "Cast a Spell"
    traits: string[]; // e.g., ["manipulate"]
  };
  traits: string[]; // e.g., ["consumable", "healing", "potion", "vitality"]
  rarity: "common" | "uncommon" | "rare" | "unique";
  stats?: {
    damage?: string; // e.g., "1d6 S"
    category?: string; // e.g., "Martial Melee"
    acBonus?: number; // e.g., 2
    hardness?: number; // e.g., 5
    hp?: number; // e.g., 20
    bt?: number; // e.g., 10
  };
  summary: string; // 1-sentence tactical summary for search results
  description: string; // Full verbatim text; supports [[...]] and \n\n
  source: string; // e.g., "GM Core", "Player Core"
}
```

## 6. `rules.json` (`RuleEntry[]`)

```typescript
export interface RuleEntry {
  id: string; // e.g., "condition-wounded", "action-demoralize", "trait-agile"
  name: string;
  category: "condition" | "action" | "trait" | "rule";
  actions?: 1 | 2 | 3 | "reaction" | "free" | "passive";
  traits: string[];
  summary: string; // Short 1-2 sentence summary (conditions/traits still show full verbatim in tooltips)
  description: string; // Full verbatim text; supports [[...]] and \n\n
  source: string; // e.g., "Player Core"
}
```

## 7. `tables.json` (`TableEntry[]`)

```typescript
export interface TableEntry {
  id: string; // e.g., "table-dc-by-level"
  name: string;
  category: "table";
  tags: string[]; // Search keywords, e.g., ["dc", "level", "gm-screen"]
  summary: string;
  sections: {
    title?: string;
    headers: string[];
    rows: string[][]; // Cells support [[...]] inline tooltip links
    footnotes?: string[]; // Supports [[...]] inline tooltip links
  }[];
  source: string; // e.g., "GM Core"
}
```

## 8. `encounters.json` (`Encounter[]`)

```typescript
export interface Encounter {
  id: string; // e.g., "enc-goblin-ambush"
  name: string; // e.g., "A1. Roadside Goblin Ambush"
  partyLevel: number; // Used to calculate PF2e XP budget & threat badge
  notes: string; // Terrain, cover, ambush triggers, tactics
  creatures: {
    id: string; // Must match Creature.id in creatures.json
    count: number;
  }[];
  hazards: {
    id: string; // Must match Hazard.id in hazards.json
    count: number;
  }[];
}
```

---

# Part 2: Architecture & Data Pipeline Plan

## 1. Local Build & Hosting (Work Laptop Friendly)
- Build once locally with **Vite + React + TypeScript + Tailwind CSS**, **Dexie.js (IndexedDB)**, and **MiniSearch**.
- Populate datasets via `scripts/build-data.mjs` reading from a local clone of `foundryvtt/pf2e/packs/` (`pathfinder-monster-core`, `conditionitems`, `actions`, `spells`, `feats`, `hazards`, `equipment`) and merging `./data/custom/` PDF-extracted JSON files.
- Deploy statically to **GitHub Pages** or **Cloudflare Pages** so your work laptop only needs a web browser (zero software installs). Keep personal campaign `encounters.json` and PDF NPCs local to load via **Import JSON**.

## 2. Active Reference Desk Roadmap
1. **Phase 1 — Structured GM Tables & Quick-Menu:** Implemented (`TableCard` + 1-click **GM Tables** dropdown).
2. **Phase 2 — Hazards & Traps:** Implemented (`HazardCard` + Complex Hazards rolled into initiative).
3. **Phase 3 — Spells, Feats & Equipment:** Implemented (`SpellCard`, `FeatCard`, `EquipmentCard`, creature spellcasting blocks, `s:`/`f:`/`e:` search prefixes).
4. **Phase 4 — Local Build Migration:** Port `pf2e-gm-screen.jsx` into a local Vite + TypeScript + Dexie.js + MiniSearch project and run `build-data.mjs` against the full `foundryvtt/pf2e` repository.