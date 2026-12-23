import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  CleaningSummary,
  DatasetState,
  EngineRecord,
  NavSectionId,
} from '../types/analytics';
import {
  downloadTemplateCsv,
  FileParseError,
  formatFileSize,
  parseEngineDatasetFile,
  REQUIRED_COLUMNS,
} from '../utils/fileParser';
import { downloadSampleEngineCsv } from '../utils/sampleDataset';
import { formatCompactNumber } from '../utils/statistics';

interface UploadDatasetPageProps {
  dataset: DatasetState | null;
  activeRecords: EngineRecord[];
  cleaning: CleaningSummary | null;
  onDatasetLoaded: (dataset: DatasetState) => void;
  onLoadSampleDataset: () => void;
  onToggleExcludeDuplicates: (exclude: boolean) => void;
  onRequestRemoveDataset: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
  onNavigate: (section: NavSectionId) => void;
}

export function UploadDatasetPage({
  dataset,
  activeRecords,
  cleaning,
  onDatasetLoaded,
  onLoadSampleDataset,
  onToggleExcludeDuplicates,
  onRequestRemoveDataset,
  onNotify,
  onNavigate,
}: UploadDatasetPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parseError, setParseError] = useState<FileParseError | null>(null);
  const [showExcludedRows, setShowExcludedRows] = useState(false);

  const processFile = async (file: File) => {
    setParseError(null);
    setIsProcessing(true);
    setProgress(5);

    const result = await parseEngineDatasetFile(file, (pct) => setProgress(pct));

    setTimeout(() => {
      setIsProcessing(false);
      if (!result.ok) {
        setParseError(result);
        onNotify('error', result.errorTitle, result.errorMessage);
      } else {
        setParseError(null);
        onDatasetLoaded(result.dataset);
        const validCount = result.dataset.deduplicatedRecords.length;
        const excludedCount =
          result.dataset.invalidRecords.length + result.dataset.duplicateRecords.length;
        onNotify(
          'success',
          'Dataset Uploaded & Validated',
          `${result.dataset.fileName}: ${validCount.toLocaleString()} valid rows ready (${excludedCount} excluded).`
        );
      }
    }, 180);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const previewRows = activeRecords.slice(0, 12);

  return (
    <div className="space-y-6">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload Dropzone & Schema Spec */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                {dataset ? 'Replace Engine Dataset' : 'Upload Engine Dataset'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Supported formats: CSV (.csv), Excel Workbook (.xlsx), Legacy Excel (.xls) · Max 25 MB
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLoadSampleDataset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#053e2f] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                Load Sample Data
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadSampleEngineCsv();
                  onNotify(
                    'info',
                    'Sample CSV Downloaded',
                    'Saved diesel_vgt_map_sample_dataset.csv to your device.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                Sample CSV
              </button>
              <button
                type="button"
                onClick={downloadTemplateCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#64748B]" />
                Empty Template
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isProcessing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#059669] bg-[#D1FAE5]/30 dark:bg-emerald-950/40'
                : 'border-[#CBD5E1] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] hover:border-[#059669] dark:hover:border-[#10B981]'
            }`}
          >
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#D1FAE5]/70 dark:bg-emerald-950/70 text-[#064E3B] dark:text-[#10B981] flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>

            {isProcessing ? (
              <div className="mt-4 max-w-sm mx-auto">
                <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Validating & parsing dataset...
                </p>
                <div className="mt-3 w-full h-2 rounded-full bg-slate-200 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full bg-[#059669] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                  {progress}% complete
                </p>
              </div>
            ) : (
              <>
                <p className="mt-4 text-sm font-semibold text-[#0F172A] dark:text-white">
                  Drag and drop your CSV or Excel file here, or click to browse
                </p>
                <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
                  All processing occurs locally in your browser — original data is never modified.
                </p>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#059669] text-white text-xs font-medium">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Browse Local Files
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Validation Error Banner */}
          {parseError && (
            <div
              className="mt-4 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 p-4"
              role="alert"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-red-900 dark:text-red-200">
                    {parseError.errorTitle}
                  </h3>
                  <p className="mt-1 text-xs text-red-800 dark:text-red-300 leading-relaxed">
                    {parseError.errorMessage}
                  </p>

                  {parseError.missingColumns && parseError.missingColumns.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-red-200 dark:border-red-900/50 space-y-2 text-xs">
                      <p className="font-medium text-red-900 dark:text-red-200">
                        Missing Required Column(s):{' '}
                        <span className="font-mono">{parseError.missingColumns.join(', ')}</span>
                      </p>
                      {parseError.detectedColumns && parseError.detectedColumns.length > 0 && (
                        <p className="text-red-800 dark:text-red-300">
                          Columns detected in your file:{' '}
                          <span className="font-mono">{parseError.detectedColumns.join(', ')}</span>
                        </p>
                      )}
                      <p className="text-red-700 dark:text-red-300/90">
                        Instruction: Rename your header row columns to exactly{' '}
                        <span className="font-mono font-semibold">Time_s</span>,{' '}
                        <span className="font-mono font-semibold">VGT_Position_percent</span>, and{' '}
                        <span className="font-mono font-semibold">MAP_kPa</span>, then re-upload.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Required Schema Specification Card */}
        <div className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Required Column Schema
            </h3>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              Your CSV or first Excel worksheet must contain these exact header names (case-sensitive):
            </p>

            <div className="mt-4 divide-y divide-[#E2E8F0] dark:divide-emerald-950/70">
              {[
                {
                  name: REQUIRED_COLUMNS[0],
                  unit: 'seconds (s)',
                  desc: 'Timestamp or elapsed engine recording time',
                },
                {
                  name: REQUIRED_COLUMNS[1],
                  unit: 'percent (%)',
                  desc: 'Variable Geometry Turbocharger actuator position',
                },
                {
                  name: REQUIRED_COLUMNS[2],
                  unit: 'kilopascals (kPa)',
                  desc: 'Intake Manifold Absolute Pressure measurement',
                },
              ].map((col) => (
                <div key={col.name} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#064E3B] dark:text-[#10B981]">
                      {col.name}
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-slate-400">{col.unit}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{col.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-emerald-950/70 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
            Additional columns are preserved safely and do not interfere with calculations. Empty rows, missing entries, non-numeric text, and infinite values are transparently reported and excluded from calculations.
          </div>
        </div>
      </section>

      {/* Active Dataset Summary & Cleaning Diagnostics */}
      {dataset && cleaning && (
        <>
          <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-emerald-950/70">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#D1FAE5]/70 dark:bg-emerald-950/70 text-[#064E3B] dark:text-[#10B981] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-white truncate">
                    {dataset.fileName}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    {dataset.fileFormat} · {formatFileSize(dataset.fileSizeBytes)} · {dataset.allColumns.length} columns · {cleaning.totalRawRows.toLocaleString()} raw rows
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0B1712] hover:bg-slate-50 dark:hover:bg-emerald-950/50 text-xs font-medium text-[#0F172A] dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                  Replace Dataset
                </button>
                <button
                  type="button"
                  onClick={onRequestRemoveDataset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#0B1712] hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium text-red-600 dark:text-red-400 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Dataset
                </button>
              </div>
            </div>

            {/* Transparent Data Cleaning Summary */}
            <div className="mt-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Transparent Data Cleaning Summary
                  </h4>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    Original uploaded values are preserved unmodified. Excluded rows are removed from statistical formulas only.
                  </p>
                </div>

                {cleaning.duplicateRowsCount > 0 && (
                  <div className="flex items-center gap-2 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleExcludeDuplicates(true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        dataset.excludeDuplicates
                          ? 'bg-white dark:bg-[#059669] text-[#0F172A] dark:text-white shadow-xs'
                          : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      Exclude Duplicates ({cleaning.duplicateRowsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleExcludeDuplicates(false)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        !dataset.excludeDuplicates
                          ? 'bg-white dark:bg-[#059669] text-[#0F172A] dark:text-white shadow-xs'
                          : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      Include Duplicates
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Raw Rows', val: cleaning.totalRawRows, tone: 'neutral' },
                  { label: 'Valid Analyzed', val: cleaning.validRowsCount, tone: 'emerald' },
                  { label: 'Total Excluded', val: cleaning.excludedRowsCount, tone: cleaning.excludedRowsCount > 0 ? 'amber' : 'neutral' },
                  { label: 'Missing / Empty', val: cleaning.breakdown.missing_value + cleaning.breakdown.empty_row, tone: 'neutral' },
                  { label: 'Invalid / Infinite', val: cleaning.breakdown.invalid_numeric + cleaning.breakdown.infinite_value, tone: 'neutral' },
                  { label: 'Duplicates Excluded', val: cleaning.breakdown.duplicate_record, tone: 'neutral' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 px-3.5 py-3"
                  >
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400">{stat.label}</p>
                    <p
                      className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                        stat.tone === 'emerald'
                          ? 'text-[#059669] dark:text-[#10B981]'
                          : stat.tone === 'amber'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[#0F172A] dark:text-white'
                      }`}
                    >
                      {stat.val.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              {/* Expandable Excluded Row Audit Log */}
              {cleaning.excludedRecords.length > 0 && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setShowExcludedRows((s) => !s)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669] dark:text-[#10B981] hover:underline"
                  >
                    {showExcludedRows ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        Hide Excluded Row Details ({cleaning.excludedRecords.length})
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        Inspect Excluded Rows ({cleaning.excludedRecords.length})
                      </>
                    )}
                  </button>

                  {showExcludedRows && (
                    <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-emerald-950/70">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] dark:bg-[#09140F] text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-emerald-950/70">
                          <tr>
                            <th className="py-2.5 px-3 font-medium">Original Row</th>
                            <th className="py-2.5 px-3 font-medium">Reason</th>
                            <th className="py-2.5 px-3 font-medium font-mono">Time_s</th>
                            <th className="py-2.5 px-3 font-medium font-mono">VGT_Position_percent</th>
                            <th className="py-2.5 px-3 font-medium font-mono">MAP_kPa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-950/60">
                          {cleaning.excludedRecords.slice(0, 50).map((ex) => (
                            <tr key={`${ex.rowIndex}-${ex.reason}`}>
                              <td className="py-2 px-3 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                                #{ex.rowIndex}
                              </td>
                              <td className="py-2 px-3 text-amber-700 dark:text-amber-400">
                                {ex.detail}
                              </td>
                              <td className="py-2 px-3 font-mono text-[#64748B] dark:text-slate-400">
                                {ex.rawValues.Time_s || '(blank)'}
                              </td>
                              <td className="py-2 px-3 font-mono text-[#64748B] dark:text-slate-400">
                                {ex.rawValues.VGT_Position_percent || '(blank)'}
                              </td>
                              <td className="py-2 px-3 font-mono text-[#64748B] dark:text-slate-400">
                                {ex.rawValues.MAP_kPa || '(blank)'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {cleaning.excludedRecords.length > 50 && (
                        <p className="px-3 py-2 text-[11px] text-[#64748B] dark:text-slate-400 bg-[#F8FAFC] dark:bg-[#09140F]">
                          Showing first 50 of {cleaning.excludedRecords.length.toLocaleString()} excluded rows.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Dataset Preview Table */}
          <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-emerald-950/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Validated Dataset Preview
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Showing first {previewRows.length} of {activeRecords.length.toLocaleString()} valid records
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('explorer')}
                  className="text-xs font-medium text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
                >
                  Open Full Dataset Explorer
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('statistics')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  View Statistics
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC] dark:bg-[#09140F] border-b border-[#E2E8F0] dark:border-emerald-950/70 text-xs text-[#64748B] dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-medium">Row #</th>
                    <th className="py-3 px-4 font-medium text-right">Time_s (s)</th>
                    <th className="py-3 px-4 font-medium text-right">VGT_Position_percent (%)</th>
                    <th className="py-3 px-4 font-medium text-right">MAP_kPa (kPa)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-950/60 font-mono tabular-nums text-xs">
                  {previewRows.map((row) => (
                    <tr
                      key={row.rowIndex}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-[#64748B] dark:text-slate-400">
                        {row.rowIndex}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#0F172A] dark:text-slate-200">
                        {formatCompactNumber(row.Time_s, 3)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#0F172A] dark:text-slate-200">
                        {formatCompactNumber(row.VGT_Position_percent, 2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-medium text-[#064E3B] dark:text-[#10B981]">
                        {formatCompactNumber(row.MAP_kPa, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
