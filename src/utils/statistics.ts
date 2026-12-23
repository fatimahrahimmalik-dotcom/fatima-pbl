import {
  BoxPlotStats,
  CentralTendencyStats,
  DispersionStats,
  EngineRecord,
  FullAnalysisResult,
  HistogramBin,
  ModeResult,
  PearsonCorrelationResult,
  VgtGroupStats,
} from '../types/analytics';

export const QUARTILE_METHOD_NAME = 'Linear Interpolation (R-7 / Excel QUARTILE.INC)';
export const QUARTILE_METHOD_DESCRIPTION =
  'For sorted values x₀ ≤ x₁ ≤ … ≤ xₙ₋₁ and quantile p ∈ {0.25, 0.50, 0.75}, compute index h = p × (n − 1), then interpolate x⌊h⌋ + (h − ⌊h⌋) × (x⌈h⌉ − x⌊h⌋).';

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactNumber(value: number | null | undefined, maxDecimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function calculateMean(values: number[]): number {
  if (values.length === 0) return NaN;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
  }
  return sum / values.length;
}

export function calculateQuantile(sortedValues: number[], p: number): number {
  const n = sortedValues.length;
  if (n === 0) return NaN;
  if (n === 1) return sortedValues[0];
  const clampedP = Math.max(0, Math.min(1, p));
  const index = clampedP * (n - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) {
    return sortedValues[lower];
  }
  const weight = index - lower;
  return sortedValues[lower] + weight * (sortedValues[upper] - sortedValues[lower]);
}

export function calculateMedian(sortedValues: number[]): number {
  const n = sortedValues.length;
  if (n === 0) return NaN;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) {
    return sortedValues[mid];
  }
  return (sortedValues[mid - 1] + sortedValues[mid]) / 2;
}

export function calculateMode(values: number[]): ModeResult {
  if (values.length === 0) {
    return {
      hasExactMode: false,
      modes: [],
      frequency: 0,
      isMultimodal: false,
      uniqueValueCount: 0,
    };
  }

  const freqMap = new Map<number, number>();
  let maxFreq = 0;

  for (let i = 0; i < values.length; i++) {
    const val = values[i];
    const nextFreq = (freqMap.get(val) ?? 0) + 1;
    freqMap.set(val, nextFreq);
    if (nextFreq > maxFreq) {
      maxFreq = nextFreq;
    }
  }

  if (maxFreq <= 1) {
    return {
      hasExactMode: false,
      modes: [],
      frequency: 1,
      isMultimodal: false,
      uniqueValueCount: freqMap.size,
    };
  }

  const modes: number[] = [];
  freqMap.forEach((freq, val) => {
    if (freq === maxFreq) {
      modes.push(val);
    }
  });
  modes.sort((a, b) => a - b);

  return {
    hasExactMode: true,
    modes,
    frequency: maxFreq,
    isMultimodal: modes.length > 1,
    uniqueValueCount: freqMap.size,
  };
}

export function calculateVarianceAndStdDev(values: number[], meanValue?: number) {
  const n = values.length;
  if (n === 0) {
    return {
      sampleVariance: null,
      sampleStdDev: null,
      populationVariance: NaN,
      populationStdDev: NaN,
    };
  }

  const mean = meanValue ?? calculateMean(values);
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = values[i] - mean;
    sumSq += diff * diff;
  }

  const populationVariance = sumSq / n;
  const populationStdDev = Math.sqrt(populationVariance);

  const sampleVariance = n >= 2 ? sumSq / (n - 1) : null;
  const sampleStdDev = sampleVariance !== null ? Math.sqrt(sampleVariance) : null;

  return {
    sampleVariance,
    sampleStdDev,
    populationVariance,
    populationStdDev,
  };
}

export function calculateBoxPlotStats(
  records: EngineRecord[],
  valueExtractor: (r: EngineRecord) => number = (r) => r.MAP_kPa
): BoxPlotStats {
  const values = records.map(valueExtractor);
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;

  const min = sorted[0];
  const max = sorted[n - 1];
  const q1 = calculateQuantile(sorted, 0.25);
  const median = calculateMedian(sorted);
  const q3 = calculateQuantile(sorted, 0.75);
  const iqr = q3 - q1;
  const mean = calculateMean(values);

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  const outliers: BoxPlotStats['outliers'] = [];
  let lowerWhisker = max;
  let upperWhisker = min;
  let hasInlier = false;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const val = valueExtractor(rec);
    if (val < lowerFence || val > upperFence) {
      outliers.push({
        value: val,
        rowIndex: rec.rowIndex,
        time_s: rec.Time_s,
        vgt_percent: rec.VGT_Position_percent,
        direction: val < lowerFence ? 'low' : 'high',
      });
    } else {
      hasInlier = true;
      if (val < lowerWhisker) lowerWhisker = val;
      if (val > upperWhisker) upperWhisker = val;
    }
  }

  if (!hasInlier) {
    lowerWhisker = min;
    upperWhisker = max;
  }

  outliers.sort((a, b) => a.value - b.value);

  return {
    min,
    q1,
    median,
    q3,
    max,
    iqr,
    mean,
    lowerFence,
    upperFence,
    lowerWhisker,
    upperWhisker,
    outliers,
  };
}

export function getRecommendedBinCount(n: number): number {
  if (n <= 1) return 1;
  // Sturges' rule clamped between 5 and 24 for clean engineering readability
  const sturges = Math.ceil(Math.log2(n) + 1);
  return Math.max(5, Math.min(24, sturges));
}

export function buildHistogram(values: number[], requestedBins?: number): HistogramBin[] {
  const n = values.length;
  if (n === 0) return [];

  let min = values[0];
  let max = values[0];
  for (let i = 1; i < n; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }

  // Handle degenerate zero-spread case safely
  if (max === min) {
    return [
      {
        binIndex: 0,
        start: min,
        end: max,
        label: `${formatCompactNumber(min, 2)} kPa`,
        midpoint: min,
        frequency: n,
        relativeFrequency: 100,
        isModalClass: true,
      },
    ];
  }

  const binCount = Math.max(2, Math.min(35, requestedBins ?? getRecommendedBinCount(n)));
  const binWidth = (max - min) / binCount;
  const counts = new Array<number>(binCount).fill(0);

  for (let i = 0; i < n; i++) {
    const val = values[i];
    let idx = Math.floor((val - min) / binWidth);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx] += 1;
  }

  const maxFreq = Math.max(...counts);

  return counts.map((freq, idx) => {
    const start = min + idx * binWidth;
    const end = idx === binCount - 1 ? max : min + (idx + 1) * binWidth;
    const decimals = binWidth < 1 ? 2 : 1;
    return {
      binIndex: idx,
      start,
      end,
      label: `${start.toFixed(decimals)}–${end.toFixed(decimals)}`,
      midpoint: (start + end) / 2,
      frequency: freq,
      relativeFrequency: (freq / n) * 100,
      isModalClass: freq > 0 && freq === maxFreq,
    };
  });
}

export function calculatePearsonCorrelation(records: EngineRecord[]): PearsonCorrelationResult {
  const n = records.length;
  if (n < 3) {
    return {
      available: false,
      n,
      r: null,
      rSquared: null,
      slope: null,
      intercept: null,
      strengthLabel: 'Insufficient observations',
      directionLabel: 'Not calculable',
      note: 'At least 3 valid paired observations of VGT_Position_percent and MAP_kPa are required to evaluate Pearson correlation.',
    };
  }

  const xs = records.map((r) => r.VGT_Position_percent);
  const ys = records.map((r) => r.MAP_kPa);
  const meanX = calculateMean(xs);
  const meanY = calculateMean(ys);

  let sumXY = 0;
  let sumXX = 0;
  let sumYY = 0;

  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sumXY += dx * dy;
    sumXX += dx * dx;
    sumYY += dy * dy;
  }

  if (sumXX === 0 || sumYY === 0) {
    return {
      available: false,
      n,
      r: null,
      rSquared: null,
      slope: null,
      intercept: null,
      strengthLabel: 'Undefined (zero variance)',
      directionLabel: 'Constant variable',
      note:
        sumXX === 0 && sumYY === 0
          ? 'Both VGT_Position_percent and MAP_kPa remain constant throughout the dataset.'
          : sumXX === 0
            ? 'VGT_Position_percent is constant across all observations, so linear correlation cannot be computed.'
            : 'MAP_kPa is constant across all observations, so linear correlation cannot be computed.',
    };
  }

  const r = Math.max(-1, Math.min(1, sumXY / Math.sqrt(sumXX * sumYY)));
  const rSquared = r * r;
  const slope = sumXY / sumXX;
  const intercept = meanY - slope * meanX;
  const absR = Math.abs(r);

  let strengthLabel = 'Negligible linear association';
  if (absR >= 0.8) strengthLabel = 'Very strong linear association';
  else if (absR >= 0.6) strengthLabel = 'Strong linear association';
  else if (absR >= 0.4) strengthLabel = 'Moderate linear association';
  else if (absR >= 0.2) strengthLabel = 'Weak linear association';

  const directionLabel =
    absR < 0.05 ? 'No consistent linear direction' : r > 0 ? 'Positive linear tendency' : 'Negative linear tendency';

  return {
    available: true,
    n,
    r,
    rSquared,
    slope,
    intercept,
    strengthLabel,
    directionLabel,
    note: 'Pearson r measures only linear association between simultaneous observations and does not establish causation or capture transient turbocharger lag.',
  };
}

export function buildVgtGroupComparison(
  records: EngineRecord[],
  preferredMode?: 'auto' | 'discrete' | 'binned',
  requestedBinCount = 5
): {
  mode: 'discrete' | 'binned';
  binCount: number;
  groups: VgtGroupStats[];
  highestMedianGroup: VgtGroupStats | null;
  lowestMedianGroup: VgtGroupStats | null;
  maxMedianDifference: number;
  isMonotonicWithVgt: boolean;
} {
  if (records.length === 0) {
    return {
      mode: 'discrete',
      binCount: 0,
      groups: [],
      highestMedianGroup: null,
      lowestMedianGroup: null,
      maxMedianDifference: 0,
      isMonotonicWithVgt: false,
    };
  }

  const distinctVgtSet = new Set<number>(records.map((r) => r.VGT_Position_percent));
  const distinctVgts = Array.from(distinctVgtSet).sort((a, b) => a - b);

  let resolvedMode: 'discrete' | 'binned';
  if (preferredMode === 'discrete' && distinctVgts.length <= 20) {
    resolvedMode = 'discrete';
  } else if (preferredMode === 'binned' && distinctVgts.length > 1) {
    resolvedMode = 'binned';
  } else {
    resolvedMode = distinctVgts.length <= 10 ? 'discrete' : 'binned';
  }

  const groups: VgtGroupStats[] = [];

  if (resolvedMode === 'discrete') {
    const groupedMap = new Map<number, EngineRecord[]>();
    for (const rec of records) {
      const arr = groupedMap.get(rec.VGT_Position_percent) ?? [];
      arr.push(rec);
      groupedMap.set(rec.VGT_Position_percent, arr);
    }

    for (const vgtVal of distinctVgts) {
      const groupRecs = groupedMap.get(vgtVal) ?? [];
      if (groupRecs.length === 0) continue;
      const mapVals = groupRecs.map((r) => r.MAP_kPa);
      const mean = calculateMean(mapVals);
      const { sampleStdDev } = calculateVarianceAndStdDev(mapVals, mean);
      const boxPlot = calculateBoxPlotStats(groupRecs);
      groups.push({
        groupKey: `vgt_${vgtVal}`,
        label: `${formatCompactNumber(vgtVal, 1)}%`,
        vgtMin: vgtVal,
        vgtMax: vgtVal,
        vgtMid: vgtVal,
        count: groupRecs.length,
        mean,
        stdDev: sampleStdDev,
        boxPlot,
      });
    }
  } else {
    const minVgt = distinctVgts[0];
    const maxVgt = distinctVgts[distinctVgts.length - 1];
    const binCount = Math.max(2, Math.min(10, requestedBinCount));
    const width = (maxVgt - minVgt) / binCount;
    const buckets: EngineRecord[][] = Array.from({ length: binCount }, () => []);

    for (const rec of records) {
      let idx = width === 0 ? 0 : Math.floor((rec.VGT_Position_percent - minVgt) / width);
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      buckets[idx].push(rec);
    }

    for (let i = 0; i < binCount; i++) {
      const bucket = buckets[i];
      if (bucket.length === 0) continue;
      const start = minVgt + i * width;
      const end = i === binCount - 1 ? maxVgt : minVgt + (i + 1) * width;
      const mapVals = bucket.map((r) => r.MAP_kPa);
      const mean = calculateMean(mapVals);
      const { sampleStdDev } = calculateVarianceAndStdDev(mapVals, mean);
      const boxPlot = calculateBoxPlotStats(bucket);
      const dec = width < 1 ? 2 : 1;
      groups.push({
        groupKey: `bin_${i}`,
        label: `${start.toFixed(dec)}–${end.toFixed(dec)}%`,
        vgtMin: start,
        vgtMax: end,
        vgtMid: (start + end) / 2,
        count: bucket.length,
        mean,
        stdDev: sampleStdDev,
        boxPlot,
      });
    }
  }

  let highestMedianGroup: VgtGroupStats | null = null;
  let lowestMedianGroup: VgtGroupStats | null = null;
  let nonDecreasing = true;
  let nonIncreasing = true;

  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (!highestMedianGroup || g.boxPlot.median > highestMedianGroup.boxPlot.median) {
      highestMedianGroup = g;
    }
    if (!lowestMedianGroup || g.boxPlot.median < lowestMedianGroup.boxPlot.median) {
      lowestMedianGroup = g;
    }
    if (i > 0) {
      if (g.boxPlot.median < groups[i - 1].boxPlot.median) nonDecreasing = false;
      if (g.boxPlot.median > groups[i - 1].boxPlot.median) nonIncreasing = false;
    }
  }

  const maxMedianDifference =
    highestMedianGroup && lowestMedianGroup
      ? highestMedianGroup.boxPlot.median - lowestMedianGroup.boxPlot.median
      : 0;

  return {
    mode: resolvedMode,
    binCount: groups.length,
    groups,
    highestMedianGroup,
    lowestMedianGroup,
    maxMedianDifference,
    isMonotonicWithVgt: groups.length >= 2 && (nonDecreasing || nonIncreasing),
  };
}

export function analyzeDataset(
  records: EngineRecord[],
  options?: {
    histogramBins?: number;
    vgtGroupMode?: 'auto' | 'discrete' | 'binned';
    vgtGroupBins?: number;
  }
): FullAnalysisResult | null {
  if (records.length === 0) return null;

  const mapValues = records.map((r) => r.MAP_kPa);
  const vgtValues = records.map((r) => r.VGT_Position_percent);
  const timeValues = records.map((r) => r.Time_s);

  const sortedMap = [...mapValues].sort((a, b) => a - b);
  const sortedVgt = [...vgtValues].sort((a, b) => a - b);
  const sortedByTime = [...records].sort((a, b) => a.Time_s - b.Time_s);

  const sumMap = mapValues.reduce((acc, v) => acc + v, 0);
  const meanMap = sumMap / mapValues.length;
  const medianMap = calculateMedian(sortedMap);
  const modeMap = calculateMode(mapValues);

  const recommendedBinCount = getRecommendedBinCount(mapValues.length);
  const histogram = buildHistogram(mapValues, options?.histogramBins ?? recommendedBinCount);
  const modalBins = histogram.filter((b) => b.isModalClass);
  const modalClassLabel =
    modalBins.length > 0 ? modalBins.map((b) => `${b.label} kPa`).join(', ') : '—';
  const modalClassFrequency = modalBins.length > 0 ? modalBins[0].frequency : 0;
  const modalClassPercentage = modalBins.length > 0 ? modalBins[0].relativeFrequency : 0;

  const centralTendency: CentralTendencyStats = {
    count: mapValues.length,
    sum: sumMap,
    mean: meanMap,
    median: medianMap,
    mode: modeMap,
    modalClassLabel,
    modalClassFrequency,
    modalClassPercentage,
  };

  const boxPlot = calculateBoxPlotStats(records);
  const varStats = calculateVarianceAndStdDev(mapValues, meanMap);
  const cvSample =
    meanMap !== 0 && varStats.sampleStdDev !== null ? (varStats.sampleStdDev / Math.abs(meanMap)) * 100 : null;
  const cvPop = meanMap !== 0 ? (varStats.populationStdDev / Math.abs(meanMap)) * 100 : null;

  const dispersion: DispersionStats = {
    min: boxPlot.min,
    max: boxPlot.max,
    range: boxPlot.max - boxPlot.min,
    q1: boxPlot.q1,
    q2: boxPlot.median,
    q3: boxPlot.q3,
    iqr: boxPlot.iqr,
    sampleVariance: varStats.sampleVariance,
    sampleStdDev: varStats.sampleStdDev,
    populationVariance: varStats.populationVariance,
    populationStdDev: varStats.populationStdDev,
    coefficientOfVariationSample: cvSample,
    coefficientOfVariationPopulation: cvPop,
    boxPlot,
  };

  const vgtMean = calculateMean(vgtValues);
  const vgtMedian = calculateMedian(sortedVgt);
  const vgtMin = sortedVgt[0];
  const vgtMax = sortedVgt[sortedVgt.length - 1];
  const vgtVarStats = calculateVarianceAndStdDev(vgtValues, vgtMean);
  const vgtDistinctCount = new Set(vgtValues).size;

  let vgtTransitionCount = 0;
  let positiveDtSum = 0;
  let positiveDtCount = 0;
  for (let i = 1; i < sortedByTime.length; i++) {
    if (sortedByTime[i].VGT_Position_percent !== sortedByTime[i - 1].VGT_Position_percent) {
      vgtTransitionCount++;
    }
    const dt = sortedByTime[i].Time_s - sortedByTime[i - 1].Time_s;
    if (dt > 0) {
      positiveDtSum += dt;
      positiveDtCount++;
    }
  }

  const timeMin = Math.min(...timeValues);
  const timeMax = Math.max(...timeValues);
  const correlation = calculatePearsonCorrelation(records);
  const groupComparison = buildVgtGroupComparison(
    records,
    options?.vgtGroupMode ?? 'auto',
    options?.vgtGroupBins ?? 5
  );

  return {
    recordCount: records.length,
    centralTendency,
    dispersion,
    histogram,
    recommendedBinCount,
    vgtAverage: vgtMean,
    engineering: {
      timeSpanSeconds: timeMax - timeMin,
      timeMin,
      timeMax,
      avgSamplingInterval: positiveDtCount > 0 ? positiveDtSum / positiveDtCount : null,
      vgtMean,
      vgtMedian,
      vgtMin,
      vgtMax,
      vgtRange: vgtMax - vgtMin,
      vgtStdDevSample: vgtVarStats.sampleStdDev,
      vgtDistinctCount,
      vgtTransitionCount,
      mapMean: meanMap,
      mapMedian: medianMap,
      mapMin: boxPlot.min,
      mapMax: boxPlot.max,
      mapRange: boxPlot.max - boxPlot.min,
      mapStdDevSample: varStats.sampleStdDev,
      correlation,
      groupComparison,
    },
  };
}

/**
 * Self-test helper using known analytical datasets to verify statistical accuracy.
 */
export function runStatisticalSelfTests(): { passed: boolean; failures: string[] } {
  const failures: string[] = [];
  const assertClose = (label: string, actual: number | null, expected: number, eps = 1e-6) => {
    if (actual === null || Math.abs(actual - expected) > eps) {
      failures.push(`${label}: expected ${expected}, got ${actual}`);
    }
  };

  // Test 1: Even n with known mean, median, quartiles, sample & pop variance, and 1.5xIQR outlier
  const sampleRecords: EngineRecord[] = [
    { rowIndex: 1, Time_s: 0, VGT_Position_percent: 20, MAP_kPa: 100 },
    { rowIndex: 2, Time_s: 1, VGT_Position_percent: 20, MAP_kPa: 102 },
    { rowIndex: 3, Time_s: 2, VGT_Position_percent: 40, MAP_kPa: 104 },
    { rowIndex: 4, Time_s: 3, VGT_Position_percent: 40, MAP_kPa: 106 },
    { rowIndex: 5, Time_s: 4, VGT_Position_percent: 60, MAP_kPa: 108 },
    { rowIndex: 6, Time_s: 5, VGT_Position_percent: 60, MAP_kPa: 110 },
    { rowIndex: 7, Time_s: 6, VGT_Position_percent: 80, MAP_kPa: 112 },
    { rowIndex: 8, Time_s: 7, VGT_Position_percent: 80, MAP_kPa: 150 }, // high outlier
  ];
  const res1 = analyzeDataset(sampleRecords);
  if (!res1) {
    failures.push('Test 1 returned null');
  } else {
    assertClose('Mean', res1.centralTendency.mean, 111.5);
    assertClose('Median', res1.centralTendency.median, 107);
    if (res1.centralTendency.mode.hasExactMode) {
      failures.push('Mode should report no exact mode when all values are unique');
    }
    // R-7 quartiles for [100,102,104,106,108,110,112,150] (n=8):
    // Q1 at idx 0.25*7 = 1.75 => 102 + 0.75*(104-102) = 103.5
    // Q3 at idx 0.75*7 = 5.25 => 110 + 0.25*(112-110) = 110.5
    // IQR = 7.0; upperFence = 110.5 + 10.5 = 121 => 150 is high outlier
    assertClose('Q1', res1.dispersion.q1, 103.5);
    assertClose('Q3', res1.dispersion.q3, 110.5);
    assertClose('IQR', res1.dispersion.iqr, 7.0);
    if (res1.dispersion.boxPlot.outliers.length !== 1 || res1.dispersion.boxPlot.outliers[0].value !== 150) {
      failures.push(`Expected 1 outlier [150], got ${JSON.stringify(res1.dispersion.boxPlot.outliers)}`);
    }
    // Population variance = sum((x-111.5)^2)/8 = 1806/8 = 225.75
    // Sample variance = 1806/7 = 258
    assertClose('Pop Variance', res1.dispersion.populationVariance, 225.75);
    assertClose('Sample Variance', res1.dispersion.sampleVariance, 258);
  }

  // Test 2: Tied multimodal mode
  const tiedMode = calculateMode([110, 120, 120, 130, 140, 140, 150]);
  if (!tiedMode.hasExactMode || !tiedMode.isMultimodal || tiedMode.modes.join(',') !== '120,140' || tiedMode.frequency !== 2) {
    failures.push(`Tied mode test failed: ${JSON.stringify(tiedMode)}`);
  }

  // Test 3: Histogram frequency sum equals n
  const hist = buildHistogram([100, 102, 104, 106, 108, 110, 112, 150], 5);
  const histTotal = hist.reduce((acc, b) => acc + b.frequency, 0);
  if (histTotal !== 8) {
    failures.push(`Histogram total frequency mismatch: expected 8, got ${histTotal}`);
  }

  return { passed: failures.length === 0, failures };
}
