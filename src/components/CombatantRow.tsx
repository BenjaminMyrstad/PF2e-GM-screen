import React, { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { COMMON_CONDITIONS } from '../data/starterData';
import type { Combatant } from '../types/pf2e';
import { lookupRuleTerm } from '../utils/pf2eHelpers';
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
  const [hpDelta, setHpDelta] = useState('');
  const [addingCond, setAddingCond] = useState(false);
  const [condName, setCondName] = useState('Frightened');
  const [condVal, setCondVal] = useState('1');
  const [condRounds, setCondRounds] = useState('');

  const hpPct = Math.max(0, Math.min(100, (combatant.hp / Math.max(1, combatant.maxHp)) * 100));

  const applyHpChange = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = hpDelta.trim();
    if (!raw) return;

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
  };

  const handleAddCondition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!condName.trim()) return;
    const preset = COMMON_CONDITIONS.find((c) => c.name.toLowerCase() === condName.toLowerCase());
    const parsedVal = preset?.valued || condVal ? parseInt(condVal, 10) || null : null;
    const parsedRounds = condRounds ? parseInt(condRounds, 10) || null : null;

    const nextConds = [
      ...combatant.conditions,
      {
        id: `${Date.now()}-${Math.random()}`,
        name: condName.trim(),
        value: parsedVal,
        rounds: parsedRounds,
      },
    ];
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
  const roleLabel = combatant.isPC ? 'PC' : combatant.isHazard ? 'Hazard' : 'NPC';
  const roleColor = combatant.isPC
    ? 'text-[#2B5B4C]'
    : combatant.isHazard
    ? 'text-[#6B4A10]'
    : 'text-[#8C2318]';

  return (
    <div
      className={`border-b border-[#E0DBD1] px-3.5 py-2.5 transition-colors ${
        isActive
          ? 'bg-[#F8F3E6] ring-1 ring-inset ring-[#1C1B19]/15'
          : 'bg-[#FFFFFF] hover:bg-[#FAF9F6]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <input
          type="number"
          aria-label="Initiative"
          value={combatant.initiative}
          onChange={(e) =>
            onUpdate(combatant.instanceId, { initiative: parseInt(e.target.value, 10) || 0 })
          }
          className={`w-10 text-center tabular font-bold text-sm py-1 rounded-sm border focus:outline-none focus:border-[#1C1B19] ${
            isActive
              ? 'bg-[#8C2318] border-[#8C2318] text-[#FAF9F6]'
              : 'bg-[#F6F4EE] border-[#D6D0C4] text-[#1C1B19]'
          }`}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (combatant.creatureId) onSelectCreature(combatant.creatureId);
                else if (combatant.hazardId) onSelectHazard(combatant.hazardId);
              }}
              className={`font-bold text-sm truncate text-left ${
                hasLinkedStatblock
                  ? 'text-[#1C1B19] hover:text-[#8C2318] cursor-pointer underline decoration-[#D6D0C4] underline-offset-2'
                  : 'text-[#2B5B4C] cursor-default'
              }`}
            >
              {combatant.name}
            </button>
            <span className="text-[#C8C2B6]" aria-hidden="true">
              ·
            </span>
            <span className={`font-display text-[11px] uppercase tracking-wider font-bold ${roleColor}`}>
              {roleLabel}
            </span>
            {isActive && (
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C2318] ml-auto shrink-0">
                Active
              </span>
            )}
          </div>
        </div>

        <div className="tabular text-xs text-[#57534C] shrink-0 flex items-center gap-1.5">
          {combatant.hardness !== undefined && (
            <span title="Hardness" className="text-[11px] text-[#6B4A10]">
              <span className="text-[9px] font-semibold uppercase mr-0.5">HDN</span>
              <strong>{combatant.hardness}</strong>
            </span>
          )}
          <span title="Armor Class">
            <span className="text-[10px] font-semibold text-[#78736A] uppercase mr-0.5">AC</span>
            <strong className="text-[#1C1B19]">{combatant.ac}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onRemove(combatant.instanceId)}
          title="Remove from Initiative"
          className="text-[#9E988E] hover:text-[#8C2318] p-0.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2.5">
        <div className="flex-1">
          <div className="flex items-baseline justify-between text-xs mb-1 tabular">
            <span className="font-bold text-[#1C1B19]">
              {combatant.hp}
              <span className="text-[#78736A] font-normal">/{combatant.maxHp}</span>
              {combatant.tempHp > 0 && (
                <span className="ml-1.5 text-[#273E63] font-semibold">+{combatant.tempHp}t</span>
              )}
            </span>
            {combatant.hp === 0 && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C2318]">
                {combatant.isPC ? 'Dying' : 'Defeated'}
              </span>
            )}
          </div>
          <div className="h-1.5 w-full bg-[#ECE8DF] overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                hpPct > 50 ? 'bg-[#2B5B4C]' : hpPct > 25 ? 'bg-[#B47B09]' : 'bg-[#8C2318]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <form onSubmit={applyHpChange} className="flex items-center">
          <input
            type="text"
            value={hpDelta}
            onChange={(e) => setHpDelta(e.target.value)}
            placeholder="-5 / +4"
            title="Type -8 for damage, +5 for healing, t5 for temp HP, or exact number, then Enter"
            className="w-16 px-1.5 py-0.5 text-xs tabular rounded-sm bg-[#F6F4EE] border border-[#D6D0C4] text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none focus:border-[#1C1B19] focus:bg-[#FFFFFF]"
          />
        </form>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {combatant.conditions.map((cond) => {
          const matchedRule = lookupRuleTerm(cond.name, rulesMap);
          return (
            <span
              key={cond.id}
              onMouseEnter={matchedRule ? (e) => onHoverRule(matchedRule, e, 0) : undefined}
              onMouseLeave={matchedRule ? onLeaveRule : undefined}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[11px] bg-[#FAF4E6] border border-[#D8BE87] text-[#6B4A10]"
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
                <button
                  type="button"
                  onClick={() => adjustConditionValue(cond.id, -1)}
                  title="Decrease value"
                  className="text-[10px] px-0.5 text-[#8A6118] hover:text-[#1C1B19] cursor-pointer"
                >
                  −
                </button>
              )}
              {cond.rounds !== null && (
                <span className="tabular text-[10px] text-[#8A6118] border-l border-[#D8BE87] pl-1">
                  {cond.rounds}r
                </span>
              )}
              <button
                type="button"
                onClick={() => removeCondition(cond.id)}
                className="text-[#8A6118] hover:text-[#8C2318] cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          );
        })}

        {!addingCond ? (
          <button
            type="button"
            onClick={() => setAddingCond(true)}
            className="text-[11px] text-[#78736A] hover:text-[#1C1B19] px-1.5 py-0.5 rounded-[2px] border border-dashed border-[#D6D0C4] hover:border-[#78736A] transition-colors cursor-pointer"
          >
            + Condition
          </button>
        ) : (
          <form onSubmit={handleAddCondition} className="w-full mt-1 flex flex-wrap items-center gap-1">
            <select
              value={condName}
              onChange={(e) => {
                setCondName(e.target.value);
                const preset = COMMON_CONDITIONS.find((c) => c.name === e.target.value);
                setCondVal(preset?.valued ? '1' : '');
              }}
              className="text-xs rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] px-1.5 py-1 focus:outline-none focus:border-[#1C1B19]"
            >
              {COMMON_CONDITIONS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={condVal}
              onChange={(e) => setCondVal(e.target.value)}
              placeholder="Val"
              className="w-11 text-xs tabular rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] px-1.5 py-1"
            />
            <input
              type="number"
              min="1"
              value={condRounds}
              onChange={(e) => setCondRounds(e.target.value)}
              placeholder="Rnds"
              className="w-12 text-xs tabular rounded-sm bg-[#FFFFFF] border border-[#D6D0C4] text-[#1C1B19] px-1.5 py-1"
            />
            <button
              type="submit"
              className="p-1 rounded-sm bg-[#1C1B19] hover:bg-[#3A3834] text-[#FAF9F6] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAddingCond(false)}
              className="p-1 rounded-sm bg-[#ECE8DF] hover:bg-[#D6D0C4] text-[#57534C] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
