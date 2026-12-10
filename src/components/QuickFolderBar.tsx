import React from 'react';
import { Folder, FolderPlus } from 'lucide-react';
import { FolderNode } from '../types/storage';
import { QUICK_FOLDER_PRESETS } from '../utils/demoGenerator';

interface QuickFolderBarProps {
  activeBucketName: string;
  currentFolders: FolderNode[];
  onQuickCreateOrOpen: (folderName: string, existingFolder?: FolderNode) => void;
}

export const QuickFolderBar: React.FC<QuickFolderBarProps> = ({
  activeBucketName,
  currentFolders,
  onQuickCreateOrOpen,
}) => {
  const presets = QUICK_FOLDER_PRESETS[activeBucketName];
  if (!presets || presets.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
      <span className="mr-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        Pintasan Struktur Akademik:
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const existing = currentFolders.find(
            (f) => f.name.toLowerCase() === preset.name.toLowerCase()
          );
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => onQuickCreateOrOpen(preset.name, existing)}
              title={
                existing
                  ? `Buka folder ${preset.name}`
                  : `Buat cepat folder ${preset.name} (${preset.hint})`
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                existing
                  ? 'border-[#2563EB]/25 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]/70'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/60 hover:text-[#2563EB]'
              }`}
            >
              {existing ? (
                <Folder className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              ) : (
                <FolderPlus className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
