import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Database,
  FileText,
  Gauge,
  Hash,
  Layers,
  Sigma,
  TrendingUp,
  UploadCloud,
} from 'lucide-react';
import {
  CleaningSummary,
  DatasetState,
  FullAnalysisResult,
  NavSectionId,
  VarianceMode,
} from '../types/analytics';
import { formatFileSize } from '../utils/fileParser';
import { formatCompactNumber, formatNumber } from '../utils/statistics';

interface OverviewDashboardProps {
  dataset: DatasetState | null;
  cleaning: CleaningSummary | null;
  analysis: FullAnalysisResult | null;
  varianceMode: VarianceMode;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
}

export function OverviewDashboard({
  dataset,
  cleaning,
  analysis,
  varianceMode,
  onNavigate,
  onLoadSampleDataset,
}: OverviewDashboardProps) {
  const hasData = Boolean(dataset && analysis);

  const stdDevValue = analysis
    ? varianceMode === 'sample'
      ? analysis.dispersion.sampleStdDev
      : analysis.dispersion.populationStdDev
    : null;

  const modeDisplay = (() => {
    if (!analysis) return '—';
    const mode = analysis.centralTendency.mode;
    if (!mode.hasExactMode) return 'No exact mode';
    if (mode.modes.length === 1) return formatNumber(mode.modes[0], 2);
    if (mode.modes.length <= 2) return mode.modes.map((m) => formatCompactNumber(m, 2)).join(', ');
    return `${formatCompactNumber(mode.modes[0], 2)} (+${mode.modes.length - 1} tied)`;
  })();

  const kpiCards = [
    {
      label: 'Total Data Records',
      value: analysis ? analysis.recordCount.toLocaleString() : '—',
      unit: 'records',
      description: analysis
        ? `${cleaning?.excludedRowsCount ?? 0} excluded from ${cleaning?.totalRawRows.toLocaleString() ?? 0} raw rows`
        : 'Validated observations ready for analysis',
      icon: Database,
    },
    {
      label: 'Average MAP Pressure',
      value: analysis ? formatNumber(analysis.centralTendency.mean, 2) : '—',
      unit: 'kPa',
      description: 'Arithmetic mean of valid MAP_kPa values',
      icon: Gauge,
    },
    {
      label: 'Median MAP Pressure',
      value: analysis ? formatNumber(analysis.centralTendency.median, 2) : '—',
      unit: 'kPa',
      description: '50th percentile (Q2) middle pressure reading',
      icon: Activity,
    },
    {
      label: 'Mode MAP Pressure',
      value: modeDisplay,
      unit: analysis?.centralTendency.mode.hasExactMode ? 'kPa' : '',
      description: analysis
        ? analysis.centralTendency.mode.hasExactMode
          ? `Repeated ${analysis.centralTendency.mode.frequency} times · Modal class: ${analysis.centralTendency.modalClassLabel}`
          : `Continuous data · Modal class: ${analysis.centralTendency.modalClassLabel}`
        : 'Most frequent exact value or modal class',
      icon: Hash,
    },
    {
      label: 'Minimum MAP Pressure',
      value: analysis ? formatNumber(analysis.dispersion.min, 2) : '—',
      unit: 'kPa',
      description: 'Lowest recorded intake manifold pressure',
      icon: ArrowDownRight,
    },
    {
      label: 'Maximum MAP Pressure',
      value: analysis ? formatNumber(analysis.dispersion.max, 2) : '—',
      unit: 'kPa',
      description: 'Peak recorded intake manifold pressure',
      icon: ArrowUpRight,
    },
    {
      label: 'Standard Deviation',
      value: analysis ? formatNumber(stdDevValue, 2) : '—',
      unit: 'kPa',
      description:
        varianceMode === 'sample'
          ? 'Sample spread around mean (s, n − 1)'
          : 'Population spread around mean (σ, n)',
      icon: Sigma,
    },
    {
      label: 'Average VGT Position',
      value: analysis ? formatNumber(analysis.vgtAverage, 2) : '—',
      unit: '%',
      description: analysis
        ? `Range ${formatCompactNumber(analysis.engineering.vgtMin, 1)}% to ${formatCompactNumber(analysis.engineering.vgtMax, 1)}%`
        : 'Mean turbocharger vane actuator position',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Executive Workspace Banner */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            Diesel Engine Performance & Statistical Analysis
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight text-balance">
            {hasData
              ? `Active Telemetry Analysis: ${dataset!.fileName}`
              : 'Upload Engine Telemetry to Begin Analysis'}
          </h2>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {hasData
              ? `Computed directly from ${analysis!.recordCount.toLocaleString()} validated observations spanning ${formatCompactNumber(analysis!.engineering.timeSpanSeconds, 2)} seconds across ${analysis!.engineering.vgtDistinctCount.toLocaleString()} VGT actuator setting(s).`
              : 'Intelligent Engineering. Accurate Analytics. Powerful Insights. Upload a CSV or Excel dataset containing Time_s, VGT_Position_percent, and MAP_kPa to compute verified statistics, interactive visualizations, and academic A4 PDF reports.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!hasData ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4" />
                Upload Dataset
              </button>
              <button
                type="button"
                onClick={onLoadSampleDataset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0B1712] hover:bg-slate-50 dark:hover:bg-emerald-950/50 text-[#0F172A] dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Database className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
                Load Sample Dataset
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('visualizations')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <BarChart3 className="w-4 h-4" />
                Open Visualizations
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0B1712] hover:bg-slate-50 dark:hover:bg-emerald-950/50 text-[#0F172A] dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
                Generate Report
              </button>
            </>
          )}
        </div>
      </section>

      {/* 8 Engineering KPI Cards */}
      <section aria-label="Key Performance Indicators">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Core Statistical KPIs
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              {hasData
                ? 'Calculated strictly from valid observations in the active dataset'
                : 'Placeholder state — statistics populate automatically upon uploading valid data'}
            </p>
          </div>
          {hasData && (
            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
            >
              Full Statistical Breakdown
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5 hover:border-[#059669]/40 dark:hover:border-[#10B981]/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {card.label}
                  </p>
                  <div className="w-8 h-8 rounded-lg bg-[#D1FAE5]/60 dark:bg-emerald-950/70 text-[#064E3B] dark:text-[#10B981] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div className="mt-3 flex items-baseline gap-1.5 min-w-0">
                  <span
                    className={`font-mono tabular-nums font-bold tracking-tight truncate ${
                      card.value === 'No exact mode'
                        ? 'text-lg text-[#0F172A] dark:text-white'
                        : hasData
                          ? 'text-2xl text-[#0F172A] dark:text-white'
                          : 'text-2xl text-slate-300 dark:text-slate-700'
                    }`}
                  >
                    {card.value}
                  </span>
                  {card.unit && (
                    <span className="text-xs font-medium text-[#64748B] dark:text-slate-400 shrink-0">
                      {card.unit}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dataset Overview Panel & Quick Module Navigation */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-emerald-950/70">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                Dataset Overview
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                Current file metadata, variables, and analysis validation status
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="text-xs font-medium text-[#059669] dark:text-[#10B981] hover:underline whitespace-nowrap"
            >
              {hasData ? 'Replace or Manage' : 'Upload File'}
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Current Dataset Name</dt>
              <dd className="mt-1 font-medium text-[#0F172A] dark:text-white truncate">
                {dataset ? dataset.fileName : 'No dataset uploaded'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Dataset Size & Format</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#0F172A] dark:text-white">
                {dataset
                  ? `${formatFileSize(dataset.fileSizeBytes)} · ${dataset.fileFormat}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Available Variables</dt>
              <dd className="mt-1 font-mono text-xs text-[#0F172A] dark:text-slate-200 leading-relaxed">
                {dataset
                  ? dataset.allColumns.join(' · ')
                  : 'Time_s (s) · VGT_Position_percent (%) · MAP_kPa (kPa)'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Last Analysis Status</dt>
              <dd className="mt-1 text-[#0F172A] dark:text-white">
                {dataset && analysis ? (
                  <span>
                    <span className="font-medium text-[#059669] dark:text-[#10B981]">Completed</span>
                    <span className="mx-1.5 text-[#64748B]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono">
                      {new Date(dataset.uploadedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </span>
                ) : (
                  <span className="text-[#64748B] dark:text-slate-400">Waiting for uploaded data</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Data Cleaning Transparency</dt>
              <dd className="mt-1 text-xs text-[#0F172A] dark:text-slate-200 font-mono tabular-nums">
                {cleaning
                  ? `${cleaning.validRowsCount.toLocaleString()} valid · ${cleaning.excludedRowsCount.toLocaleString()} excluded`
                  : 'Automatic validation on upload'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">1.5 × IQR Outlier Check</dt>
              <dd className="mt-1 text-xs text-[#0F172A] dark:text-slate-200 font-mono tabular-nums">
                {analysis
                  ? `${analysis.dispersion.boxPlot.outliers.length.toLocaleString()} potential outlier(s) · IQR ${formatNumber(analysis.dispersion.iqr, 2)} kPa`
                  : '—'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Analytical Workflow Quick Links */}
        <div className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Analytical Modules
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Navigate directly to any engineering workflow
            </p>

            <div className="mt-4 divide-y divide-[#E2E8F0] dark:divide-emerald-950/70">
              {[
                {
                  id: 'explorer' as NavSectionId,
                  title: 'Dataset Explorer',
                  sub: 'Search, sort, and filter raw telemetry rows',
                  icon: Layers,
                },
                {
                  id: 'statistics' as NavSectionId,
                  title: 'Statistical Analysis',
                  sub: 'Central tendency, dispersion, quartiles & formulas',
                  icon: Sigma,
                },
                {
                  id: 'engineering' as NavSectionId,
                  title: 'VGT Engineering Analysis',
                  sub: 'Actuator behavior, Pearson r & group comparison',
                  icon: Gauge,
                },
                {
                  id: 'report' as NavSectionId,
                  title: 'Academic PDF Report',
                  sub: '15-section A4 report with embedded charts & CSV',
                  icon: FileText,
                },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] dark:text-white group-hover:text-[#059669] dark:group-hover:text-[#10B981] transition-colors truncate">
                          {link.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                          {link.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#059669] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
