import React, { useEffect, useState } from 'react';
import { AlertTriangle, Download, FolderOpen, Play, Plus, Save, Trash2, Users, X } from 'lucide-react';
import type { Combatant, Creature, Encounter, Hazard } from '../types/pf2e';
import { calcEncounterBudget, getEntityXp } from '../utils/pf2eHelpers';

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
  const [selectedCreatureId, setSelectedCreatureId] = useState(creatures[0]?.id || '');
  const [selectedHazardId, setSelectedHazardId] = useState(hazards[0]?.id || '');

  useEffect(() => {
    if (!selectedCreatureId && creatures[0]) setSelectedCreatureId(creatures[0].id);
  }, [creatures, selectedCreatureId]);

  useEffect(() => {
    if (!selectedHazardId && hazards[0]) setSelectedHazardId(hazards[0].id);
  }, [hazards, selectedHazardId]);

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
      className="fixed inset-0 z-40 bg-[#1C1B19]/35 flex justify-start"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#FFFFFF] border-r border-[#1C1B19]/25 shadow-[12px_0_36px_rgba(28,27,25,0.16)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#D6D0C4] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#8C2318]" />
            <h2 className="font-display text-lg font-bold uppercase tracking-[0.04em] text-[#1C1B19]">
              Encounters
            </h2>
            <span className="tabular text-xs text-[#78736A]">({encounters.length})</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExportEncounters}
              title="Export encounters.json"
              className="flex items-center gap-1 px-2 py-1 rounded-sm bg-[#FFFFFF] hover:bg-[#F6F4EE] border border-[#D6D0C4] text-[11px] font-medium text-[#57534C] hover:text-[#1C1B19] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3" /> Export
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#78736A] hover:text-[#1C1B19] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!building && (
          <div className="px-4 py-2.5 bg-[#F6F4EE] border-b border-[#E0DBD1] space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startNewEncounter}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#1C1B19] hover:bg-[#3A3834] text-[#FAF9F6] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> New Encounter
              </button>
              <button
                type="button"
                onClick={startFromCurrentCombat}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#FFFFFF] hover:bg-[#FAF9F6] border border-[#D6D0C4] text-[#1C1B19] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-[#8C2318]" /> Save Current
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#57534C] pt-1 border-t border-[#E0DBD1]">
              <span className="flex items-center gap-1 font-medium">
                <Users className="w-3 h-3 text-[#2B5B4C]" /> Party Size (GM Core Budget)
              </span>
              <div className="flex items-center gap-1 tabular">
                <button
                  type="button"
                  onClick={() => setPreviewPartySize((n) => Math.max(1, n - 1))}
                  className="w-5 h-5 rounded-xs bg-[#FFFFFF] hover:bg-[#ECE8DF] border border-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
                  aria-label="Decrease party size"
                >
                  −
                </button>
                <span className="w-11 text-center font-semibold text-[#1C1B19]">
                  {previewPartySize} PC{previewPartySize === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewPartySize((n) => Math.min(8, n + 1))}
                  className="w-5 h-5 rounded-xs bg-[#FFFFFF] hover:bg-[#ECE8DF] border border-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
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
            <form onSubmit={handleSubmitDraft} className="space-y-3">
              <div className="pb-2 border-b border-[#E0DBD1] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold uppercase tracking-[0.05em] text-[#1C1B19]">
                    Build Encounter
                  </span>
                  <span
                    className={`font-display text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border tabular whitespace-nowrap ${draftBudget.badgeClass}`}
                  >
                    {draftBudget.threat} · {draftBudget.xp} XP
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#57534C] tabular">
                  <span>
                    T {draftBudget.thresholds.trivial} · L {draftBudget.thresholds.low} · M{' '}
                    {draftBudget.thresholds.moderate} · S {draftBudget.thresholds.severe} · E{' '}
                    {draftBudget.thresholds.extreme}
                  </span>
                  <span className="font-semibold text-[#1C1B19]" title="GM Core awards 4-PC equivalent XP per character">
                    Award: {draftBudget.awardXp} XP/PC
                  </span>
                </div>

                {draftBudget.hasAboveMaxThreat && (
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-[#FBF2F0] border border-[#8C2318]/30 text-[11px] text-[#8C2318]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Contains foe above Party Level +4 (outside GM Core guidelines).</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-6 gap-2">
                <div className="col-span-6">
                  <label className="block text-[11px] font-semibold text-[#57534C] mb-1">
                    Encounter Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g., A4. Collapsed Bridge"
                    className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] text-[#1C1B19] focus:outline-none focus:border-[#1C1B19]"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-semibold text-[#57534C] mb-1">
                    Party Level
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={draftLevel}
                    onChange={(e) => setDraftLevel(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs tabular rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] text-[#1C1B19] focus:outline-none focus:border-[#1C1B19]"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-semibold text-[#57534C] mb-1">
                    Party Size (PCs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={draftPartySize}
                    onChange={(e) => setDraftPartySize(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs tabular rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] text-[#1C1B19] focus:outline-none focus:border-[#1C1B19]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#57534C]">Creatures</label>
                <div className="flex gap-1.5">
                  <select
                    value={selectedCreatureId}
                    onChange={(e) => setSelectedCreatureId(e.target.value)}
                    className="flex-1 text-xs rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] px-2 py-1.5 text-[#1C1B19]"
                  >
                    {creatures.map((c) => {
                      const xp = getEntityXp(c.level, parsedDraftLevel, false);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} (Lvl {c.level} · {xp} XP)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => addDraftEntry('creature', selectedCreatureId)}
                    className="px-2.5 py-1.5 rounded-sm bg-[#FBF2F0] hover:bg-[#8C2318] text-[#8C2318] hover:text-[#FAF9F6] border border-[#8C2318]/30 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    + Add
                  </button>
                </div>

                {draftCreatures.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {draftCreatures.map((entry) => {
                      const c = creaturesMap.get(entry.id);
                      if (!c) return null;
                      const unitXp = getEntityXp(c.level, parsedDraftLevel, false);
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-[#FAF9F6] border border-[#E0DBD1] text-xs"
                        >
                          <span className="font-medium text-[#1C1B19]">
                            {c.name}{' '}
                            <span className="text-[#78736A] tabular">
                              (Lvl {c.level} · {unitXp * entry.count} XP)
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5 tabular">
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('creature', entry.id, -1)}
                              className="w-5 h-5 rounded-xs bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold">{entry.count}</span>
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('creature', entry.id, 1)}
                              className="w-5 h-5 rounded-xs bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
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
                <label className="block text-[11px] font-semibold text-[#57534C]">Hazards</label>
                <div className="flex gap-1.5">
                  <select
                    value={selectedHazardId}
                    onChange={(e) => setSelectedHazardId(e.target.value)}
                    className="flex-1 text-xs rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] px-2 py-1.5 text-[#1C1B19]"
                  >
                    {hazards.map((h) => {
                      const xp = getEntityXp(
                        h.level,
                        parsedDraftLevel,
                        h.complexity === 'simple'
                      );
                      return (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.complexity} {h.level} · {xp} XP)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => addDraftEntry('hazard', selectedHazardId)}
                    className="px-2.5 py-1.5 rounded-sm bg-[#FAF4E6] hover:bg-[#6B4A10] text-[#6B4A10] hover:text-[#FAF9F6] border border-[#D8BE87] text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    + Add
                  </button>
                </div>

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
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-[#FAF9F6] border border-[#E0DBD1] text-xs"
                        >
                          <span className="font-medium text-[#1C1B19]">
                            {h.name}{' '}
                            <span className="text-[#78736A] tabular">
                              ({h.complexity} {h.level} · {unitXp * entry.count} XP)
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5 tabular">
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('hazard', entry.id, -1)}
                              className="w-5 h-5 rounded-xs bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold">{entry.count}</span>
                            <button
                              type="button"
                              onClick={() => adjustDraftCount('hazard', entry.id, 1)}
                              className="w-5 h-5 rounded-xs bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#1C1B19] font-bold cursor-pointer"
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
                <label className="block text-[11px] font-semibold text-[#57534C] mb-1">
                  GM Notes &amp; Tactics (optional)
                </label>
                <textarea
                  rows={2}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Terrain, cover, ambush triggers, tactics..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[#FAF9F6] border border-[#D6D0C4] text-[#1C1B19] focus:outline-none focus:border-[#1C1B19]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#E0DBD1]">
                <button
                  type="submit"
                  disabled={
                    !draftName.trim() || (draftCreatures.length === 0 && draftHazards.length === 0)
                  }
                  className="flex-1 py-1.5 rounded-sm bg-[#8C2318] hover:bg-[#701B12] disabled:opacity-40 text-[#FAF9F6] text-xs font-semibold cursor-pointer"
                >
                  Save Encounter
                </button>
                <button
                  type="button"
                  onClick={resetDraft}
                  className="px-3 py-1.5 rounded-sm bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#57534C] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : encounters.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#78736A]">
              No saved encounters yet. Create one above or import an{' '}
              <code className="text-[#1C1B19]">encounters.json</code> file.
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
                  className="rounded-sm border border-[#D6D0C4] bg-[#FAF9F6] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-tight">
                        {enc.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] tabular">
                        <span
                          className={`font-display font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border leading-none ${budget.badgeClass}`}
                        >
                          {budget.threat} · {budget.xp} XP
                        </span>
                        <span className="text-[#78736A]">Lvl {enc.partyLevel ?? 1}</span>
                        {budget.partySize !== 4 && (
                          <span
                            className="text-[#57534C] font-medium"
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
                        className="flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#8C2318] hover:bg-[#701B12] text-[#FAF9F6] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" /> Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEncounter(enc.id)}
                        title="Delete Encounter"
                        className="p-1 text-[#9E988E] hover:text-[#8C2318] cursor-pointer"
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

                  <div className="text-xs text-[#2E2C28] flex flex-wrap gap-x-2.5 gap-y-1">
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
                        <span key={entry.id} className="text-[#6B4A10] tabular">
                          <strong>{entry.count}×</strong> {h ? h.name : entry.id}
                        </span>
                      );
                    })}
                  </div>

                  {enc.notes && (
                    <p className="text-[11px] text-[#57534C] leading-snug pt-1.5 border-t border-[#E0DBD1]">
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
