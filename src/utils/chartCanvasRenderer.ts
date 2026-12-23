import { BoxPlotStats, EngineRecord, HistogramBin, VgtGroupStats } from '../types/analytics';
import { formatCompactNumber, formatNumber } from './statistics';

const COLORS = {
  primary: '#059669',
  deepForest: '#064E3B',
  accent: '#10B981',
  mint: '#D1FAE5',
  bg: '#FFFFFF',
  grid: '#E2E8F0',
  axis: '#64748B',
  text: '#0F172A',
  muted: '#64748B',
  outlier: '#D97706',
};

function createHiDpiCanvas(width: number, height: number, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);
  return { canvas, ctx };
}

function drawTitle(ctx: CanvasRenderingContext2D, title: string, subtitle: string, width: number) {
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 15px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 20, 26);

  ctx.fillStyle = COLORS.muted;
  ctx.font = '11px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(subtitle, 20, 44);

  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(20, 54);
  ctx.lineTo(width - 20, 54);
  ctx.stroke();
}

export function renderHistogramToDataUrl(bins: HistogramBin[]): string {
  const width = 760;
  const height = 340;
  const { canvas, ctx } = createHiDpiCanvas(width, height, 2);

  drawTitle(
    ctx,
    'MAP Pressure Distribution Histogram',
    'Highlighted deep green bar(s) indicate the modal class interval(s)',
    width
  );

  const pad = { top: 72, right: 28, bottom: 72, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxFreq = Math.max(1, ...bins.map((b) => b.frequency));
  const yTicks = 5;

  // Horizontal gridlines & Y ticks
  ctx.font = '10px "JetBrains Mono", monospace';
  for (let i = 0; i <= yTicks; i++) {
    const val = (maxFreq / yTicks) * i;
    const y = pad.top + plotH - (val / maxFreq) * plotH;
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = COLORS.axis;
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(val).toString(), pad.left - 8, y + 3);
  }

  // Bars
  const slotW = plotW / Math.max(1, bins.length);
  const gap = Math.min(8, slotW * 0.16);
  const barW = Math.max(4, slotW - gap);

  bins.forEach((bin, idx) => {
    const x = pad.left + idx * slotW + gap / 2;
    const barH = (bin.frequency / maxFreq) * plotH;
    const y = pad.top + plotH - barH;

    ctx.fillStyle = bin.isModalClass ? COLORS.deepForest : COLORS.accent;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [3, 3, 0, 0]);
    ctx.fill();

    // Frequency label above bar
    if (bins.length <= 16 && bin.frequency > 0) {
      ctx.fillStyle = bin.isModalClass ? COLORS.deepForest : COLORS.text;
      ctx.font = bin.isModalClass ? 'bold 10px "JetBrains Mono", monospace' : '9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(bin.frequency), x + barW / 2, Math.max(pad.top - 4, y - 5));
    }

    // X label
    const step = bins.length > 12 ? Math.ceil(bins.length / 8) : 1;
    if (idx % step === 0 || bin.isModalClass) {
      ctx.save();
      ctx.translate(x + barW / 2, pad.top + plotH + 12);
      ctx.rotate(-Math.PI / 6);
      ctx.fillStyle = COLORS.axis;
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(bin.label, 0, 0);
      ctx.restore();
    }
  });

  // Axes
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Intake Manifold Pressure — MAP (kPa)', pad.left + plotW / 2, height - 10);

  ctx.save();
  ctx.translate(18, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Frequency (Records)', 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function renderBoxPlotToDataUrl(box: BoxPlotStats): string {
  const width = 760;
  const height = 250;
  const { canvas, ctx } = createHiDpiCanvas(width, height, 2);

  drawTitle(
    ctx,
    'MAP Pressure Box Plot (1.5 × IQR Outlier Detection)',
    `Min: ${formatNumber(box.min)} · Q1: ${formatNumber(box.q1)} · Median: ${formatNumber(box.median)} · Q3: ${formatNumber(box.q3)} · Max: ${formatNumber(box.max)} kPa · Outliers: ${box.outliers.length}`,
    width
  );

  const pad = { top: 76, right: 44, bottom: 54, left: 44 };
  const plotW = width - pad.left - pad.right;
  const centerY = pad.top + 56;
  const boxH = 54;

  const span = box.max - box.min;
  const domainPad = span === 0 ? 10 : span * 0.08;
  const domainMin = box.min - domainPad;
  const domainMax = box.max + domainPad;
  const toX = (v: number) => pad.left + ((v - domainMin) / (domainMax - domainMin)) * plotW;

  // Axis baseline & ticks
  const axisY = pad.top + 114;
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, axisY);
  ctx.lineTo(pad.left + plotW, axisY);
  ctx.stroke();

  const tickCount = 6;
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = COLORS.axis;
  ctx.textAlign = 'center';
  for (let i = 0; i <= tickCount; i++) {
    const val = domainMin + ((domainMax - domainMin) / tickCount) * i;
    const x = toX(val);
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, axisY);
    ctx.stroke();
    ctx.fillText(formatCompactNumber(val, 1), x, axisY + 16);
  }

  const xLowW = toX(box.lowerWhisker);
  const xQ1 = toX(box.q1);
  const xMed = toX(box.median);
  const xQ3 = toX(box.q3);
  const xHighW = toX(box.upperWhisker);
  const xMean = toX(box.mean);

  // Whiskers
  ctx.strokeStyle = COLORS.deepForest;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xLowW, centerY);
  ctx.lineTo(xQ1, centerY);
  ctx.moveTo(xQ3, centerY);
  ctx.lineTo(xHighW, centerY);
  ctx.moveTo(xLowW, centerY - 14);
  ctx.lineTo(xLowW, centerY + 14);
  ctx.moveTo(xHighW, centerY - 14);
  ctx.lineTo(xHighW, centerY + 14);
  ctx.stroke();

  // Box Q1 -> Q3
  ctx.fillStyle = COLORS.mint;
  ctx.strokeStyle = COLORS.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(xQ1, centerY - boxH / 2, Math.max(2, xQ3 - xQ1), boxH, 4);
  ctx.fill();
  ctx.stroke();

  // Median line
  ctx.strokeStyle = COLORS.deepForest;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(xMed, centerY - boxH / 2);
  ctx.lineTo(xMed, centerY + boxH / 2);
  ctx.stroke();

  // Mean diamond
  ctx.fillStyle = COLORS.primary;
  ctx.beginPath();
  ctx.moveTo(xMean, centerY - 6);
  ctx.lineTo(xMean + 6, centerY);
  ctx.lineTo(xMean, centerY + 6);
  ctx.lineTo(xMean - 6, centerY);
  ctx.closePath();
  ctx.fill();

  // Outliers
  box.outliers.forEach((o) => {
    const ox = toX(o.value);
    ctx.fillStyle = COLORS.outlier;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox, centerY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Labels above key landmarks
  ctx.fillStyle = COLORS.deepForest;
  ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`Q1 ${formatCompactNumber(box.q1, 1)}`, xQ1, centerY - boxH / 2 - 8);
  ctx.fillText(`Med ${formatCompactNumber(box.median, 1)}`, xMed, centerY + boxH / 2 + 14);
  ctx.fillText(`Q3 ${formatCompactNumber(box.q3, 1)}`, xQ3, centerY - boxH / 2 - 8);

  // X Axis title
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText('Intake Manifold Pressure — MAP (kPa)', pad.left + plotW / 2, height - 10);

  return canvas.toDataURL('image/png');
}

export function renderTimeSeriesToDataUrl(
  records: EngineRecord[],
  yKey: 'VGT_Position_percent' | 'MAP_kPa',
  title: string,
  yAxisLabel: string,
  lineColor: string,
  fillColor: string
): string {
  const width = 760;
  const height = 310;
  const { canvas, ctx } = createHiDpiCanvas(width, height, 2);

  const sorted = [...records].sort((a, b) => a.Time_s - b.Time_s);
  // Downsample for rendering speed only if very large (>1200 points), preserving min/max envelope
  const points =
    sorted.length > 1200
      ? sorted.filter((_, idx) => idx % Math.ceil(sorted.length / 1000) === 0 || idx === sorted.length - 1)
      : sorted;

  drawTitle(
    ctx,
    title,
    `${records.length.toLocaleString()} observations · Time span ${formatCompactNumber(sorted[0].Time_s, 2)}s to ${formatCompactNumber(sorted[sorted.length - 1].Time_s, 2)}s`,
    width
  );

  const pad = { top: 70, right: 28, bottom: 52, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xMin = sorted[0].Time_s;
  const xMax = sorted[sorted.length - 1].Time_s;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const r of points) {
    const v = r[yKey];
    if (v < yMin) yMin = v;
    if (v > yMax) yMax = v;
  }
  const yPad = yMax === yMin ? Math.max(5, Math.abs(yMax) * 0.1) : (yMax - yMin) * 0.1;
  yMin -= yPad;
  yMax += yPad;

  const toX = (t: number) =>
    xMax === xMin ? pad.left + plotW / 2 : pad.left + ((t - xMin) / (xMax - xMin)) * plotW;
  const toY = (v: number) => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  // Gridlines
  ctx.font = '10px "JetBrains Mono", monospace';
  for (let i = 0; i <= 4; i++) {
    const val = yMin + ((yMax - yMin) / 4) * i;
    const y = toY(val);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = COLORS.axis;
    ctx.textAlign = 'right';
    ctx.fillText(formatCompactNumber(val, 1), pad.left - 8, y + 3);
  }

  for (let i = 0; i <= 5; i++) {
    const t = xMin + ((xMax - xMin) / 5) * i;
    const x = toX(t);
    ctx.fillStyle = COLORS.axis;
    ctx.textAlign = 'center';
    ctx.fillText(`${formatCompactNumber(t, 1)}s`, x, pad.top + plotH + 18);
  }

  // Area fill
  if (points.length >= 2) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(toX(points[0].Time_s), pad.top + plotH);
    for (const p of points) {
      ctx.lineTo(toX(p.Time_s), toY(p[yKey]));
    }
    ctx.lineTo(toX(points[points.length - 1].Time_s), pad.top + plotH);
    ctx.closePath();
    ctx.fill();
  }

  // Line
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, idx) => {
    const x = toX(p.Time_s);
    const y = toY(p[yKey]);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Axes
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Labels
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Time (seconds)', pad.left + plotW / 2, height - 10);

  ctx.save();
  ctx.translate(18, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(yAxisLabel, 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function renderGroupedBoxPlotToDataUrl(groups: VgtGroupStats[], mode: 'discrete' | 'binned'): string {
  const width = 760;
  const height = 340;
  const { canvas, ctx } = createHiDpiCanvas(width, height, 2);

  drawTitle(
    ctx,
    'MAP Pressure Comparison by VGT Position',
    mode === 'discrete'
      ? `Grouped by exact discrete VGT position settings (${groups.length} groups)`
      : `Grouped into ${groups.length} equal-width VGT position intervals`,
    width
  );

  const pad = { top: 72, right: 28, bottom: 68, left: 66 };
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

  // Gridlines
  ctx.font = '10px "JetBrains Mono", monospace';
  for (let i = 0; i <= 4; i++) {
    const val = yMin + ((yMax - yMin) / 4) * i;
    const y = toY(val);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = COLORS.axis;
    ctx.textAlign = 'right';
    ctx.fillText(formatCompactNumber(val, 1), pad.left - 8, y + 3);
  }

  const slotW = plotW / Math.max(1, groups.length);
  const boxW = Math.min(44, slotW * 0.48);

  // Median trend connector
  if (groups.length >= 2) {
    ctx.strokeStyle = '#94A3B8';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    groups.forEach((g, idx) => {
      const cx = pad.left + (idx + 0.5) * slotW;
      const my = toY(g.boxPlot.median);
      if (idx === 0) ctx.moveTo(cx, my);
      else ctx.lineTo(cx, my);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  groups.forEach((g, idx) => {
    const cx = pad.left + (idx + 0.5) * slotW;
    const b = g.boxPlot;
    const yLowW = toY(b.lowerWhisker);
    const yQ1 = toY(b.q1);
    const yMed = toY(b.median);
    const yQ3 = toY(b.q3);
    const yHighW = toY(b.upperWhisker);

    // Whisker
    ctx.strokeStyle = COLORS.deepForest;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, yHighW);
    ctx.lineTo(cx, yQ3);
    ctx.moveTo(cx, yQ1);
    ctx.lineTo(cx, yLowW);
    ctx.moveTo(cx - boxW * 0.35, yHighW);
    ctx.lineTo(cx + boxW * 0.35, yHighW);
    ctx.moveTo(cx - boxW * 0.35, yLowW);
    ctx.lineTo(cx + boxW * 0.35, yLowW);
    ctx.stroke();

    // Box
    ctx.fillStyle = COLORS.mint;
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - boxW / 2, yQ3, boxW, Math.max(2, yQ1 - yQ3), 3);
    ctx.fill();
    ctx.stroke();

    // Median line
    ctx.strokeStyle = COLORS.deepForest;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - boxW / 2, yMed);
    ctx.lineTo(cx + boxW / 2, yMed);
    ctx.stroke();

    // Outliers
    b.outliers.slice(0, 25).forEach((o) => {
      ctx.fillStyle = COLORS.outlier;
      ctx.beginPath();
      ctx.arc(cx, toY(o.value), 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // X labels
    ctx.fillStyle = COLORS.text;
    ctx.font = '9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(g.label, cx, pad.top + plotH + 18);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '8.5px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
    ctx.fillText(`n=${g.count}`, cx, pad.top + plotH + 31);
  });

  // Axes
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Labels
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VGT Actuator Position Group (%)', pad.left + plotW / 2, height - 10);

  ctx.save();
  ctx.translate(18, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('MAP Pressure (kPa)', 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
