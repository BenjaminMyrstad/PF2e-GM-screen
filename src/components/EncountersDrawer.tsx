import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FolderOpen,
  Play,
  Plus,
  Save,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Combatant, Creature, Encounter, Hazard } from '../types/pf2e';
import { calcEncounterBudget, getEntityXp } from '../utils/pf2eHelpers';

interface SearchPickerOption {
  id: string;
  name: string;
  level: number;
  isSimpleHazard: boolean;
  meta: string;
  searchHaystack: string;
}

const MAX_PICKER_RESULTS = 30;

const EntitySearchPicker: React.FC<{
  label: string;
  placeholder: string;
  options: SearchPickerOption[];
  partyLevel: number;
  selectedCounts: Map<string, number>;
  accentClass: string;
  onAdd: (id: string) => void;
}> = ({ label, placeholder, options, partyLevel, selectedCounts, accentClass, onAdd }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const filtered = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) {
      // Show party-appropriate foes first (within partyLevel - 4 to + 4) sorted by closeness to party level
      return [...options].sort((a, b) => {
        const diffA = Math.abs(a.level - partyLevel);
        const diffB = Math.abs(b.level - partyLevel);
        if (diffA !== diffB) return diffA - diffB;
        return a.name.localeCompare(b.name);
      });
    }

    const tokens = raw.split(/\s+/).filter(Boolean);
    const scored: { opt: SearchPickerOption; score: number }[] = [];

    for (const opt of options) {
      const lowerName = opt.name.toLowerCase();
      let matchesAll = true;
      for (const tok of tokens) {
        if (!opt.searchHaystack.includes(tok)) {
          matchesAll = false;
          break;
        }
      }
      if (!matchesAll) continue;

      let score = 0;
      if (lowerName === raw) score += 100;
      else if (lowerName.startsWith(raw)) score += 60;
      else if (lowerName.includes(raw)) score += 30;
      // Slight tie-breaker favoring entries near the current party level
      score -= Math.min(20, Math.abs(opt.level - partyLevel));
      scored.push({ opt, score });
    }

    scored.sort((a, b) => b.score - a.score || a.opt.name.localeCompare(b.opt.name));
    return scored.map((s) => s.opt);
  }, [options, query, partyLevel]);

  const visibleResults = useMemo(() => filtered.slice(0, MAX_PICKER_RESULTS), [filtered]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  const handleSelect = (id: string) => {
    onAdd(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(visibleResults.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = visibleResults[activeIndex];
      if (target) handleSelect(target.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-baseline justify-between mb-1">
        <label className="text-[11px] font-semibold text-[#524E47]">{label}</label>
        <span className="text-[10px] text-[#78746B] tabular">{options.length} available</span>
      </div>

      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-[#78746B] absolute left-2.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#F5F4F0] focus:bg-[#FFFFFF] border border-[#CFCBC2] focus:border-[#1A1918] text-[#1A1918] placeholder:text-[#8A857C] focus:outline-none transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(true);
            }}
            aria-label={`Clear ${label} search`}
            className="absolute right-2 p-0.5 text-[#78746B] hover:text-[#1A1918] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1 z-30 border border-[#1A1918]/30 bg-[#FDFCFA] shadow-[0_10px_28px_rgba(26,25,24,0.16)] max-h-56 overflow-y-auto divide-y divide-[#E5E1D8]">
          {visibleResults.length === 0 ? (
            <div className="px-3 py-3 text-xs text-[#78746B] text-center">
              No matches for &ldquo;{query}&rdquo;
            </div>
          ) : (
            <>
              {visibleResults.map((opt, idx) => {
                const xp = getEntityXp(opt.level, partyLevel, opt.isSimpleHazard);
                const count = selectedCounts.get(opt.id) || 0;
                const isOverMax = opt.level - partyLevel > 4;
                const isActive = idx === activeIndex;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(opt.id)}
                    className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive ? 'bg-[#EFECE5]' : 'bg-[#FDFCFA] hover:bg-[#F5F4F0]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1A1918] truncate flex items-center gap-1.5">
                        <span className="truncate">{opt.name}</span>
                        {count > 0 && (
                          <span className="text-[10px] font-bold px-1 py-0 bg-[#1A1918] text-[#FAF8F4] tabular shrink-0">
                            {count}×
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-[#69655D] truncate">{opt.meta}</div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 tabular">
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap ${
                          isOverMax ? 'text-[#8C2318]' : xp === 0 ? 'text-[#8A857C]' : 'text-[#524E47]'
                        }`}
                      >
                        {xp} XP
                      </span>
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 border text-xs font-bold ${accentClass}`}
                      >
                        <Plus className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })}

              {filtered.length > MAX_PICKER_RESULTS && (
                <div className="px-2.5 py-1.5 bg-[#F5F4F0] text-[10.5px] text-[#69655D] text-center tabular">
                  Showing {MAX_PICKER_RESULTS} of {filtered.length} matches — type more to filter
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export const EncountersDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  encounters: Encounter[];
  creatures: Creature[];
  hazards: Hazard[];
  creaturesMap: Map<string, Creature>;
  hazardsMap: Map<string, Hazard>;
  combatants: Combatant[];
  onLoadEncounter: (enc: Encounter) => void;
  onSaveEncounter: (enc: Encounter) => void;
  onDeleteEncounter: (encId: string) => void;
  onExportEncounters: () => void;
}> = ({
  isOpen,
  onClose,
  encounters,
  creatures,
  hazards,
  creaturesMap,
  hazardsMap,
  combatants,
  onLoadEncounter,
  onSaveEncounter,
  onDeleteEncounter,
  onExportEncounters,
}) => {
  const [building, setBuilding] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftLevel, setDraftLevel] = useState('1');
  const [draftPartySize, setDraftPartySize] = useState('4');
  const [previewPartySize, setPreviewPartySize] = useState<number>(4);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftCreatures, setDraftCreatures] = useState<{ id: string; count: number }[]>([]);
  const [draftHazards, setDraftHazards] = useState<{ id: string; count: number }[]>([]);

  const creatureOptions = useMemo<SearchPickerOption[]>(
    () =>
      creatures.map((c) => {
        const traitsText = (c.traits || []).slice(0, 3).join(', ');
        return {
          id: c.id,
          name: c.name,
          level: c.level,
          isSimpleHazard: false,
          meta: `Lvl ${c.level}${traitsText ? ` · ${traitsText}` : ''} · ${c.source}`,
          searchHaystack: `${c.name} lvl ${c.level} level ${c.level} ${(c.traits || []).join(' ')} ${c.source}`.toLowerCase(),
        };
      }),
    [creatures]
  );

  const hazardOptions = useMemo<SearchPickerOption[]>(
    () =>
      hazards.map((h) => ({
        id: h.id,
        name: h.name,
        level: h.level,
        isSimpleHazard: h.complexity === 'simple',
        meta: `${h.complexity === 'complex' ? 'Complex' : 'Simple'} ${h.level} · ${(h.traits || []).slice(0, 2).join(', ')}${h.traits?.length ? ' · ' : ''}${h.source}`,
        searchHaystack: `${h.name} ${h.complexity} lvl ${h.level} level ${h.level} ${(h.traits || []).join(' ')} ${h.source}`.toLowerCase(),
      })),
    [hazards]
  );

  const draftCreatureCounts = useMemo(
    () => new Map(draftCreatures.map((c) => [c.id, c.count])),
    [draftCreatures]
  );

  const draftHazardCounts = useMemo(
    () => new Map(draftHazards.map((h) => [h.id, h.count])),
    [draftHazards]
  );

  if (!isOpen) return null;

  const parsedDraftLevel = parseInt(draftLevel, 10) || 1;
  const parsedDraftPartySize = Math.max(1, Math.min(10, parseInt(draftPartySize, 10) || 4));

  const resetDraft = () => {
    setDraftName('');
    setDraftLevel('1');
    setDraftPartySize(String(previewPartySize));
    setDraftNotes('');
    setDraftCreatures([]);
    setDraftHazards([]);
    setBuilding(false);
  };

  const startNewEncounter = () => {
    setDraftName('');
    setDraftLevel('1');
    setDraftPartySize(String(previewPartySize));
    setDraftNotes('');
    setDraftCreatures([]);
    setDraftHazards([]);
    setBuilding(true);
  };

  const startFromCurrentCombat = () => {
    const cCounts = new Map<string, number>();
    const hCounts = new Map<string, number>();
    let pcCount = 0;

    for (const c of combatants) {
      if (c.isPC) pcCount++;
      if (c.creatureId) cCounts.set(c.creatureId, (cCounts.get(c.creatureId) || 0) + 1);
      if (c.hazardId) hCounts.set(c.hazardId, (hCounts.get(c.hazardId) || 0) + 1);
    }

    setDraftName(`Encounter ${encounters.length + 1}`);
    setDraftLevel('1');
    setDraftPartySize(String(pcCount > 0 ? pcCount : previewPartySize));
    setDraftNotes('');
    setDraftCreatures(Array.from(cCounts.entries()).map(([id, count]) => ({ id, count })));
    setDraftHazards(Array.from(hCounts.entries()).map(([id, count]) => ({ id, count })));
    setBuilding(true);
  };

  const addDraftEntry = (kind: 'creature' | 'hazard', id: string) => {
    if (!id) return;
    const setter = kind === 'creature' ? setDraftCreatures : setDraftHazards;
    setter((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) => (item.id === id ? { ...item, count: item.count + 1 } : item));
      }
      return [...prev, { id, count: 1 }];
    });
  };

  const adjustDraftCount = (kind: 'creature' | 'hazard', id: string, delta: number) => {
    const setter = kind === 'creature' ? setDraftCreatures : setDraftHazards;
    setter((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, count: item.count + delta } : item))
        .filter((item) => item.count > 0)
    );
  };

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || (draftCreatures.length === 0 && draftHazards.length === 0)) return;
    onSaveEncounter({
      id: `enc-${Date.now()}`,
      name: draftName.trim(),
      partyLevel: parsedDraftLevel,
      partySize: parsedDraftPartySize,
      notes: draftNotes.trim(),
      creatures: draftCreatures,
      hazards: draftHazards,
    });
    resetDraft();
  };

  const draftBudget = calcEncounterBudget(
    {
      partyLevel: parsedDraftLevel,
      partySize: parsedDraftPartySize,
      creatures: draftCreatures,
      hazards: draftHazards,
    },
    creaturesMap,
    hazardsMap
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1A1918]/40 flex justify-start"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-[#FDFCFA] border-r border-[#1A1918]/25 shadow-[12px_0_36px_rgba(26,25,24,0.16)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#F5F4F0] border-b border-[#CFCBC2] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#8C2318]" />
            <h2 className="font-display text-lg font-bold uppercase tracking-[0.04em] text-[#1A1918]">
              Encounters
            </h2>
            <span className="tabular text-xs text-[#78746B]">({encounters.length})</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExportEncounters}
              title="Export encounters.json"
              className="flex items-center gap-1 px-2 py-1 bg-[#FDFCFA] hover:bg-[#EFECE5] border border-[#CFCBC2] text-[11px] font-medium text-[#524E47] hover:text-[#1A1918] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3" /> Export
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Encounters"
              className="p-1 text-[#78746B] hover:text-[#1A1918] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!building && (
          <div className="px-4 py-2.5 bg-[#F2F0EB] border-b border-[#DDD9D0] space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startNewEncounter}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#1A1918] hover:bg-[#383632] text-[#FAF8F4] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> New Encounter
              </button>
              <button
                type="button"
                onClick={startFromCurrentCombat}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#FDFCFA] hover:bg-[#F5F4F0] border border-[#CFCBC2] text-[#1A1918] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-[#8C2318]" /> Save Current
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#524E47] pt-1 border-t border-[#DDD9D0]">
              <span className="flex items-center gap-1 font-medium">
                <Users className="w-3 h-3 text-[#2C523D]" /> Party Size (GM Core Budget)
              </span>
              <div className="flex items-center gap-1 tabular">
                <button
                  type="button"
                  onClick={() => setPreviewPartySize((n) => Math.max(1, n - 1))}
                  className="w-5 h-5 bg-[#FDFCFA] hover:bg-[#E5E1D8] border border-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                  aria-label="Decrease party size"
                >
                  −
                </button>
                <span className="w-11 text-center font-semibold text-[#1A1918]">
                  {previewPartySize} PC{previewPartySize === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewPartySize((n) => Math.min(8, n + 1))}
                  className="w-5 h-5 bg-[#FDFCFA] hover:bg-[#E5E1D8] border border-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                  aria-label="Increase party size"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {building ? (
            <form onSubmit={handleSubmitDraft} className="space-y-3.5">
              <div className="pb-2.5 border-b border-[#DDD9D0] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold uppercase tracking-[0.05em] text-[#1A1918]">
                    Build Encounter
                  </span>
                  <span
                    className={`font-display text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 border tabular whitespace-nowrap ${draftBudget.badgeClass}`}
                  >
                    {draftBudget.threat} · {draftBudget.xp} XP
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#524E47] tabular">
                  <span>
                    T {draftBudget.thresholds.trivial} · L {draftBudget.thresholds.low} · M{' '}
                    {draftBudget.thresholds.moderate} · S {draftBudget.thresholds.severe} · E{' '}
                    {draftBudget.thresholds.extreme}
                  </span>
                  <span
                    className="font-semibold text-[#1A1918]"
                    title="GM Core awards 4-PC equivalent XP per character"
                  >
                    Award: {draftBudget.awardXp} XP/PC
                  </span>
                </div>

                {draftBudget.hasAboveMaxThreat && (
                  <div className="flex items-center gap-1.5 px-2 py-1 bg-[#F5E4E1] border border-[#8C2318]/30 text-[11px] text-[#8C2318]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Contains foe above Party Level +4 (outside GM Core guidelines).</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-6 gap-2">
                <div className="col-span-6">
                  <label className="block text-[11px] font-semibold text-[#524E47] mb-1">
                    Encounter Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g., A4. Collapsed Bridge"
                    className="w-full px-2.5 py-1.5 text-xs bg-[#F5F4F0] focus:bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] focus:outline-none focus:border-[#1A1918]"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-semibold text-[#524E47] mb-1">
                    Party Level
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={draftLevel}
                    onChange={(e) => setDraftLevel(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs tabular bg-[#F5F4F0] focus:bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] focus:outline-none focus:border-[#1A1918]"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-semibold text-[#524E47] mb-1">
                    Party Size (PCs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={draftPartySize}
                    onChange={(e) => setDraftPartySize(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs tabular bg-[#F5F4F0] focus:bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] focus:outline-none focus:border-[#1A1918]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <EntitySearchPicker
                  label="Add Creatures"
                  placeholder="Search by name, level, trait, or book (e.g. goblin, lvl 2, edgewatch)..."
                  options={creatureOptions}
                  partyLevel={parsedDraftLevel}
                  selectedCounts={draftCreatureCounts}
                  accentClass="bg-[#F5E4E1] text-[#8C2318] border-[#8C2318]/30"
                  onAdd={(id) => addDraftEntry('creature', id)}
                />

                {draftCreatures.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {draftCreatures.map((entry) => {
                      const c = creaturesMap.get(entry.id);
                      if (!c) return null;
                      const unitXp = getEntityXp(c.level, parsedDraftLevel, false);
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between px-2.5 py-1.5 bg-[#F5F4F0] border border-[#DDD9D0] text-xs gap-2"
                        >
                          <span className="font-medium text-[#1A1918] truncate">
                            {c.name}{' '}
                            <span className="text-[#69655D] tabular font-normal">
                              (Lvl {c.level} · {unitXp * entry.count} XP)
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5 tabular shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('creature', entry.id, -1)}
                              className="w-5 h-5 bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold">{entry.count}</span>
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('creature', entry.id, 1)}
                              className="w-5 h-5 bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <EntitySearchPicker
                  label="Add Hazards"
                  placeholder="Search traps, haunts, simple/complex, or level..."
                  options={hazardOptions}
                  partyLevel={parsedDraftLevel}
                  selectedCounts={draftHazardCounts}
                  accentClass="bg-[#F7EEDB] text-[#66460F] border-[#D4BC8B]"
                  onAdd={(id) => addDraftEntry('hazard', id)}
                />

                {draftHazards.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {draftHazards.map((entry) => {
                      const h = hazardsMap.get(entry.id);
                      if (!h) return null;
                      const unitXp = getEntityXp(
                        h.level,
                        parsedDraftLevel,
                        h.complexity === 'simple'
                      );
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between px-2.5 py-1.5 bg-[#F5F4F0] border border-[#DDD9D0] text-xs gap-2"
                        >
                          <span className="font-medium text-[#1A1918] truncate">
                            {h.name}{' '}
                            <span className="text-[#69655D] tabular font-normal">
                              ({h.complexity} {h.level} · {unitXp * entry.count} XP)
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5 tabular shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('hazard', entry.id, -1)}
                              className="w-5 h-5 bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold">{entry.count}</span>
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('hazard', entry.id, 1)}
                              className="w-5 h-5 bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#1A1918] font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#524E47] mb-1">
                  GM Notes &amp; Tactics (optional)
                </label>
                <textarea
                  rows={2}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Terrain, cover, ambush triggers, tactics..."
                  className="w-full px-2.5 py-1.5 text-xs bg-[#F5F4F0] focus:bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] focus:outline-none focus:border-[#1A1918]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#DDD9D0]">
                <button
                  type="submit"
                  disabled={
                    !draftName.trim() || (draftCreatures.length === 0 && draftHazards.length === 0)
                  }
                  className="flex-1 py-1.5 bg-[#8C2318] hover:bg-[#701B12] disabled:opacity-40 text-[#FAF8F4] text-xs font-semibold cursor-pointer"
                >
                  Save Encounter
                </button>
                <button
                  type="button"
                  onClick={resetDraft}
                  className="px-3 py-1.5 bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#524E47] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : encounters.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#69655D]">
              No saved encounters yet. Create one above or import an{' '}
              <code className="text-[#1A1918]">encounters.json</code> file.
            </div>
          ) : (
            encounters.map((enc) => {
              const budget = calcEncounterBudget(
                enc,
                creaturesMap,
                hazardsMap,
                previewPartySize
              );
              return (
                <div
                  key={enc.id}
                  className="border border-[#CFCBC2] bg-[#F7F5F0] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold uppercase tracking-[0.025em] text-[#1A1918] leading-tight">
                        {enc.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] tabular">
                        <span
                          className={`font-display font-bold uppercase tracking-wider px-1.5 py-0.5 border leading-none ${budget.badgeClass}`}
                        >
                          {budget.threat} · {budget.xp} XP
                        </span>
                        <span className="text-[#69655D]">Lvl {enc.partyLevel ?? 1}</span>
                        {budget.partySize !== 4 && (
                          <span
                            className="text-[#524E47] font-medium"
                            title="GM Core: XP awarded per PC stays at the 4-PC baseline"
                          >
                            · Award {budget.awardXp} XP/PC
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadEncounter(enc)}
                        title="Keep PCs, swap enemies, roll initiative & pin statblocks"
                        className="flex items-center gap-1 px-2.5 py-1 bg-[#8C2318] hover:bg-[#701B12] text-[#FAF8F4] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" /> Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEncounter(enc.id)}
                        title="Delete Encounter"
                        aria-label={`Delete ${enc.name}`}
                        className="p-1 text-[#8A857C] hover:text-[#8C2318] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {budget.hasAboveMaxThreat && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#8C2318]">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>Includes foe above Party Level +4</span>
                    </div>
                  )}

                  <div className="text-xs text-[#262421] flex flex-wrap gap-x-2.5 gap-y-1">
                    {(enc.creatures || []).map((entry) => {
                      const c = creaturesMap.get(entry.id);
                      return (
                        <span key={entry.id} className="tabular">
                          <strong>{entry.count}×</strong> {c ? c.name : entry.id}
                        </span>
                      );
                    })}
                    {(enc.hazards || []).map((entry) => {
                      const h = hazardsMap.get(entry.id);
                      return (
                        <span key={entry.id} className="text-[#66460F] tabular">
                          <strong>{entry.count}×</strong> {h ? h.name : entry.id}
                        </span>
                      );
                    })}
                  </div>

                  {enc.notes && (
                    <p className="text-[11px] text-[#524E47] leading-snug pt-1.5 border-t border-[#DDD9D0]">
                      {enc.notes}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
