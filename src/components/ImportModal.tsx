import React, { useState } from 'react';
import { AlertCircle, Check, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { DatasetType } from '../types/pf2e';
import { auditRulesDataset } from '../utils/pf2eHelpers';

const DATASET_SLOTS: { key: DatasetType; label: string; hint: string }[] = [
  { key: 'creatures', label: 'Import Creatures JSON', hint: 'creatures.json' },
  { key: 'hazards', label: 'Import Hazards JSON', hint: 'hazards.json (Simple & Complex)' },
  { key: 'spells', label: 'Import Spells JSON', hint: 'spells.json (Cantrips, Ranked, Focus)' },
  { key: 'feats', label: 'Import Feats JSON', hint: 'feats.json (Class, Skill, General)' },
  { key: 'equipment', label: 'Import Equipment JSON', hint: 'equipment.json (Items & consumables)' },
  { key: 'tables', label: 'Import GM Tables JSON', hint: 'tables.json (Structured tables)' },
  { key: 'rules', label: 'Import Rules JSON', hint: 'rules.json (Conditions, actions, traits)' },
  { key: 'encounters', label: 'Import Encounters JSON', hint: 'encounters.json (Saved encounters)' },
];

export const ImportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onImportData: (targetType: DatasetType, records: { id: string }[]) => Promise<void>;
  onExportBackup: () => void;
  onResetDatabase: () => Promise<void>;
}> = ({ isOpen, onClose, onImportData, onExportBackup, onResetDatabase }) => {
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
              ? `Saved ${validRecords.length} ${targetType} from ${file.name} to IndexedDB. Audit passed.`
              : `Saved ${validRecords.length} ${targetType} with ${warnings.length} audit warning(s).`,
        });
      } else {
        setAuditWarnings([]);
        setStatus({
          type: 'ok',
          msg: `Saved ${validRecords.length} ${targetType} from ${file.name} to IndexedDB.`,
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
      className="fixed inset-0 z-40 bg-[#1C1B19]/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-sm border border-[#1C1B19]/25 bg-[#FFFFFF] p-5 shadow-[0_16px_48px_rgba(28,27,25,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b-2 border-[#1C1B19]">
          <h2 className="font-display text-lg font-bold uppercase tracking-[0.03em] text-[#1C1B19] flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#8C2318]" /> Manage PF2e Data &amp; Imports
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#78736A] hover:text-[#1C1B19] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#57534C] leading-relaxed mb-3">
          Import normalized JSON files built from Foundry PF2e packs or PDF extracts. All imported
          records persist locally in IndexedDB and work offline.
        </p>

        <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-0.5">
          {DATASET_SLOTS.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-2.5 rounded-sm border border-[#D6D0C4] bg-[#FAF9F6] hover:border-[#1C1B19] cursor-pointer transition-colors"
            >
              <div>
                <div className="text-sm font-semibold text-[#1C1B19]">{item.label}</div>
                <div className="text-[11px] text-[#78736A]">{item.hint}</div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-sm bg-[#1C1B19] text-[#FAF9F6] whitespace-nowrap shrink-0">
                Choose File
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
            className={`mt-3.5 p-2.5 rounded-sm text-xs border ${
              status.type === 'ok'
                ? 'bg-[#EFF6F3] border-[#2B5B4C]/30 text-[#2B5B4C]'
                : status.type === 'warn'
                ? 'bg-[#FAF4E6] border-[#D8BE87] text-[#6B4A10]'
                : 'bg-[#FBF2F0] border-[#8C2318]/30 text-[#8C2318]'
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

        <div className="mt-4 pt-3 border-t border-[#E0DBD1] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FAF9F6] hover:bg-[#EFECE4] border border-[#D6D0C4] text-xs font-medium text-[#1C1B19] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#273E63]" /> Export Encounters
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FFFFFF] hover:bg-[#FBF2F0] border border-[#D6D0C4] hover:border-[#8C2318]/40 text-xs font-medium text-[#57534C] hover:text-[#8C2318] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-sm bg-[#8C2318] hover:bg-[#701B12] text-[#FAF9F6] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1.5 rounded-sm bg-[#ECE8DF] text-[#57534C] text-xs font-medium cursor-pointer"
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
