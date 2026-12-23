import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Gauge, Info, TrendingUp } from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import {
  DatasetState,
  EngineRecord,
  FullAnalysisResult,
  NavSectionId,
} from '../types/analytics';
import { formatCompactNumber, formatNumber } from '../utils/statistics';

interface EngineeringAnalysisPageProps {
  dataset: DatasetState | null;
  records: EngineRecord[];
  analysis: FullAnalysisResult | null;
  isDark: boolean;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
}

export function EngineeringAnalysisPage({
  dataset,
  records,
  analysis,
  isDark,
  onNavigate,
  onLoadSampleDataset,
}: EngineeringAnalysisPageProps) {
  const [showPearsonAnalysis, setShowPearsonAnalysis] = useState(true);

  const scatterPoints = useMemo(() => {
    if (records.length <= 1200) return records;
    const step = Math.ceil(records.length / 1000);
    return records.filter((_, i) => i % step === 0 || i === records.length - 1);
  }, [records]);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset Available for Engineering Analysis"
        description="Upload a diesel engine telemetry file to investigate VGT actuator behavior over time, MAP pressure response, grouped median shifts, and linear association."
        onNavigate={onNavigate}
        onLoadSampleDataset={onLoadSampleDataset}
      />
    );
  }

  const eng = analysis.engineering;
  const disp = analysis.dispersion;
  const ct = analysis.centralTendency;
  const gc = eng.groupComparison;

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#163327' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0D1A14' : '#FFFFFF',
    borderColor: isDark ? '#065F46' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  return (
    <div className="space-y-6">
      {/* Top Telemetry Diagnostic Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Recording Time Span',
            value: `${formatCompactNumber(eng.timeSpanSeconds, 2)} s`,
            sub: eng.avgSamplingInterval
              ? `Avg interval: ${formatCompactNumber(eng.avgSamplingInterval, 3)} s`
              : `${formatCompactNumber(eng.timeMin, 2)}s to ${formatCompactNumber(eng.timeMax, 2)}s`,
          },
          {
            label: 'VGT Actuator Envelope',
            value: `${formatCompactNumber(eng.vgtMin, 1)}% – ${formatCompactNumber(eng.vgtMax, 1)}%`,
            sub: `${eng.vgtTransitionCount.toLocaleString()} transitions · ${eng.vgtDistinctCount.toLocaleString()} unique values`,
          },
          {
            label: 'MAP Pressure Envelope',
            value: `${formatNumber(eng.mapMin, 1)} – ${formatNumber(eng.mapMax, 1)} kPa`,
            sub: `Spread (Range): ${formatNumber(eng.mapRange, 2)} kPa · IQR: ${formatNumber(disp.iqr, 2)} kPa`,
          },
          {
            label: 'Max Group Median Shift',
            value: `${formatNumber(gc.maxMedianDifference, 2)} kPa`,
            sub:
              gc.highestMedianGroup && gc.lowestMedianGroup && gc.groups.length > 1
                ? `${gc.lowestMedianGroup.label} vs ${gc.highestMedianGroup.label}`
                : 'Single VGT group observed',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5"
          >
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{card.label}</p>
            <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#064E3B] dark:text-[#10B981]">
              {card.value}
            </p>
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">{card.sub}</p>
          </div>
        ))}
      </section>

      {/* Five-Point Engineering Investigation Matrix */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E2E8F0] dark:border-emerald-950/70">
          <Gauge className="w-5 h-5 text-[#059669] dark:text-[#10B981]" />
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Data-Grounded Engineering Findings
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              All statements below are computed directly from the uploaded observations in {dataset.fileName}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              01. VGT Actuator Behavior Over Time
            </h3>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              Across the {formatCompactNumber(eng.timeSpanSeconds, 2)}-second test interval,{' '}
              <span className="font-mono">VGT_Position_percent</span> operated between{' '}
              <span className="font-mono font-semibold">{formatNumber(eng.vgtMin, 2)}%</span> and{' '}
              <span className="font-mono font-semibold">{formatNumber(eng.vgtMax, 2)}%</span> (mean{' '}
              <span className="font-mono">{formatNumber(eng.vgtMean, 2)}%</span>, median{' '}
              <span className="font-mono">{formatNumber(eng.vgtMedian, 2)}%</span>). The actuator changed value{' '}
              <span className="font-mono font-semibold">{eng.vgtTransitionCount.toLocaleString()}</span> time(s) across{' '}
              <span className="font-mono">{eng.vgtDistinctCount.toLocaleString()}</span> distinct recorded settings.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              02. MAP Pressure Response Over Time
            </h3>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              Intake manifold pressure (<span className="font-mono">MAP_kPa</span>) spanned{' '}
              <span className="font-mono font-semibold">{formatNumber(eng.mapRange, 2)} kPa</span>, moving between{' '}
              <span className="font-mono">{formatNumber(eng.mapMin, 2)} kPa</span> and{' '}
              <span className="font-mono">{formatNumber(eng.mapMax, 2)} kPa</span>. Central pressure settled at a mean of{' '}
              <span className="font-mono font-semibold">{formatNumber(eng.mapMean, 2)} kPa</span> and median of{' '}
              <span className="font-mono font-semibold">{formatNumber(eng.mapMedian, 2)} kPa</span>
              {eng.mapStdDevSample !== null
                ? `, with sample standard deviation ${formatNumber(eng.mapStdDevSample, 2)} kPa.`
                : '.'}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              03. Comparison of MAP Across VGT Settings
            </h3>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              {gc.groups.length > 1 && gc.highestMedianGroup && gc.lowestMedianGroup ? (
                <>
                  Using {gc.mode === 'discrete' ? 'exact discrete VGT settings' : `${gc.groups.length} equal-width VGT bins`}, the highest median MAP occurred at VGT{' '}
                  <span className="font-mono font-semibold">{gc.highestMedianGroup.label}</span> (median{' '}
                  <span className="font-mono font-semibold">{formatNumber(gc.highestMedianGroup.boxPlot.median, 2)} kPa</span>, n={gc.highestMedianGroup.count}), while the lowest median MAP occurred at VGT{' '}
                  <span className="font-mono font-semibold">{gc.lowestMedianGroup.label}</span> (median{' '}
                  <span className="font-mono font-semibold">{formatNumber(gc.lowestMedianGroup.boxPlot.median, 2)} kPa</span>, n={gc.lowestMedianGroup.count}) — a median shift of{' '}
                  <span className="font-mono font-semibold">{formatNumber(gc.maxMedianDifference, 2)} kPa</span>.{' '}
                  {gc.isMonotonicWithVgt
                    ? 'Medians progressed monotonically across ordered VGT groups in this specific dataset, though non-VGT factors may still contribute.'
                    : 'Medians did not follow a strictly monotonic pattern across ordered VGT groups, confirming that VGT position increases do not uniformly produce higher MAP.'}
                </>
              ) : (
                'Only one VGT position setting is present in the uploaded records, so cross-setting MAP shifts cannot be observed.'
              )}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              04. Pressure Distribution & Potential Outliers
            </h3>
            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              The central 50% of MAP observations occupy{' '}
              <span className="font-mono">{formatNumber(disp.q1, 2)}</span> to{' '}
              <span className="font-mono">{formatNumber(disp.q3, 2)} kPa</span> (IQR{' '}
              <span className="font-mono font-semibold">{formatNumber(disp.iqr, 2)} kPa</span>), with histogram modal class{' '}
              <span className="font-mono font-semibold">{ct.modalClassLabel}</span> ({formatNumber(ct.modalClassPercentage, 1)}% of records). Under the 1.5 × IQR rule,{' '}
              <span className="font-mono font-semibold">{disp.boxPlot.outliers.length.toLocaleString()}</span> potential outlier observation(s) fall outside [{formatNumber(disp.boxPlot.lowerFence, 2)},{' '}
              {formatNumber(disp.boxPlot.upperFence, 2)}] kPa, which may correspond to transient boost surges, rapid vane steps, or measurement anomalies.
            </p>
          </div>
        </div>
      </section>

      {/* Section 5: VGT-MAP Relationship & Optional Pearson Correlation */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-emerald-950/70">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-5 h-5 text-[#059669] dark:text-[#10B981]" />
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                05. VGT Position vs MAP Pressure Relationship
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Simultaneous scatter profile with optional Pearson linear correlation coefficient
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPearsonAnalysis((v) => !v)}
            className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              showPearsonAnalysis
                ? 'border-[#059669] bg-[#D1FAE5]/40 dark:bg-emerald-950/60 text-[#064E3B] dark:text-[#10B981]'
                : 'border-[#E2E8F0] dark:border-emerald-900/70 text-[#64748B] dark:text-slate-300'
            }`}
          >
            {showPearsonAnalysis ? 'Pearson Correlation: Enabled' : 'Enable Pearson Correlation'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Scatter Plot */}
          <div className="lg:col-span-2 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 26, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  type="number"
                  dataKey="VGT_Position_percent"
                  name="VGT Position"
                  unit="%"
                  tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                  label={{
                    value: 'VGT Position (%)',
                    position: 'insideBottom',
                    offset: -16,
                    style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="MAP_kPa"
                  name="MAP Pressure"
                  unit=" kPa"
                  tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                  label={{
                    value: 'MAP Pressure (kPa)',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                  }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={tooltipStyle}
                  formatter={(value, name) => [
                    name === 'VGT Position'
                      ? `${formatCompactNumber(Number(value), 2)} %`
                      : `${formatNumber(Number(value), 2)} kPa`,
                    name,
                  ]}
                />
                <Scatter
                  name="Observations"
                  data={scatterPoints}
                  fill="#059669"
                  fillOpacity={0.65}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Pearson Metrics & Scientific Caveat */}
          <div className="space-y-4">
            {showPearsonAnalysis ? (
              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 p-4 space-y-3">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                  Pearson Correlation Summary
                </p>

                {eng.correlation.available && eng.correlation.r !== null && eng.correlation.rSquared !== null ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">Pearson r</p>
                        <p className="text-2xl font-bold font-mono tabular-nums text-[#064E3B] dark:text-[#10B981]">
                          {formatNumber(eng.correlation.r, 4)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">R² (Linear)</p>
                        <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                          {formatNumber(eng.correlation.rSquared, 4)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-emerald-950/70 text-xs space-y-1">
                      <p className="text-[#0F172A] dark:text-slate-200 font-medium">
                        {eng.correlation.strengthLabel} · {eng.correlation.directionLabel}
                      </p>
                      <p className="text-[#64748B] dark:text-slate-400 font-mono">
                        Paired observations: n = {eng.correlation.n.toLocaleString()}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {eng.correlation.note}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 p-4 text-xs text-[#64748B] dark:text-slate-400">
                Pearson correlation display is hidden. Click &ldquo;Enable Pearson Correlation&rdquo; above to evaluate linear co-variation between simultaneous VGT and MAP readings.
              </div>
            )}

            <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/50 p-4 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                <p className="font-semibold">Correlation Does Not Imply Causation</p>
                <p className="mt-1 text-amber-900/90 dark:text-amber-300/90">
                  A positive or negative Pearson r reflects concurrent linear association only. Depending on engine calibration, closing or opening VGT vanes interacts nonlinearly with exhaust enthalpy, turbocharger spool lag, and backpressure.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dataset Limitations Section */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-[#059669] dark:text-[#10B981] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Scope & Limitations of the Dataset
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#475569] dark:text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                <span className="font-semibold text-[#0F172A] dark:text-white">Unobserved Engine Variables:</span>{' '}
                The required schema captures Time_s, VGT_Position_percent, and MAP_kPa without engine speed (RPM), fuel injection rate, engine torque/load, EGR valve flow, or ambient barometric pressure.
              </li>
              <li>
                <span className="font-semibold text-[#0F172A] dark:text-white">Transient Turbocharger Lag:</span>{' '}
                Simultaneous row-by-row pairing does not account for mechanical rotor inertia or intake manifold fill delay between a VGT actuator command and the resulting steady-state MAP change.
              </li>
              <li>
                <span className="font-semibold text-[#0F172A] dark:text-white">Actuator Convention Sensitivity:</span>{' '}
                Different diesel ECU platforms define 0% vs 100% VGT position as either fully open or fully closed vanes; always verify hardware actuator sign conventions before drawing physical control conclusions.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
