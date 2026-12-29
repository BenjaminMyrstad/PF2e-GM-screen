import React, { useEffect, useState } from 'react';
import type { Equipment, Feat, Spell, TooltipStackItem, TooltipTarget } from '../types/pf2e';
import { lookupRuleTerm } from '../utils/pf2eHelpers';
import { ActionIcon, CastIndicator } from './ActionIcons';

export interface TooltipHandlers {
  rulesMap: Map<string, TooltipTarget>;
  onHoverRule: (rule: TooltipTarget, e: React.MouseEvent, depth?: number) => void;
  onLeaveRule: () => void;
  onPinRule: (rule: TooltipTarget) => void;
}

/**
 * Defensive fallback so any legacy/unprocessed [[/act ...]]{Label} or [[/r ...]]{Label} tokens
 * still render cleanly even if imported from older JSON files.
 */
function sanitizeInlineTokens(rawText: string): string {
  return rawText
    .replace(/\[\[\/act\s+([^\]]+)\]\](?:\{([^}]+)\})?/gi, (_, body: string, label?: string) => {
      const slug = body.trim().split(/\s+/)[0] || '';
      const actionName = slug
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      const dcMatch = body.match(/\bdc=(\d+)\b/i);
      const dcSuffix = dcMatch && !(label || '').includes(dcMatch[1]) ? ` (DC ${dcMatch[1]})` : '';
      const cleanLabel = label?.trim();
      if (cleanLabel) {
        return `${
          cleanLabel.toLowerCase() === actionName.toLowerCase()
            ? `[[${cleanLabel}]]`
            : `[[${actionName}|${cleanLabel}]]`
        }${dcSuffix}`;
      }
      return `[[${actionName}]]${dcSuffix}`;
    })
    .replace(/\[\[\/(?:gmr|br|r)\s+([^\]]+)\]\](?:\{([^}]+)\})?/gi, (_, expr: string, label?: string) => {
      if (label?.trim()) return label.trim();
      return expr.split('#')[0].trim();
    });
}

export const RichText: React.FC<
  TooltipHandlers & {
    text?: string;
    depth?: number;
    currentRuleId?: string;
  }
> = ({ text, rulesMap, onHoverRule, onLeaveRule, onPinRule, depth = 0, currentRuleId }) => {
  if (!text) return null;
  const cleaned = text.includes('[[/') ? sanitizeInlineTokens(text) : text;
  const parts = cleaned.split(/(\[\[[^\]]+\]\])/g);

  return (
    <span>
      {parts.map((part, idx) => {
        if (part.startsWith('[[') && part.endsWith(']]')) {
          const raw = part.slice(2, -2);
          const displayLabel = raw.includes('|') ? raw.split('|')[1] : raw;
          const matchedRule = lookupRuleTerm(raw, rulesMap);
          if (matchedRule && matchedRule.id !== currentRuleId) {
            return (
              <button
                key={idx}
                type="button"
                onMouseEnter={(e) => onHoverRule(matchedRule, e, depth)}
                onMouseLeave={onLeaveRule}
                onClick={(e) => {
                  e.stopPropagation();
                  onPinRule(matchedRule);
                }}
                className="inline font-medium text-[#8C2318] underline decoration-dotted decoration-[#8C2318]/60 underline-offset-2 hover:bg-[#F5E4E1] px-0.5 -mx-0.5 cursor-pointer transition-colors"
              >
                {displayLabel}
              </button>
            );
          }
          return (
            <span key={idx} className="font-medium text-[#1A1918]">
              {displayLabel}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};

export const TooltipStackPortal: React.FC<
  TooltipHandlers & {
    tooltipStack: TooltipStackItem[];
    onCancelClose: () => void;
  }
> = ({ tooltipStack, rulesMap, onHoverRule, onLeaveRule, onCancelClose, onPinRule }) => {
  const [expandedRuleIds, setExpandedRuleIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!tooltipStack || tooltipStack.length === 0) {
      setExpandedRuleIds(new Set());
    }
  }, [tooltipStack]);

  if (!tooltipStack || tooltipStack.length === 0) return null;

  const toggleExpand = (ruleId: string) => {
    setExpandedRuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(ruleId)) next.delete(ruleId);
      else next.add(ruleId);
      return next;
    });
  };

  const POPUP_WIDTH = 345;
  const VIEWPORT_PAD = 12;

  return (
    <>
      {tooltipStack.map((item, depth) => {
        const { rule, rect } = item;
        if (!rule || !rect) return null;

        const isSpell = rule.category === 'spell';
        const isFeat = rule.category === 'feat';
        const isEquipment = rule.category === 'equipment';

        const spell = isSpell ? (rule as Spell) : null;
        const feat = isFeat ? (rule as Feat) : null;
        const equip = isEquipment ? (rule as Equipment) : null;

        // Conditions and traits always display verbatim text so critical clauses are never truncated
        const verbatimByDefault =
          rule.category === 'condition' ||
          rule.category === 'trait' ||
          !rule.summary ||
          rule.summary.trim() === rule.description.trim();
        const isExpanded = verbatimByDefault || expandedRuleIds.has(rule.id);
        const displayText = isExpanded ? rule.description : rule.summary;

        let left: number;
        let top: number;

        if (depth === 0) {
          left = Math.min(
            Math.max(VIEWPORT_PAD, rect.left),
            window.innerWidth - POPUP_WIDTH - VIEWPORT_PAD
          );
          const fitsBelow = rect.bottom + 250 < window.innerHeight;
          top = fitsBelow ? rect.bottom + 6 : Math.max(VIEWPORT_PAD, rect.top - 230);
        } else {
          const fitsRight = rect.right + POPUP_WIDTH + VIEWPORT_PAD < window.innerWidth;
          left = fitsRight
            ? rect.right + 10
            : Math.max(VIEWPORT_PAD, rect.left - POPUP_WIDTH - 10);
          top = Math.min(Math.max(VIEWPORT_PAD, rect.top - 16), window.innerHeight - 250);
        }

        const badgeLabel = spell
          ? spell.rank === 0
            ? 'Cantrip'
            : `Spell ${spell.rank}`
          : feat
          ? `Feat ${feat.level}`
          : equip
          ? `Item ${equip.level}`
          : rule.category;

        return (
          <div
            key={`${rule.id}-${depth}`}
            style={{ left, top, width: POPUP_WIDTH, zIndex: 50 + depth }}
            onMouseEnter={onCancelClose}
            onMouseLeave={onLeaveRule}
            className="fixed pointer-events-auto border border-[#1A1918]/25 border-t-2 border-t-[#8C2318] bg-[#FDFCFA] p-3.5 shadow-[0_8px_24px_rgba(26,25,24,0.14)] text-left"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#DDD9D0] pb-1.5 mb-2">
              <span className="font-display text-base font-bold uppercase tracking-[0.03em] text-[#1A1918] leading-none flex items-center gap-1.5">
                {rule.name}
                {spell ? (
                  <CastIndicator cast={spell.cast} className="h-3.5 w-auto text-[#1A1918]" />
                ) : equip && equip.activate ? (
                  <CastIndicator cast={equip.activate.actions} className="h-3.5 w-auto text-[#1A1918]" />
                ) : (
                  <ActionIcon
                    type={'actions' in rule ? rule.actions : undefined}
                    className="h-3.5 w-auto text-[#1A1918]"
                  />
                )}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#524E47] shrink-0">
                {badgeLabel}
              </span>
            </div>

            {spell && (
              <div className="mb-2 pb-1.5 border-b border-[#E5E1D8] text-[11px] text-[#524E47] flex flex-wrap gap-x-2.5 gap-y-0.5">
                {spell.traditions?.length > 0 && (
                  <span className="capitalize">
                    <strong className="text-[#1A1918]">Traditions</strong> {spell.traditions.join(', ')}
                  </span>
                )}
                {spell.range && (
                  <span>
                    <strong className="text-[#1A1918]">Range</strong> {spell.range}
                  </span>
                )}
                {spell.area && (
                  <span>
                    <strong className="text-[#1A1918]">Area</strong> {spell.area}
                  </span>
                )}
                {spell.defense && (
                  <span>
                    <strong className="text-[#1A1918]">Defense</strong> {spell.defense}
                  </span>
                )}
              </div>
            )}

            {feat && (feat.prerequisites || feat.trigger) && (
              <div className="mb-2 pb-1.5 border-b border-[#E5E1D8] text-[11px] text-[#524E47] space-y-0.5">
                {feat.prerequisites && (
                  <div>
                    <strong className="text-[#1A1918]">Prerequisites</strong> {feat.prerequisites}
                  </div>
                )}
                {feat.trigger && (
                  <div>
                    <strong className="text-[#1A1918]">Trigger</strong> {feat.trigger}
                  </div>
                )}
              </div>
            )}

            {equip && (
              <div className="mb-2 pb-1.5 border-b border-[#E5E1D8] text-[11px] text-[#524E47] flex flex-wrap gap-x-2.5 gap-y-0.5 tabular">
                {equip.price && (
                  <span>
                    <strong className="text-[#1A1918]">Price</strong> {equip.price}
                  </span>
                )}
                {equip.bulk !== undefined && (
                  <span>
                    <strong className="text-[#1A1918]">Bulk</strong> {equip.bulk}
                  </span>
                )}
                {equip.usage && (
                  <span>
                    <strong className="text-[#1A1918]">Usage</strong> {equip.usage}
                  </span>
                )}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto pr-1 text-xs text-[#262421] leading-relaxed whitespace-pre-line">
              <RichText
                text={displayText}
                rulesMap={rulesMap}
                onHoverRule={onHoverRule}
                onLeaveRule={onLeaveRule}
                onPinRule={onPinRule}
                depth={depth + 1}
                currentRuleId={rule.id}
              />
            </div>

            <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#E5E1D8]">
              {!verbatimByDefault ? (
                <button
                  type="button"
                  onClick={() => toggleExpand(rule.id)}
                  className="text-[11px] font-medium text-[#524E47] hover:text-[#1A1918] underline underline-offset-2 cursor-pointer"
                >
                  {isExpanded ? 'Show summary' : 'Show full text'}
                </button>
              ) : (
                <span className="text-[10px] text-[#78746B]">
                  Verbatim · {rule.source}
                </span>
              )}
              <button
                type="button"
                onClick={() => onPinRule(rule)}
                className="text-[11px] font-semibold text-[#8C2318] hover:text-[#701B12] underline underline-offset-2 cursor-pointer"
              >
                Pin Card
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
};
