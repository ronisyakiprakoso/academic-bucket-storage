import React from 'react';
import { UploadCloud } from 'lucide-react';

interface DropUploadZoneProps {
  targetLabel: string;
  isDraggingOver: boolean;
  onTriggerFilePicker: () => void;
}

export const DropUploadZone: React.FC<DropUploadZoneProps> = ({
  targetLabel,
  isDraggingOver,
  onTriggerFilePicker,
}) => {
  return (
    <div
      onClick={onTriggerFilePicker}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTriggerFilePicker();
        }
      }}
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-4 text-center transition-colors duration-150 cursor-pointer sm:flex-row sm:justify-between sm:text-left ${
        isDraggingOver
          ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
          : 'border-slate-300 bg-white hover:border-[#2563EB]/60 hover:bg-slate-50/70'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            isDraggingOver
              ? 'bg-[#2563EB] text-white'
              : 'bg-[#EFF6FF] text-[#2563EB]'
          }`}
        >
          <UploadCloud className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-800">
            Seret dan lepas berkas ke sini untuk mengunggah ke{' '}
            <span className="font-mono font-semibold text-[#2563EB]">
              {targetLabel}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Mendukung dokumen akademik .pdf, .docx, .xlsx, .csv, .txt, serta gambar .jpg dan .png
          </p>
        </div>
      </div>

      <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
        Pilih Berkas
      </span>
    </div>
  );
};
