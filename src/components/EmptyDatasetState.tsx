import { ArrowRight, Database, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { NavSectionId } from '../types/analytics';

interface EmptyDatasetStateProps {
  title: string;
  description: string;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset?: () => void;
}

export function EmptyDatasetState({
  title,
  description,
  onNavigate,
  onLoadSampleDataset,
}: EmptyDatasetStateProps) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-8 sm:p-12 text-center max-w-2xl mx-auto my-6">
      <div className="w-14 h-14 mx-auto rounded-xl bg-[#D1FAE5]/70 dark:bg-emerald-950/70 text-[#064E3B] dark:text-[#10B981] flex items-center justify-center mb-5">
        <FileSpreadsheet className="w-7 h-7" />
      </div>
      <h2 className="text-xl font-semibold text-[#0F172A] dark:text-white tracking-tight">
        {title}
      </h2>
      <p className="mt-2.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed max-w-lg mx-auto">
        {description}
      </p>

      <div className="mt-6 pt-6 border-t border-[#E2E8F0] dark:border-emerald-950/70 flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-medium transition-colors whitespace-nowrap"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Engine Dataset
          <ArrowRight className="w-4 h-4" />
        </button>

        {onLoadSampleDataset && (
          <button
            type="button"
            onClick={onLoadSampleDataset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0B1712] hover:bg-slate-50 dark:hover:bg-emerald-950/50 text-[#0F172A] dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Database className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
            Load Sample Dataset
          </button>
        )}
      </div>

      <p className="mt-5 text-xs text-[#64748B] dark:text-slate-500 font-mono">
        Required columns: Time_s · VGT_Position_percent · MAP_kPa
      </p>
    </div>
  );
}
