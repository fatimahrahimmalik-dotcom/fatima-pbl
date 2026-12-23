import { useState } from 'react';
import { BoxPlotStats, VgtGroupStats } from '../types/analytics';
import { formatCompactNumber, formatNumber } from '../utils/statistics';

interface HorizontalBoxPlotProps {
  stats: BoxPlotStats;
  isDark?: boolean;
}

export function HorizontalBoxPlotSvg({ stats, isDark = false }: HorizontalBoxPlotProps) {
  const [hoveredOutlier, setHoveredOutlier] = useState<BoxPlotStats['outliers'][number] | null>(null);

  const width = 820;
  const height = 225;
  const pad = { left: 48, right: 48, top: 34, bottom: 56 };
  const plotW = width - pad.left - pad.right;
  const centerY = pad.top + 66;
  const boxH = 54;
  const axisY = pad.top + 126;

  const span = stats.max - stats.min;
  const domainPad = span === 0 ? 10 : span * 0.08;
  const domainMin = stats.min - domainPad;
  const domainMax = stats.max + domainPad;

  const toX = (val: number) =>
    pad.left + ((val - domainMin) / (domainMax - domainMin)) * plotW;

  const tickCount = 6;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    domainMin + ((domainMax - domainMin) / tickCount) * i
  );

  const xLowW = toX(stats.lowerWhisker);
  const xQ1 = toX(stats.q1);
  const xMed = toX(stats.median);
  const xQ3 = toX(stats.q3);
  const xHighW = toX(stats.upperWhisker);
  const xMean = toX(stats.mean);

  const gridStroke = isDark ? '#163327' : '#E2E8F0';
  const axisText = isDark ? '#94A3B8' : '#64748B';
  const labelText = isDark ? '#E2E8F0' : '#064E3B';
  const boxFill = isDark ? 'rgba(16, 185, 129, 0.22)' : '#D1FAE5';
  const whiskerStroke = isDark ? '#10B981' : '#064E3B';

  return (
    <div className="relative w-full">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label="MAP Pressure Box Plot showing Minimum, Q1, Median, Q3, Maximum, and potential outliers"
        >
          {/* Vertical Grid Lines & X-Axis Ticks */}
          {ticks.map((t, idx) => {
            const x = toX(t);
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={axisY}
                  stroke={gridStroke}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={axisY + 18}
                  textAnchor="middle"
                  fill={axisText}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatCompactNumber(t, 1)}
                </text>
              </g>
            );
          })}

          {/* Axis Baseline */}
          <line x1={pad.left} y1={axisY} x2={pad.left + plotW} y2={axisY} stroke={axisText} strokeWidth={1} />

          {/* Lower & Upper 1.5xIQR Fences (if inside domain) */}
          {stats.lowerFence >= domainMin && (
            <line
              x1={toX(stats.lowerFence)}
              y1={centerY - 36}
              x2={toX(stats.lowerFence)}
              y2={centerY + 36}
              stroke="#D97706"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.7}
            />
          )}
          {stats.upperFence <= domainMax && (
            <line
              x1={toX(stats.upperFence)}
              y1={centerY - 36}
              x2={toX(stats.upperFence)}
              y2={centerY + 36}
              stroke="#D97706"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.7}
            />
          )}

          {/* Whiskers */}
          <line x1={xLowW} y1={centerY} x2={xQ1} y2={centerY} stroke={whiskerStroke} strokeWidth={2.2} />
          <line x1={xQ3} y1={centerY} x2={xHighW} y2={centerY} stroke={whiskerStroke} strokeWidth={2.2} />
          <line x1={xLowW} y1={centerY - 15} x2={xLowW} y2={centerY + 15} stroke={whiskerStroke} strokeWidth={2.2} />
          <line x1={xHighW} y1={centerY - 15} x2={xHighW} y2={centerY + 15} stroke={whiskerStroke} strokeWidth={2.2} />

          {/* IQR Box (Q1 to Q3) */}
          <rect
            x={xQ1}
            y={centerY - boxH / 2}
            width={Math.max(3, xQ3 - xQ1)}
            height={boxH}
            rx={5}
            fill={boxFill}
            stroke="#059669"
            strokeWidth={2.2}
          />

          {/* Median Line */}
          <line
            x1={xMed}
            y1={centerY - boxH / 2}
            x2={xMed}
            y2={centerY + boxH / 2}
            stroke={whiskerStroke}
            strokeWidth={3.2}
          />

          {/* Mean Diamond */}
          <polygon
            points={`${xMean},${centerY - 7} ${xMean + 7},${centerY} ${xMean},${centerY + 7} ${xMean - 7},${centerY}`}
            fill="#059669"
            stroke={isDark ? '#07110D' : '#FFFFFF'}
            strokeWidth={1.5}
          />

          {/* Key Landmark Annotations */}
          <text
            x={xLowW}
            y={centerY - 22}
            textAnchor="middle"
            fill={axisText}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {formatCompactNumber(stats.lowerWhisker, 1)}
          </text>
          <text
            x={xHighW}
            y={centerY - 22}
            textAnchor="middle"
            fill={axisText}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {formatCompactNumber(stats.upperWhisker, 1)}
          </text>
          <text
            x={xQ1}
            y={centerY - boxH / 2 - 10}
            textAnchor="middle"
            fill={labelText}
            fontSize="10.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Q1 {formatCompactNumber(stats.q1, 1)}
          </text>
          <text
            x={xQ3}
            y={centerY - boxH / 2 - 10}
            textAnchor="middle"
            fill={labelText}
            fontSize="10.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Q3 {formatCompactNumber(stats.q3, 1)}
          </text>
          <text
            x={xMed}
            y={centerY + boxH / 2 + 17}
            textAnchor="middle"
            fill={labelText}
            fontSize="11"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            Median {formatCompactNumber(stats.median, 2)}
          </text>

          {/* Outliers */}
          {stats.outliers.map((o, idx) => {
            const ox = toX(o.value);
            const isHovered = hoveredOutlier?.rowIndex === o.rowIndex;
            return (
              <circle
                key={`${o.rowIndex}-${idx}`}
                cx={ox}
                cy={centerY}
                r={isHovered ? 7 : 5}
                fill="#D97706"
                stroke={isDark ? '#07110D' : '#FFFFFF'}
                strokeWidth={1.8}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredOutlier(o)}
                onMouseLeave={() => setHoveredOutlier(null)}
              />
            );
          })}

          {/* X-Axis Title */}
          <text
            x={pad.left + plotW / 2}
            y={height - 10}
            textAnchor="middle"
            fill={isDark ? '#CBD5E1' : '#334155'}
            fontSize="12"
            fontWeight="600"
          >
            Intake Manifold Pressure — MAP (kPa)
          </text>
        </svg>
      </div>

      {/* Hover Tooltip for Outliers */}
      {hoveredOutlier && (
        <div className="mt-2 px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-semibold">
            Potential {hoveredOutlier.direction === 'high' ? 'High' : 'Low'} Outlier (Row #{hoveredOutlier.rowIndex})
          </span>
          <span className="font-mono tabular-nums">MAP: {formatNumber(hoveredOutlier.value, 2)} kPa</span>
          <span className="font-mono tabular-nums">Time: {formatCompactNumber(hoveredOutlier.time_s, 2)} s</span>
          <span className="font-mono tabular-nums">VGT: {formatCompactNumber(hoveredOutlier.vgt_percent, 1)}%</span>
        </div>
      )}

      {/* Compact Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B] dark:text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-2.5 rounded-sm bg-[#D1FAE5] dark:bg-emerald-500/25 border border-[#059669]" />
          IQR Box (Q1–Q3)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-0.5 bg-[#064E3B] dark:bg-[#10B981]" />
          Median (Q2)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rotate-45 bg-[#059669] inline-block" />
          Mean ({formatNumber(stats.mean, 2)} kPa)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
          1.5 × IQR Outliers ({stats.outliers.length})
        </span>
      </div>
    </div>
  );
}

interface GroupedBoxPlotProps {
  groups: VgtGroupStats[];
  isDark?: boolean;
}

export function GroupedBoxPlotSvg({ groups, isDark = false }: GroupedBoxPlotProps) {
  const [hoveredGroup, setHoveredGroup] = useState<VgtGroupStats | null>(null);

  if (groups.length === 0) return null;

  const width = 820;
  const height = 340;
  const pad = { left: 64, right: 28, top: 28, bottom: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let yMin = Infinity;
  let yMax = -Infinity;
  for (const g of groups) {
    if (g.boxPlot.min < yMin) yMin = g.boxPlot.min;
    if (g.boxPlot.max > yMax) yMax = g.boxPlot.max;
  }
  const yPad = yMax === yMin ? 10 : (yMax - yMin) * 0.1;
  yMin -= yPad;
  yMax += yPad;

  const toY = (v: number) => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
  const slotW = plotW / groups.length;
  const boxW = Math.min(48, Math.max(18, slotW * 0.48));

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) / 4) * i);
  const gridStroke = isDark ? '#163327' : '#E2E8F0';
  const axisText = isDark ? '#94A3B8' : '#64748B';
  const boxFill = isDark ? 'rgba(16, 185, 129, 0.22)' : '#D1FAE5';
  const whiskerStroke = isDark ? '#10B981' : '#064E3B';

  const medianPolyline = groups
    .map((g, idx) => `${pad.left + (idx + 0.5) * slotW},${toY(g.boxPlot.median)}`)
    .join(' ');

  return (
    <div className="w-full">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[560px] h-auto select-none"
          role="img"
          aria-label="Grouped MAP Pressure Box Plots by VGT Position"
        >
          {/* Horizontal Gridlines & Y Ticks */}
          {yTicks.map((val, idx) => {
            const y = toY(val);
            return (
              <g key={idx}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + plotW}
                  y2={y}
                  stroke={gridStroke}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill={axisText}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatCompactNumber(val, 1)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotH} stroke={axisText} strokeWidth={1} />
          <line
            x1={pad.left}
            y1={pad.top + plotH}
            x2={pad.left + plotW}
            y2={pad.top + plotH}
            stroke={axisText}
            strokeWidth={1}
          />

          {/* Median Connector Line */}
          {groups.length >= 2 && (
            <polyline
              points={medianPolyline}
              fill="none"
              stroke={isDark ? '#34D399' : '#94A3B8'}
              strokeWidth={1.6}
              strokeDasharray="5 4"
            />
          )}

          {/* Individual VGT Group Box Plots */}
          {groups.map((g, idx) => {
            const cx = pad.left + (idx + 0.5) * slotW;
            const b = g.boxPlot;
            const yLowW = toY(b.lowerWhisker);
            const yQ1 = toY(b.q1);
            const yMed = toY(b.median);
            const yQ3 = toY(b.q3);
            const yHighW = toY(b.upperWhisker);
            const isHovered = hoveredGroup?.groupKey === g.groupKey;

            return (
              <g
                key={g.groupKey}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredGroup(g)}
                onMouseLeave={() => setHoveredGroup(null)}
              >
                {/* Invisible wider hover target */}
                <rect
                  x={pad.left + idx * slotW}
                  y={pad.top}
                  width={slotW}
                  height={plotH}
                  fill={isHovered ? (isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(5, 150, 105, 0.05)') : 'transparent'}
                />

                {/* Whiskers */}
                <line x1={cx} y1={yHighW} x2={cx} y2={yQ3} stroke={whiskerStroke} strokeWidth={1.8} />
                <line x1={cx} y1={yQ1} x2={cx} y2={yLowW} stroke={whiskerStroke} strokeWidth={1.8} />
                <line x1={cx - boxW * 0.35} y1={yHighW} x2={cx + boxW * 0.35} y2={yHighW} stroke={whiskerStroke} strokeWidth={1.8} />
                <line x1={cx - boxW * 0.35} y1={yLowW} x2={cx + boxW * 0.35} y2={yLowW} stroke={whiskerStroke} strokeWidth={1.8} />

                {/* Box */}
                <rect
                  x={cx - boxW / 2}
                  y={yQ3}
                  width={boxW}
                  height={Math.max(2, yQ1 - yQ3)}
                  rx={3}
                  fill={isHovered ? (isDark ? 'rgba(16, 185, 129, 0.38)' : '#A7F3D0') : boxFill}
                  stroke="#059669"
                  strokeWidth={isHovered ? 2.4 : 1.8}
                />

                {/* Median */}
                <line
                  x1={cx - boxW / 2}
                  y1={yMed}
                  x2={cx + boxW / 2}
                  y2={yMed}
                  stroke={whiskerStroke}
                  strokeWidth={2.8}
                />

                {/* Outliers */}
                {b.outliers.slice(0, 30).map((o, oIdx) => (
                  <circle
                    key={`${o.rowIndex}-${oIdx}`}
                    cx={cx}
                    cy={toY(o.value)}
                    r={3.5}
                    fill="#D97706"
                    stroke={isDark ? '#07110D' : '#FFFFFF'}
                    strokeWidth={1.2}
                  />
                ))}

                {/* X Group Labels */}
                <text
                  x={cx}
                  y={pad.top + plotH + 20}
                  textAnchor="middle"
                  fill={isDark ? '#E2E8F0' : '#0F172A'}
                  fontSize="10.5"
                  fontWeight={isHovered ? '700' : '500'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {g.label}
                </text>
                <text
                  x={cx}
                  y={pad.top + plotH + 34}
                  textAnchor="middle"
                  fill={axisText}
                  fontSize="10"
                >
                  n={g.count}
                </text>
              </g>
            );
          })}

          {/* Axis Titles */}
          <text
            x={pad.left + plotW / 2}
            y={height - 10}
            textAnchor="middle"
            fill={isDark ? '#CBD5E1' : '#334155'}
            fontSize="12"
            fontWeight="600"
          >
            VGT Actuator Position Group (%)
          </text>
          <text
            x={18}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            fill={isDark ? '#CBD5E1' : '#334155'}
            fontSize="12"
            fontWeight="600"
            transform={`rotate(-90 18 ${pad.top + plotH / 2})`}
          >
            MAP Pressure (kPa)
          </text>
        </svg>
      </div>

      {/* Live Inspection Strip */}
      <div className="mt-3 px-4 py-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#09140F] border border-[#E2E8F0] dark:border-emerald-950/70 text-xs flex flex-wrap items-center justify-between gap-3">
        {hoveredGroup ? (
          <>
            <span className="font-semibold text-[#064E3B] dark:text-[#10B981]">
              VGT Group {hoveredGroup.label} ({hoveredGroup.count} records)
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
              <span>Min: {formatNumber(hoveredGroup.boxPlot.min, 2)}</span>
              <span>Q1: {formatNumber(hoveredGroup.boxPlot.q1, 2)}</span>
              <span className="font-semibold text-[#059669] dark:text-[#10B981]">
                Median: {formatNumber(hoveredGroup.boxPlot.median, 2)} kPa
              </span>
              <span>Q3: {formatNumber(hoveredGroup.boxPlot.q3, 2)}</span>
              <span>Max: {formatNumber(hoveredGroup.boxPlot.max, 2)}</span>
              <span>IQR: {formatNumber(hoveredGroup.boxPlot.iqr, 2)}</span>
            </div>
          </>
        ) : (
          <span className="text-[#64748B] dark:text-slate-400">
            Hover over any VGT position box plot above to inspect exact five-number summary, IQR, and outlier counts.
          </span>
        )}
      </div>
    </div>
  );
}
