import React, { useState } from 'react';
import { Swords, X } from 'lucide-react';
import type {
  Creature,
  Equipment,
  Feat,
  Hazard,
  RuleEntry,
  Spell,
  TableEntry,
} from '../types/pf2e';
import { fmtMod, lookupRuleTerm } from '../utils/pf2eHelpers';
import { ActionIcon, CastIndicator, TraitBadge } from './ActionIcons';
import { RichText, type TooltipHandlers } from './RichText';

const SIZE_LABELS: Record<Creature['size'], string> = {
  tiny: 'Tiny',
  sm: 'Small',
  med: 'Medium',
  lg: 'Large',
  huge: 'Huge',
  grg: 'Gargantuan',
};

export const CreatureCard: React.FC<
  TooltipHandlers & {
    creature: Creature;
    isHighlighted: boolean;
    onUnpin: () => void;
    onAddToInitiative: (creature: Creature) => void;
  }
> = ({
  creature,
  isHighlighted,
  onUnpin,
  onAddToInitiative,
  rulesMap,
  onHoverRule,
  onLeaveRule,
  onPinRule,
}) => (
  <article
    className={`flex flex-col rounded-sm border bg-[#FFFFFF] transition-colors ${
      isHighlighted ? 'border-[#8C2318] ring-1 ring-[#8C2318]/25' : 'border-[#D6D0C4]'
    }`}
  >
    <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
      <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
        <div className="min-w-0">
          <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
            {creature.name}
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#1C1B19] tabular whitespace-nowrap">
            Creature {creature.level}
          </span>
          <div className="flex items-center gap-0.5 pl-1 border-l border-[#D6D0C4]">
            <button
              type="button"
              onClick={() => onAddToInitiative(creature)}
              title="Roll Initiative & Add to Combat"
              className="p-1 rounded-sm text-[#57534C] hover:text-[#8C2318] hover:bg-[#FBF2F0] transition-colors cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin Card"
              className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-2">
        <div className="flex flex-wrap gap-1">
          {creature.rarity !== 'common' && <TraitBadge trait={creature.rarity} variant="rarity" />}
          <TraitBadge trait={SIZE_LABELS[creature.size] || creature.size} variant="size" />
          {creature.traits.map((t) => (
            <TraitBadge
              key={t}
              trait={t}
              rulesMap={rulesMap}
              onHoverRule={onHoverRule}
              onLeaveRule={onLeaveRule}
              onPinRule={onPinRule}
            />
          ))}
        </div>
        <span className="text-[11px] text-[#78736A] italic shrink-0">{creature.source}</span>
      </div>
    </div>

    <div className="grid grid-cols-5 divide-x divide-[#E0DBD1] border-b border-[#D6D0C4] bg-[#F6F4EE]/70 text-center tabular">
      <div className="py-1.5 px-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">AC</div>
        <div className="text-base font-bold text-[#1C1B19] leading-tight">
          {creature.defenses.ac}
        </div>
      </div>
      <div className="py-1.5 px-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">Fort</div>
        <div className="text-sm font-semibold text-[#1C1B19] leading-tight mt-0.5">
          {fmtMod(creature.defenses.fort)}
        </div>
      </div>
      <div className="py-1.5 px-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">Ref</div>
        <div className="text-sm font-semibold text-[#1C1B19] leading-tight mt-0.5">
          {fmtMod(creature.defenses.ref)}
        </div>
      </div>
      <div className="py-1.5 px-1">
        <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">Will</div>
        <div className="text-sm font-semibold text-[#1C1B19] leading-tight mt-0.5">
          {fmtMod(creature.defenses.will)}
        </div>
      </div>
      <div className="py-1.5 px-1 bg-[#FBF2F0]/70">
        <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#8C2318]">HP</div>
        <div className="text-base font-bold text-[#8C2318] leading-tight">
          {creature.defenses.hp}
        </div>
      </div>
    </div>

    <div className="p-4 text-[13.5px] leading-snug space-y-2.5 text-[#2E2C28] tabular">
      <div className="space-y-1">
        <div>
          <span className="font-bold text-[#1C1B19]">Perception</span>{' '}
          <span className="font-semibold">{fmtMod(creature.perception.mod)}</span>
          {creature.perception.senses.length > 0 && (
            <span className="text-[#57534C]">; {creature.perception.senses.join(', ')}</span>
          )}
        </div>

        {creature.languages.length > 0 && (
          <div>
            <span className="font-bold text-[#1C1B19]">Languages</span>{' '}
            <span className="text-[#57534C]">{creature.languages.join(', ')}</span>
          </div>
        )}

        {Object.keys(creature.skills).length > 0 && (
          <div>
            <span className="font-bold text-[#1C1B19]">Skills</span>{' '}
            {Object.entries(creature.skills).map(([k, v], i) => (
              <React.Fragment key={k}>
                {i > 0 && ', '}
                <span className="capitalize">{k}</span>{' '}
                <span className="font-semibold">{fmtMod(v)}</span>
              </React.Fragment>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-[13px] text-[#57534C]">
          {Object.entries(creature.attributes).map(([attr, val]) => (
            <span key={attr}>
              <strong className="capitalize text-[#1C1B19] font-bold">{attr}</strong> {fmtMod(val)}
            </span>
          ))}
        </div>
      </div>

      {(creature.defenses.immunities.length > 0 ||
        creature.defenses.resistances.length > 0 ||
        creature.defenses.weaknesses.length > 0 ||
        creature.defenses.hpDetails ||
        creature.defenses.acDetails) && (
        <div className="pt-2 border-t border-[#E8E3D9] text-xs space-y-0.5">
          {creature.defenses.acDetails && (
            <div>
              <span className="font-bold text-[#1C1B19]">Special AC</span>{' '}
              <span className="text-[#57534C]">{creature.defenses.acDetails}</span>
            </div>
          )}
          {creature.defenses.hpDetails && (
            <div>
              <span className="font-bold text-[#1C1B19]">Special HP</span>{' '}
              <span className="text-[#57534C]">{creature.defenses.hpDetails}</span>
            </div>
          )}
          {creature.defenses.immunities.length > 0 && (
            <div>
              <span className="font-bold text-[#1C1B19]">Immunities</span>{' '}
              <span className="text-[#57534C]">{creature.defenses.immunities.join(', ')}</span>
            </div>
          )}
          {creature.defenses.resistances.length > 0 && (
            <div>
              <span className="font-bold text-[#1C1B19]">Resistances</span>{' '}
              <span className="text-[#57534C]">
                {creature.defenses.resistances
                  .map(
                    (r) =>
                      `${r.type} ${r.value}${
                        r.exceptions?.length ? ` (except ${r.exceptions.join(', ')})` : ''
                      }`
                  )
                  .join(', ')}
              </span>
            </div>
          )}
          {creature.defenses.weaknesses.length > 0 && (
            <div>
              <span className="font-bold text-[#8C2318]">Weaknesses</span>{' '}
              <span className="text-[#8C2318]">
                {creature.defenses.weaknesses.map((w) => `${w.type} ${w.value}`).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-[#E8E3D9] space-y-1.5">
        <div>
          <span className="font-bold text-[#1C1B19]">Speed</span>{' '}
          <span>{creature.speeds.land} feet</span>
          {creature.speeds.other.length > 0 &&
            `, ${creature.speeds.other.map((s) => `${s.type} ${s.value} feet`).join(', ')}`}
        </div>

        {creature.strikes.map((strike, idx) => (
          <div key={idx} className="leading-snug">
            <span className="font-bold capitalize text-[#1C1B19]">{strike.type}</span>{' '}
            <ActionIcon type={1} className="h-3.5 w-auto text-[#1C1B19] -mt-0.5 mx-0.5" />
            <span className="font-semibold text-[#1C1B19]">{strike.name}</span>{' '}
            <span className="font-bold text-[#8C2318]">{fmtMod(strike.bonus)}</span>
            {strike.traits.length > 0 && (
              <span className="text-[#57534C]">
                {' '}
                (
                {strike.traits.map((t, ti) => {
                  const matched = lookupRuleTerm(t, rulesMap);
                  return (
                    <React.Fragment key={t}>
                      {ti > 0 && ', '}
                      {matched ? (
                        <button
                          type="button"
                          onMouseEnter={(e) => onHoverRule(matched, e, 0)}
                          onMouseLeave={onLeaveRule}
                          onClick={() => onPinRule(matched)}
                          className="underline decoration-dotted decoration-[#8C2318]/60 text-[#8C2318] hover:bg-[#FBF2F0] rounded-xs cursor-pointer"
                        >
                          {t}
                        </button>
                      ) : (
                        <span>{t}</span>
                      )}
                    </React.Fragment>
                  );
                })}
                )
              </span>
            )}
            , <span className="font-bold text-[#1C1B19]">Damage</span>{' '}
            <span className="text-[#2E2C28]">{strike.damage}</span>
          </div>
        ))}
      </div>

      {creature.spellcasting && creature.spellcasting.length > 0 && (
        <div className="pt-2 border-t border-[#E8E3D9] space-y-2">
          {creature.spellcasting.map((sc, scIdx) => (
            <div key={scIdx} className="space-y-1">
              <div>
                <span className="font-bold text-[#1C1B19]">{sc.name}</span>{' '}
                <span className="font-bold text-[#273E63]">DC {sc.dc}</span>
                {sc.attack !== undefined && (
                  <span className="text-[#57534C]">
                    , attack <strong className="text-[#273E63]">{fmtMod(sc.attack)}</strong>
                  </span>
                )}
              </div>
              <div className="pl-2.5 space-y-0.5 text-[13px]">
                {sc.spells.map((row, rIdx) => (
                  <div key={rIdx}>
                    <span className="font-semibold text-[#1C1B19]">{row.label}</span>{' '}
                    {row.list.map((spName, spIdx) => (
                      <React.Fragment key={spName}>
                        {spIdx > 0 && ', '}
                        <RichText
                          text={`[[${spName}]]`}
                          rulesMap={rulesMap}
                          onHoverRule={onHoverRule}
                          onLeaveRule={onLeaveRule}
                          onPinRule={onPinRule}
                          depth={0}
                        />
                      </React.Fragment>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {creature.abilities.length > 0 && (
        <div className="pt-2 border-t border-[#E8E3D9] space-y-2">
          {creature.abilities.map((ab, idx) => (
            <div key={idx} className="leading-relaxed">
              <span className="font-bold text-[#1C1B19]">{ab.name}</span>{' '}
              <ActionIcon
                type={ab.actions || ab.actionType}
                className="h-3.5 w-auto text-[#1C1B19] -mt-0.5 mr-1"
              />
              {ab.traits.length > 0 && (
                <span className="text-xs text-[#78736A] mr-1">({ab.traits.join(', ')})</span>
              )}
              <RichText
                text={ab.description}
                rulesMap={rulesMap}
                onHoverRule={onHoverRule}
                onLeaveRule={onLeaveRule}
                onPinRule={onPinRule}
                depth={0}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  </article>
);

export const SpellCard: React.FC<
  TooltipHandlers & {
    spell: Spell;
    onUnpin: () => void;
  }
> = ({ spell, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const rankLabel =
    spell.rank === 0 ? 'Cantrip 1' : spell.isFocus ? `Focus ${spell.rank}` : `Spell ${spell.rank}`;

  return (
    <article className="flex flex-col rounded-sm border border-[#D6D0C4] bg-[#FFFFFF]">
      <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
              {spell.name}
            </h3>
            <CastIndicator cast={spell.cast} className="h-4 w-auto text-[#1C1B19]" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#273E63] tabular whitespace-nowrap">
              {rankLabel}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin Spell"
              className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {(spell.traits || []).map((t) => (
              <TraitBadge
                key={t}
                trait={t}
                rulesMap={rulesMap}
                onHoverRule={onHoverRule}
                onLeaveRule={onLeaveRule}
                onPinRule={onPinRule}
              />
            ))}
          </div>
          <span className="text-[11px] text-[#78736A] italic shrink-0">{spell.source}</span>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-[#F6F4EE]/70 border-b border-[#E0DBD1] text-[13px] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 tabular">
        {spell.traditions && spell.traditions.length > 0 && (
          <div className="capitalize">
            <span className="font-bold text-[#1C1B19]">Traditions</span>{' '}
            <span className="text-[#57534C]">{spell.traditions.join(', ')}</span>
          </div>
        )}
        {spell.range && (
          <div>
            <span className="font-bold text-[#1C1B19]">Range</span>{' '}
            <span className="text-[#2E2C28]">{spell.range}</span>
          </div>
        )}
        {spell.area && (
          <div>
            <span className="font-bold text-[#1C1B19]">Area</span>{' '}
            <span className="text-[#2E2C28]">{spell.area}</span>
          </div>
        )}
        {spell.targets && (
          <div>
            <span className="font-bold text-[#1C1B19]">Targets</span>{' '}
            <span className="text-[#2E2C28]">{spell.targets}</span>
          </div>
        )}
        {spell.defense && (
          <div>
            <span className="font-bold text-[#1C1B19]">Defense</span>{' '}
            <span className="font-semibold text-[#8C2318]">{spell.defense}</span>
          </div>
        )}
        {spell.duration && (
          <div>
            <span className="font-bold text-[#1C1B19]">Duration</span>{' '}
            <span className="text-[#2E2C28]">{spell.duration}</span>
          </div>
        )}
      </div>

      <div className="p-4 text-[13.5px] text-[#2E2C28] leading-relaxed space-y-3 tabular">
        <div className="whitespace-pre-line">
          <RichText
            text={spell.description}
            rulesMap={rulesMap}
            onHoverRule={onHoverRule}
            onLeaveRule={onLeaveRule}
            onPinRule={onPinRule}
            depth={0}
          />
        </div>

        {spell.heightened && spell.heightened.length > 0 && (
          <div className="pt-2.5 border-t border-[#E0DBD1] bg-[#FAF9F6] -mx-4 -mb-4 px-4 py-3 space-y-1.5 text-[13px]">
            {spell.heightened.map((h, idx) => (
              <div key={idx}>
                <span className="font-bold text-[#273E63]">Heightened ({h.interval})</span>{' '}
                <RichText
                  text={h.text}
                  rulesMap={rulesMap}
                  onHoverRule={onHoverRule}
                  onLeaveRule={onLeaveRule}
                  onPinRule={onPinRule}
                  depth={0}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
};

export const FeatCard: React.FC<
  TooltipHandlers & {
    feat: Feat;
    onUnpin: () => void;
  }
> = ({ feat, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const hasMeta = feat.prerequisites || feat.frequency || feat.trigger || feat.requirements;

  return (
    <article className="flex flex-col rounded-sm border border-[#D6D0C4] bg-[#FFFFFF]">
      <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
              {feat.name}
            </h3>
            <ActionIcon type={feat.actions} className="h-4 w-auto text-[#1C1B19]" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#2B5B4C] tabular whitespace-nowrap">
              Feat {feat.level}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin Feat"
              className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {feat.featType && <TraitBadge trait={feat.featType} variant="size" />}
            {(feat.traits || []).map((t) => (
              <TraitBadge
                key={t}
                trait={t}
                rulesMap={rulesMap}
                onHoverRule={onHoverRule}
                onLeaveRule={onLeaveRule}
                onPinRule={onPinRule}
              />
            ))}
          </div>
          <span className="text-[11px] text-[#78736A] italic shrink-0">{feat.source}</span>
        </div>
      </div>

      {hasMeta && (
        <div className="px-4 py-2.5 bg-[#F6F4EE]/70 border-b border-[#E0DBD1] text-[13px] space-y-1 tabular">
          {feat.prerequisites && (
            <div>
              <span className="font-bold text-[#1C1B19]">Prerequisites</span>{' '}
              <span className="text-[#2E2C28]">{feat.prerequisites}</span>
            </div>
          )}
          {feat.frequency && (
            <div>
              <span className="font-bold text-[#1C1B19]">Frequency</span>{' '}
              <span className="text-[#2E2C28]">{feat.frequency}</span>
            </div>
          )}
          {feat.requirements && (
            <div>
              <span className="font-bold text-[#1C1B19]">Requirements</span>{' '}
              <span className="text-[#2E2C28]">{feat.requirements}</span>
            </div>
          )}
          {feat.trigger && (
            <div>
              <span className="font-bold text-[#8C2318]">Trigger</span>{' '}
              <span className="text-[#2E2C28]">{feat.trigger}</span>
            </div>
          )}
        </div>
      )}

      <div className="p-4 text-[13.5px] text-[#2E2C28] leading-relaxed whitespace-pre-line tabular">
        <RichText
          text={feat.description}
          rulesMap={rulesMap}
          onHoverRule={onHoverRule}
          onLeaveRule={onLeaveRule}
          onPinRule={onPinRule}
          depth={0}
        />
      </div>
    </article>
  );
};

export const EquipmentCard: React.FC<
  TooltipHandlers & {
    item: Equipment;
    onUnpin: () => void;
  }
> = ({ item, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const hasStats = Boolean(item.stats && Object.keys(item.stats).length > 0);
  const typeLabel = item.itemType ? item.itemType : 'item';

  return (
    <article className="flex flex-col rounded-sm border border-[#D6D0C4] bg-[#FFFFFF]">
      <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
              {item.name}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#6B4A10] tabular whitespace-nowrap">
              Item {item.level}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin Item"
              className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {item.rarity && item.rarity !== 'common' && (
              <TraitBadge trait={item.rarity} variant="rarity" />
            )}
            <TraitBadge trait={typeLabel} variant="size" />
            {(item.traits || [])
              .filter((t) => t !== item.rarity)
              .map((t) => (
                <TraitBadge
                  key={t}
                  trait={t}
                  rulesMap={rulesMap}
                  onHoverRule={onHoverRule}
                  onLeaveRule={onLeaveRule}
                  onPinRule={onPinRule}
                />
              ))}
          </div>
          <span className="text-[11px] text-[#78736A] italic shrink-0">{item.source}</span>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-[#F6F4EE]/70 border-b border-[#E0DBD1] text-[13px] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 tabular">
        {item.price && (
          <div>
            <span className="font-bold text-[#1C1B19]">Price</span>{' '}
            <span className="text-[#2E2C28]">{item.price}</span>
          </div>
        )}
        {item.bulk !== undefined && (
          <div>
            <span className="font-bold text-[#1C1B19]">Bulk</span>{' '}
            <span className="text-[#2E2C28]">{item.bulk}</span>
          </div>
        )}
        {item.usage && (
          <div>
            <span className="font-bold text-[#1C1B19]">Usage</span>{' '}
            <span className="text-[#57534C]">{item.usage}</span>
          </div>
        )}
        {item.activate && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-[#1C1B19]">Activate</span>
            <CastIndicator cast={item.activate.actions} className="h-3.5 w-auto text-[#1C1B19]" />
            {item.activate.traits && item.activate.traits.length > 0 && (
              <span className="text-xs text-[#78736A]">({item.activate.traits.join(', ')})</span>
            )}
          </div>
        )}
      </div>

      {hasStats && item.stats && (
        <div className="px-4 py-2 bg-[#FAF4E6]/60 border-b border-[#E0DBD1] text-xs flex flex-wrap gap-x-4 gap-y-1 tabular">
          {item.stats.damage && (
            <span>
              <strong className="text-[#1C1B19]">Damage</strong> {item.stats.damage}
            </span>
          )}
          {item.stats.category && (
            <span>
              <strong className="text-[#1C1B19]">Category</strong> {item.stats.category}
            </span>
          )}
          {item.stats.acBonus !== undefined && (
            <span>
              <strong className="text-[#1C1B19]">AC Bonus</strong> +{item.stats.acBonus}
            </span>
          )}
          {item.stats.hardness !== undefined && (
            <span>
              <strong className="text-[#6B4A10]">Hardness</strong> {item.stats.hardness}
            </span>
          )}
          {item.stats.hp !== undefined && (
            <span>
              <strong className="text-[#8C2318]">HP (BT)</strong> {item.stats.hp}
              {item.stats.bt !== undefined ? ` (${item.stats.bt})` : ''}
            </span>
          )}
        </div>
      )}

      <div className="p-4 text-[13.5px] text-[#2E2C28] leading-relaxed whitespace-pre-line tabular">
        <RichText
          text={item.description}
          rulesMap={rulesMap}
          onHoverRule={onHoverRule}
          onLeaveRule={onLeaveRule}
          onPinRule={onPinRule}
          depth={0}
        />
      </div>
    </article>
  );
};

export const RuleCard: React.FC<
  TooltipHandlers & {
    rule: RuleEntry;
    onUnpin: () => void;
  }
> = ({ rule, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => (
  <article className="flex flex-col rounded-sm border border-[#D6D0C4] bg-[#FFFFFF]">
    <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
      <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
            {rule.name}
          </h3>
          <ActionIcon type={rule.actions} className="h-4 w-auto text-[#1C1B19]" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-[#57534C]">
            {rule.category}
          </span>
          <button
            type="button"
            onClick={onUnpin}
            title="Unpin Card"
            className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {rule.traits && rule.traits.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {rule.traits.map((t) => (
            <TraitBadge
              key={t}
              trait={t}
              rulesMap={rulesMap}
              onHoverRule={onHoverRule}
              onLeaveRule={onLeaveRule}
              onPinRule={onPinRule}
            />
          ))}
        </div>
      )}
    </div>

    <div className="p-4 text-[13.5px] text-[#2E2C28] leading-relaxed whitespace-pre-line tabular">
      <RichText
        text={rule.description}
        rulesMap={rulesMap}
        onHoverRule={onHoverRule}
        onLeaveRule={onLeaveRule}
        onPinRule={onPinRule}
        depth={0}
      />
      <div className="mt-3 pt-2 border-t border-[#ECE8DF] text-[11px] text-[#78736A] italic">
        Source: {rule.source}
      </div>
    </div>
  </article>
);

export const TableCard: React.FC<
  TooltipHandlers & {
    table: TableEntry;
    onUnpin: () => void;
  }
> = ({ table, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const [highlightedRows, setHighlightedRows] = useState<Record<string, boolean>>({});

  const toggleRow = (key: string) => {
    setHighlightedRows((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <article className="flex flex-col rounded-sm border border-[#D6D0C4] bg-[#FFFFFF]">
      <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
              {table.name}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#273E63] whitespace-nowrap">
              GM Table
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin Table"
              className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 mt-1.5">
          <span className="text-[11px] text-[#78736A]">Click any row to highlight during play</span>
          <span className="text-[11px] text-[#78736A] italic shrink-0">{table.source}</span>
        </div>
      </div>

      <div className="p-4 space-y-4 tabular">
        {table.sections.map((sec, sIdx) => (
          <div key={sIdx}>
            {sec.title && (
              <h4 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#8C2318] mb-1.5">
                {sec.title}
              </h4>
            )}
            <div className="overflow-x-auto border border-[#D6D0C4] rounded-[2px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F4EE] border-b border-[#D6D0C4] text-[#57534C]">
                    {sec.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-1.5 font-bold uppercase tracking-[0.04em] text-[10px] whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF]">
                  {sec.rows.map((row, rIdx) => {
                    const rowKey = `${sIdx}-${rIdx}`;
                    const isPinnedRow = Boolean(highlightedRows[rowKey]);
                    return (
                      <tr
                        key={rIdx}
                        onClick={() => toggleRow(rowKey)}
                        className={`cursor-pointer transition-colors ${
                          isPinnedRow
                            ? 'bg-[#FAF4E6] text-[#1C1B19]'
                            : rIdx % 2 === 1
                            ? 'bg-[#FAF9F6]/70 hover:bg-[#F6F4EE]'
                            : 'bg-[#FFFFFF] hover:bg-[#F6F4EE]'
                        }`}
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-2.5 py-1.5 align-top leading-snug ${
                              cIdx === 0 ? 'font-semibold text-[#1C1B19]' : 'text-[#2E2C28]'
                            }`}
                          >
                            <RichText
                              text={cell}
                              rulesMap={rulesMap}
                              onHoverRule={onHoverRule}
                              onLeaveRule={onLeaveRule}
                              onPinRule={onPinRule}
                              depth={0}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {sec.footnotes && sec.footnotes.length > 0 && (
              <div className="mt-1.5 space-y-0.5 text-[11px] text-[#57534C] leading-snug">
                {sec.footnotes.map((fn, fIdx) => (
                  <p key={fIdx}>
                    <RichText
                      text={fn}
                      rulesMap={rulesMap}
                      onHoverRule={onHoverRule}
                      onLeaveRule={onLeaveRule}
                      onPinRule={onPinRule}
                      depth={0}
                    />
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </article>
  );
};

export const HazardCard: React.FC<
  TooltipHandlers & {
    hazard: Hazard;
    isHighlighted: boolean;
    onUnpin: () => void;
    onAddToInitiative: (hazard: Hazard) => void;
  }
> = ({
  hazard,
  isHighlighted,
  onUnpin,
  onAddToInitiative,
  rulesMap,
  onHoverRule,
  onLeaveRule,
  onPinRule,
}) => {
  const isComplex = hazard.complexity === 'complex';
  const def = hazard.defenses;

  return (
    <article
      className={`flex flex-col rounded-sm border bg-[#FFFFFF] transition-colors ${
        isHighlighted ? 'border-[#B47B09] ring-1 ring-[#B47B09]/30' : 'border-[#D6D0C4]'
      }`}
    >
      <div className="px-4 pt-3.5 pb-2.5 bg-[#FAF9F6] border-b border-[#E0DBD1]">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1C1B19]">
          <div className="min-w-0 flex items-center gap-2">
            <h3 className="font-display text-[22px] font-bold uppercase tracking-[0.025em] text-[#1C1B19] leading-none truncate">
              {hazard.name}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#6B4A10] tabular whitespace-nowrap">
              Hazard {hazard.level}
            </span>
            <div className="flex items-center gap-0.5 pl-1 border-l border-[#D6D0C4]">
              {isComplex && (
                <button
                  type="button"
                  onClick={() => onAddToInitiative(hazard)}
                  title="Roll Stealth Initiative & Add Complex Hazard to Combat"
                  className="p-1 rounded-sm text-[#6B4A10] hover:text-[#1C1B19] hover:bg-[#FAF4E6] transition-colors cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onUnpin}
                title="Unpin Hazard"
                className="p-1 rounded-sm text-[#78736A] hover:text-[#1C1B19] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {hazard.rarity !== 'common' && <TraitBadge trait={hazard.rarity} variant="rarity" />}
            <TraitBadge trait={hazard.complexity} variant={isComplex ? 'rarity' : 'size'} />
            {hazard.traits.map((t) => (
              <TraitBadge
                key={t}
                trait={t}
                rulesMap={rulesMap}
                onHoverRule={onHoverRule}
                onLeaveRule={onLeaveRule}
                onPinRule={onPinRule}
              />
            ))}
          </div>
          <span className="text-[11px] text-[#78736A] italic shrink-0">{hazard.source}</span>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-[#FAF4E6]/60 border-b border-[#E0DBD1] text-[13px] space-y-1 tabular">
        <div>
          <span className="font-bold text-[#1C1B19]">Stealth</span>{' '}
          {hazard.stealth.mod !== undefined ? (
            <span className="font-bold text-[#6B4A10]">{fmtMod(hazard.stealth.mod)}</span>
          ) : (
            <span className="font-bold text-[#6B4A10]">DC {hazard.stealth.dc}</span>
          )}
          {hazard.stealth.minProficiency && (
            <span className="text-[#57534C]"> ({hazard.stealth.minProficiency})</span>
          )}
          {hazard.stealth.details && (
            <span className="text-[#57534C]"> {hazard.stealth.details}</span>
          )}
        </div>
        {hazard.disable && hazard.disable.length > 0 && (
          <div>
            <span className="font-bold text-[#1C1B19]">Disable</span>{' '}
            <span className="text-[#2E2C28]">{hazard.disable.join('; ')}</span>
          </div>
        )}
      </div>

      {def && (
        <div className="grid grid-cols-5 divide-x divide-[#E0DBD1] border-b border-[#D6D0C4] bg-[#F6F4EE]/70 text-center tabular">
          <div className="py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">AC</div>
            <div className="text-base font-bold text-[#1C1B19] leading-tight">{def.ac ?? '—'}</div>
          </div>
          <div className="py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">
              Hardness
            </div>
            <div className="text-sm font-semibold text-[#6B4A10] leading-tight mt-0.5">
              {def.hardness ?? '—'}
            </div>
          </div>
          <div className="py-1.5 px-1 bg-[#FBF2F0]/70">
            <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#8C2318]">
              HP (BT)
            </div>
            <div className="text-sm font-bold text-[#8C2318] leading-tight mt-0.5">
              {def.hp ?? '—'}
              {def.bt ? <span className="text-[11px] font-normal"> ({def.bt})</span> : ''}
            </div>
          </div>
          <div className="py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">
              Fort
            </div>
            <div className="text-sm font-semibold text-[#1C1B19] leading-tight mt-0.5">
              {def.fort !== undefined ? fmtMod(def.fort) : '—'}
            </div>
          </div>
          <div className="py-1.5 px-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#78736A]">
              Ref
            </div>
            <div className="text-sm font-semibold text-[#1C1B19] leading-tight mt-0.5">
              {def.ref !== undefined ? fmtMod(def.ref) : '—'}
            </div>
          </div>
        </div>
      )}

      <div className="p-4 text-[13.5px] leading-snug space-y-2.5 text-[#2E2C28] tabular">
        <p className="text-[#2E2C28] leading-relaxed">
          <span className="font-bold text-[#1C1B19]">Description</span> {hazard.description}
        </p>

        {def?.immunities && def.immunities.length > 0 && (
          <div className="pt-2 border-t border-[#E8E3D9] text-xs">
            <span className="font-bold text-[#1C1B19]">Immunities</span>{' '}
            <span className="text-[#57534C]">{def.immunities.join(', ')}</span>
          </div>
        )}

        {hazard.strikes && hazard.strikes.length > 0 && (
          <div className="pt-2 border-t border-[#E8E3D9] space-y-1.5">
            {hazard.strikes.map((strike, idx) => (
              <div key={idx} className="leading-snug">
                <span className="font-bold capitalize text-[#1C1B19]">{strike.type}</span>{' '}
                <ActionIcon type={1} className="h-3.5 w-auto text-[#1C1B19] -mt-0.5 mx-0.5" />
                <span className="font-semibold text-[#1C1B19]">{strike.name}</span>{' '}
                <span className="font-bold text-[#8C2318]">{fmtMod(strike.bonus)}</span>
                {strike.traits.length > 0 && (
                  <span className="text-[#57534C]">
                    {' '}
                    (
                    {strike.traits.map((t, ti) => {
                      const matched = lookupRuleTerm(t, rulesMap);
                      return (
                        <React.Fragment key={t}>
                          {ti > 0 && ', '}
                          {matched ? (
                            <button
                              type="button"
                              onMouseEnter={(e) => onHoverRule(matched, e, 0)}
                              onMouseLeave={onLeaveRule}
                              onClick={() => onPinRule(matched)}
                              className="underline decoration-dotted decoration-[#8C2318]/60 text-[#8C2318] hover:bg-[#FBF2F0] rounded-xs cursor-pointer"
                            >
                              {t}
                            </button>
                          ) : (
                            <span>{t}</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                    )
                  </span>
                )}
                , <span className="font-bold text-[#1C1B19]">Damage</span>{' '}
                <span className="text-[#2E2C28]">{strike.damage}</span>
              </div>
            ))}
          </div>
        )}

        {hazard.abilities && hazard.abilities.length > 0 && (
          <div className="pt-2 border-t border-[#E8E3D9] space-y-2">
            {hazard.abilities.map((ab, idx) => (
              <div key={idx} className="leading-relaxed">
                <span className="font-bold text-[#1C1B19]">{ab.name}</span>{' '}
                <ActionIcon
                  type={ab.actions || ab.actionType}
                  className="h-3.5 w-auto text-[#1C1B19] -mt-0.5 mr-1"
                />
                <RichText
                  text={ab.description}
                  rulesMap={rulesMap}
                  onHoverRule={onHoverRule}
                  onLeaveRule={onLeaveRule}
                  onPinRule={onPinRule}
                  depth={0}
                />
              </div>
            ))}
          </div>
        )}

        {hazard.routine && (
          <div className="pt-2 border-t border-[#E8E3D9] bg-[#FAF9F6] -mx-4 px-4 py-2.5 leading-relaxed">
            <span className="font-bold text-[#8C2318]">Routine</span>{' '}
            <RichText
              text={hazard.routine}
              rulesMap={rulesMap}
              onHoverRule={onHoverRule}
              onLeaveRule={onLeaveRule}
              onPinRule={onPinRule}
              depth={0}
            />
          </div>
        )}

        {hazard.reset && (
          <div className="pt-2 border-t border-[#E8E3D9] text-xs text-[#57534C] leading-relaxed">
            <span className="font-bold text-[#1C1B19]">Reset</span> {hazard.reset}
          </div>
        )}
      </div>
    </article>
  );
};
