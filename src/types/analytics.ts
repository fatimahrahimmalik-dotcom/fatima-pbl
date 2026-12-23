export type NavSectionId =
  | 'overview'
  | 'upload'
  | 'explorer'
  | 'statistics'
  | 'visualizations'
  | 'engineering'
  | 'report'
  | 'about';

export type VarianceMode = 'sample' | 'population';

export type ExclusionReason =
  | 'empty_row'
  | 'missing_value'
  | 'invalid_numeric'
  | 'infinite_value'
  | 'duplicate_record';

export interface EngineRecord {
  rowIndex: number; // 1-based row number from original file (excluding header)
  Time_s: number;
  VGT_Position_percent: number;
  MAP_kPa: number;
  extraColumns?: Record<string, string | number | null>;
}

export interface ExcludedRecord {
  rowIndex: number;
  reason: ExclusionReason;
  detail: string;
  rawValues: {
    Time_s: string;
    VGT_Position_percent: string;
    MAP_kPa: string;
  };
}

export interface CleaningSummary {
  totalRawRows: number;
  validRowsCount: number;
  excludedRowsCount: number;
  duplicateRowsCount: number;
  breakdown: Record<ExclusionReason, number>;
  excludedRecords: ExcludedRecord[];
}

export interface DatasetState {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: 'CSV' | 'XLSX' | 'XLS';
  uploadedAt: string;
  allColumns: string[];
  requiredColumnsPresent: boolean;
  /** Original valid records including duplicates (never mutated) */
  allNumericValidRecords: EngineRecord[];
  /** Valid records with exact duplicates removed */
  deduplicatedRecords: EngineRecord[];
  /** Duplicate records detected among numerically valid rows */
  duplicateRecords: ExcludedRecord[];
  /** Invalid/empty/missing/infinite rows */
  invalidRecords: ExcludedRecord[];
  totalRawRows: number;
  excludeDuplicates: boolean;
}

export interface ModeResult {
  hasExactMode: boolean;
  modes: number[];
  frequency: number;
  isMultimodal: boolean;
  uniqueValueCount: number;
}

export interface CentralTendencyStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: ModeResult;
  modalClassLabel: string;
  modalClassFrequency: number;
  modalClassPercentage: number;
}

export interface BoxPlotStats {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  mean: number;
  lowerFence: number;
  upperFence: number;
  lowerWhisker: number;
  upperWhisker: number;
  outliers: Array<{
    value: number;
    rowIndex: number;
    time_s: number;
    vgt_percent: number;
    direction: 'low' | 'high';
  }>;
}

export interface DispersionStats {
  min: number;
  max: number;
  range: number;
  q1: number;
  q2: number;
  q3: number;
  iqr: number;
  sampleVariance: number | null;
  sampleStdDev: number | null;
  populationVariance: number;
  populationStdDev: number;
  coefficientOfVariationSample: number | null;
  coefficientOfVariationPopulation: number | null;
  boxPlot: BoxPlotStats;
}

export interface HistogramBin {
  binIndex: number;
  start: number;
  end: number;
  label: string;
  midpoint: number;
  frequency: number;
  relativeFrequency: number; // percentage 0-100
  isModalClass: boolean;
}

export interface VgtGroupStats {
  groupKey: string;
  label: string;
  vgtMin: number;
  vgtMax: number;
  vgtMid: number;
  count: number;
  mean: number;
  stdDev: number | null;
  boxPlot: BoxPlotStats;
}

export interface PearsonCorrelationResult {
  available: boolean;
  n: number;
  r: number | null;
  rSquared: number | null;
  slope: number | null;
  intercept: number | null;
  strengthLabel: string;
  directionLabel: string;
  note: string;
}

export interface EngineeringSummary {
  timeSpanSeconds: number;
  timeMin: number;
  timeMax: number;
  avgSamplingInterval: number | null;
  vgtMean: number;
  vgtMedian: number;
  vgtMin: number;
  vgtMax: number;
  vgtRange: number;
  vgtStdDevSample: number | null;
  vgtDistinctCount: number;
  vgtTransitionCount: number;
  mapMean: number;
  mapMedian: number;
  mapMin: number;
  mapMax: number;
  mapRange: number;
  mapStdDevSample: number | null;
  correlation: PearsonCorrelationResult;
  groupComparison: {
    mode: 'discrete' | 'binned';
    binCount: number;
    groups: VgtGroupStats[];
    highestMedianGroup: VgtGroupStats | null;
    lowestMedianGroup: VgtGroupStats | null;
    maxMedianDifference: number;
    isMonotonicWithVgt: boolean;
  };
}

export interface FullAnalysisResult {
  recordCount: number;
  centralTendency: CentralTendencyStats;
  dispersion: DispersionStats;
  histogram: HistogramBin[];
  recommendedBinCount: number;
  vgtAverage: number;
  engineering: EngineeringSummary;
}

export interface AppNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'primary';
  onConfirm: () => void;
}
