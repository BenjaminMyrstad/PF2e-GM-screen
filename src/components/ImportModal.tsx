import React, { useState } from 'react';
import { AlertCircle, Check, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { DatasetType } from '../types/pf2e';
import { auditRulesDataset } from '../utils/pf2eHelpers';

const DATASET_SLOTS: { key: DatasetType; label: string; hint: string }[] = [
  { key: 'creatures', label: 'Creatures', hint: 'creatures.json' },
  { key: 'hazards', label: 'Hazards', hint: 'hazards.json' },
  { key: 'spells', label: 'Spells', hint: 'spells.json' },
  { key: 'feats', label: 'Feats', hint: 'feats.json' },
  { key: 'equipment', label: 'Equipment', hint: 'equipment.json' },
  { key: 'tables', label: 'GM Tables', hint: 'tables.json' },
  { key: 'rules', label: 'Rules & Conditions', hint: 'rules.json' },
  { key: 'encounters', label: 'Encounters', hint: 'encounters.json' },
];

export const ImportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  counts: Record<DatasetType, number>;
  onImportData: (targetType: DatasetType, records: { id: string }[]) => Promise<void>;
  onExportBackup: () => void;
  onResetDatabase: () => Promise<void>;
}> = ({ isOpen, onClose, counts, onImportData, onExportBackup, onResetDatabase }) => {
  const [status, setStatus] = useState<{ type: 'ok' | 'warn' | 'err'; msg: string } | null>(null);
  const [auditWarnings, setAuditWarnings] = useState<string[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, targetType: DatasetType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array of normalized records.');
      }
      const validRecords = parsed.filter(
        (item): item is { id: string } =>
          Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string')
      );
      if (validRecords.length === 0) {
        throw new Error('No valid records with string "id" fields found in file.');
      }

      await onImportData(targetType, validRecords);

      if (
        targetType === 'rules' ||
        targetType === 'spells' ||
        targetType === 'feats' ||
        targetType === 'equipment'
      ) {
        const warnings = auditRulesDataset(
          validRecords as { id?: string; name?: string; summary?: string; description?: string }[]
        );
        setAuditWarnings(warnings);
        setStatus({
          type: warnings.length === 0 ? 'ok' : 'warn',
          msg:
            warnings.length === 0
              ? `Saved ${validRecords.length} ${targetType} from ${file.name}. Audit passed.`
              : `Saved ${validRecords.length} ${targetType} with ${warnings.length} audit warning(s).`,
        });
      } else {
        setAuditWarnings([]);
        setStatus({
          type: 'ok',
          msg: `Saved ${validRecords.length} ${targetType} from ${file.name}.`,
        });
      }
    } catch (err) {
      setAuditWarnings([]);
      setStatus({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Invalid JSON file.',
      });
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    await onResetDatabase();
    setConfirmReset(false);
    setAuditWarnings([]);
    setStatus({
      type: 'ok',
      msg: 'Database reset to starter Remaster dataset.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1A1918]/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border border-[#1A1918]/30 border-t-[3px] border-t-[#1A1918] bg-[#FDFCFA] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b-2 border-[#1A1918]">
          <h2 className="font-display text-lg font-bold uppercase tracking-[0.03em] text-[#1A1918] flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#8C2318]" /> Data Library &amp; Imports
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#78746B] hover:text-[#1A1918] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#524E47] leading-relaxed mb-3">
          Import normalized JSON packs from Foundry PF2e or a PDF scanner. Records persist offline
          in IndexedDB.
        </p>

        <div className="divide-y divide-[#E5E1D8] border border-[#CFCBC2] max-h-[46vh] overflow-y-auto">
          {DATASET_SLOTS.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between px-3 py-2 bg-[#FDFCFA] hover:bg-[#F2F0EB] cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#1A1918] flex items-baseline gap-2">
                  <span>{item.label}</span>
                  <span className="text-[11px] font-normal text-[#78746B] tabular">
                    {counts[item.key]} loaded
                  </span>
                </div>
                <div className="text-[11px] text-[#78746B]">{item.hint}</div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-[#1A1918] text-[#FAF8F4] whitespace-nowrap shrink-0">
                Import
              </span>
              <input
                type="file"
                accept=".json"
                onChange={(e) => handleFile(e, item.key)}
                className="hidden"
              />
            </label>
          ))}
        </div>

        {status && (
          <div
            className={`mt-3.5 p-2.5 text-xs border ${
              status.type === 'ok'
                ? 'bg-[#EEF5F1] border-[#2C523D]/30 text-[#2C523D]'
                : status.type === 'warn'
                ? 'bg-[#F7EEDB] border-[#D4BC8B] text-[#66460F]'
                : 'bg-[#F5E4E1] border-[#8C2318]/30 text-[#8C2318]'
            }`}
          >
            <div className="flex items-center gap-2">
              {status.type === 'ok' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="font-medium">{status.msg}</span>
            </div>
            {auditWarnings.length > 0 && (
              <ul className="mt-2 pl-5 list-disc space-y-0.5 max-h-24 overflow-y-auto text-[11px]">
                {auditWarnings.slice(0, 10).map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
                {auditWarnings.length > 10 && (
                  <li>...and {auditWarnings.length - 10} more warning(s).</li>
                )}
              </ul>
            )}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-[#DDD9D0] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F2F0EB] hover:bg-[#E5E1D8] border border-[#CFCBC2] text-xs font-medium text-[#1A1918] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#243B5A]" /> Export Encounters
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FDFCFA] hover:bg-[#F5E4E1] border border-[#CFCBC2] hover:border-[#8C2318]/40 text-xs font-medium text-[#524E47] hover:text-[#8C2318] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 bg-[#8C2318] hover:bg-[#701B12] text-[#FAF8F4] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 bg-[#E5E1D8] text-[#524E47] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
