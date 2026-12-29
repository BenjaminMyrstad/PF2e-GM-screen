import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pin, Search, Swords } from 'lucide-react';
import type { Creature, Hazard, PinType } from '../types/pf2e';
import type { SearchDocument, SearchIndexBundle } from '../utils/pf2eHelpers';

type FilterTab =
  | 'all'
  | 'creatures'
  | 'hazards'
  | 'spells'
  | 'feats'
  | 'equipment'
  | 'tables'
  | 'rules';

const FILTER_TO_PINTYPE: Record<Exclude<FilterTab, 'all'>, PinType> = {
  creatures: 'creature',
  hazards: 'hazard',
  spells: 'spell',
  feats: 'feat',
  equipment: 'equipment',
  tables: 'table',
  rules: 'rule',
};

const PREFIX_MAP: Record<string, FilterTab> = {
  c: 'creatures',
  h: 'hazards',
  s: 'spells',
  f: 'feats',
  e: 'equipment',
  t: 'tables',
  r: 'rules',
};

export const SearchModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  searchIndex: SearchIndexBundle;
  onPinItem: (type: PinType, record: SearchDocument['data']) => void;
  onAddCreatureToInit: (creature: Creature) => void;
  onAddHazardToInit: (hazard: Hazard) => void;
}> = ({
  isOpen,
  onClose,
  searchIndex,
  onPinItem,
  onAddCreatureToInit,
  onAddHazardToInit,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const results = useMemo<SearchDocument[]>(() => {
    let rawQuery = query.trim();
    let effectiveFilter: FilterTab = filter;

    const prefixMatch = rawQuery.match(/^([chsfetr]):\s*(.*)$/i);
    if (prefixMatch) {
      effectiveFilter = PREFIX_MAP[prefixMatch[1].toLowerCase()] ?? filter;
      rawQuery = prefixMatch[2].trim();
    }

    const requiredType =
      effectiveFilter === 'all' ? null : FILTER_TO_PINTYPE[effectiveFilter];

    if (!rawQuery) {
      return searchIndex.docs
        .filter((d) => !requiredType || d.pinType === requiredType)
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 30);
    }

    const hits = searchIndex.miniSearch.search(rawQuery, {
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'AND',
      filter: requiredType
        ? (result) => {
            const doc = searchIndex.docMap.get(String(result.id));
            return doc?.pinType === requiredType;
          }
        : undefined,
    });

    const mapped = hits
      .map((h) => searchIndex.docMap.get(String(h.id)))
      .filter((d): d is SearchDocument => Boolean(d));

    // Fallback substring match for symbols/punctuation queries (e.g. "-1", "20-foot")
    if (mapped.length === 0) {
      const lower = rawQuery.toLowerCase();
      return searchIndex.docs
        .filter((d) => {
          if (requiredType && d.pinType !== requiredType) return false;
          const hay = `${d.name} ${d.subtitle} ${d.traitsText} ${d.metaText}`.toLowerCase();
          return lower.split(/\s+/).every((tok) => hay.includes(tok));
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 30);
    }

    return mapped.slice(0, 30);
  }, [query, filter, searchIndex]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, filter]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(Math.max(0, results.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      const chosen = results[selectedIndex];
      if (e.shiftKey && chosen.pinType === 'creature') {
        onAddCreatureToInit(chosen.data as Creature);
      } else if (
        e.shiftKey &&
        chosen.pinType === 'hazard' &&
        (chosen.data as Hazard).complexity === 'complex'
      ) {
        onAddHazardToInit(chosen.data as Hazard);
      } else {
        onPinItem(chosen.pinType, chosen.data);
      }
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1C1B19]/40 flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-sm border border-[#1C1B19]/25 bg-[#FFFFFF] shadow-[0_16px_48px_rgba(28,27,25,0.18)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E0DBD1] bg-[#FAF9F6]">
          <Search className="w-4 h-4 text-[#78736A] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Prefix: c: creatures, h: hazards, s: spells, f: feats, e: items, t: tables, r: rules..."
            className="flex-1 bg-transparent text-[#1C1B19] placeholder:text-[#9E988E] focus:outline-none text-sm"
          />
          <kbd className="tabular text-[10px] font-semibold px-1.5 py-0.5 rounded-sm bg-[#FFFFFF] text-[#78736A] border border-[#D6D0C4] shrink-0">
            ESC
          </kbd>
        </div>

        <div className="flex items-center justify-between px-4 py-2 bg-[#F6F4EE] border-b border-[#E0DBD1] text-xs gap-2">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                'all',
                'creatures',
                'hazards',
                'spells',
                'feats',
                'equipment',
                'tables',
                'rules',
              ] as FilterTab[]
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2 py-1 rounded-sm capitalize font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-[#1C1B19] text-[#FAF9F6]'
                    : 'text-[#57534C] hover:text-[#1C1B19] hover:bg-[#ECE8DF]'
                }`}
              >
                {tab === 'equipment' ? 'Items' : tab}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#78736A] hidden md:inline shrink-0 whitespace-nowrap">
            <strong className="text-[#1C1B19]">Enter</strong> pin ·{' '}
            <strong className="text-[#1C1B19]">Shift+Enter</strong> init
          </span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[#ECE8DF]">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#78736A]">
              No matching creatures, hazards, spells, feats, items, tables, or rules found.
            </div>
          ) : (
            results.map((item, idx) => {
              const kindColor =
                item.pinType === 'creature'
                  ? 'text-[#8C2318]'
                  : item.pinType === 'hazard' || item.pinType === 'equipment'
                  ? 'text-[#6B4A10]'
                  : item.pinType === 'spell' || item.pinType === 'table'
                  ? 'text-[#273E63]'
                  : 'text-[#2B5B4C]';

              const canRollInit =
                item.pinType === 'creature' ||
                (item.pinType === 'hazard' && (item.data as Hazard).complexity === 'complex');

              return (
                <div
                  key={item.uid}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onPinItem(item.pinType, item.data);
                    onClose();
                  }}
                  className={`px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer ${
                    idx === selectedIndex ? 'bg-[#F6F4EE]' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-bold uppercase tracking-[0.02em] text-base text-[#1C1B19] truncate">
                        {item.name}
                      </span>
                      <span className="text-[#C8C2B6]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`font-display text-[11px] font-semibold uppercase tracking-wider shrink-0 ${kindColor}`}
                      >
                        {item.kind}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534C] truncate mt-0.5">{item.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canRollInit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.pinType === 'creature') {
                            onAddCreatureToInit(item.data as Creature);
                          } else {
                            onAddHazardToInit(item.data as Hazard);
                          }
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-medium bg-[#FBF2F0] hover:bg-[#8C2318] text-[#8C2318] hover:text-[#FAF9F6] border border-[#8C2318]/30 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Swords className="w-3 h-3" /> Init
                      </button>
                    )}
                    <button
                      type="button"
                      className="flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-medium bg-[#F6F4EE] hover:bg-[#1C1B19] text-[#1C1B19] hover:text-[#FAF9F6] border border-[#D6D0C4] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pin className="w-3 h-3" /> Pin
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
