import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { GroupedBoxPlotSvg, HorizontalBoxPlotSvg } from '../components/BoxPlotSvg';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import { DatasetState, EngineRecord, NavSectionId } from '../types/analytics';
import {
  analyzeDataset,
  formatCompactNumber,
  formatNumber,
  getRecommendedBinCount,
} from '../utils/statistics';

interface VisualizationsPageProps {
  dataset: DatasetState | null;
  records: EngineRecord[];
  histogramBins: number | null;
  onChangeHistogramBins: (bins: number) => void;
  vgtGroupMode: 'auto' | 'discrete' | 'binned';
  onChangeVgtGroupMode: (mode: 'auto' | 'discrete' | 'binned') => void;
  vgtGroupBins: number;
  onChangeVgtGroupBins: (bins: number) => void;
  isDark: boolean;
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
}

export function VisualizationsPage({
  dataset,
  records,
  histogramBins,
  onChangeHistogramBins,
  vgtGroupMode,
  onChangeVgtGroupMode,
  vgtGroupBins,
  onChangeVgtGroupBins,
  isDark,
  onNavigate,
  onLoadSampleDataset,
}: VisualizationsPageProps) {
  const [timeMinFilter, setTimeMinFilter] = useState('');
  const [timeMaxFilter, setTimeMaxFilter] = useState('');
  const [vgtMinFilter, setVgtMinFilter] = useState('');
  const [vgtMaxFilter, setVgtMaxFilter] = useState('');

  const filteredRecords = useMemo(() => {
    const tMin = timeMinFilter.trim() !== '' ? Number(timeMinFilter) : null;
    const tMax = timeMaxFilter.trim() !== '' ? Number(timeMaxFilter) : null;
    const vMin = vgtMinFilter.trim() !== '' ? Number(vgtMinFilter) : null;
    const vMax = vgtMaxFilter.trim() !== '' ? Number(vgtMaxFilter) : null;

    return records.filter((r) => {
      if (tMin !== null && !Number.isNaN(tMin) && r.Time_s < tMin) return false;
      if (tMax !== null && !Number.isNaN(tMax) && r.Time_s > tMax) return false;
      if (vMin !== null && !Number.isNaN(vMin) && r.VGT_Position_percent < vMin) return false;
      if (vMax !== null && !Number.isNaN(vMax) && r.VGT_Position_percent > vMax) return false;
      return true;
    });
  }, [records, timeMinFilter, timeMaxFilter, vgtMinFilter, vgtMaxFilter]);

  const effectiveBins =
    histogramBins ?? getRecommendedBinCount(Math.max(1, filteredRecords.length));

  const viewAnalysis = useMemo(
    () =>
      analyzeDataset(filteredRecords, {
        histogramBins: effectiveBins,
        vgtGroupMode,
        vgtGroupBins,
      }),
    [filteredRecords, effectiveBins, vgtGroupMode, vgtGroupBins]
  );

  // Downsample time series only when rendering > 1500 points to keep SVG silky responsive
  const timeSeriesData = useMemo(() => {
    const sorted = [...filteredRecords].sort((a, b) => a.Time_s - b.Time_s);
    if (sorted.length <= 1500) return sorted;
    const step = Math.ceil(sorted.length / 1200);
    return sorted.filter((_, i) => i % step === 0 || i === sorted.length - 1);
  }, [filteredRecords]);

  if (!dataset || records.length === 0) {
    return (
      <EmptyDatasetState
        title="No Dataset Available for Visualizations"
        description="Upload a diesel engine CSV or Excel file to explore the interactive MAP Histogram, 1.5 × IQR Box Plot, VGT vs Time, MAP vs Time, and grouped MAP comparison charts."
        onNavigate={onNavigate}
        onLoadSampleDataset={onLoadSampleDataset}
      />
    );
  }

  const hasChartFilters = Boolean(timeMinFilter || timeMaxFilter || vgtMinFilter || vgtMaxFilter);
  const distinctVgtCount = new Set(filteredRecords.map((r) => r.VGT_Position_percent)).size;

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#163327' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0D1A14' : '#FFFFFF',
    borderColor: isDark ? '#065F46' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12)',
  };

  return (
    <div className="space-y-6">
      {/* Interactive Chart Filtering Toolbar */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Interactive Chart Slice Filters
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
            <span className="font-mono tabular-nums">
              Plotting {filteredRecords.length.toLocaleString()} / {records.length.toLocaleString()} records
            </span>
            {hasChartFilters && (
              <button
                type="button"
                onClick={() => {
                  setTimeMinFilter('');
                  setTimeMaxFilter('');
                  setVgtMinFilter('');
                  setVgtMaxFilter('');
                }}
                className="inline-flex items-center gap-1 text-[#059669] dark:text-[#10B981] hover:underline font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400 mb-1">
              Time Min (s)
            </label>
            <input
              type="number"
              step="any"
              value={timeMinFilter}
              onChange={(e) => setTimeMinFilter(e.target.value)}
              placeholder="Start s"
              className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-xs font-mono tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#059669]/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400 mb-1">
              Time Max (s)
            </label>
            <input
              type="number"
              step="any"
              value={timeMaxFilter}
              onChange={(e) => setTimeMaxFilter(e.target.value)}
              placeholder="End s"
              className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-xs font-mono tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#059669]/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400 mb-1">
              VGT Min (%)
            </label>
            <input
              type="number"
              step="any"
              value={vgtMinFilter}
              onChange={(e) => setVgtMinFilter(e.target.value)}
              placeholder="Min %"
              className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-xs font-mono tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#059669]/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400 mb-1">
              VGT Max (%)
            </label>
            <input
              type="number"
              step="any"
              value={vgtMaxFilter}
              onChange={(e) => setVgtMaxFilter(e.target.value)}
              placeholder="Max %"
              className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-xs font-mono tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#059669]/40"
            />
          </div>
        </div>
      </section>

      {!viewAnalysis ? (
        <div className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
          No records match the selected chart slice filters. Adjust or reset your filter bounds above.
        </div>
      ) : (
        <>
          {/* CHART 1: MAP Histogram */}
          <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Chart 1: MAP Pressure Distribution Histogram
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Modal class highlighted in Deep Forest Green:{' '}
                  <span className="font-mono font-semibold text-[#064E3B] dark:text-[#10B981]">
                    {viewAnalysis.centralTendency.modalClassLabel}
                  </span>{' '}
                  ({viewAnalysis.centralTendency.modalClassFrequency.toLocaleString()} records ·{' '}
                  {formatNumber(viewAnalysis.centralTendency.modalClassPercentage, 1)}%)
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label
                  htmlFor="histogram-bins"
                  className="text-xs font-medium text-[#64748B] dark:text-slate-400 whitespace-nowrap"
                >
                  Bins: <span className="font-mono font-semibold text-[#0F172A] dark:text-white">{viewAnalysis.histogram.length}</span>
                </label>
                <input
                  id="histogram-bins"
                  type="range"
                  min={4}
                  max={28}
                  value={effectiveBins}
                  onChange={(e) => onChangeHistogramBins(Number(e.target.value))}
                  className="w-32 accent-[#059669]"
                />
              </div>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={viewAnalysis.histogram}
                  margin={{ top: 12, right: 20, left: 10, bottom: 38 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                    angle={-25}
                    textAnchor="end"
                    height={54}
                    label={{
                      value: 'MAP Pressure Interval (kPa)',
                      position: 'insideBottom',
                      offset: -24,
                      style: { fontSize: 12, fill: axisColor, fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                    label={{
                      value: 'Frequency (Records)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fontSize: 12, fill: axisColor, fontWeight: 600 },
                    }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, _name, item) => {
                      const pct = item?.payload?.relativeFrequency ?? 0;
                      const isModal = item?.payload?.isModalClass;
                      return [
                        `${Number(value).toLocaleString()} records (${formatNumber(pct, 1)}%)${isModal ? ' · Modal Class' : ''}`,
                        'Frequency',
                      ];
                    }}
                    labelFormatter={(label) => `MAP Interval: ${label} kPa`}
                  />
                  <Bar dataKey="frequency" radius={[4, 4, 0, 0]}>
                    {viewAnalysis.histogram.map((bin) => (
                      <Cell
                        key={bin.binIndex}
                        fill={
                          bin.isModalClass
                            ? isDark
                              ? '#10B981'
                              : '#064E3B'
                            : isDark
                              ? '#065F46'
                              : '#34D399'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* CHART 2: MAP Box Plot */}
          <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Chart 2: MAP Pressure Box Plot & Outlier Detection
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  1.5 × IQR fences: [{formatNumber(viewAnalysis.dispersion.boxPlot.lowerFence, 2)},{' '}
                  {formatNumber(viewAnalysis.dispersion.boxPlot.upperFence, 2)}] kPa ·{' '}
                  {viewAnalysis.dispersion.boxPlot.outliers.length} potential outlier(s) detected
                </p>
              </div>
            </div>

            <HorizontalBoxPlotSvg stats={viewAnalysis.dispersion.boxPlot} isDark={isDark} />

            {viewAnalysis.dispersion.boxPlot.outliers.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-emerald-950/70">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-white mb-2">
                  Detected 1.5 × IQR Potential Outliers (showing up to 10)
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead className="text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-emerald-950/70">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Row #</th>
                        <th className="py-2 pr-4 font-medium">Direction</th>
                        <th className="py-2 pr-4 font-medium text-right">MAP_kPa</th>
                        <th className="py-2 pr-4 font-medium text-right">Time_s</th>
                        <th className="py-2 font-medium text-right">VGT (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-950/60">
                      {viewAnalysis.dispersion.boxPlot.outliers.slice(0, 10).map((o) => (
                        <tr key={`${o.rowIndex}-${o.value}`}>
                          <td className="py-1.5 pr-4 text-[#64748B] dark:text-slate-400">#{o.rowIndex}</td>
                          <td className="py-1.5 pr-4 text-amber-600 dark:text-amber-400">
                            {o.direction === 'high' ? 'Above upper fence' : 'Below lower fence'}
                          </td>
                          <td className="py-1.5 pr-4 text-right font-semibold text-[#0F172A] dark:text-white">
                            {formatNumber(o.value, 2)} kPa
                          </td>
                          <td className="py-1.5 pr-4 text-right text-[#64748B] dark:text-slate-300">
                            {formatCompactNumber(o.time_s, 2)} s
                          </td>
                          <td className="py-1.5 text-right text-[#64748B] dark:text-slate-300">
                            {formatCompactNumber(o.vgt_percent, 1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* CHARTS 3 & 4: Time Series Side-by-Side on XL */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* CHART 3: VGT Position vs Time */}
            <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Chart 3: VGT Position vs Time
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Turbocharger vane actuator position (%) over elapsed time (seconds)
                </p>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={timeSeriesData}
                    margin={{ top: 10, right: 16, left: 6, bottom: 24 }}
                  >
                    <defs>
                      <linearGradient id="vgtAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis
                      dataKey="Time_s"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                      label={{
                        value: 'Time (seconds)',
                        position: 'insideBottom',
                        offset: -14,
                        style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                      }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                      label={{
                        value: 'VGT Position (%)',
                        angle: -90,
                        position: 'insideLeft',
                        style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                      }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelFormatter={(t) => `Time: ${formatCompactNumber(Number(t), 3)} s`}
                      formatter={(val) => [`${formatNumber(Number(val), 2)} %`, 'VGT Position']}
                    />
                    <Area
                      type="monotone"
                      dataKey="VGT_Position_percent"
                      stroke="#059669"
                      strokeWidth={2}
                      fill="url(#vgtAreaGrad)"
                      dot={timeSeriesData.length <= 60 ? { r: 2.5, fill: '#059669' } : false}
                      activeDot={{ r: 5, fill: '#064E3B' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* CHART 4: MAP Pressure vs Time */}
            <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Chart 4: MAP Pressure vs Time
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Intake manifold pressure response (kPa) over elapsed time (seconds)
                </p>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={timeSeriesData}
                    margin={{ top: 10, right: 16, left: 6, bottom: 24 }}
                  >
                    <defs>
                      <linearGradient id="mapAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isDark ? '#10B981' : '#064E3B'} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={isDark ? '#10B981' : '#064E3B'} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis
                      dataKey="Time_s"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                      label={{
                        value: 'Time (seconds)',
                        position: 'insideBottom',
                        offset: -14,
                        style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                      }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: axisColor, fontFamily: 'JetBrains Mono, monospace' }}
                      label={{
                        value: 'MAP Pressure (kPa)',
                        angle: -90,
                        position: 'insideLeft',
                        style: { fontSize: 11.5, fill: axisColor, fontWeight: 600 },
                      }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelFormatter={(t) => `Time: ${formatCompactNumber(Number(t), 3)} s`}
                      formatter={(val) => [`${formatNumber(Number(val), 2)} kPa`, 'MAP Pressure']}
                    />
                    <Area
                      type="monotone"
                      dataKey="MAP_kPa"
                      stroke={isDark ? '#10B981' : '#064E3B'}
                      strokeWidth={2}
                      fill="url(#mapAreaGrad)"
                      dot={timeSeriesData.length <= 60 ? { r: 2.5, fill: '#064E3B' } : false}
                      activeDot={{ r: 5, fill: '#059669' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* CHART 5: MAP Comparison by VGT Position */}
          <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Chart 5: MAP Pressure Comparison by VGT Position
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  {viewAnalysis.engineering.groupComparison.mode === 'discrete'
                    ? `Grouped by exact discrete VGT position settings (${viewAnalysis.engineering.groupComparison.groups.length} groups)`
                    : `Continuous VGT values grouped into ${viewAnalysis.engineering.groupComparison.groups.length} equal-width intervals`}{' '}
                  · Max median difference:{' '}
                  <span className="font-mono font-semibold text-[#064E3B] dark:text-[#10B981]">
                    {formatNumber(viewAnalysis.engineering.groupComparison.maxMedianDifference, 2)} kPa
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70">
                  {(['auto', 'discrete', 'binned'] as const).map((m) => {
                    const disabled = m === 'discrete' && distinctVgtCount > 20;
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={disabled}
                        title={
                          disabled
                            ? `Discrete grouping disabled when > 20 unique VGT values (${distinctVgtCount} detected)`
                            : undefined
                        }
                        onClick={() => onChangeVgtGroupMode(m)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors disabled:opacity-40 whitespace-nowrap ${
                          vgtGroupMode === m
                            ? 'bg-white dark:bg-[#059669] text-[#0F172A] dark:text-white shadow-xs'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>

                {viewAnalysis.engineering.groupComparison.mode === 'binned' && (
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="vgt-group-bins"
                      className="text-xs text-[#64748B] dark:text-slate-400 whitespace-nowrap"
                    >
                      VGT Bins:{' '}
                      <span className="font-mono font-semibold text-[#0F172A] dark:text-white">
                        {vgtGroupBins}
                      </span>
                    </label>
                    <input
                      id="vgt-group-bins"
                      type="range"
                      min={3}
                      max={10}
                      value={vgtGroupBins}
                      onChange={(e) => onChangeVgtGroupBins(Number(e.target.value))}
                      className="w-24 accent-[#059669]"
                    />
                  </div>
                )}
              </div>
            </div>

            <GroupedBoxPlotSvg
              groups={viewAnalysis.engineering.groupComparison.groups}
              isDark={isDark}
            />

            {/* Group Median Comparison Table */}
            <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-emerald-950/70">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#F8FAFC] dark:bg-[#09140F] text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-emerald-950/70">
                  <tr>
                    <th className="py-2.5 px-3 font-sans font-semibold">VGT Position Group</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">n</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">Min (kPa)</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">Q1 (kPa)</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">Median (kPa)</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">Q3 (kPa)</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">Max (kPa)</th>
                    <th className="py-2.5 px-3 text-right font-sans font-semibold">IQR (kPa)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-950/60">
                  {viewAnalysis.engineering.groupComparison.groups.map((g) => (
                    <tr
                      key={g.groupKey}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/30"
                    >
                      <td className="py-2 px-3 font-semibold text-[#0F172A] dark:text-white">
                        {g.label}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] dark:text-slate-400">
                        {g.count}
                      </td>
                      <td className="py-2 px-3 text-right text-[#0F172A] dark:text-slate-200">
                        {formatNumber(g.boxPlot.min, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#0F172A] dark:text-slate-200">
                        {formatNumber(g.boxPlot.q1, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-[#059669] dark:text-[#10B981]">
                        {formatNumber(g.boxPlot.median, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#0F172A] dark:text-slate-200">
                        {formatNumber(g.boxPlot.q3, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#0F172A] dark:text-slate-200">
                        {formatNumber(g.boxPlot.max, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] dark:text-slate-300">
                        {formatNumber(g.boxPlot.iqr, 2)}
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
