import Dexie, { type Table } from 'dexie';
import {
  INITIAL_COMBATANTS,
  INITIAL_CREATURES,
  INITIAL_ENCOUNTERS,
  INITIAL_EQUIPMENT,
  INITIAL_FEATS,
  INITIAL_HAZARDS,
  INITIAL_PINNED,
  INITIAL_RULES,
  INITIAL_SPELLS,
  INITIAL_TABLES,
} from '../data/starterData';
import type {
  Creature,
  DatasetType,
  Encounter,
  Equipment,
  Feat,
  Hazard,
  RuleEntry,
  SessionState,
  Spell,
  TableEntry,
} from '../types/pf2e';

class PF2eGMScreenDB extends Dexie {
  creatures!: Table<Creature, string>;
  hazards!: Table<Hazard, string>;
  spells!: Table<Spell, string>;
  feats!: Table<Feat, string>;
  equipment!: Table<Equipment, string>;
  gmTables!: Table<TableEntry, string>;
  rules!: Table<RuleEntry, string>;
  encounters!: Table<Encounter, string>;
  session!: Table<SessionState, string>;

  constructor() {
    super('PF2eGMScreenDB');
    this.version(1).stores({
      creatures: 'id, name, level',
      hazards: 'id, name, level, complexity',
      spells: 'id, name, rank',
      feats: 'id, name, level, featType',
      equipment: 'id, name, level, itemType',
      gmTables: 'id, name',
      rules: 'id, name, category',
      encounters: 'id, name, partyLevel',
      session: 'key',
    });
  }
}

export const gmDb = new PF2eGMScreenDB();

export interface HydratedWorkspace {
  creatures: Creature[];
  hazards: Hazard[];
  spells: Spell[];
  feats: Feat[];
  equipment: Equipment[];
  tables: TableEntry[];
  rules: RuleEntry[];
  encounters: Encounter[];
  session: SessionState;
  loadedStaticPacks: string[];
}

const DEFAULT_SESSION: SessionState = {
  key: 'active',
  combatants: INITIAL_COMBATANTS,
  round: 1,
  activeTurnId: INITIAL_COMBATANTS[0]?.instanceId ?? null,
  activeEncounterId: null,
  pinned: INITIAL_PINNED,
};

const DATASET_FILES: DatasetType[] = [
  'creatures',
  'hazards',
  'spells',
  'feats',
  'equipment',
  'tables',
  'rules',
  'encounters',
];

const STATIC_PACK_HASH_KEY = 'pf2e-static-packs-hash';

interface StaticPackManifest {
  hash?: string;
  counts?: Partial<Record<DatasetType, number>>;
}

async function tryFetchManifest(): Promise<StaticPackManifest | null> {
  try {
    const baseUrl = import.meta.env.BASE_URL || './';
    const res = await fetch(`${baseUrl}data/manifest.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const parsed: unknown = await res.json();
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as StaticPackManifest;
  } catch {
    return null;
  }
}

async function tryFetchStaticPack<T extends { id: string }>(
  dataset: DatasetType
): Promise<T[] | null> {
  try {
    // Resolves cleanly under GitHub Pages subpaths (/repo/), root (/), and relative LAN builds (./)
    const baseUrl = import.meta.env.BASE_URL || './';
    const res = await fetch(`${baseUrl}data/${dataset}.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const parsed: unknown = await res.json();
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item): item is T => Boolean(item && typeof item === 'object' && 'id' in item)
    );
  } catch {
    return null;
  }
}

export async function initializeDatabase(): Promise<HydratedWorkspace> {
  const existingCounts = await Promise.all([
    gmDb.creatures.count(),
    gmDb.rules.count(),
    gmDb.session.count(),
  ]);

  const isFirstBoot = existingCounts[0] === 0 && existingCounts[1] === 0;

  if (isFirstBoot) {
    await gmDb.transaction(
      'rw',
      [
        gmDb.creatures,
        gmDb.hazards,
        gmDb.spells,
        gmDb.feats,
        gmDb.equipment,
        gmDb.gmTables,
        gmDb.rules,
        gmDb.encounters,
        gmDb.session,
      ],
      async () => {
        await gmDb.creatures.bulkPut(INITIAL_CREATURES);
        await gmDb.hazards.bulkPut(INITIAL_HAZARDS);
        await gmDb.spells.bulkPut(INITIAL_SPELLS);
        await gmDb.feats.bulkPut(INITIAL_FEATS);
        await gmDb.equipment.bulkPut(INITIAL_EQUIPMENT);
        await gmDb.gmTables.bulkPut(INITIAL_TABLES);
        await gmDb.rules.bulkPut(INITIAL_RULES);
        await gmDb.encounters.bulkPut(INITIAL_ENCOUNTERS);
        await gmDb.session.put(DEFAULT_SESSION);
      }
    );
  } else {
    if (existingCounts[2] === 0) {
      await gmDb.session.put(DEFAULT_SESSION);
    }
    // Add any newly introduced starter GM tables if not already present
    const existingTableIds = new Set((await gmDb.gmTables.toArray()).map((t) => t.id));
    const missingTables = INITIAL_TABLES.filter((t) => !existingTableIds.has(t.id));
    if (missingTables.length > 0) {
      await gmDb.gmTables.bulkPut(missingTables);
    }
  }

  // Merge any prebuilt static JSON datasets placed in public/data/ (e.g. from npm run sync:foundry)
  const loadedStaticPacks: string[] = [];
  const manifest = await tryFetchManifest();
  const storedHash =
    typeof window !== 'undefined' ? window.localStorage.getItem(STATIC_PACK_HASH_KEY) : null;
  const shouldSyncStaticPacks =
    !manifest?.hash || isFirstBoot || storedHash !== manifest.hash;

  if (shouldSyncStaticPacks) {
    const datasetsToFetch = manifest?.counts
      ? DATASET_FILES.filter((dataset) => (manifest.counts?.[dataset] ?? 0) > 0)
      : DATASET_FILES;

    await Promise.all(
      datasetsToFetch.map(async (dataset) => {
        const records = await tryFetchStaticPack<{ id: string }>(dataset);
        if (records && records.length > 0) {
          await mergeDatasetInDb(dataset, records);
          loadedStaticPacks.push(dataset);
        }
      })
    );

    if (manifest?.hash && typeof window !== 'undefined') {
      window.localStorage.setItem(STATIC_PACK_HASH_KEY, manifest.hash);
    }
  }

  const [
    creatures,
    hazards,
    spells,
    feats,
    equipment,
    tables,
    rules,
    encounters,
    sessionRecord,
  ] = await Promise.all([
    gmDb.creatures.toArray(),
    gmDb.hazards.toArray(),
    gmDb.spells.toArray(),
    gmDb.feats.toArray(),
    gmDb.equipment.toArray(),
    gmDb.gmTables.toArray(),
    gmDb.rules.toArray(),
    gmDb.encounters.toArray(),
    gmDb.session.get('active'),
  ]);

  return {
    creatures,
    hazards,
    spells,
    feats,
    equipment,
    tables,
    rules,
    encounters,
    session: sessionRecord ?? DEFAULT_SESSION,
    loadedStaticPacks,
  };
}

export async function mergeDatasetInDb(
  dataset: DatasetType,
  records: { id: string }[]
): Promise<void> {
  const valid = records.filter((r) => typeof r?.id === 'string' && r.id.trim().length > 0);
  if (valid.length === 0) return;

  switch (dataset) {
    case 'creatures':
      await gmDb.creatures.bulkPut(valid as Creature[]);
      break;
    case 'hazards':
      await gmDb.hazards.bulkPut(valid as Hazard[]);
      break;
    case 'spells':
      await gmDb.spells.bulkPut(valid as Spell[]);
      break;
    case 'feats':
      await gmDb.feats.bulkPut(valid as Feat[]);
      break;
    case 'equipment':
      await gmDb.equipment.bulkPut(valid as Equipment[]);
      break;
    case 'tables':
      await gmDb.gmTables.bulkPut(valid as TableEntry[]);
      break;
    case 'rules':
      await gmDb.rules.bulkPut(valid as RuleEntry[]);
      break;
    case 'encounters':
      await gmDb.encounters.bulkPut(valid as Encounter[]);
      break;
  }
}

export async function saveEncounterInDb(encounter: Encounter): Promise<void> {
  await gmDb.encounters.put(encounter);
}

export async function deleteEncounterInDb(encounterId: string): Promise<void> {
  await gmDb.encounters.delete(encounterId);
}

export async function saveSessionState(state: Omit<SessionState, 'key'>): Promise<void> {
  await gmDb.session.put({ key: 'active', ...state });
}

export async function resetDatabaseToStarter(): Promise<HydratedWorkspace> {
  await gmDb.transaction(
    'rw',
      [
        gmDb.creatures,
        gmDb.hazards,
        gmDb.spells,
        gmDb.feats,
        gmDb.equipment,
        gmDb.gmTables,
        gmDb.rules,
        gmDb.encounters,
        gmDb.session,
      ],
      async () => {
        await Promise.all([
          gmDb.creatures.clear(),
          gmDb.hazards.clear(),
          gmDb.spells.clear(),
          gmDb.feats.clear(),
          gmDb.equipment.clear(),
          gmDb.gmTables.clear(),
          gmDb.rules.clear(),
          gmDb.encounters.clear(),
          gmDb.session.clear(),
        ]);
        await gmDb.creatures.bulkPut(INITIAL_CREATURES);
        await gmDb.hazards.bulkPut(INITIAL_HAZARDS);
        await gmDb.spells.bulkPut(INITIAL_SPELLS);
        await gmDb.feats.bulkPut(INITIAL_FEATS);
        await gmDb.equipment.bulkPut(INITIAL_EQUIPMENT);
        await gmDb.gmTables.bulkPut(INITIAL_TABLES);
        await gmDb.rules.bulkPut(INITIAL_RULES);
        await gmDb.encounters.bulkPut(INITIAL_ENCOUNTERS);
        await gmDb.session.put(DEFAULT_SESSION);
      }
  );

  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STATIC_PACK_HASH_KEY);
  }

  return {
    creatures: INITIAL_CREATURES,
    hazards: INITIAL_HAZARDS,
    spells: INITIAL_SPELLS,
    feats: INITIAL_FEATS,
    equipment: INITIAL_EQUIPMENT,
    tables: INITIAL_TABLES,
    rules: INITIAL_RULES,
    encounters: INITIAL_ENCOUNTERS,
    session: DEFAULT_SESSION,
    loadedStaticPacks: [],
  };
}
