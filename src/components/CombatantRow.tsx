import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { COMMON_CONDITIONS } from '../data/starterData';
import type { Combatant } from '../types/pf2e';
import { calcEffectiveAc, lookupRuleTerm } from '../utils/pf2eHelpers';
import type { TooltipHandlers } from './RichText';

export const CombatantRow: React.FC<
  TooltipHandlers & {
    combatant: Combatant;
    isActive: boolean;
    onSelectCreature: (creatureId: string) => void;
    onSelectHazard: (hazardId: string) => void;
    onUpdate: (instanceId: string, patch: Partial<Combatant>) => void;
    onRemove: (instanceId: string) => void;
  }
> = ({
  combatant,
  isActive,
  onSelectCreature,
  onSelectHazard,
  onUpdate,
  onRemove,
  rulesMap,
  onHoverRule,
  onLeaveRule,
  onPinRule,
}) => {
  const [editingHp, setEditingHp] = useState(false);
  const [hpDelta, setHpDelta] = useState('');
  const hpInputRef = useRef<HTMLInputElement>(null);

  const [addingCond, setAddingCond] = useState(false);
  const [condName, setCondName] = useState('Frightened');
  const [condVal, setCondVal] = useState('1');
  const [condRounds, setCondRounds] = useState('');

  useEffect(() => {
    if (editingHp) {
      hpInputRef.current?.focus();
    }
  }, [editingHp]);

  const hpPct = Math.max(0, Math.min(100, (combatant.hp / Math.max(1, combatant.maxHp)) * 100));

  const commitHpChange = () => {
    const raw = hpDelta.trim();
    if (!raw) {
      setEditingHp(false);
      return;
    }

    let newHp = combatant.hp;
    let newTemp = combatant.tempHp || 0;

    if (raw.startsWith('-')) {
      const dmg = parseInt(raw.slice(1), 10);
      if (!Number.isNaN(dmg)) {
        const absorbed = Math.min(newTemp, dmg);
        newTemp -= absorbed;
        newHp = Math.max(0, newHp - (dmg - absorbed));
      }
    } else if (raw.startsWith('+')) {
      const heal = parseInt(raw.slice(1), 10);
      if (!Number.isNaN(heal)) {
        newHp = Math.min(combatant.maxHp, newHp + heal);
      }
    } else if (raw.toLowerCase().startsWith('t')) {
      const tmp = parseInt(raw.slice(1), 10);
      if (!Number.isNaN(tmp)) newTemp = Math.max(0, tmp);
    } else {
      const exact = parseInt(raw, 10);
      if (!Number.isNaN(exact)) newHp = Math.max(0, Math.min(combatant.maxHp, exact));
    }

    onUpdate(combatant.instanceId, { hp: newHp, tempHp: newTemp });
    setHpDelta('');
    setEditingHp(false);
  };

  const applyHpChange = (e: React.FormEvent) => {
    e.preventDefault();
    commitHpChange();
  };

  const handleAddCondition = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = condName.trim();
    if (!trimmed) return;
    const preset = COMMON_CONDITIONS.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    const parsedVal = preset
      ? preset.valued
        ? Math.max(1, parseInt(condVal, 10) || 1)
        : null
      : condVal
      ? Math.max(1, parseInt(condVal, 10) || 1)
      : null;
    const parsedRounds = condRounds ? Math.max(1, parseInt(condRounds, 10) || 1) : null;

    const existingIdx = combatant.conditions.findIndex(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );

    let nextConds;
    if (existingIdx !== -1) {
      nextConds = combatant.conditions.map((c, idx) =>
        idx === existingIdx
          ? {
              ...c,
              value: parsedVal,
              rounds: parsedRounds !== null ? parsedRounds : c.rounds,
            }
          : c
      );
    } else {
      nextConds = [
        ...combatant.conditions,
        {
          id: `${Date.now()}-${Math.random()}`,
          name: trimmed,
          value: parsedVal,
          rounds: parsedRounds,
        },
      ];
    }

    onUpdate(combatant.instanceId, { conditions: nextConds });
    setAddingCond(false);
    setCondRounds('');
  };

  const adjustConditionValue = (condId: string, delta: number) => {
    const nextConds = combatant.conditions
      .map((c) => {
        if (c.id !== condId) return c;
        const nextVal = (c.value || 1) + delta;
        return nextVal <= 0 ? null : { ...c, value: nextVal };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);
    onUpdate(combatant.instanceId, { conditions: nextConds });
  };

  const removeCondition = (condId: string) => {
    onUpdate(combatant.instanceId, {
      conditions: combatant.conditions.filter((c) => c.id !== condId),
    });
  };

  const hasLinkedStatblock = Boolean(combatant.creatureId || combatant.hazardId);
  const showSecondLine = combatant.conditions.length > 0 || addingCond;
  const acInfo = calcEffectiveAc(combatant.ac, combatant.conditions);
  const selectedPreset = COMMON_CONDITIONS.find(
    (c) => c.name.toLowerCase() === condName.toLowerCase()
  );

  return (
    <div
      className={`group border-b border-[#DDD9D0] px-3 py-2 transition-colors ${
        isActive ? 'bg-[#F5EFE0]' : 'bg-[#FDFCFA] hover:bg-[#F5F4F0]'
      }`}
    >
      {/* Primary compact combat row */}
      <div className="flex items-center gap-2.5">
        <input
          type="number"
          aria-label={`Initiative for ${combatant.name}`}
          value={combatant.initiative}
          onChange={(e) =>
            onUpdate(combatant.instanceId, { initiative: parseInt(e.target.value, 10) || 0 })
          }
          className={`w-8 h-7 text-center tabular font-bold text-xs rounded-[2px] border focus:outline-none focus:border-[#1A1918] shrink-0 ${
            isActive
              ? 'bg-[#8C2318] border-[#8C2318] text-[#FAF8F4]'
              : 'bg-[#F2F0EB] border-[#CFCBC2] text-[#1A1918]'
          }`}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (combatant.creatureId) onSelectCreature(combatant.creatureId);
                  else if (combatant.hazardId) onSelectHazard(combatant.hazardId);
                }}
                className={`text-[13.5px] font-semibold truncate text-left leading-tight ${
                  hasLinkedStatblock
                    ? 'text-[#1A1918] hover:text-[#8C2318] cursor-pointer'
                    : 'text-[#254D3E] cursor-default'
                }`}
              >
                {combatant.name}
              </button>
              {combatant.isPC && (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-[#254D3E]/80 shrink-0">
                  PC
                </span>
              )}
              {combatant.isHazard && (
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-[#7A5412] shrink-0">
                  HZD
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 tabular text-xs">
              {combatant.hardness !== undefined && (
                <span title="Hardness" className="text-[11px] text-[#7A5412]">
                  HDN <strong className="font-semibold">{combatant.hardness}</strong>
                </span>
              )}
              <span
                title={acInfo.summary}
                className={`text-[#69655D] ${acInfo.delta !== 0 ? 'cursor-help' : ''}`}
              >
                AC{' '}
                <strong
                  className={
                    acInfo.delta < 0
                      ? 'text-[#8C2318] font-bold'
                      : acInfo.delta > 0
                      ? 'text-[#254D3E] font-bold'
                      : 'text-[#1A1918] font-semibold'
                  }
                >
                  {acInfo.effectiveAc}
                </strong>
                {acInfo.delta !== 0 && (
                  <span
                    className={`ml-0.5 text-[10px] font-medium ${
                      acInfo.delta < 0 ? 'text-[#8C2318]/85' : 'text-[#254D3E]/85'
                    }`}
                  >
                    ({acInfo.delta > 0 ? `+${acInfo.delta}` : acInfo.delta})
                  </span>
                )}
              </span>

              {editingHp ? (
                <form onSubmit={applyHpChange} className="inline-flex">
                  <input
                    ref={hpInputRef}
                    type="text"
                    value={hpDelta}
                    onChange={(e) => setHpDelta(e.target.value)}
                    onBlur={commitHpChange}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setHpDelta('');
                        setEditingHp(false);
                      }
                    }}
                    placeholder="-5/+4/t5"
                    aria-label={`Adjust HP for ${combatant.name}`}
                    className="w-16 px-1.5 py-0.5 text-xs tabular rounded-[2px] bg-[#FFFFFF] border border-[#1A1918] text-[#1A1918] placeholder:text-[#969187] focus:outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingHp(true)}
                  title="Click to adjust HP (-5 damage, +4 heal, t5 temp HP, or exact)"
                  className="px-1 py-0.5 -mx-1 rounded-[2px] hover:bg-[#E7E3DA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <strong
                    className={
                      combatant.hp === 0
                        ? 'text-[#8C2318]'
                        : hpPct <= 25
                        ? 'text-[#8C2318]'
                        : 'text-[#1A1918]'
                    }
                  >
                    {combatant.hp}
                  </strong>
                  <span className="text-[#78746B]">/{combatant.maxHp}</span>
                  {combatant.tempHp > 0 && (
                    <span className="ml-1 text-[#243B5A] font-semibold">+{combatant.tempHp}t</span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Slim integrated HP bar + hover-revealed row actions */}
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1 h-1 bg-[#E5E1D8] overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hpPct > 50 ? 'bg-[#2C523D]' : hpPct > 25 ? 'bg-[#B07A12]' : 'bg-[#8C2318]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {combatant.hp === 0 && (
              <span className="text-[10px] font-bold uppercase tracking-[0.05em] text-[#8C2318] shrink-0">
                {combatant.isPC ? 'Dying' : 'Down'}
              </span>
            )}

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                onClick={() => setAddingCond((v) => !v)}
                title="Add Condition"
                aria-label={`Add condition to ${combatant.name}`}
                className="p-0.5 text-[#69655D] hover:text-[#1A1918] hover:bg-[#E5E1D8] rounded-[2px] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(combatant.instanceId)}
                title="Remove from Initiative"
                aria-label={`Remove ${combatant.name}`}
                className="p-0.5 text-[#69655D] hover:text-[#8C2318] hover:bg-[#F5E4E1] rounded-[2px] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Conditions row: rendered only when conditions exist or user is adding one */}
      {showSecondLine && (
        <div className="mt-1.5 pl-[42px] flex flex-wrap items-center gap-1">
          {combatant.conditions.map((cond) => {
            const matchedRule = lookupRuleTerm(cond.name, rulesMap);
            return (
              <span
                key={cond.id}
                onMouseEnter={matchedRule ? (e) => onHoverRule(matchedRule, e, 0) : undefined}
                onMouseLeave={matchedRule ? onLeaveRule : undefined}
                className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-[2px] text-[11px] bg-[#F7EEDB] border border-[#D4BC8B] text-[#66460F]"
              >
                <button
                  type="button"
                  onClick={() => matchedRule && onPinRule(matchedRule)}
                  className="font-medium hover:underline cursor-pointer"
                >
                  {cond.name}
                  {cond.value ? ` ${cond.value}` : ''}
                </button>
                {cond.value !== null && (
                  <span className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => adjustConditionValue(cond.id, -1)}
                      title="Decrease value"
                      aria-label={`Decrease ${cond.name}`}
                      className="text-[10px] px-0.5 text-[#7A5412] hover:text-[#1A1918] cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustConditionValue(cond.id, 1)}
                      title="Increase value"
                      aria-label={`Increase ${cond.name}`}
                      className="text-[10px] px-0.5 text-[#7A5412] hover:text-[#1A1918] cursor-pointer"
                    >
                      +
                    </button>
                  </span>
                )}
                {cond.rounds !== null && (
                  <span className="tabular text-[10px] text-[#7A5412] border-l border-[#D4BC8B] pl-1">
                    {cond.rounds}r
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeCondition(cond.id)}
                  aria-label={`Remove ${cond.name}`}
                  className="text-[#7A5412] hover:text-[#8C2318] cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            );
          })}

          {addingCond && (
            <form onSubmit={handleAddCondition} className="w-full mt-1 flex flex-wrap items-center gap-1">
              <select
                value={condName}
                onChange={(e) => {
                  setCondName(e.target.value);
                  const preset = COMMON_CONDITIONS.find((c) => c.name === e.target.value);
                  setCondVal(preset?.valued ? '1' : '');
                }}
                className="text-xs rounded-[2px] bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] px-1.5 py-0.5 focus:outline-none focus:border-[#1A1918]"
              >
                {COMMON_CONDITIONS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              {(!selectedPreset || selectedPreset.valued) && (
                <input
                  type="number"
                  min="1"
                  value={condVal}
                  onChange={(e) => setCondVal(e.target.value)}
                  placeholder="Val"
                  aria-label="Condition value"
                  className="w-10 text-xs tabular rounded-[2px] bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] px-1 py-0.5"
                />
              )}
              <input
                type="number"
                min="1"
                value={condRounds}
                onChange={(e) => setCondRounds(e.target.value)}
                placeholder="Rnds"
                className="w-11 text-xs tabular rounded-[2px] bg-[#FFFFFF] border border-[#CFCBC2] text-[#1A1918] px-1 py-0.5"
              />
              <button
                type="submit"
                aria-label="Confirm condition"
                className="p-1 rounded-[2px] bg-[#1A1918] hover:bg-[#383632] text-[#FAF8F4] cursor-pointer"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setAddingCond(false)}
                aria-label="Cancel condition"
                className="p-1 rounded-[2px] bg-[#E5E1D8] hover:bg-[#CFCBC2] text-[#524E47] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
