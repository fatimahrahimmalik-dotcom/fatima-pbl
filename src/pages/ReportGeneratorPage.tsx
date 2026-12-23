import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import {
  CleaningSummary,
  DatasetState,
  EngineRecord,
  FullAnalysisResult,
  NavSectionId,
  VarianceMode,
} from '../types/analytics';
import { exportStatisticalSummaryCsv, formatFileSize } from '../utils/fileParser';
import { generateAcademicPdfReport } from '../utils/pdfReport';
import { formatCompactNumber, formatNumber, QUARTILE_METHOD_NAME } from '../utils/statistics';

interface ReportGeneratorPageProps {
  dataset: DatasetState | null;
  records: EngineRecord[];
  cleaning: CleaningSummary | null;
  analysis: FullAnalysisResult | null;
  varianceMode: VarianceMode;
  onChangeVarianceMode: (mode: VarianceMode) => void;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

const REPORT_SECTIONS = [
  '1. Cover Page (Green Academic Branding)',
  '2. Project Title & Course Information (GE-120)',
  '3. Project Introduction',
  '4. Dataset Description & Variable Units',
  '5. Dataset Overview & Cleaning Transparency',
  '6. Measures of Central Tendency (Mean, Median, Mode & Modal Class)',
  '7. Measures of Dispersion (Range, Variance, Std Dev, Quartiles, IQR)',
  '8. Formatted Statistical Summary Table',
  '9. Embedded MAP Histogram Chart',
  '10. Embedded MAP Box Plot (1.5 × IQR Outliers)',
  '11. Embedded VGT Position vs Time Chart',
  '12. Embedded MAP Pressure vs Time Chart',
  '13. Embedded VGT & MAP Grouped Comparison + Summary Table',
  '14. Data-Grounded Engineering Interpretation & Limitations',
  '15. Quantitative Conclusion with Page Numbering',
];

export function ReportGeneratorPage({
  dataset,
  records,
  cleaning,
  analysis,
  varianceMode,
  onChangeVarianceMode,
  onNavigate,
  onLoadSampleDataset,
  onNotify,
}: ReportGeneratorPageProps) {
  const [authorName, setAuthorName] = useState('');
  const [sectionLabel, setSectionLabel] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!dataset || !analysis || !cleaning) {
    return (
      <EmptyDatasetState
        title="No Dataset Ready for Report Generation"
        description="Upload a valid CSV or Excel engine dataset first. Every figure, table, and embedded chart in the downloadable A4 PDF report is generated dynamically from your uploaded dataset."
        onNavigate={onNavigate}
        onLoadSampleDataset={onLoadSampleDataset}
      />
    );
  }

  const handleGeneratePdf = async () => {
    setIsGenerating(true);
    try {
      await generateAcademicPdfReport({
        dataset,
        records,
        analysis,
        varianceMode,
        authorName,
        sectionLabel,
      });
      onNotify(
        'success',
        'A4 PDF Report Downloaded',
        `Generated 15-section academic report for ${dataset.fileName}.`
      );
    } catch (err) {
      onNotify(
        'error',
        'PDF Generation Failed',
        err instanceof Error ? err.message : 'Unable to generate PDF document.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadCsv = () => {
    exportStatisticalSummaryCsv(dataset, analysis, varianceMode);
    onNotify(
      'success',
      'Statistical Summary CSV Downloaded',
      `Exported statistical summary for ${dataset.fileName}.`
    );
  };

  const ct = analysis.centralTendency;
  const disp = analysis.dispersion;
  const stdDevVal = varianceMode === 'sample' ? disp.sampleStdDev : disp.populationStdDev;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Report Configuration & Export Actions */}
        <section className="lg:col-span-2 rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6 space-y-6">
          <div className="pb-4 border-b border-[#E2E8F0] dark:border-emerald-950/70">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Academic A4 PDF Report Generator
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              Generates a formatted A4 PDF featuring emerald academic branding, page numbers, high-DPI embedded charts, statistical tables, and data-grounded engineering commentary.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="report-author"
                className="block text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1.5"
              >
                Prepared By (Optional — Cover Page)
              </label>
              <input
                id="report-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g., Student Name / Roll No."
                className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
            </div>

            <div>
              <label
                htmlFor="report-section"
                className="block text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1.5"
              >
                Class Section / Group (Optional)
              </label>
              <input
                id="report-section"
                type="text"
                value={sectionLabel}
                onChange={(e) => setSectionLabel(e.target.value)}
                placeholder="e.g., BSCS Section A"
                className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
            <div>
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                Variance & Standard Deviation Basis
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Applied across the PDF report tables and exported CSV summary
              </p>
            </div>
            <div className="flex items-center p-1 rounded-lg bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-900/70 shrink-0">
              <button
                type="button"
                onClick={() => onChangeVarianceMode('sample')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  varianceMode === 'sample'
                    ? 'bg-[#064E3B] text-white dark:bg-[#059669]'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                Sample (n − 1)
              </button>
              <button
                type="button"
                onClick={() => onChangeVarianceMode('population')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  varianceMode === 'population'
                    ? 'bg-[#064E3B] text-white dark:bg-[#059669]'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                Population (n)
              </button>
            </div>
          </div>

          {/* Primary Export Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGeneratePdf}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Rendering A4 PDF...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Generate & Download PDF Report
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0B1712] hover:bg-slate-50 dark:hover:bg-emerald-950/50 text-[#0F172A] dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
              Download Statistical Summary (.csv)
            </button>
          </div>

          {/* Live Data Snapshot Included in Report */}
          <div className="pt-5 border-t border-[#E2E8F0] dark:border-emerald-950/70">
            <h3 className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-3">
              Verified Figures Queued for Export ({dataset.fileName})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
                <span className="block text-[11px] font-sans text-[#64748B] dark:text-slate-400">Valid Records</span>
                <span className="mt-1 block font-semibold text-[#0F172A] dark:text-white">
                  {analysis.recordCount.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
                <span className="block text-[11px] font-sans text-[#64748B] dark:text-slate-400">Mean / Median</span>
                <span className="mt-1 block font-semibold text-[#064E3B] dark:text-[#10B981]">
                  {formatNumber(ct.mean, 1)} / {formatNumber(ct.median, 1)} kPa
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
                <span className="block text-[11px] font-sans text-[#64748B] dark:text-slate-400">Std Dev / IQR</span>
                <span className="mt-1 block font-semibold text-[#0F172A] dark:text-white">
                  {formatNumber(stdDevVal, 2)} / {formatNumber(disp.iqr, 2)} kPa
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
                <span className="block text-[11px] font-sans text-[#64748B] dark:text-slate-400">Outliers / VGT Avg</span>
                <span className="mt-1 block font-semibold text-[#0F172A] dark:text-white">
                  {disp.boxPlot.outliers.length} / {formatCompactNumber(analysis.vgtAverage, 1)}%
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400">
              Source: {dataset.fileName} ({formatFileSize(dataset.fileSizeBytes)}) · {cleaning.excludedRowsCount} excluded row(s) · Quartile Method: {QUARTILE_METHOD_NAME}.
            </p>
          </div>
        </section>

        {/* Right Column: Complete 15-Section Structure Checklist */}
        <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-emerald-950/70">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Included Report Structure
            </h3>
            <span className="text-xs font-mono text-[#059669] dark:text-[#10B981]">A4 Portrait</span>
          </div>

          <ul className="mt-4 space-y-2.5 text-xs text-[#475569] dark:text-slate-300">
            {REPORT_SECTIONS.map((section) => (
              <li key={section} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981] shrink-0 mt-0.5" />
                <span>{section}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-emerald-950/70">
            <button
              type="button"
              onClick={handleGeneratePdf}
              disabled={isGenerating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#064E3B] hover:bg-[#053e2f] dark:bg-[#059669] dark:hover:bg-[#047857] text-white text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {isGenerating ? 'Building PDF...' : 'Download Full A4 PDF'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
