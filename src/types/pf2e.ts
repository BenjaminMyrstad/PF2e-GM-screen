export type Rarity = 'common' | 'uncommon' | 'rare' | 'unique';

export type ActionCost = 1 | 2 | 3 | 'reaction' | 'free' | 'passive';

export interface Strike {
  name: string;
  type: 'melee' | 'ranged';
  bonus: number;
  traits: string[];
  damage: string;
}

export interface Ability {
  name: string;
  actionType: 'action' | 'reaction' | 'free' | 'passive';
  actions?: 1 | 2 | 3;
  traits: string[];
  description: string;
}

export interface SpellcastingEntry {
  name: string;
  tradition: string;
  dc: number;
  attack?: number;
  spells: {
    label: string;
    list: string[];
  }[];
}

export interface Creature {
  id: string;
  name: string;
  level: number;
  size: 'tiny' | 'sm' | 'med' | 'lg' | 'huge' | 'grg';
  traits: string[];
  rarity: Rarity;
  source: string;
  perception: {
    mod: number;
    senses: string[];
  };
  languages: string[];
  skills: Record<string, number>;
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
    hpDetails?: string;
    fort: number;
    ref: number;
    will: number;
    immunities: string[];
    resistances: { type: string; value: number; exceptions?: string[] }[];
    weaknesses: { type: string; value: number }[];
  };
  speeds: {
    land: number;
    other: { type: string; value: number }[];
  };
  strikes: Strike[];
  abilities: Ability[];
  spellcasting?: SpellcastingEntry[];
}

export interface Hazard {
  id: string;
  name: string;
  level: number;
  complexity: 'simple' | 'complex';
  traits: string[];
  rarity: Rarity;
  source: string;
  stealth: {
    dc?: number;
    mod?: number;
    minProficiency?: string;
    details?: string;
  };
  description: string;
  disable: string[];
  defenses?: {
    ac?: number;
    hardness?: number;
    hp?: number;
    bt?: number;
    fort?: number;
    ref?: number;
    immunities?: string[];
  };
  strikes: Strike[];
  abilities: Ability[];
  routine?: string;
  reset?: string;
}

export interface Spell {
  id: string;
  name: string;
  category: 'spell';
  rank: number;
  isFocus?: boolean;
  traditions: ('arcane' | 'divine' | 'occult' | 'primal')[];
  cast: 1 | 2 | 3 | 'reaction' | 'free' | string;
  traits: string[];
  range?: string;
  area?: string;
  targets?: string;
  defense?: string;
  duration?: string;
  summary: string;
  description: string;
  heightened?: {
    interval: string;
    text: string;
  }[];
  source: string;
}

export interface Feat {
  id: string;
  name: string;
  category: 'feat';
  level: number;
  featType: 'class' | 'ancestry' | 'skill' | 'general' | 'archetype';
  actions: ActionCost;
  traits: string[];
  prerequisites?: string;
  frequency?: string;
  requirements?: string;
  trigger?: string;
  summary: string;
  description: string;
  source: string;
}

export interface Equipment {
  id: string;
  name: string;
  category: 'equipment';
  itemType: 'weapon' | 'armor' | 'shield' | 'gear' | 'consumable' | 'worn' | 'held';
  level: number;
  price: string;
  bulk: string;
  usage?: string;
  activate?: {
    actions: 1 | 2 | 3 | 'reaction' | 'free' | string;
    traits: string[];
  };
  traits: string[];
  rarity: Rarity;
  stats?: {
    damage?: string;
    category?: string;
    acBonus?: number;
    hardness?: number;
    hp?: number;
    bt?: number;
  };
  summary: string;
  description: string;
  source: string;
}

export interface RuleEntry {
  id: string;
  name: string;
  category: 'condition' | 'action' | 'trait' | 'rule';
  actions?: ActionCost;
  traits: string[];
  summary: string;
  description: string;
  source: string;
}

export interface TableEntry {
  id: string;
  name: string;
  category: 'table';
  tags: string[];
  summary: string;
  sections: {
    title?: string;
    headers: string[];
    rows: string[][];
    footnotes?: string[];
  }[];
  source: string;
}

export interface Encounter {
  id: string;
  name: string;
  partyLevel: number;
  partySize?: number;
  notes: string;
  creatures: {
    id: string;
    count: number;
  }[];
  hazards: {
    id: string;
    count: number;
  }[];
}

export type TooltipTarget = RuleEntry | Spell | Feat | Equipment;

export interface CombatantCondition {
  id: string;
  name: string;
  value: number | null;
  rounds: number | null;
}

export interface Combatant {
  instanceId: string;
  creatureId?: string;
  hazardId?: string;
  name: string;
  isPC: boolean;
  isHazard?: boolean;
  initiative: number;
  hp: number;
  maxHp: number;
  tempHp: number;
  ac: number;
  hardness?: number;
  conditions: CombatantCondition[];
}

export type PinType =
  | 'creature'
  | 'hazard'
  | 'spell'
  | 'feat'
  | 'equipment'
  | 'table'
  | 'rule';

export interface PinnedItem {
  pinId: string;
  type: PinType;
  id: string;
}

export interface TooltipStackItem {
  rule: TooltipTarget;
  rect: DOMRect;
}

export type DatasetType =
  | 'creatures'
  | 'hazards'
  | 'spells'
  | 'feats'
  | 'equipment'
  | 'tables'
  | 'rules'
  | 'encounters';

export interface SessionState {
  key: 'active';
  combatants: Combatant[];
  round: number;
  activeTurnId: string | null;
  activeEncounterId: string | null;
  pinned: PinnedItem[];
}
