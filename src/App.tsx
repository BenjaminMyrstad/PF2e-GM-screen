import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { CombatantRow } from './components/CombatantRow';
import { EncountersDrawer } from './components/EncountersDrawer';
import { ImportModal } from './components/ImportModal';
import {
  CreatureCard,
  EquipmentCard,
  FeatCard,
  HazardCard,
  RuleCard,
  SpellCard,
  TableCard,
} from './components/ReferenceCards';
import { TooltipStackPortal } from './components/RichText';
import { SearchModal } from './components/SearchModal';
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
} from './data/starterData';
import {
  deleteEncounterInDb,
  initializeDatabase,
  mergeDatasetInDb,
  resetDatabaseToStarter,
  saveEncounterInDb,
  saveSessionState,
} from './db/gmDatabase';
import type {
  Combatant,
  Creature,
  DatasetType,
  Encounter,
  Equipment,
  Feat,
  Hazard,
  PinType,
  PinnedItem,
  RuleEntry,
  Spell,
  TableEntry,
  TooltipStackItem,
  TooltipTarget,
} from './types/pf2e';
import { buildSearchIndex, rollD20 } from './utils/pf2eHelpers';

export default function App() {
  const [creatures, setCreatures] = useState<Creature[]>(INITIAL_CREATURES);
  const [hazards, setHazards] = useState<Hazard[]>(INITIAL_HAZARDS);
  const [spells, setSpells] = useState<Spell[]>(INITIAL_SPELLS);
  const [feats, setFeats] = useState<Feat[]>(INITIAL_FEATS);
  const [equipment, setEquipment] = useState<Equipment[]>(INITIAL_EQUIPMENT);
  const [tables, setTables] = useState<TableEntry[]>(INITIAL_TABLES);
  const [rules, setRules] = useState<RuleEntry[]>(INITIAL_RULES);
  const [encounters, setEncounters] = useState<Encounter[]>(INITIAL_ENCOUNTERS);

  // Initiative & desk state (hydrated from IndexedDB)
  const [combatants, setCombatants] = useState<Combatant[]>(INITIAL_COMBATANTS);
  const [round, setRound] = useState<number>(1);
  const [activeTurnId, setActiveTurnId] = useState<string | null>(
    INITIAL_COMBATANTS[0]?.instanceId ?? null
  );
  const [activeEncounterId, setActiveEncounterId] = useState<string | null>(null);
  const [pinned, setPinned] = useState<PinnedItem[]>(INITIAL_PINNED);

  const [dbReady, setDbReady] = useState(false);
  const [addingPC, setAddingPC] = useState(false);
  const [pcForm, setPcForm] = useState({ name: '', init: '', hp: '', ac: '' });

  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [tablesMenuOpen, setTablesMenuOpen] = useState(false);
  const tablesMenuRef = useRef<HTMLDivElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [encountersOpen, setEncountersOpen] = useState(false);
  const [tooltipStack, setTooltipStack] = useState<TooltipStackItem[]>([]);
  const tooltipCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }, []);

  // Hydrate all datasets + active combat state from Dexie IndexedDB & optional ./data/*.json packs
  useEffect(() => {
    let active = true;
    initializeDatabase()
      .then((hydrated) => {
        if (!active) return;
        setCreatures(hydrated.creatures);
        setHazards(hydrated.hazards);
        setSpells(hydrated.spells);
        setFeats(hydrated.feats);
        setEquipment(hydrated.equipment);
        setTables(hydrated.tables);
        setRules(hydrated.rules);
        setEncounters(hydrated.encounters);
        setCombatants(hydrated.session.combatants);
        setRound(hydrated.session.round);
        setActiveTurnId(hydrated.session.activeTurnId);
        setActiveEncounterId(hydrated.session.activeEncounterId);
        setPinned(hydrated.session.pinned);
        setDbReady(true);

        if (hydrated.loadedStaticPacks.length > 0) {
          showToast(`Synced ${hydrated.loadedStaticPacks.length} local pack(s) from ./data/`);
        }
      })
      .catch(() => {
        if (active) setDbReady(true);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  // Persist active combat & pinned desk state to IndexedDB automatically
  useEffect(() => {
    if (!dbReady) return;
    const timer = setTimeout(() => {
      saveSessionState({
        combatants,
        round,
        activeTurnId,
        activeEncounterId,
        pinned,
      }).catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [dbReady, combatants, round, activeTurnId, activeEncounterId, pinned]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (tablesMenuRef.current && !tablesMenuRef.current.contains(e.target as Node)) {
        setTablesMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Fast O(1) lookup maps
  const creaturesMap = useMemo(() => new Map(creatures.map((c) => [c.id, c])), [creatures]);
  const hazardsMap = useMemo(() => new Map(hazards.map((h) => [h.id, h])), [hazards]);
  const spellsMap = useMemo(() => new Map(spells.map((s) => [s.id, s])), [spells]);
  const featsMap = useMemo(() => new Map(feats.map((f) => [f.id, f])), [feats]);
  const equipmentMap = useMemo(() => new Map(equipment.map((eq) => [eq.id, eq])), [equipment]);
  const tablesMap = useMemo(() => new Map(tables.map((t) => [t.id, t])), [tables]);
  const rulesByIdMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules]);

  const activeEncounter = useMemo(
    () => (activeEncounterId ? encounters.find((e) => e.id === activeEncounterId) ?? null : null),
    [activeEncounterId, encounters]
  );

  // Unified tooltip lookup map covering rules, conditions, traits, spells, feats, and equipment
  const rulesMap = useMemo(() => {
    const map = new Map<string, TooltipTarget>();
    for (const r of rules) {
      map.set(r.name.toLowerCase(), r);
      map.set(r.id.toLowerCase(), r);
    }
    for (const s of spells) {
      map.set(s.name.toLowerCase(), s);
      map.set(s.id.toLowerCase(), s);
    }
    for (const f of feats) {
      map.set(f.name.toLowerCase(), f);
      map.set(f.id.toLowerCase(), f);
    }
    for (const eq of equipment) {
      map.set(eq.name.toLowerCase(), eq);
      map.set(eq.id.toLowerCase(), eq);
    }
    return map;
  }, [rules, spells, feats, equipment]);

  // MiniSearch full-text + fuzzy index across all 7 entity types
  const searchIndex = useMemo(
    () =>
      buildSearchIndex({
        creatures,
        hazards,
        spells,
        feats,
        equipment,
        tables,
        rules,
      }),
    [creatures, hazards, spells, feats, equipment, tables, rules]
  );

  // Global Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sortedCombatants = useMemo(
    () => [...combatants].sort((a, b) => b.initiative - a.initiative),
    [combatants]
  );

  const pinItem = useCallback((type: PinType, record: { id: string }) => {
    const pinId = `${type}:${record.id}`;
    setPinned((prev) => {
      if (prev.some((p) => p.pinId === pinId)) return prev;
      return [{ pinId, type, id: record.id }, ...prev];
    });
    if (type === 'creature' || type === 'hazard') {
      setHighlightedId(pinId);
    }
  }, []);

  const unpinItem = (pinId: string) => {
    setPinned((prev) => prev.filter((p) => p.pinId !== pinId));
  };

  const toggleTablePin = (table: TableEntry) => {
    const pinId = `table:${table.id}`;
    setPinned((prev) => {
      if (prev.some((p) => p.pinId === pinId)) {
        return prev.filter((p) => p.pinId !== pinId);
      }
      return [{ pinId, type: 'table', id: table.id }, ...prev];
    });
  };

  const handlePinRule = useCallback(
    (entry: TooltipTarget) => {
      if (tooltipCloseTimer.current) clearTimeout(tooltipCloseTimer.current);
      setTooltipStack([]);
      if (entry.category === 'spell') pinItem('spell', entry);
      else if (entry.category === 'feat') pinItem('feat', entry);
      else if (entry.category === 'equipment') pinItem('equipment', entry);
      else pinItem('rule', entry);
    },
    [pinItem]
  );

  const addCreatureToInitiative = useCallback(
    (creature: Creature) => {
      const existingCount = combatants.filter((c) => c.creatureId === creature.id).length;
      const rolledInit = rollD20(creature.perception.mod);
      const newEntry: Combatant = {
        instanceId: `npc-${Date.now()}-${Math.random()}`,
        creatureId: creature.id,
        name: existingCount > 0 ? `${creature.name} #${existingCount + 1}` : creature.name,
        isPC: false,
        initiative: rolledInit,
        hp: creature.defenses.hp,
        maxHp: creature.defenses.hp,
        tempHp: 0,
        ac: creature.defenses.ac,
        conditions: [],
      };
      setCombatants((prev) => [...prev, newEntry]);
      pinItem('creature', creature);
      showToast(`Added ${newEntry.name} (Init ${rolledInit})`);
    },
    [combatants, pinItem, showToast]
  );

  const addHazardToInitiative = useCallback(
    (hazard: Hazard) => {
      const existingCount = combatants.filter((c) => c.hazardId === hazard.id).length;
      const rolledInit = rollD20(hazard.stealth?.mod ?? 0);
      const maxHp = hazard.defenses?.hp ?? 1;
      const newEntry: Combatant = {
        instanceId: `haz-${Date.now()}-${Math.random()}`,
        hazardId: hazard.id,
        name: existingCount > 0 ? `${hazard.name} #${existingCount + 1}` : hazard.name,
        isPC: false,
        isHazard: true,
        initiative: rolledInit,
        hp: maxHp,
        maxHp,
        tempHp: 0,
        ac: hazard.defenses?.ac ?? 10,
        hardness: hazard.defenses?.hardness,
        conditions: [],
      };
      setCombatants((prev) => [...prev, newEntry]);
      pinItem('hazard', hazard);
      showToast(`Added ${newEntry.name} (Stealth Init ${rolledInit})`);
    },
    [combatants, pinItem, showToast]
  );

  const handleAddPC = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pcForm.name.trim()) return;
    const hp = Math.max(1, parseInt(pcForm.hp, 10) || 20);
    const newPC: Combatant = {
      instanceId: `pc-${Date.now()}`,
      name: pcForm.name.trim(),
      isPC: true,
      initiative: parseInt(pcForm.init, 10) || 10,
      hp,
      maxHp: hp,
      tempHp: 0,
      ac: parseInt(pcForm.ac, 10) || 16,
      conditions: [],
    };
    setCombatants((prev) => [...prev, newPC]);
    setPcForm({ name: '', init: '', hp: '', ac: '' });
    setAddingPC(false);
  };

  const updateCombatant = (instanceId: string, patch: Partial<Combatant>) => {
    setCombatants((prev) =>
      prev.map((c) => (c.instanceId === instanceId ? { ...c, ...patch } : c))
    );
  };

  const removeCombatant = (instanceId: string) => {
    setCombatants((prev) => prev.filter((c) => c.instanceId !== instanceId));
  };

  const nextTurn = () => {
    if (sortedCombatants.length === 0) return;
    const currentIdx = sortedCombatants.findIndex((c) => c.instanceId === activeTurnId);
    const current = sortedCombatants[currentIdx];

    if (current) {
      const updatedConditions = current.conditions
        .map((cond) => {
          if (cond.name.toLowerCase() === 'frightened' && cond.value) {
            const nextVal = cond.value - 1;
            return nextVal <= 0 ? null : { ...cond, value: nextVal };
          }
          if (cond.rounds !== null) {
            const nextRounds = cond.rounds - 1;
            return nextRounds <= 0 ? null : { ...cond, rounds: nextRounds };
          }
          return cond;
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);

      updateCombatant(current.instanceId, { conditions: updatedConditions });
    }

    const nextIdx = (currentIdx + 1) % sortedCombatants.length;
    if (nextIdx === 0 && currentIdx !== -1) {
      setRound((r) => r + 1);
    }

    const nextActor = sortedCombatants[nextIdx];
    setActiveTurnId(nextActor.instanceId);
    if (nextActor.creatureId) {
      setHighlightedId(`creature:${nextActor.creatureId}`);
      const creature = creaturesMap.get(nextActor.creatureId);
      if (creature) pinItem('creature', creature);
    } else if (nextActor.hazardId) {
      setHighlightedId(`hazard:${nextActor.hazardId}`);
      const hazard = hazardsMap.get(nextActor.hazardId);
      if (hazard) pinItem('hazard', hazard);
    } else {
      setHighlightedId(null);
    }
  };

  const handleSelectCombatantCreature = (creatureId: string) => {
    const creature = creaturesMap.get(creatureId);
    if (creature) {
      pinItem('creature', creature);
      setHighlightedId(`creature:${creatureId}`);
    }
  };

  const handleSelectCombatantHazard = (hazardId: string) => {
    const hazard = hazardsMap.get(hazardId);
    if (hazard) {
      pinItem('hazard', hazard);
      setHighlightedId(`hazard:${hazardId}`);
    }
  };

  const handleImportData = async (targetType: DatasetType, records: { id: string }[]) => {
    await mergeDatasetInDb(targetType, records);

    const mergeById = <T extends { id: string }>(prev: T[], incoming: T[]) => {
      const map = new Map(prev.map((item) => [item.id, item]));
      incoming.forEach((r) => r.id && map.set(r.id, r));
      return Array.from(map.values());
    };

    if (targetType === 'creatures') setCreatures((prev) => mergeById(prev, records as Creature[]));
    else if (targetType === 'hazards') setHazards((prev) => mergeById(prev, records as Hazard[]));
    else if (targetType === 'spells') setSpells((prev) => mergeById(prev, records as Spell[]));
    else if (targetType === 'feats') setFeats((prev) => mergeById(prev, records as Feat[]));
    else if (targetType === 'equipment')
      setEquipment((prev) => mergeById(prev, records as Equipment[]));
    else if (targetType === 'tables') setTables((prev) => mergeById(prev, records as TableEntry[]));
    else if (targetType === 'encounters')
      setEncounters((prev) => mergeById(prev, records as Encounter[]));
    else setRules((prev) => mergeById(prev, records as RuleEntry[]));
  };

  const handleResetDatabase = async () => {
    const hydrated = await resetDatabaseToStarter();
    setCreatures(hydrated.creatures);
    setHazards(hydrated.hazards);
    setSpells(hydrated.spells);
    setFeats(hydrated.feats);
    setEquipment(hydrated.equipment);
    setTables(hydrated.tables);
    setRules(hydrated.rules);
    setEncounters(hydrated.encounters);
    setCombatants(hydrated.session.combatants);
    setRound(hydrated.session.round);
    setActiveTurnId(hydrated.session.activeTurnId);
    setActiveEncounterId(hydrated.session.activeEncounterId);
    setPinned(hydrated.session.pinned);
    setHighlightedId(null);
    showToast('Reset to starter PF2e Remaster dataset');
  };

  const handleLoadEncounter = (enc: Encounter) => {
    const keptPCs = combatants.filter((c) => c.isPC);
    const spawned: Combatant[] = [];
    const pinsToAdd: PinnedItem[] = [];

    for (const entry of enc.creatures || []) {
      const creature = creaturesMap.get(entry.id);
      if (!creature) continue;
      pinsToAdd.push({ pinId: `creature:${creature.id}`, type: 'creature', id: creature.id });
      const count = Math.max(1, entry.count || 1);
      for (let i = 0; i < count; i++) {
        spawned.push({
          instanceId: `npc-${Date.now()}-${Math.random()}-${i}`,
          creatureId: creature.id,
          name: count > 1 ? `${creature.name} #${i + 1}` : creature.name,
          isPC: false,
          initiative: rollD20(creature.perception.mod),
          hp: creature.defenses.hp,
          maxHp: creature.defenses.hp,
          tempHp: 0,
          ac: creature.defenses.ac,
          conditions: [],
        });
      }
    }

    for (const entry of enc.hazards || []) {
      const hazard = hazardsMap.get(entry.id);
      if (!hazard) continue;
      pinsToAdd.push({ pinId: `hazard:${hazard.id}`, type: 'hazard', id: hazard.id });
      if (hazard.complexity === 'complex') {
        const count = Math.max(1, entry.count || 1);
        const maxHp = hazard.defenses?.hp ?? 1;
        for (let i = 0; i < count; i++) {
          spawned.push({
            instanceId: `haz-${Date.now()}-${Math.random()}-${i}`,
            hazardId: hazard.id,
            name: count > 1 ? `${hazard.name} #${i + 1}` : hazard.name,
            isPC: false,
            isHazard: true,
            initiative: rollD20(hazard.stealth?.mod ?? 0),
            hp: maxHp,
            maxHp,
            tempHp: 0,
            ac: hazard.defenses?.ac ?? 10,
            hardness: hazard.defenses?.hardness,
            conditions: [],
          });
        }
      }
    }

    const combined = [...keptPCs, ...spawned];
    const sorted = [...combined].sort((a, b) => b.initiative - a.initiative);

    setCombatants(combined);
    setRound(1);
    setActiveTurnId(sorted[0]?.instanceId ?? null);
    setActiveEncounterId(enc.id);

    setPinned((prev) => {
      const keptTables = prev.filter((p) => p.type === 'table');
      const seen = new Set(pinsToAdd.map((p) => p.pinId));
      return [...pinsToAdd, ...keptTables.filter((t) => !seen.has(t.pinId))];
    });

    setHighlightedId(pinsToAdd[0]?.pinId ?? null);
    setEncountersOpen(false);
    showToast(`Loaded "${enc.name}" (${spawned.length} added to initiative)`);
  };

  const handleSaveEncounter = (enc: Encounter) => {
    setEncounters((prev) => [enc, ...prev]);
    saveEncounterInDb(enc).catch(() => {});
    showToast(`Saved encounter "${enc.name}"`);
  };

  const handleDeleteEncounter = (encId: string) => {
    setEncounters((prev) => prev.filter((e) => e.id !== encId));
    deleteEncounterInDb(encId).catch(() => {});
    if (activeEncounterId === encId) setActiveEncounterId(null);
  };

  const handleExportEncounters = () => {
    const blob = new Blob([JSON.stringify(encounters, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'encounters.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported encounters.json');
  };

  const cancelTooltipClose = useCallback(() => {
    if (tooltipCloseTimer.current) {
      clearTimeout(tooltipCloseTimer.current);
      tooltipCloseTimer.current = null;
    }
  }, []);

  const handleHoverRule = useCallback(
    (rule: TooltipTarget, e: React.MouseEvent, depth = 0) => {
      cancelTooltipClose();
      const rect = e.currentTarget.getBoundingClientRect();
      setTooltipStack((prev) => {
        const base = prev.slice(0, depth);
        if (base.some((item) => item.rule.id === rule.id)) {
          return base;
        }
        return [...base, { rule, rect }];
      });
    },
    [cancelTooltipClose]
  );

  const handleLeaveRule = useCallback(() => {
    cancelTooltipClose();
    tooltipCloseTimer.current = setTimeout(() => {
      setTooltipStack([]);
    }, 240);
  }, [cancelTooltipClose]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F6F4EE] text-[#1C1B19] flex flex-col font-body">
      {/* Top Header Bar: 3 clean single-line zones */}
      <header className="h-12 shrink-0 border-b border-[#D6D0C4] bg-[#FFFFFF] px-4 flex items-center justify-between gap-6">
        <h1 className="font-display text-xl font-bold uppercase tracking-[0.04em] text-[#1C1B19] whitespace-nowrap shrink-0">
          PF2e GM Screen
        </h1>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex-1 max-w-md flex items-center justify-between gap-3 px-3 py-1.5 rounded-sm bg-[#F6F4EE] hover:bg-[#EFECE4] border border-[#D6D0C4] text-[#57534C] text-xs transition-colors cursor-pointer min-w-0"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-[#78736A] shrink-0" />
            <span className="truncate">Search creatures, spells, feats, items, hazards...</span>
          </span>
          <kbd className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#FFFFFF] text-[#57534C] border border-[#D6D0C4] shrink-0 whitespace-nowrap">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FFFFFF] hover:bg-[#F6F4EE] border border-[#D6D0C4] text-xs font-medium text-[#1C1B19] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5 text-[#8C2318]" />
          <span className="hidden sm:inline">Import JSON</span>
        </button>
      </header>

      {/* Full-Bleed Split Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT PANE: Docked Initiative Tracker */}
        <aside className="w-full lg:w-[350px] xl:w-[380px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#D6D0C4] bg-[#FFFFFF] flex flex-col max-h-[42vh] lg:max-h-none">
          <div className="px-3.5 py-2.5 border-b border-[#D6D0C4] bg-[#FAF9F6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold uppercase tracking-[0.05em] text-[#1C1B19] tabular whitespace-nowrap">
                Round {round}
              </span>
              <button
                type="button"
                onClick={() => setRound(1)}
                title="Reset Round Counter"
                className="p-1 text-[#78736A] hover:text-[#1C1B19] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEncountersOpen(true)}
                title="Open Saved Encounters"
                className="flex items-center gap-1 px-2 py-1 rounded-sm bg-[#FFFFFF] hover:bg-[#F6F4EE] text-[#1C1B19] text-xs font-medium border border-[#D6D0C4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#8C2318]" />
                <span className="hidden sm:inline">Encounters</span>
              </button>
              <button
                type="button"
                onClick={() => setAddingPC((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 rounded-sm bg-[#FFFFFF] hover:bg-[#EFF6F3] text-[#2B5B4C] text-xs font-medium border border-[#D6D0C4] hover:border-[#2B5B4C]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" /> PC
              </button>
              <button
                type="button"
                onClick={nextTurn}
                className="flex items-center gap-1 px-3 py-1 rounded-sm bg-[#8C2318] hover:bg-[#701B12] text-[#FAF9F6] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Next Turn <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeEncounter && (
            <div className="px-3.5 py-2 bg-[#FAF4E6]/75 border-b border-[#E0DBD1] text-xs flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display font-bold uppercase tracking-[0.04em] text-[#6B4A10] leading-tight">
                  {activeEncounter.name}
                </div>
                {activeEncounter.notes && (
                  <p className="text-[11px] text-[#57534C] leading-snug mt-0.5">
                    {activeEncounter.notes}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveEncounterId(null)}
                title="Dismiss encounter banner"
                className="text-[#8A6118] hover:text-[#1C1B19] p-0.5 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {addingPC && (
            <form
              onSubmit={handleAddPC}
              className="px-3.5 py-2.5 bg-[#F6F4EE] border-b border-[#D6D0C4] grid grid-cols-4 gap-1.5 items-center text-xs"
            >
              <input
                type="text"
                required
                aria-label="PC Name"
                placeholder="PC Name"
                value={pcForm.name}
                onChange={(e) => setPcForm({ ...pcForm, name: e.target.value })}
                className="col-span-4 w-full px-2 py-1.5 rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none focus:border-[#1C1B19]"
              />
              <input
                type="number"
                aria-label="Init"
                placeholder="Init"
                value={pcForm.init}
                onChange={(e) => setPcForm({ ...pcForm, init: e.target.value })}
                className="w-full tabular px-2 py-1 rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none focus:border-[#1C1B19]"
              />
              <input
                type="number"
                aria-label="HP"
                placeholder="HP"
                value={pcForm.hp}
                onChange={(e) => setPcForm({ ...pcForm, hp: e.target.value })}
                className="w-full tabular px-2 py-1 rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none focus:border-[#1C1B19]"
              />
              <input
                type="number"
                aria-label="AC"
                placeholder="AC"
                value={pcForm.ac}
                onChange={(e) => setPcForm({ ...pcForm, ac: e.target.value })}
                className="w-full tabular px-2 py-1 rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none focus:border-[#1C1B19]"
              />
              <button
                type="submit"
                className="h-[26px] rounded-sm bg-[#2B5B4C] hover:bg-[#21473B] text-[#FAF9F6] font-semibold cursor-pointer"
              >
                Add
              </button>
            </form>
          )}

          <div className="flex-1 overflow-y-auto">
            {sortedCombatants.length === 0 ? (
              <div className="text-center py-10 px-4 text-xs text-[#78736A]">
                No combatants in initiative. Press{' '}
                <strong className="text-[#1C1B19]">Ctrl+K</strong> to search creatures or add a PC.
              </div>
            ) : (
              sortedCombatants.map((c) => (
                <CombatantRow
                  key={c.instanceId}
                  combatant={c}
                  isActive={c.instanceId === activeTurnId}
                  onSelectCreature={handleSelectCombatantCreature}
                  onSelectHazard={handleSelectCombatantHazard}
                  onUpdate={updateCombatant}
                  onRemove={removeCombatant}
                  rulesMap={rulesMap}
                  onHoverRule={handleHoverRule}
                  onLeaveRule={handleLeaveRule}
                  onPinRule={handlePinRule}
                />
              ))
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Pinned Statblocks & Reference Workspace */}
        <section className="flex-1 overflow-y-auto bg-[#F6F4EE] p-4 lg:p-6">
          <div className="flex flex-wrap items-center justify-between mb-4 pb-2.5 border-b border-[#D6D0C4] gap-3">
            <div className="flex items-baseline gap-2.5 text-xs text-[#57534C]">
              <span className="flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-[0.06em] text-[#1C1B19] whitespace-nowrap">
                <BookOpen className="w-3.5 h-3.5 text-[#8C2318]" />
                Active Reference Desk
              </span>
              <span className="tabular text-[#78736A]">({pinned.length})</span>
              <span className="hidden xl:inline text-[#C8C2B6]" aria-hidden="true">
                ·
              </span>
              <span className="hidden xl:inline tabular text-[#78736A]">
                {creatures.length} creatures · {hazards.length} hazards · {spells.length} spells ·{' '}
                {feats.length} feats · {equipment.length} items · {rules.length} rules
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative" ref={tablesMenuRef}>
                <button
                  type="button"
                  onClick={() => setTablesMenuOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#FFFFFF] hover:bg-[#FAF9F6] border border-[#D6D0C4] text-xs font-medium text-[#1C1B19] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Table2 className="w-3.5 h-3.5 text-[#273E63]" />
                  <span>GM Tables</span>
                  <ChevronDown className="w-3 h-3 text-[#78736A]" />
                </button>

                {tablesMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 rounded-sm border border-[#1C1B19]/20 bg-[#FFFFFF] shadow-[0_10px_28px_rgba(28,27,25,0.14)] z-30 py-1">
                    <div className="px-3 py-1.5 border-b border-[#ECE8DF] text-[10px] font-bold uppercase tracking-wider text-[#78736A]">
                      Quick-Pin GM Screen Tables
                    </div>
                    {tables.map((t) => {
                      const isPinned = pinned.some((p) => p.pinId === `table:${t.id}`);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTablePin(t)}
                          className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-[#F6F4EE] transition-colors cursor-pointer"
                        >
                          <span
                            className={isPinned ? 'font-semibold text-[#1C1B19]' : 'text-[#57534C]'}
                          >
                            {t.name}
                          </span>
                          {isPinned && <Check className="w-3.5 h-3.5 text-[#2B5B4C] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-1 text-xs font-medium text-[#8C2318] hover:text-[#701B12] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Pin Reference
              </button>
            </div>
          </div>

          {pinned.length === 0 ? (
            <div className="h-64 rounded-sm border border-dashed border-[#D6D0C4] bg-[#FAF9F6] flex flex-col items-center justify-center text-center p-6">
              <p className="font-display text-lg font-bold uppercase tracking-[0.03em] text-[#1C1B19] mb-1">
                Your reference desk is clear
              </p>
              <p className="text-xs text-[#78736A] mb-4">
                Press{' '}
                <kbd className="font-semibold px-1.5 py-0.5 rounded-[2px] bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19]">
                  Ctrl+K
                </kbd>{' '}
                to pin statblocks, spells, feats, items, hazards, or GM tables.
              </p>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="px-3.5 py-1.5 rounded-sm bg-[#1C1B19] hover:bg-[#3A3834] text-[#FAF9F6] text-xs font-medium cursor-pointer"
              >
                Open Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
              {pinned.map((item) => {
                if (item.type === 'creature') {
                  const creature = creaturesMap.get(item.id);
                  if (!creature) return null;
                  return (
                    <CreatureCard
                      key={item.pinId}
                      creature={creature}
                      isHighlighted={highlightedId === item.pinId}
                      onUnpin={() => unpinItem(item.pinId)}
                      onAddToInitiative={addCreatureToInitiative}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                if (item.type === 'hazard') {
                  const hazard = hazardsMap.get(item.id);
                  if (!hazard) return null;
                  return (
                    <HazardCard
                      key={item.pinId}
                      hazard={hazard}
                      isHighlighted={highlightedId === item.pinId}
                      onUnpin={() => unpinItem(item.pinId)}
                      onAddToInitiative={addHazardToInitiative}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                if (item.type === 'spell') {
                  const spell = spellsMap.get(item.id);
                  if (!spell) return null;
                  return (
                    <SpellCard
                      key={item.pinId}
                      spell={spell}
                      onUnpin={() => unpinItem(item.pinId)}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                if (item.type === 'feat') {
                  const feat = featsMap.get(item.id);
                  if (!feat) return null;
                  return (
                    <FeatCard
                      key={item.pinId}
                      feat={feat}
                      onUnpin={() => unpinItem(item.pinId)}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                if (item.type === 'equipment') {
                  const eq = equipmentMap.get(item.id);
                  if (!eq) return null;
                  return (
                    <EquipmentCard
                      key={item.pinId}
                      item={eq}
                      onUnpin={() => unpinItem(item.pinId)}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                if (item.type === 'table') {
                  const table = tablesMap.get(item.id);
                  if (!table) return null;
                  return (
                    <TableCard
                      key={item.pinId}
                      table={table}
                      onUnpin={() => unpinItem(item.pinId)}
                      rulesMap={rulesMap}
                      onHoverRule={handleHoverRule}
                      onLeaveRule={handleLeaveRule}
                      onPinRule={handlePinRule}
                    />
                  );
                }

                const rule = rulesByIdMap.get(item.id);
                if (!rule) return null;
                return (
                  <RuleCard
                    key={item.pinId}
                    rule={rule}
                    onUnpin={() => unpinItem(item.pinId)}
                    rulesMap={rulesMap}
                    onHoverRule={handleHoverRule}
                    onLeaveRule={handleLeaveRule}
                    onPinRule={handlePinRule}
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        searchIndex={searchIndex}
        onPinItem={pinItem}
        onAddCreatureToInit={addCreatureToInitiative}
        onAddHazardToInit={addHazardToInitiative}
      />

      <ImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImportData={handleImportData}
        onExportBackup={handleExportEncounters}
        onResetDatabase={handleResetDatabase}
      />

      <EncountersDrawer
        isOpen={encountersOpen}
        onClose={() => setEncountersOpen(false)}
        encounters={encounters}
        creatures={creatures}
        hazards={hazards}
        creaturesMap={creaturesMap}
        hazardsMap={hazardsMap}
        combatants={combatants}
        onLoadEncounter={handleLoadEncounter}
        onSaveEncounter={handleSaveEncounter}
        onDeleteEncounter={handleDeleteEncounter}
        onExportEncounters={handleExportEncounters}
      />

      <TooltipStackPortal
        tooltipStack={tooltipStack}
        rulesMap={rulesMap}
        onHoverRule={handleHoverRule}
        onLeaveRule={handleLeaveRule}
        onCancelClose={cancelTooltipClose}
        onPinRule={handlePinRule}
      />

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-sm bg-[#1C1B19] text-[#FAF9F6] text-xs font-medium shadow-[0_6px_20px_rgba(28,27,25,0.2)]">
          {toast}
        </div>
      )}
    </div>
  );
}
