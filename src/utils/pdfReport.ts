import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DatasetState, EngineRecord, FullAnalysisResult, VarianceMode } from '../types/analytics';
import { formatFileSize, getCleaningSummary } from './fileParser';
import {
  formatCompactNumber,
  formatNumber,
  QUARTILE_METHOD_DESCRIPTION,
  QUARTILE_METHOD_NAME,
} from './statistics';
import {
  renderBoxPlotToDataUrl,
  renderGroupedBoxPlotToDataUrl,
  renderHistogramToDataUrl,
  renderTimeSeriesToDataUrl,
} from './chartCanvasRenderer';

export interface PdfReportOptions {
  dataset: DatasetState;
  records: EngineRecord[];
  analysis: FullAnalysisResult;
  varianceMode: VarianceMode;
  authorName?: string;
  sectionLabel?: string;
}

const RGB_EMERALD: [number, number, number] = [5, 150, 105];
const RGB_FOREST: [number, number, number] = [6, 78, 59];
const RGB_MINT: [number, number, number] = [209, 250, 229];
const RGB_SLATE: [number, number, number] = [15, 23, 42];
const RGB_MUTED: [number, number, number] = [100, 116, 139];
const RGB_BORDER: [number, number, number] = [226, 232, 240];

export async function generateAcademicPdfReport(options: PdfReportOptions): Promise<void> {
  const { dataset, records, analysis, varianceMode, authorName, sectionLabel } = options;
  const cleaning = getCleaningSummary(dataset);
  const ct = analysis.centralTendency;
  const disp = analysis.dispersion;
  const eng = analysis.engineering;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 18;
  const contentW = pageW - margin * 2;

  const varianceValue = varianceMode === 'sample' ? disp.sampleVariance : disp.populationVariance;
  const stdDevValue = varianceMode === 'sample' ? disp.sampleStdDev : disp.populationStdDev;
  const varianceLabel = varianceMode === 'sample' ? 'Sample (n - 1)' : 'Population (n)';

  const modeSummaryText = ct.mode.hasExactMode
    ? `${ct.mode.modes.map((m) => `${formatCompactNumber(m, 3)} kPa`).join(', ')} (occurs ${ct.mode.frequency} times${ct.mode.isMultimodal ? ', multimodal tie' : ''})`
    : 'No exact mode (all observed MAP values occur once)';

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Helper to manage cursor & page breaks
  let y = 24;
  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 22) {
      doc.addPage();
      y = 26;
    }
  };

  const addSectionHeading = (num: string, title: string) => {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...RGB_FOREST);
    doc.text(`${num}. ${title}`, margin, y);
    y += 2.5;
    doc.setDrawColor(...RGB_EMERALD);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 32, y);
    doc.setDrawColor(...RGB_BORDER);
    doc.setLineWidth(0.2);
    doc.line(margin + 32, y, pageW - margin, y);
    y += 6.5;
  };

  const addBodyText = (text: string, gapAfter = 4) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...RGB_SLATE);
    const lines = doc.splitTextToSize(text, contentW);
    ensureSpace(lines.length * 4.8 + gapAfter);
    doc.text(lines, margin, y);
    y += lines.length * 4.8 + gapAfter;
  };

  // =========================================================================
  // 1. COVER PAGE
  // =========================================================================
  doc.setFillColor(...RGB_FOREST);
  doc.rect(0, 0, pageW, 92, 'F');

  // Subtle emerald accent band
  doc.setFillColor(...RGB_EMERALD);
  doc.rect(0, 92, pageW, 3.5, 'F');

  // Brand identity mark on cover
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, 24, 12, 12, 2.5, 2.5, 'F');
  doc.setDrawColor(...RGB_FOREST);
  doc.setLineWidth(0.9);
  doc.circle(margin + 6, 30, 3.6);
  doc.line(margin + 6, 26.4, margin + 6, 30);
  doc.line(margin + 6, 30, margin + 8.8, 31.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(209, 250, 229);
  doc.text('VGT ANALYTICS PRO', margin + 16, 31.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(167, 243, 208);
  doc.text('Intelligent Engineering. Accurate Analytics. Powerful Insights.', margin + 16, 37);

  // Project Title on Cover
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(255, 255, 255);
  const coverTitleLines = doc.splitTextToSize(
    'Diesel Engine VGT and MAP Statistical Analysis Report',
    contentW
  );
  doc.text(coverTitleLines, margin, 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(209, 250, 229);
  doc.text(
    'Quantitative Evaluation of Variable Geometry Turbocharger Position & Intake Manifold Pressure',
    margin,
    79
  );

  // Academic Metadata Card on Cover
  let coverY = 114;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...RGB_BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, coverY, contentW, 74, 3, 3, 'FD');

  const metaItems: Array<[string, string]> = [
    ['Project Title', 'Diesel Engine VGT and MAP Statistical Analysis'],
    ['Course', 'Quantitative Reasoning-I (Course Code: GE-120)'],
    ['Department', 'Department of Computer Science'],
    ['Analyzed Dataset', `${dataset.fileName} (${formatFileSize(dataset.fileSizeBytes)})`],
    ['Valid Observations', `${analysis.recordCount.toLocaleString()} records (${cleaning?.excludedRowsCount ?? 0} excluded)`],
    ['Statistical Basis', `${varianceLabel} Variance · ${QUARTILE_METHOD_NAME}`],
    ['Report Date', generatedDate],
  ];
  if (authorName?.trim()) {
    metaItems.splice(3, 0, ['Prepared By', `${authorName.trim()}${sectionLabel?.trim() ? ` — ${sectionLabel.trim()}` : ''}`]);
  }

  let metaRowY = coverY + 10;
  metaItems.slice(0, 8).forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...RGB_MUTED);
    doc.text(k, margin + 8, metaRowY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...RGB_SLATE);
    doc.text(v, margin + 52, metaRowY);
    metaRowY += 8.2;
  });

  // Executive KPI Strip on Cover
  const kpiY = 204;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...RGB_FOREST);
  doc.text('Key Computed Dataset Metrics', margin, kpiY - 4);

  const coverKpis = [
    { label: 'Mean MAP', value: `${formatNumber(ct.mean, 2)} kPa` },
    { label: 'Median MAP', value: `${formatNumber(ct.median, 2)} kPa` },
    { label: 'Std Deviation', value: `${formatNumber(stdDevValue, 2)} kPa` },
    { label: 'Average VGT', value: `${formatNumber(analysis.vgtAverage, 2)} %` },
  ];
  const boxGap = 4;
  const kpiW = (contentW - boxGap * 3) / 4;
  coverKpis.forEach((item, idx) => {
    const x = margin + idx * (kpiW + boxGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...RGB_BORDER);
    doc.roundedRect(x, kpiY, kpiW, 24, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...RGB_MUTED);
    doc.text(item.label, x + 4, kpiY + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...RGB_FOREST);
    doc.text(item.value, x + 4, kpiY + 17.5);
  });

  // Cover footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...RGB_MUTED);
  doc.text(
    'Generated dynamically from uploaded telemetry data by VGT ANALYTICS PRO. Zero synthetic or fabricated values.',
    margin,
    pageH - 18
  );

  // =========================================================================
  // INTERIOR PAGES: SECTIONS 2 TO 15
  // =========================================================================
  doc.addPage();
  y = 26;

  // 2. Project Title & 3. Project Introduction
  addSectionHeading('1', 'Project Title & Introduction');
  addBodyText(
    'Project Title: Diesel Engine VGT and MAP Statistical Analysis (Quantitative Reasoning-I, Course Code: GE-120, Department of Computer Science).',
    3
  );
  addBodyText(
    'Variable Geometry Turbochargers (VGT) modulate exhaust gas flow into the turbine wheel via adjustable guide vanes to regulate boost pressure across engine operating conditions. Intake Manifold Pressure (MAP, measured in kilopascals, kPa) reflects the resulting air charge density delivered to the engine cylinders. This report presents a rigorous, data-driven statistical analysis of MAP_kPa and examines its behavior relative to VGT_Position_percent over Time_s using strictly verified calculations performed on the uploaded dataset.',
    5
  );

  // 4. Dataset Description & 5. Dataset Overview
  addSectionHeading('2', 'Dataset Description & Overview');
  addBodyText(
    `Source file "${dataset.fileName}" (${dataset.fileFormat}, ${formatFileSize(dataset.fileSizeBytes)}) contains ${cleaning?.totalRawRows.toLocaleString()} raw rows across ${dataset.allColumns.length} column(s): ${dataset.allColumns.join(', ')}. Required engineering variables are Time_s (seconds), VGT_Position_percent (%), and MAP_kPa (kPa).`,
    3
  );
  addBodyText(
    `Data Cleaning Summary: ${analysis.recordCount.toLocaleString()} valid observations were included in statistical calculations and ${cleaning?.excludedRowsCount.toLocaleString()} row(s) were excluded (Empty rows: ${cleaning?.breakdown.empty_row ?? 0}; Missing values: ${cleaning?.breakdown.missing_value ?? 0}; Invalid numeric values: ${cleaning?.breakdown.invalid_numeric ?? 0}; Infinite values: ${cleaning?.breakdown.infinite_value ?? 0}; Exact duplicates excluded: ${cleaning?.breakdown.duplicate_record ?? 0}). Original data values were never altered.`,
    4
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Dataset Attribute', 'Observed Value']],
    body: [
      ['File Name & Format', `${dataset.fileName} (${dataset.fileFormat})`],
      ['Total Raw Records / Valid Analyzed Records', `${cleaning?.totalRawRows.toLocaleString()} raw / ${analysis.recordCount.toLocaleString()} valid`],
      ['Time Coverage (Time_s)', `${formatNumber(eng.timeMin, 2)} s to ${formatNumber(eng.timeMax, 2)} s (span: ${formatNumber(eng.timeSpanSeconds, 2)} s)`],
      ['VGT Actuator Range (VGT_Position_percent)', `${formatNumber(eng.vgtMin, 2)}% to ${formatNumber(eng.vgtMax, 2)}% (mean: ${formatNumber(eng.vgtMean, 2)}%)`],
      ['MAP Pressure Range (MAP_kPa)', `${formatNumber(disp.min, 2)} kPa to ${formatNumber(disp.max, 2)} kPa`],
    ],
    theme: 'grid',
    headStyles: { fillColor: RGB_FOREST, textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: RGB_SLATE },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 6. Measures of Central Tendency
  addSectionHeading('3', 'Measures of Central Tendency (MAP_kPa)');
  addBodyText(
    `Mean = ${formatNumber(ct.mean, 3)} kPa (Sum of ${ct.count.toLocaleString()} valid MAP values / n). Median (Q2) = ${formatNumber(ct.median, 3)} kPa, representing the 50th percentile of sorted MAP readings. Exact Mode: ${modeSummaryText}.`,
    3
  );
  addBodyText(
    `Continuous Sensor Data Note: Because intake manifold pressure is a continuous physical measurement, individual decimal values frequently occur only once or in arbitrary ties. Accordingly, the histogram modal class (${ct.modalClassLabel}, containing ${ct.modalClassFrequency.toLocaleString()} observations or ${formatNumber(ct.modalClassPercentage, 1)}% of the dataset) provides a more informative engineering indicator of the dominant operating pressure band.`,
    5
  );

  // 7. Measures of Dispersion
  addSectionHeading('4', 'Measures of Dispersion (MAP_kPa)');
  addBodyText(
    `Spread Analysis (${varianceLabel} Basis): MAP spans a total range of ${formatNumber(disp.range, 3)} kPa (Minimum ${formatNumber(disp.min, 3)} kPa to Maximum ${formatNumber(disp.max, 3)} kPa). The ${varianceMode} variance is ${formatNumber(varianceValue, 3)} kPa² and the ${varianceMode} standard deviation is ${formatNumber(stdDevValue, 3)} kPa.`,
    3
  );
  addBodyText(
    `Quartiles & IQR (${QUARTILE_METHOD_NAME}): Q1 = ${formatNumber(disp.q1, 3)} kPa, Q2 = ${formatNumber(disp.q2, 3)} kPa, Q3 = ${formatNumber(disp.q3, 3)} kPa, yielding an Interquartile Range (IQR = Q3 − Q1) of ${formatNumber(disp.iqr, 3)} kPa. Using the 1.5 × IQR rule (fences: [${formatNumber(disp.boxPlot.lowerFence, 2)}, ${formatNumber(disp.boxPlot.upperFence, 2)}] kPa), ${disp.boxPlot.outliers.length.toLocaleString()} potential outlier observation(s) were identified.`,
    5
  );

  // 8. Statistical Summary Table
  addSectionHeading('5', 'Statistical Summary Table');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Statistical Measure', 'Formula / Basis', 'Computed Result', 'Unit']],
    body: [
      ['Valid Observations (n)', 'Count of validated records', analysis.recordCount.toLocaleString(), 'records'],
      ['Mean MAP', 'Σxᵢ / n', formatNumber(ct.mean, 3), 'kPa'],
      ['Median MAP (Q2)', 'Middle sorted value / avg of middle pair', formatNumber(ct.median, 3), 'kPa'],
      ['Exact Mode MAP', 'Most frequent exact value(s)', ct.mode.hasExactMode ? ct.mode.modes.map((m) => formatCompactNumber(m, 2)).join(', ') : 'No exact mode', 'kPa'],
      ['Modal Class (Histogram)', 'Peak frequency bin interval', ct.modalClassLabel, 'kPa'],
      ['Minimum MAP', 'min(x)', formatNumber(disp.min, 3), 'kPa'],
      ['First Quartile (Q1)', '25th percentile (R-7 linear)', formatNumber(disp.q1, 3), 'kPa'],
      ['Third Quartile (Q3)', '75th percentile (R-7 linear)', formatNumber(disp.q3, 3), 'kPa'],
      ['Maximum MAP', 'max(x)', formatNumber(disp.max, 3), 'kPa'],
      ['Range', 'max(x) − min(x)', formatNumber(disp.range, 3), 'kPa'],
      ['Interquartile Range (IQR)', 'Q3 − Q1', formatNumber(disp.iqr, 3), 'kPa'],
      [varianceMode === 'sample' ? 'Sample Variance (s²)' : 'Population Variance (σ²)', varianceMode === 'sample' ? 'Σ(xᵢ − x̄)² / (n − 1)' : 'Σ(xᵢ − μ)² / n', formatNumber(varianceValue, 3), 'kPa²'],
      [varianceMode === 'sample' ? 'Sample Std Dev (s)' : 'Population Std Dev (σ)', varianceMode === 'sample' ? '√s²' : '√σ²', formatNumber(stdDevValue, 3), 'kPa'],
      ['Potential Outliers (1.5×IQR)', '< Q1−1.5·IQR or > Q3+1.5·IQR', String(disp.boxPlot.outliers.length), 'records'],
      ['Average VGT Position', 'Σ(VGTᵢ) / n', formatNumber(analysis.vgtAverage, 3), '%'],
    ],
    theme: 'grid',
    headStyles: { fillColor: RGB_EMERALD, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: RGB_SLATE },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(...RGB_MUTED);
  const qNoteLines = doc.splitTextToSize(`Quartile Method Note: ${QUARTILE_METHOD_DESCRIPTION}`, contentW);
  ensureSpace(qNoteLines.length * 4 + 4);
  doc.text(qNoteLines, margin, y);
  y += qNoteLines.length * 4 + 6;

  // =========================================================================
  // 9. MAP HISTOGRAM & 10. MAP BOX PLOT
  // =========================================================================
  doc.addPage();
  y = 26;

  addSectionHeading('6', 'MAP Pressure Histogram');
  const histImg = renderHistogramToDataUrl(analysis.histogram);
  doc.addImage(histImg, 'PNG', margin, y, contentW, 78);
  y += 82;
  addBodyText(
    `The histogram divides MAP_kPa into ${analysis.histogram.length} intervals. The dominant modal class is ${ct.modalClassLabel} with ${ct.modalClassFrequency.toLocaleString()} observations (${formatNumber(ct.modalClassPercentage, 1)}% of valid records).`,
    6
  );

  addSectionHeading('7', 'MAP Pressure Box Plot');
  const boxImg = renderBoxPlotToDataUrl(disp.boxPlot);
  doc.addImage(boxImg, 'PNG', margin, y, contentW, 58);
  y += 62;
  addBodyText(
    `Fifty percent of MAP measurements fall between Q1 (${formatNumber(disp.q1, 2)} kPa) and Q3 (${formatNumber(disp.q3, 2)} kPa), giving an IQR of ${formatNumber(disp.iqr, 2)} kPa. Lower and upper 1.5 × IQR fences lie at ${formatNumber(disp.boxPlot.lowerFence, 2)} kPa and ${formatNumber(disp.boxPlot.upperFence, 2)} kPa, identifying ${disp.boxPlot.outliers.length} potential outlier record(s).`,
    6
  );

  // =========================================================================
  // 11. VGT POSITION VS TIME & 12. MAP PRESSURE VS TIME
  // =========================================================================
  doc.addPage();
  y = 26;

  addSectionHeading('8', 'VGT Position vs Time');
  const vgtTimeImg = renderTimeSeriesToDataUrl(
    records,
    'VGT_Position_percent',
    'VGT Actuator Position vs Time',
    'VGT Position (%)',
    '#059669',
    'rgba(16, 185, 129, 0.14)'
  );
  doc.addImage(vgtTimeImg, 'PNG', margin, y, contentW, 72);
  y += 76;
  addBodyText(
    `Over the ${formatNumber(eng.timeSpanSeconds, 2)} s recording window, VGT actuator position varied between ${formatNumber(eng.vgtMin, 2)}% and ${formatNumber(eng.vgtMax, 2)}% (mean ${formatNumber(eng.vgtMean, 2)}%, median ${formatNumber(eng.vgtMedian, 2)}%), exhibiting ${eng.vgtTransitionCount.toLocaleString()} step/state transitions across ${eng.vgtDistinctCount.toLocaleString()} distinct position values.`,
    6
  );

  addSectionHeading('9', 'MAP Pressure vs Time');
  const mapTimeImg = renderTimeSeriesToDataUrl(
    records,
    'MAP_kPa',
    'Intake Manifold Pressure (MAP) vs Time',
    'MAP Pressure (kPa)',
    '#064E3B',
    'rgba(6, 78, 59, 0.12)'
  );
  doc.addImage(mapTimeImg, 'PNG', margin, y, contentW, 72);
  y += 76;
  addBodyText(
    `Intake manifold pressure ranged from ${formatNumber(eng.mapMin, 2)} kPa to ${formatNumber(eng.mapMax, 2)} kPa over the recorded interval, with a mean of ${formatNumber(eng.mapMean, 2)} kPa and median of ${formatNumber(eng.mapMedian, 2)} kPa.`,
    6
  );

  // =========================================================================
  // 13. VGT AND MAP COMPARISON
  // =========================================================================
  doc.addPage();
  y = 26;

  addSectionHeading('10', 'VGT Position and MAP Pressure Comparison');
  const groupedImg = renderGroupedBoxPlotToDataUrl(
    eng.groupComparison.groups,
    eng.groupComparison.mode
  );
  doc.addImage(groupedImg, 'PNG', margin, y, contentW, 78);
  y += 82;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['VGT Group', 'Records (n)', 'Min (kPa)', 'Q1 (kPa)', 'Median (kPa)', 'Q3 (kPa)', 'Max (kPa)', 'IQR (kPa)']],
    body: eng.groupComparison.groups.map((g) => [
      g.label,
      String(g.count),
      formatNumber(g.boxPlot.min, 2),
      formatNumber(g.boxPlot.q1, 2),
      formatNumber(g.boxPlot.median, 2),
      formatNumber(g.boxPlot.q3, 2),
      formatNumber(g.boxPlot.max, 2),
      formatNumber(g.boxPlot.iqr, 2),
    ]),
    theme: 'grid',
    headStyles: { fillColor: RGB_FOREST, textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: RGB_SLATE },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // =========================================================================
  // 14. ENGINEERING INTERPRETATION & 15. CONCLUSION
  // =========================================================================
  addSectionHeading('11', 'Engineering Interpretation');
  const highGroup = eng.groupComparison.highestMedianGroup;
  const lowGroup = eng.groupComparison.lowestMedianGroup;

  if (highGroup && lowGroup && eng.groupComparison.groups.length > 1) {
    addBodyText(
      `Grouped Distribution Comparison: Across the ${eng.groupComparison.groups.length} VGT ${eng.groupComparison.mode === 'discrete' ? 'position settings' : 'position intervals'}, median MAP varied by ${formatNumber(eng.groupComparison.maxMedianDifference, 2)} kPa — reaching its highest median of ${formatNumber(highGroup.boxPlot.median, 2)} kPa in group ${highGroup.label} (n=${highGroup.count}) and its lowest median of ${formatNumber(lowGroup.boxPlot.median, 2)} kPa in group ${lowGroup.label} (n=${lowGroup.count}). ${eng.groupComparison.isMonotonicWithVgt ? 'Group medians followed a monotonic progression across ordered VGT groups in this dataset.' : 'Group medians did not change monotonically across ordered VGT groups, indicating non-linear or multi-variable boost behavior.'}`,
      3.5
    );
  } else {
    addBodyText(
      'Grouped Distribution Comparison: Only one VGT position group is present in the active dataset, preventing cross-setting MAP comparison.',
      3.5
    );
  }

  if (eng.correlation.available && eng.correlation.r !== null && eng.correlation.rSquared !== null) {
    addBodyText(
      `Linear Association (Pearson Correlation): Across n = ${eng.correlation.n.toLocaleString()} simultaneous paired observations, Pearson r = ${formatNumber(eng.correlation.r, 4)} (r² = ${formatNumber(eng.correlation.rSquared, 4)}), indicating a ${eng.correlation.strengthLabel.toLowerCase()} with a ${eng.correlation.directionLabel.toLowerCase()}. Importantly, linear correlation measures only concurrent co-variation and does not establish causation; VGT vane adjustments do not always produce uniform or instantaneous increases in MAP.`,
      3.5
    );
  } else {
    addBodyText(`Linear Association: ${eng.correlation.note}`, 3.5);
  }

  addBodyText(
    `Dataset Limitations: This dataset records Time_s, VGT_Position_percent, and MAP_kPa without direct measurements of engine speed (RPM), fuel injection quantity, engine load, exhaust gas temperature, ambient barometric pressure, or EGR valve position. Transient turbocharger spool-up lag and engine speed variations can therefore introduce substantial MAP dispersion at identical VGT actuator percentages.`,
    5
  );

  addSectionHeading('12', 'Conclusion');
  addBodyText(
    `Based on ${analysis.recordCount.toLocaleString()} validated observations from "${dataset.fileName}", intake manifold pressure exhibited a mean of ${formatNumber(ct.mean, 2)} kPa, median of ${formatNumber(ct.median, 2)} kPa, IQR of ${formatNumber(disp.iqr, 2)} kPa, and ${varianceMode} standard deviation of ${formatNumber(stdDevValue, 2)} kPa, with ${disp.boxPlot.outliers.length} potential outlier(s) identified under the 1.5 × IQR criterion. Combining central tendency, dispersion, time-series inspection, and grouped box-plot comparison provides a transparent, quantitative foundation for evaluating VGT–MAP operating behavior within the scope of the recorded variables.`,
    4
  );

  // =========================================================================
  // RUNNING HEADERS & PAGE NUMBERS ON ALL INTERIOR PAGES
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    // Running header
    doc.setFillColor(...RGB_MINT);
    doc.rect(margin, 10, contentW, 0.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...RGB_FOREST);
    doc.text('VGT ANALYTICS PRO', margin, 8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...RGB_MUTED);
    doc.text(`Diesel Engine VGT & MAP Statistical Analysis · ${dataset.fileName}`, pageW - margin, 8.5, {
      align: 'right',
    });

    // Running footer
    doc.setDrawColor(...RGB_BORDER);
    doc.setLineWidth(0.2);
    doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...RGB_MUTED);
    doc.text('Quantitative Reasoning-I (GE-120) · Department of Computer Science', margin, pageH - 9);
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 9, { align: 'right' });
  }

  const cleanBase = dataset.fileName.replace(/\.[^/.]+$/, '');
  doc.save(`${cleanBase}_VGT_Analytics_Pro_Report.pdf`);
}
