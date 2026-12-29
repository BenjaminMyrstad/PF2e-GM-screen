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

function dedupeTraits(traits: string[] = [], exclude: string[] = []): string[] {
  const seen = new Set(exclude.map((s) => s.toLowerCase()));
  const out: string[] = [];
  for (const t of traits) {
    const key = t.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(t.trim());
  }
  return out;
}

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
}) => {
  const defensiveAbilities = creature.abilities.filter((ab) => ab.actionType === 'reaction');
  const offensiveAbilities = creature.abilities.filter((ab) => ab.actionType !== 'reaction');
  const cleanTraits = dedupeTraits(creature.traits, [
    creature.rarity,
    SIZE_LABELS[creature.size] || creature.size,
  ]);

  return (
    <article
      className={`group/card flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] transition-colors ${
        isHighlighted ? 'border-t-[#8C2318] border-[#8C2318]/60' : 'border-t-[#1A1918]'
      }`}
    >
      {/* Rulebook Plate Header */}
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
            {creature.name}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#1A1918] tabular whitespace-nowrap">
              Creature {creature.level}
            </span>
            <div className="flex items-center gap-0.5 pl-1.5 border-l border-[#DDD9D0]">
              <button
                type="button"
                onClick={() => onAddToInitiative(creature)}
                title="Roll Initiative & Add to Combat"
                aria-label={`Roll initiative for ${creature.name}`}
                className="p-1 text-[#69655D] hover:text-[#8C2318] hover:bg-[#F5E4E1] transition-colors cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onUnpin}
                title="Unpin"
                aria-label={`Unpin ${creature.name}`}
                className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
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
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{creature.source}</span>
        </div>
      </div>

      {/* Statblock Body: Authentic 3-Section PF2e Flow (Core / Defenses / Offense) */}
      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.45] text-[#262421] tabular">
        {/* Section 1: Senses, Languages, Skills, Attributes */}
        <div className="space-y-0.5 pb-2.5">
          <div>
            <strong className="text-[#1A1918]">Perception</strong>{' '}
            <span className="font-semibold">{fmtMod(creature.perception.mod)}</span>
            {creature.perception.senses.length > 0 && (
              <span>; {creature.perception.senses.join(', ')}</span>
            )}
          </div>

          {creature.languages.length > 0 && (
            <div>
              <strong className="text-[#1A1918]">Languages</strong> {creature.languages.join(', ')}
            </div>
          )}

          {Object.keys(creature.skills).length > 0 && (
            <div>
              <strong className="text-[#1A1918]">Skills</strong>{' '}
              {Object.entries(creature.skills).map(([k, v], i) => (
                <React.Fragment key={k}>
                  {i > 0 && ', '}
                  <span className="capitalize">{k}</span>{' '}
                  <span className="font-semibold">{fmtMod(v)}</span>
                </React.Fragment>
              ))}
            </div>
          )}

          <div className="pt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[13px]">
            {Object.entries(creature.attributes).map(([attr, val]) => (
              <span key={attr}>
                <strong className="capitalize text-[#1A1918]">{attr}</strong> {fmtMod(val)}
              </span>
            ))}
          </div>
        </div>

        {/* Section 2: Defenses (AC, Saves, HP, Immunities/Resistances/Weaknesses, Defensive Reactions) */}
        <div className="py-2.5 border-t border-[#1A1918]/25 space-y-1">
          <div>
            <strong className="text-[#1A1918]">AC</strong>{' '}
            <strong className="text-[#1A1918] text-[14px]">{creature.defenses.ac}</strong>
            {creature.defenses.acDetails && (
              <span className="text-[#524E47]"> ({creature.defenses.acDetails})</span>
            )}
            <span>; </span>
            <strong className="text-[#1A1918]">Fort</strong>{' '}
            <span className="font-semibold">{fmtMod(creature.defenses.fort)}</span>
            <span>, </span>
            <strong className="text-[#1A1918]">Ref</strong>{' '}
            <span className="font-semibold">{fmtMod(creature.defenses.ref)}</span>
            <span>, </span>
            <strong className="text-[#1A1918]">Will</strong>{' '}
            <span className="font-semibold">{fmtMod(creature.defenses.will)}</span>
          </div>

          <div>
            <strong className="text-[#8C2318]">HP</strong>{' '}
            <strong className="text-[#8C2318] text-[14px]">{creature.defenses.hp}</strong>
            {creature.defenses.hpDetails && (
              <span className="text-[#524E47]">, {creature.defenses.hpDetails}</span>
            )}
            {creature.defenses.immunities.length > 0 && (
              <span>
                ; <strong className="text-[#1A1918]">Immunities</strong>{' '}
                {creature.defenses.immunities.join(', ')}
              </span>
            )}
            {creature.defenses.resistances.length > 0 && (
              <span>
                ; <strong className="text-[#1A1918]">Resistances</strong>{' '}
                {creature.defenses.resistances
                  .map(
                    (r) =>
                      `${r.type} ${r.value}${
                        r.exceptions?.length ? ` (except ${r.exceptions.join(', ')})` : ''
                      }`
                  )
                  .join(', ')}
              </span>
            )}
            {creature.defenses.weaknesses.length > 0 && (
              <span>
                ; <strong className="text-[#8C2318]">Weaknesses</strong>{' '}
                <span className="text-[#8C2318]">
                  {creature.defenses.weaknesses.map((w) => `${w.type} ${w.value}`).join(', ')}
                </span>
              </span>
            )}
          </div>

          {defensiveAbilities.length > 0 && (
            <div className="pt-1 space-y-1.5">
              {defensiveAbilities.map((ab, idx) => (
                <div key={idx} className="whitespace-pre-line">
                  <strong className="text-[#1A1918]">{ab.name}</strong>{' '}
                  <ActionIcon
                    type={ab.actions || ab.actionType}
                    className="h-3.5 w-auto text-[#1A1918] -mt-0.5 mr-1"
                  />
                  {ab.traits.length > 0 && (
                    <span className="text-xs text-[#69655D] mr-1">({ab.traits.join(', ')})</span>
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

        {/* Section 3: Offense (Speed, Strikes, Spells, Active Abilities) */}
        <div className="pt-2.5 border-t border-[#1A1918]/25 space-y-1.5">
          <div>
            <strong className="text-[#1A1918]">Speed</strong> {creature.speeds.land} feet
            {creature.speeds.other.length > 0 &&
              `, ${creature.speeds.other.map((s) => `${s.type} ${s.value} feet`).join(', ')}`}
          </div>

          {creature.strikes.map((strike, idx) => (
            <div key={idx}>
              <strong className="capitalize text-[#1A1918]">{strike.type}</strong>{' '}
              <ActionIcon type={1} className="h-3.5 w-auto text-[#1A1918] -mt-0.5 mx-0.5" />
              <span className="font-semibold text-[#1A1918]">{strike.name}</span>{' '}
              <strong className="text-[#8C2318]">{fmtMod(strike.bonus)}</strong>
              {strike.traits.length > 0 && (
                <span className="text-[#524E47]">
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
                            className="underline decoration-dotted decoration-[#8C2318]/60 text-[#8C2318] hover:bg-[#F5E4E1] cursor-pointer"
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
              , <strong className="text-[#1A1918]">Damage</strong> {strike.damage}
            </div>
          ))}

          {creature.spellcasting && creature.spellcasting.length > 0 && (
            <div className="pt-1 space-y-1.5">
              {creature.spellcasting.map((sc, scIdx) => (
                <div key={scIdx}>
                  <div>
                    <strong className="text-[#1A1918]">{sc.name}</strong>{' '}
                    <strong className="text-[#243B5A]">DC {sc.dc}</strong>
                    {sc.attack !== undefined && (
                      <span>
                        , attack <strong className="text-[#243B5A]">{fmtMod(sc.attack)}</strong>
                      </span>
                    )}
                  </div>
                  <div className="pl-2.5 mt-0.5 space-y-0.5 text-[13px]">
                    {sc.spells.map((row, rIdx) => (
                      <div key={rIdx}>
                        <strong className="text-[#1A1918]">{row.label}</strong>{' '}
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

          {offensiveAbilities.length > 0 && (
            <div className="pt-1 space-y-1.5">
              {offensiveAbilities.map((ab, idx) => (
                <div key={idx} className="whitespace-pre-line">
                  <strong className="text-[#1A1918]">{ab.name}</strong>{' '}
                  <ActionIcon
                    type={ab.actions || ab.actionType}
                    className="h-3.5 w-auto text-[#1A1918] -mt-0.5 mr-1"
                  />
                  {ab.traits.length > 0 && (
                    <span className="text-xs text-[#69655D] mr-1">({ab.traits.join(', ')})</span>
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
      </div>
    </article>
  );
};

export const SpellCard: React.FC<
  TooltipHandlers & {
    spell: Spell;
    onUnpin: () => void;
  }
> = ({ spell, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const rankLabel =
    spell.rank === 0 ? 'Cantrip 1' : spell.isFocus ? `Focus ${spell.rank}` : `Spell ${spell.rank}`;
  const cleanTraits = dedupeTraits(spell.traits);

  const rangeLineParts: React.ReactNode[] = [];
  if (spell.range) {
    rangeLineParts.push(
      <span key="range">
        <strong className="text-[#1A1918]">Range</strong> {spell.range}
      </span>
    );
  }
  if (spell.area) {
    rangeLineParts.push(
      <span key="area">
        <strong className="text-[#1A1918]">Area</strong> {spell.area}
      </span>
    );
  }
  if (spell.targets) {
    rangeLineParts.push(
      <span key="targets">
        <strong className="text-[#1A1918]">Targets</strong> {spell.targets}
      </span>
    );
  }

  const defenseLineParts: React.ReactNode[] = [];
  if (spell.defense) {
    defenseLineParts.push(
      <span key="defense">
        <strong className="text-[#1A1918]">Defense</strong>{' '}
        <span className="font-semibold text-[#8C2318]">{spell.defense}</span>
      </span>
    );
  }
  if (spell.duration) {
    defenseLineParts.push(
      <span key="duration">
        <strong className="text-[#1A1918]">Duration</strong> {spell.duration}
      </span>
    );
  }

  const hasMeta =
    (spell.traditions && spell.traditions.length > 0) ||
    rangeLineParts.length > 0 ||
    defenseLineParts.length > 0;

  return (
    <article className="flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] border-t-[#243B5A]">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
              {spell.name}
            </h3>
            <CastIndicator cast={spell.cast} className="h-4 w-auto text-[#1A1918]" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#243B5A] tabular whitespace-nowrap">
              {rankLabel}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin"
              aria-label={`Unpin ${spell.name}`}
              className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{spell.source}</span>
        </div>
      </div>

      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.48] text-[#262421] tabular">
        {hasMeta && (
          <div className="pb-2.5 space-y-0.5 text-[13px]">
            {spell.traditions && spell.traditions.length > 0 && (
              <div className="capitalize">
                <strong className="text-[#1A1918]">Traditions</strong>{' '}
                {spell.traditions.join(', ')}
              </div>
            )}
            {rangeLineParts.length > 0 && (
              <div>
                {rangeLineParts.map((part, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && '; '}
                    {part}
                  </React.Fragment>
                ))}
              </div>
            )}
            {defenseLineParts.length > 0 && (
              <div>
                {defenseLineParts.map((part, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && '; '}
                    {part}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        )}

        <div className={`${hasMeta ? 'pt-2.5 border-t border-[#1A1918]/25' : ''} whitespace-pre-line`}>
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
          <div className="mt-2.5 pt-2.5 border-t border-[#1A1918]/20 space-y-1 text-[13px]">
            {spell.heightened.map((h, idx) => (
              <div key={idx}>
                <strong className="text-[#243B5A]">Heightened ({h.interval})</strong>{' '}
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
  const cleanTraits = dedupeTraits(feat.traits);

  return (
    <article className="flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] border-t-[#2C523D]">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
              {feat.name}
            </h3>
            <ActionIcon type={feat.actions} className="h-4 w-auto text-[#1A1918]" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#2C523D] tabular whitespace-nowrap">
              Feat {feat.level}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin"
              aria-label={`Unpin ${feat.name}`}
              className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{feat.source}</span>
        </div>
      </div>

      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.48] text-[#262421] tabular">
        {hasMeta && (
          <div className="pb-2.5 space-y-0.5 text-[13px]">
            {feat.prerequisites && (
              <div>
                <strong className="text-[#1A1918]">Prerequisites</strong> {feat.prerequisites}
              </div>
            )}
            {feat.frequency && (
              <div>
                <strong className="text-[#1A1918]">Frequency</strong> {feat.frequency}
              </div>
            )}
            {feat.requirements && (
              <div>
                <strong className="text-[#1A1918]">Requirements</strong> {feat.requirements}
              </div>
            )}
            {feat.trigger && (
              <div>
                <strong className="text-[#8C2318]">Trigger</strong> {feat.trigger}
              </div>
            )}
          </div>
        )}

        <div className={`${hasMeta ? 'pt-2.5 border-t border-[#1A1918]/25' : ''} whitespace-pre-line`}>
          <RichText
            text={feat.description}
            rulesMap={rulesMap}
            onHoverRule={onHoverRule}
            onLeaveRule={onLeaveRule}
            onPinRule={onPinRule}
            depth={0}
          />
        </div>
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
  const cleanTraits = dedupeTraits(item.traits, item.rarity ? [item.rarity] : []);

  const line1Parts: React.ReactNode[] = [];
  if (item.price) {
    line1Parts.push(
      <span key="price">
        <strong className="text-[#1A1918]">Price</strong> {item.price}
      </span>
    );
  }
  if (item.usage) {
    line1Parts.push(
      <span key="usage">
        <strong className="text-[#1A1918]">Usage</strong> {item.usage}
      </span>
    );
  }
  if (item.bulk !== undefined) {
    line1Parts.push(
      <span key="bulk">
        <strong className="text-[#1A1918]">Bulk</strong> {item.bulk}
      </span>
    );
  }

  const statParts: React.ReactNode[] = [];
  if (item.stats?.damage) {
    statParts.push(
      <span key="dmg">
        <strong className="text-[#1A1918]">Damage</strong> {item.stats.damage}
      </span>
    );
  }
  if (item.stats?.category) {
    statParts.push(
      <span key="cat">
        <strong className="text-[#1A1918]">Category</strong> {item.stats.category}
      </span>
    );
  }
  if (item.stats?.acBonus !== undefined) {
    statParts.push(
      <span key="ac">
        <strong className="text-[#1A1918]">AC Bonus</strong> +{item.stats.acBonus}
      </span>
    );
  }
  if (item.stats?.hardness !== undefined) {
    statParts.push(
      <span key="hdn">
        <strong className="text-[#7A5412]">Hardness</strong> {item.stats.hardness}
      </span>
    );
  }
  if (item.stats?.hp !== undefined) {
    statParts.push(
      <span key="hp">
        <strong className="text-[#8C2318]">HP (BT)</strong> {item.stats.hp}
        {item.stats.bt !== undefined ? ` (${item.stats.bt})` : ''}
      </span>
    );
  }

  const hasMeta = line1Parts.length > 0 || Boolean(item.activate) || statParts.length > 0;

  return (
    <article className="flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] border-t-[#7A5412]">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
            {item.name}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#7A5412] tabular whitespace-nowrap">
              Item {item.level}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin"
              aria-label={`Unpin ${item.name}`}
              className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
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
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{item.source}</span>
        </div>
      </div>

      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.48] text-[#262421] tabular">
        {hasMeta && (
          <div className="pb-2.5 space-y-0.5 text-[13px]">
            {line1Parts.length > 0 && (
              <div>
                {line1Parts.map((part, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && '; '}
                    {part}
                  </React.Fragment>
                ))}
              </div>
            )}
            {item.activate && (
              <div className="flex items-center gap-1 flex-wrap">
                <strong className="text-[#1A1918]">Activate</strong>
                <CastIndicator cast={item.activate.actions} className="h-3.5 w-auto text-[#1A1918]" />
                {item.activate.traits && item.activate.traits.length > 0 && (
                  <span className="text-xs text-[#69655D]">
                    ({item.activate.traits.join(', ')})
                  </span>
                )}
              </div>
            )}
            {statParts.length > 0 && (
              <div>
                {statParts.map((part, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && '; '}
                    {part}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        )}

        <div className={`${hasMeta ? 'pt-2.5 border-t border-[#1A1918]/25' : ''} whitespace-pre-line`}>
          <RichText
            text={item.description}
            rulesMap={rulesMap}
            onHoverRule={onHoverRule}
            onLeaveRule={onLeaveRule}
            onPinRule={onPinRule}
            depth={0}
          />
        </div>
      </div>
    </article>
  );
};

export const RuleCard: React.FC<
  TooltipHandlers & {
    rule: RuleEntry;
    onUnpin: () => void;
  }
> = ({ rule, onUnpin, rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const cleanTraits = dedupeTraits(rule.traits);

  return (
    <article className="flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] border-t-[#524E47]">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
              {rule.name}
            </h3>
            <ActionIcon type={rule.actions} className="h-4 w-auto text-[#1A1918]" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-xs font-bold uppercase tracking-[0.05em] text-[#524E47] whitespace-nowrap">
              {rule.category}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin"
              aria-label={`Unpin ${rule.name}`}
              className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{rule.source}</span>
        </div>
      </div>

      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.48] text-[#262421] whitespace-pre-line tabular">
        <RichText
          text={rule.description}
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
    <article className="flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] border-t-[#243B5A]">
      <div className="px-4 pt-3 pb-2">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
            {table.name}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#78746B] italic whitespace-nowrap">
              {table.source}
            </span>
            <button
              type="button"
              onClick={onUnpin}
              title="Unpin"
              aria-label={`Unpin ${table.name}`}
              className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-3.5 tabular">
        {table.sections.map((sec, sIdx) => (
          <div key={sIdx}>
            {sec.title && (
              <h4 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#8C2318] mb-1.5">
                {sec.title}
              </h4>
            )}
            <div className="overflow-x-auto border border-[#CFCBC2]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#EFECE5] border-b border-[#CFCBC2] text-[#45423C]">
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
                <tbody className="divide-y divide-[#E5E1D8]">
                  {sec.rows.map((row, rIdx) => {
                    const rowKey = `${sIdx}-${rIdx}`;
                    const isPinnedRow = Boolean(highlightedRows[rowKey]);
                    return (
                      <tr
                        key={rIdx}
                        onClick={() => toggleRow(rowKey)}
                        title="Click row to highlight"
                        className={`cursor-pointer transition-colors ${
                          isPinnedRow
                            ? 'bg-[#F5E8C8] text-[#1A1918]'
                            : rIdx % 2 === 1
                            ? 'bg-[#F7F5F0] hover:bg-[#EFECE5]'
                            : 'bg-[#FDFCFA] hover:bg-[#EFECE5]'
                        }`}
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-2.5 py-1.5 align-top leading-snug ${
                              cIdx === 0 ? 'font-semibold text-[#1A1918]' : 'text-[#262421]'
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
              <div className="mt-1.5 space-y-0.5 text-[11px] text-[#524E47] leading-snug">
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
  const cleanTraits = dedupeTraits(hazard.traits, [hazard.rarity, hazard.complexity]);

  const hasDefensesLine =
    def &&
    (def.ac !== undefined ||
      def.fort !== undefined ||
      def.ref !== undefined ||
      def.hardness !== undefined ||
      def.hp !== undefined ||
      (def.immunities && def.immunities.length > 0));

  const hasOffense =
    (hazard.strikes && hazard.strikes.length > 0) ||
    (hazard.abilities && hazard.abilities.length > 0) ||
    Boolean(hazard.routine) ||
    Boolean(hazard.reset);

  return (
    <article
      className={`flex flex-col bg-[#FDFCFA] border border-[#CFCBC2] border-t-[3px] transition-colors ${
        isHighlighted ? 'border-t-[#B07A12] border-[#B07A12]/60' : 'border-t-[#7A5412]'
      }`}
    >
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1A1918]">
          <h3 className="font-display text-[21px] font-bold uppercase tracking-[0.02em] text-[#1A1918] leading-none truncate">
            {hazard.name}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm font-bold uppercase tracking-[0.04em] text-[#7A5412] tabular whitespace-nowrap">
              {isComplex ? `Complex Hazard ${hazard.level}` : `Hazard ${hazard.level}`}
            </span>
            <div className="flex items-center gap-0.5 pl-1.5 border-l border-[#DDD9D0]">
              {isComplex && (
                <button
                  type="button"
                  onClick={() => onAddToInitiative(hazard)}
                  title="Roll Stealth Initiative & Add Complex Hazard to Combat"
                  aria-label={`Roll initiative for ${hazard.name}`}
                  className="p-1 text-[#7A5412] hover:text-[#1A1918] hover:bg-[#F7EEDB] transition-colors cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onUnpin}
                title="Unpin"
                aria-label={`Unpin ${hazard.name}`}
                className="p-1 text-[#78746B] hover:text-[#1A1918] hover:bg-[#E5E1D8] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex flex-wrap gap-1">
            {hazard.rarity !== 'common' && <TraitBadge trait={hazard.rarity} variant="rarity" />}
            {cleanTraits.map((t) => (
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
          <span className="text-[11px] text-[#78746B] italic shrink-0">{hazard.source}</span>
        </div>
      </div>

      <div className="px-4 pb-3.5 text-[13.5px] leading-[1.45] text-[#262421] tabular">
        {/* Detection, Description & Disable */}
        <div className="space-y-1 pb-2.5">
          <div>
            <strong className="text-[#1A1918]">Stealth</strong>{' '}
            {hazard.stealth.mod !== undefined ? (
              <strong className="text-[#7A5412]">{fmtMod(hazard.stealth.mod)}</strong>
            ) : (
              <strong className="text-[#7A5412]">DC {hazard.stealth.dc}</strong>
            )}
            {hazard.stealth.minProficiency && <span> ({hazard.stealth.minProficiency})</span>}
            {hazard.stealth.details && <span> {hazard.stealth.details}</span>}
          </div>

          <div>
            <strong className="text-[#1A1918]">Description</strong> {hazard.description}
          </div>

          {hazard.disable && hazard.disable.length > 0 && (
            <div>
              <strong className="text-[#1A1918]">Disable</strong> {hazard.disable.join('; ')}
            </div>
          )}
        </div>

        {/* Inline Defenses */}
        {hasDefensesLine && def && (
          <div className="py-2.5 border-t border-[#1A1918]/25 space-y-1">
            {(def.ac !== undefined || def.fort !== undefined || def.ref !== undefined) && (
              <div>
                {def.ac !== undefined && (
                  <>
                    <strong className="text-[#1A1918]">AC</strong>{' '}
                    <strong className="text-[#1A1918]">{def.ac}</strong>
                  </>
                )}
                {def.fort !== undefined && (
                  <>
                    {def.ac !== undefined ? '; ' : ''}
                    <strong className="text-[#1A1918]">Fort</strong>{' '}
                    <span className="font-semibold">{fmtMod(def.fort)}</span>
                  </>
                )}
                {def.ref !== undefined && (
                  <>
                    {def.ac !== undefined || def.fort !== undefined ? ', ' : ''}
                    <strong className="text-[#1A1918]">Ref</strong>{' '}
                    <span className="font-semibold">{fmtMod(def.ref)}</span>
                  </>
                )}
              </div>
            )}

            {(def.hardness !== undefined ||
              def.hp !== undefined ||
              (def.immunities && def.immunities.length > 0)) && (
              <div>
                {def.hardness !== undefined && (
                  <>
                    <strong className="text-[#7A5412]">Hardness</strong> {def.hardness}
                  </>
                )}
                {def.hp !== undefined && (
                  <>
                    {def.hardness !== undefined ? '; ' : ''}
                    <strong className="text-[#8C2318]">HP</strong>{' '}
                    <strong className="text-[#8C2318]">{def.hp}</strong>
                    {def.bt !== undefined && <span> (BT {def.bt})</span>}
                  </>
                )}
                {def.immunities && def.immunities.length > 0 && (
                  <>
                    {def.hardness !== undefined || def.hp !== undefined ? '; ' : ''}
                    <strong className="text-[#1A1918]">Immunities</strong>{' '}
                    {def.immunities.join(', ')}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Offense, Routine & Reset */}
        {hasOffense && (
          <div className="pt-2.5 border-t border-[#1A1918]/25 space-y-1.5">
            {hazard.strikes &&
              hazard.strikes.map((strike, idx) => (
                <div key={idx}>
                  <strong className="capitalize text-[#1A1918]">{strike.type}</strong>{' '}
                  <ActionIcon type={1} className="h-3.5 w-auto text-[#1A1918] -mt-0.5 mx-0.5" />
                  <span className="font-semibold text-[#1A1918]">{strike.name}</span>{' '}
                  <strong className="text-[#8C2318]">{fmtMod(strike.bonus)}</strong>
                  {strike.traits.length > 0 && (
                    <span className="text-[#524E47]">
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
                                className="underline decoration-dotted decoration-[#8C2318]/60 text-[#8C2318] hover:bg-[#F5E4E1] cursor-pointer"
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
                  , <strong className="text-[#1A1918]">Damage</strong> {strike.damage}
                </div>
              ))}

            {hazard.abilities &&
              hazard.abilities.map((ab, idx) => (
                <div key={idx} className="whitespace-pre-line">
                  <strong className="text-[#1A1918]">{ab.name}</strong>{' '}
                  <ActionIcon
                    type={ab.actions || ab.actionType}
                    className="h-3.5 w-auto text-[#1A1918] -mt-0.5 mr-1"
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

            {hazard.routine && (
              <div>
                <strong className="text-[#8C2318]">Routine</strong>{' '}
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
              <div className="text-[13px] text-[#524E47]">
                <strong className="text-[#1A1918]">Reset</strong> {hazard.reset}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
