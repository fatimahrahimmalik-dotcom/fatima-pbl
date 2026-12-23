import { Download, Info } from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import {
  DatasetState,
  FullAnalysisResult,
  NavSectionId,
  VarianceMode,
} from '../types/analytics';
import { exportStatisticalSummaryCsv } from '../utils/fileParser';
import {
  formatCompactNumber,
  formatNumber,
  QUARTILE_METHOD_DESCRIPTION,
  QUARTILE_METHOD_NAME,
} from '../utils/statistics';

interface StatisticalAnalysisPageProps {
  dataset: DatasetState | null;
  analysis: FullAnalysisResult | null;
  varianceMode: VarianceMode;
  onChangeVarianceMode: (mode: VarianceMode) => void;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

export function StatisticalAnalysisPage({
  dataset,
  analysis,
  varianceMode,
  onChangeVarianceMode,
  onNavigate,
  onLoadSampleDataset,
  onNotify,
}: StatisticalAnalysisPageProps) {
  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset Available for Statistical Analysis"
        description="Upload a valid CSV or Excel engine dataset to compute exact measures of central tendency, dispersion, quartiles, and engineering interpretations on MAP_kPa."
        onNavigate={onNavigate}
        onLoadSampleDataset={onLoadSampleDataset}
      />
    );
  }

  const ct = analysis.centralTendency;
  const disp = analysis.dispersion;

  const varianceVal = varianceMode === 'sample' ? disp.sampleVariance : disp.populationVariance;
  const stdDevVal = varianceMode === 'sample' ? disp.sampleStdDev : disp.populationStdDev;
  const cvVal =
    varianceMode === 'sample'
      ? disp.coefficientOfVariationSample
      : disp.coefficientOfVariationPopulation;

  const meanMinusMedian = ct.mean - ct.median;
  const symmetryNote =
    Math.abs(meanMinusMedian) < (stdDevVal ?? 1) * 0.1
      ? 'Mean and median are closely aligned, indicating a roughly balanced central pressure distribution.'
      : meanMinusMedian > 0
        ? `The mean exceeds the median by ${formatNumber(meanMinusMedian, 2)} kPa, indicating right-skewed pressure spikes pulling the average upward.`
        : `The mean is ${formatNumber(Math.abs(meanMinusMedian), 2)} kPa below the median, indicating lower-pressure observations pulling the average downward.`;

  const modeValueDisplay = ct.mode.hasExactMode
    ? ct.mode.modes.map((m) => `${formatCompactNumber(m, 3)} kPa`).join(', ')
    : 'No exact mode';

  const handleExportSummary = () => {
    exportStatisticalSummaryCsv(dataset, analysis, varianceMode);
    onNotify(
      'success',
      'Statistical Summary Exported',
      `Downloaded CSV statistical summary (${varianceMode} basis) for ${dataset.fileName}.`
    );
  };

  const centralTendencyCards = [
    {
      title: 'Mean MAP Pressure',
      result: `${formatNumber(ct.mean, 3)} kPa`,
      formula: 'x̄ = (Σ xᵢ) / n',
      explanation: `Sum of all ${ct.count.toLocaleString()} valid MAP_kPa readings (${formatNumber(ct.sum, 2)} kPa) divided by n = ${ct.count.toLocaleString()}.`,
      engineeringContext: `Represents the arithmetic average intake manifold pressure across the entire test cycle. ${symmetryNote}`,
    },
    {
      title: 'Median MAP Pressure (Q2)',
      result: `${formatNumber(ct.median, 3)} kPa`,
      formula: ct.count % 2 === 1 ? 'x_(n+1)/2 (odd n)' : '(x_(n/2) + x_(n/2 + 1)) / 2 (even n)',
      explanation:
        'Middle value of sorted MAP_kPa observations; 50% of recorded pressures are at or below this threshold.',
      engineeringContext:
        'Because median is resistant to extreme transient boost surges or sensor spikes, it provides a reliable baseline of typical intake manifold pressure.',
    },
    {
      title: 'Exact Mode MAP Pressure',
      result: modeValueDisplay,
      formula: 'argmax_x count(x) where count(x) > 1',
      explanation: ct.mode.hasExactMode
        ? `${ct.mode.isMultimodal ? `Multimodal tie (${ct.mode.modes.length} values)` : 'Single exact mode'} occurring ${ct.mode.frequency} times out of ${ct.count.toLocaleString()} observations (${ct.mode.uniqueValueCount.toLocaleString()} unique values).`
        : `All ${ct.mode.uniqueValueCount.toLocaleString()} valid MAP values appear only once; no exact numeric value repeats.`,
      engineeringContext: `Continuous pressure transducer readings frequently produce unique decimal values, so exact mode may lack physical significance. The histogram modal class (${ct.modalClassLabel}, containing ${ct.modalClassFrequency.toLocaleString()} records or ${formatNumber(ct.modalClassPercentage, 1)}%) better identifies the dominant operating pressure band.`,
    },
  ];

  const dispersionCards = [
    {
      title: 'Range',
      result: `${formatNumber(disp.range, 3)} kPa`,
      formula: 'Range = max(x) − min(x)',
      explanation: `Difference between peak MAP (${formatNumber(disp.max, 3)} kPa) and minimum MAP (${formatNumber(disp.min, 3)} kPa).`,
      engineeringContext:
        'Captures the full pressure envelope experienced by the intake manifold across the recording, including both idle/low-load and peak-boost operating points.',
    },
    {
      title: varianceMode === 'sample' ? 'Sample Variance (s²)' : 'Population Variance (σ²)',
      result: varianceVal !== null ? `${formatNumber(varianceVal, 3)} kPa²` : 'N/A (n < 2)',
      formula: varianceMode === 'sample' ? 's² = Σ(xᵢ − x̄)² / (n − 1)' : 'σ² = Σ(xᵢ − μ)² / n',
      explanation:
        varianceMode === 'sample'
          ? 'Unbiased sample variance using Bessel’s correction (n − 1 denominator), appropriate when treating telemetry as a sample of engine operation.'
          : 'Population variance dividing squared deviations by n, appropriate when treating the uploaded dataset as the complete population of interest.',
      engineeringContext:
        'Quantifies average squared pressure deviation around the mean; larger variance reflects broader boost transitions or multi-regime load changes.',
    },
    {
      title:
        varianceMode === 'sample'
          ? 'Sample Standard Deviation (s)'
          : 'Population Standard Deviation (σ)',
      result: stdDevVal !== null ? `${formatNumber(stdDevVal, 3)} kPa` : 'N/A (n < 2)',
      formula: varianceMode === 'sample' ? 's = √[ Σ(xᵢ − x̄)² / (n − 1) ]' : 'σ = √[ Σ(xᵢ − μ)² / n ]',
      explanation: `Square root of ${varianceMode} variance, restoring original pressure units (kPa).${cvVal !== null ? ` Coefficient of variation: ${formatNumber(cvVal, 2)}%.` : ''}`,
      engineeringContext: `Indicates typical distance of individual MAP readings from the mean (${formatNumber(ct.mean, 2)} kPa). Useful for comparing pressure stability across operating datasets.`,
    },
    {
      title: 'Interquartile Range (IQR)',
      result: `${formatNumber(disp.iqr, 3)} kPa`,
      formula: 'IQR = Q3 − Q1',
      explanation: `Span of the central 50% of MAP observations between Q1 (${formatNumber(disp.q1, 3)} kPa) and Q3 (${formatNumber(disp.q3, 3)} kPa).`,
      engineeringContext: `Provides a robust measure of pressure dispersion unaffected by extreme tails. Using the 1.5 × IQR rule (fences ${formatNumber(disp.boxPlot.lowerFence, 2)} to ${formatNumber(disp.boxPlot.upperFence, 2)} kPa), ${disp.boxPlot.outliers.length.toLocaleString()} potential outlier record(s) were detected.`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Control Header: Variance Mode Switch & Export */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
            MAP_kPa Statistical Engine
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Computed from {analysis.recordCount.toLocaleString()} validated observations in{' '}
            <span className="font-medium text-[#0F172A] dark:text-slate-200">{dataset.fileName}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70"
            role="group"
            aria-label="Variance calculation mode"
          >
            <button
              type="button"
              onClick={() => onChangeVarianceMode('sample')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                varianceMode === 'sample'
                  ? 'bg-white dark:bg-[#059669] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Sample (n − 1)
            </button>
            <button
              type="button"
              onClick={() => onChangeVarianceMode('population')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                varianceMode === 'population'
                  ? 'bg-white dark:bg-[#059669] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              Population (n)
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Summary CSV
          </button>
        </div>
      </section>

      {/* Section A: Measures of Central Tendency */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
            01. Measures of Central Tendency
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Locates the typical operating level of intake manifold pressure (MAP_kPa)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {centralTendencyCards.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  {item.title}
                </p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#064E3B] dark:text-[#10B981] break-words">
                  {item.result}
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 font-mono text-xs text-[#0F172A] dark:text-slate-200">
                  {item.formula}
                </div>
                <p className="mt-3 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {item.explanation}
                </p>
              </div>
              <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] dark:border-emerald-950/70">
                <p className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981]">
                  Engineering Interpretation
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {item.engineeringContext}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Dedicated Continuous Data Mode vs Modal Class Note */}
        <div className="rounded-xl bg-[#D1FAE5]/30 dark:bg-emerald-950/35 border border-[#059669]/25 p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#064E3B] dark:text-[#10B981] shrink-0 mt-0.5" />
          <div className="text-xs text-[#0F172A] dark:text-slate-200 leading-relaxed">
            <span className="font-semibold text-[#064E3B] dark:text-[#10B981]">
              Continuous Data & Modal Class Note:
            </span>{' '}
            Because MAP_kPa is measured from a continuous pressure sensor, exact floating-point repeats may be rare or coincidental. Grouping observations into histogram intervals reveals the{' '}
            <span className="font-semibold">Histogram Modal Class</span> ({ct.modalClassLabel}, containing{' '}
            <span className="font-mono font-semibold">{ct.modalClassFrequency.toLocaleString()}</span> records or{' '}
            <span className="font-mono font-semibold">{formatNumber(ct.modalClassPercentage, 1)}%</span>), which reliably highlights the most frequently occupied boost regime.
          </div>
        </div>
      </section>

      {/* Section B: Five-Number Summary & Quartile Methodology */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#E2E8F0] dark:border-emerald-950/70">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
              02. Five-Number Summary & Quartiles
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Method: {QUARTILE_METHOD_NAME}
            </p>
          </div>
          <span className="text-xs font-mono text-[#059669] dark:text-[#10B981]">
            IQR = Q3 − Q1 = {formatNumber(disp.iqr, 3)} kPa
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Minimum (0%)', value: disp.min },
            { label: 'Q1 (25%)', value: disp.q1 },
            { label: 'Q2 / Median (50%)', value: disp.q2, highlight: true },
            { label: 'Q3 (75%)', value: disp.q3 },
            { label: 'Maximum (100%)', value: disp.max },
          ].map((q) => (
            <div
              key={q.label}
              className={`rounded-lg p-4 border ${
                q.highlight
                  ? 'bg-[#D1FAE5]/35 dark:bg-emerald-950/50 border-[#059669]/40'
                  : 'bg-[#F8FAFC] dark:bg-[#09140F] border-[#E2E8F0] dark:border-emerald-950/70'
              }`}
            >
              <p className="text-xs text-[#64748B] dark:text-slate-400">{q.label}</p>
              <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                {formatNumber(q.value, 2)}
                <span className="ml-1 text-xs font-normal text-[#64748B] dark:text-slate-400">
                  kPa
                </span>
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">
            Quartile Formula Documentation:
          </span>{' '}
          {QUARTILE_METHOD_DESCRIPTION}
        </p>
      </section>

      {/* Section C: Measures of Dispersion */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
            03. Measures of Dispersion
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Quantifies variability and spread of intake manifold pressure ({varianceMode === 'sample' ? 'Sample' : 'Population'} variance mode active)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {dispersionCards.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {item.title}
                  </p>
                  <span className="font-mono text-xs text-[#64748B] dark:text-slate-500">
                    MAP_kPa
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#064E3B] dark:text-[#10B981]">
                  {item.result}
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 font-mono text-xs text-[#0F172A] dark:text-slate-200">
                  {item.formula}
                </div>
                <p className="mt-3 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {item.explanation}
                </p>
              </div>
              <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] dark:border-emerald-950/70">
                <p className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981]">
                  Engineering Interpretation
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {item.engineeringContext}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
