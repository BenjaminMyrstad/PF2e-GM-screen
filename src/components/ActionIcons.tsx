import React from 'react';
import type { TooltipTarget } from '../types/pf2e';
import { lookupRuleTerm } from '../utils/pf2eHelpers';

export const ActionIcon: React.FC<{
  type?: 1 | 2 | 3 | '1' | '2' | '3' | 'reaction' | 'free' | 'passive' | 'action' | string;
  className?: string;
}> = ({ type, className = 'h-3.5 w-auto' }) => {
  if (!type || type === 'passive') return null;

  if (type === 1 || type === '1') {
    return (
      <svg viewBox="0 0 20 20" className={`inline-block shrink-0 ${className}`} aria-label="1 Action">
        <polygon points="1.5,10 6,5.5 10.5,10 6,14.5" fill="currentColor" />
        <polygon points="9.2,2.2 17,10 9.2,17.8 7.3,15.9 13.2,10 7.3,4.1" fill="currentColor" />
      </svg>
    );
  }
  if (type === 2 || type === '2') {
    return (
      <svg viewBox="0 0 26 20" className={`inline-block shrink-0 ${className}`} aria-label="2 Actions">
        <polygon points="1.5,10 6,5.5 10.5,10 6,14.5" fill="currentColor" />
        <polygon points="9.2,2.2 17,10 9.2,17.8 7.3,15.9 13.2,10 7.3,4.1" fill="currentColor" />
        <polygon points="15.2,2.2 23,10 15.2,17.8 13.3,15.9 19.2,10 13.3,4.1" fill="currentColor" />
      </svg>
    );
  }
  if (type === 3 || type === '3') {
    return (
      <svg viewBox="0 0 32 20" className={`inline-block shrink-0 ${className}`} aria-label="3 Actions">
        <polygon points="1.5,10 6,5.5 10.5,10 6,14.5" fill="currentColor" />
        <polygon points="9.2,2.2 17,10 9.2,17.8 7.3,15.9 13.2,10 7.3,4.1" fill="currentColor" />
        <polygon points="15.2,2.2 23,10 15.2,17.8 13.3,15.9 19.2,10 13.3,4.1" fill="currentColor" />
        <polygon points="21.2,2.2 29,10 21.2,17.8 19.3,15.9 25.2,10 19.3,4.1" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'reaction') {
    return (
      <svg viewBox="0 0 22 20" className={`inline-block shrink-0 ${className}`} aria-label="Reaction">
        <path
          d="M 6.5 16 L 3.5 13 L 3.5 7.5 L 8 3 L 14 3 L 18.5 7.5 L 18.5 13 L 14.5 13"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="miter"
        />
        <polygon points="15.5,8.2 9.2,13 15.5,17.8 13.8,13" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'free') {
    return (
      <svg viewBox="0 0 20 20" className={`inline-block shrink-0 ${className}`} aria-label="Free Action">
        <polygon
          points="2.2,10 6,6.2 9.8,10 6,13.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="miter"
        />
        <polygon
          points="9.2,2.5 16.7,10 9.2,17.5 7.4,15.7 13.1,10 7.4,4.3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="miter"
        />
      </svg>
    );
  }
  return null;
};

export const CastIndicator: React.FC<{
  cast?: 1 | 2 | 3 | 'reaction' | 'free' | string;
  className?: string;
}> = ({ cast, className = 'h-3.5 w-auto' }) => {
  if (cast === 1 || cast === 2 || cast === 3 || cast === 'reaction' || cast === 'free') {
    return <ActionIcon type={cast} className={className} />;
  }
  if (typeof cast === 'string' && cast.trim()) {
    return (
      <span className="text-[11px] font-semibold text-[#57534C] px-1.5 py-0.5 rounded-[2px] bg-[#ECE8DF] whitespace-nowrap">
        {cast}
      </span>
    );
  }
  return null;
};

export const TraitBadge: React.FC<{
  trait: string;
  variant?: 'default' | 'size' | 'rarity';
  rulesMap?: Map<string, TooltipTarget>;
  onHoverRule?: (rule: TooltipTarget, e: React.MouseEvent, depth: number) => void;
  onLeaveRule?: () => void;
  onPinRule?: (rule: TooltipTarget) => void;
}> = ({ trait, variant = 'default', rulesMap, onHoverRule, onLeaveRule, onPinRule }) => {
  const matched = rulesMap ? lookupRuleTerm(trait, rulesMap) : null;
  const styles = {
    default: 'bg-[#5D1712] text-[#FAF9F6] border-[#C8AE7D]',
    size: 'bg-[#2B5B4C] text-[#FAF9F6] border-[#C8AE7D]',
    rarity: 'bg-[#273E63] text-[#FAF9F6] border-[#C8AE7D]',
  };

  return (
    <span
      onMouseEnter={matched && onHoverRule ? (e) => onHoverRule(matched, e, 0) : undefined}
      onMouseLeave={matched && onLeaveRule ? onLeaveRule : undefined}
      onClick={matched && onPinRule ? () => onPinRule(matched) : undefined}
      className={`font-display inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] border rounded-[1px] leading-none whitespace-nowrap ${styles[variant]} ${
        matched ? 'cursor-pointer hover:brightness-110 transition' : ''
      }`}
    >
      {trait}
    </span>
  );
};
