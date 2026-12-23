import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CleaningSummary,
  DatasetState,
  EngineRecord,
  ExcludedRecord,
  ExclusionReason,
  FullAnalysisResult,
  VarianceMode,
} from '../types/analytics';
import { formatNumber, QUARTILE_METHOD_NAME } from './statistics';

export const REQUIRED_COLUMNS = ['Time_s', 'VGT_Position_percent', 'MAP_kPa'] as const;
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface FileParseSuccess {
  ok: true;
  dataset: DatasetState;
}

export interface FileParseError {
  ok: false;
  errorTitle: string;
  errorMessage: string;
  missingColumns?: string[];
  detectedColumns?: string[];
}

export type FileParseResult = FileParseSuccess | FileParseError;

function cleanHeaderName(header: string): string {
  return header.replace(/^\uFEFF/, '').trim();
}

function parseStrictNumeric(raw: unknown): {
  status: 'ok' | 'missing' | 'invalid' | 'infinite';
  value: number;
  rawText: string;
} {
  if (raw === null || raw === undefined) {
    return { status: 'missing', value: NaN, rawText: '' };
  }

  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) {
      return { status: 'invalid', value: NaN, rawText: 'NaN' };
    }
    if (!Number.isFinite(raw)) {
      return { status: 'infinite', value: raw, rawText: String(raw) };
    }
    return { status: 'ok', value: raw, rawText: String(raw) };
  }

  const trimmed = String(raw).trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'na' || trimmed.toLowerCase() === 'n/a') {
    return { status: 'missing', value: NaN, rawText: trimmed };
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'infinity' || lower === '+infinity' || lower === '-infinity' || lower === 'inf' || lower === '-inf') {
    return { status: 'infinite', value: Infinity, rawText: trimmed };
  }

  const parsed = Number(trimmed);
  if (Number.isNaN(parsed)) {
    return { status: 'invalid', value: NaN, rawText: trimmed };
  }
  if (!Number.isFinite(parsed)) {
    return { status: 'infinite', value: parsed, rawText: trimmed };
  }

  return { status: 'ok', value: parsed, rawText: trimmed };
}

function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function parseEngineDatasetFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<FileParseResult> {
  onProgress?.(10);

  const ext = getFileExtension(file.name);
  if (ext !== 'csv' && ext !== 'xlsx' && ext !== 'xls') {
    return {
      ok: false,
      errorTitle: 'Unsupported file format',
      errorMessage: `Received ".${ext || 'unknown'}". Please upload a CSV (.csv) or Excel (.xlsx, .xls) file.`,
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      errorTitle: 'Empty file',
      errorMessage: 'The selected file contains 0 bytes. Please upload a valid diesel engine dataset.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      errorTitle: 'File exceeds size limit',
      errorMessage: `File size (${formatFileSize(file.size)}) exceeds the 25 MB client-side processing limit.`,
    };
  }

  let rawRows: Record<string, unknown>[] = [];
  let rawHeaders: string[] = [];

  try {
    onProgress?.(30);

    if (ext === 'csv') {
      const text = await file.text();
      onProgress?.(50);
      const parsed = Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: false,
        dynamicTyping: false,
        transformHeader: (h) => cleanHeaderName(h),
      });

      if (parsed.errors.length > 0 && (!parsed.meta.fields || parsed.meta.fields.length === 0)) {
        return {
          ok: false,
          errorTitle: 'CSV parsing error',
          errorMessage: parsed.errors[0].message || 'Could not parse CSV headers and rows.',
        };
      }

      rawHeaders = (parsed.meta.fields ?? []).map(cleanHeaderName).filter((h) => h.length > 0);
      rawRows = parsed.data ?? [];
    } else {
      const buffer = await file.arrayBuffer();
      onProgress?.(50);
      const workbook = XLSX.read(buffer, { type: 'array', raw: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        return {
          ok: false,
          errorTitle: 'Empty workbook',
          errorMessage: 'The uploaded Excel file does not contain any worksheets.',
        };
      }
      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: true,
      });

      if (matrix.length === 0) {
        return {
          ok: false,
          errorTitle: 'Empty worksheet',
          errorMessage: 'The first worksheet is completely empty.',
        };
      }

      const headerRow = (matrix[0] ?? []).map((cell) => cleanHeaderName(String(cell ?? '')));
      rawHeaders = headerRow.filter((h) => h.length > 0);

      for (let r = 1; r < matrix.length; r++) {
        const cells = matrix[r] ?? [];
        const obj: Record<string, unknown> = {};
        for (let c = 0; c < headerRow.length; c++) {
          const key = headerRow[c];
          if (key) {
            obj[key] = cells[c] ?? '';
          }
        }
        rawRows.push(obj);
      }
    }
  } catch (err) {
    return {
      ok: false,
      errorTitle: 'Failed to read dataset',
      errorMessage:
        err instanceof Error
          ? `Unable to parse "${file.name}": ${err.message}`
          : `Unable to parse "${file.name}". Please verify the file is not corrupted.`,
    };
  }

  onProgress?.(70);

  if (rawHeaders.length === 0) {
    return {
      ok: false,
      errorTitle: 'Missing header row',
      errorMessage:
        'No column headers were detected. Ensure row 1 contains Time_s, VGT_Position_percent, and MAP_kPa.',
    };
  }

  // Validate exact required column names
  const headerSet = new Set(rawHeaders);
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerSet.has(col));

  if (missingColumns.length > 0) {
    return {
      ok: false,
      errorTitle: 'Missing required columns',
      errorMessage: `The uploaded file is missing ${missingColumns.length} required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}.`,
      missingColumns,
      detectedColumns: rawHeaders,
    };
  }

  // Remove trailing completely blank row emitted by CSV trailing newline
  while (rawRows.length > 0) {
    const last = rawRows[rawRows.length - 1];
    const allBlank = Object.values(last).every((v) => v === null || v === undefined || String(v).trim() === '');
    if (allBlank) {
      rawRows.pop();
    } else {
      break;
    }
  }

  if (rawRows.length === 0) {
    return {
      ok: false,
      errorTitle: 'Empty dataset',
      errorMessage:
        'All required headers are present, but the file contains zero data rows. Upload a dataset containing numeric records.',
    };
  }

  const allNumericValidRecords: EngineRecord[] = [];
  const deduplicatedRecords: EngineRecord[] = [];
  const invalidRecords: ExcludedRecord[] = [];
  const duplicateRecords: ExcludedRecord[] = [];
  const seenKeys = new Set<string>();
  const extraColumnNames = rawHeaders.filter(
    (h) => !(REQUIRED_COLUMNS as readonly string[]).includes(h)
  );

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const rowIndex = i + 1;

    const rawTime = row['Time_s'];
    const rawVgt = row['VGT_Position_percent'];
    const rawMap = row['MAP_kPa'];

    const isAllEmpty = Object.values(row).every(
      (v) => v === null || v === undefined || String(v).trim() === ''
    );

    if (isAllEmpty) {
      invalidRecords.push({
        rowIndex,
        reason: 'empty_row',
        detail: 'Completely empty row.',
        rawValues: { Time_s: '', VGT_Position_percent: '', MAP_kPa: '' },
      });
      continue;
    }

    const pTime = parseStrictNumeric(rawTime);
    const pVgt = parseStrictNumeric(rawVgt);
    const pMap = parseStrictNumeric(rawMap);

    const rawValues = {
      Time_s: pTime.rawText,
      VGT_Position_percent: pVgt.rawText,
      MAP_kPa: pMap.rawText,
    };

    const statuses = [
      { col: 'Time_s', res: pTime },
      { col: 'VGT_Position_percent', res: pVgt },
      { col: 'MAP_kPa', res: pMap },
    ];

    const infCols = statuses.filter((s) => s.res.status === 'infinite').map((s) => s.col);
    const invCols = statuses.filter((s) => s.res.status === 'invalid').map((s) => s.col);
    const missCols = statuses.filter((s) => s.res.status === 'missing').map((s) => s.col);

    if (infCols.length > 0) {
      invalidRecords.push({
        rowIndex,
        reason: 'infinite_value',
        detail: `Infinite value detected in ${infCols.join(', ')}.`,
        rawValues,
      });
      continue;
    }

    if (invCols.length > 0) {
      invalidRecords.push({
        rowIndex,
        reason: 'invalid_numeric',
        detail: `Non-numeric value detected in ${invCols.join(', ')}.`,
        rawValues,
      });
      continue;
    }

    if (missCols.length > 0) {
      invalidRecords.push({
        rowIndex,
        reason: 'missing_value',
        detail: `Missing required value in ${missCols.join(', ')}.`,
        rawValues,
      });
      continue;
    }

    const extraColumns: Record<string, string | number | null> | undefined =
      extraColumnNames.length > 0
        ? Object.fromEntries(
            extraColumnNames.map((col) => {
              const val = row[col];
              if (val === undefined || val === null || val === '') return [col, null];
              return [col, typeof val === 'number' ? val : String(val)];
            })
          )
        : undefined;

    const record: EngineRecord = {
      rowIndex,
      Time_s: pTime.value,
      VGT_Position_percent: pVgt.value,
      MAP_kPa: pMap.value,
      extraColumns,
    };

    allNumericValidRecords.push(record);

    const dupKey = `${record.Time_s}|${record.VGT_Position_percent}|${record.MAP_kPa}`;
    if (seenKeys.has(dupKey)) {
      duplicateRecords.push({
        rowIndex,
        reason: 'duplicate_record',
        detail: `Exact duplicate of an earlier observation (Time_s=${record.Time_s}, VGT=${record.VGT_Position_percent}%, MAP=${record.MAP_kPa} kPa).`,
        rawValues,
      });
    } else {
      seenKeys.add(dupKey);
      deduplicatedRecords.push(record);
    }
  }

  onProgress?.(95);

  if (allNumericValidRecords.length === 0) {
    return {
      ok: false,
      errorTitle: 'No valid numeric records found',
      errorMessage: `All ${rawRows.length} rows contained missing, non-numeric, or infinite values in required columns. Statistics cannot be computed on invalid data.`,
    };
  }

  onProgress?.(100);

  return {
    ok: true,
    dataset: {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileFormat: ext.toUpperCase() as 'CSV' | 'XLSX' | 'XLS',
      uploadedAt: new Date().toISOString(),
      allColumns: rawHeaders,
      requiredColumnsPresent: true,
      allNumericValidRecords,
      deduplicatedRecords,
      duplicateRecords,
      invalidRecords,
      totalRawRows: rawRows.length,
      excludeDuplicates: true,
    },
  };
}

export function getActiveRecords(dataset: DatasetState | null): EngineRecord[] {
  if (!dataset) return [];
  return dataset.excludeDuplicates ? dataset.deduplicatedRecords : dataset.allNumericValidRecords;
}

export function getCleaningSummary(dataset: DatasetState | null): CleaningSummary | null {
  if (!dataset) return null;

  const excludedRecords = dataset.excludeDuplicates
    ? [...dataset.invalidRecords, ...dataset.duplicateRecords].sort((a, b) => a.rowIndex - b.rowIndex)
    : [...dataset.invalidRecords].sort((a, b) => a.rowIndex - b.rowIndex);

  const breakdown: Record<ExclusionReason, number> = {
    empty_row: 0,
    missing_value: 0,
    invalid_numeric: 0,
    infinite_value: 0,
    duplicate_record: 0,
  };

  for (const rec of excludedRecords) {
    breakdown[rec.reason] += 1;
  }

  const validRowsCount = dataset.excludeDuplicates
    ? dataset.deduplicatedRecords.length
    : dataset.allNumericValidRecords.length;

  return {
    totalRawRows: dataset.totalRawRows,
    validRowsCount,
    excludedRowsCount: excludedRecords.length,
    duplicateRowsCount: dataset.duplicateRecords.length,
    breakdown,
    excludedRecords,
  };
}

function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateCsv() {
  const headerOnly = 'Time_s,VGT_Position_percent,MAP_kPa\n';
  triggerCsvDownload('vgt_analytics_required_template.csv', headerOnly);
}

export function exportFilteredRecordsCsv(records: EngineRecord[], baseFileName: string) {
  const csv = Papa.unparse(
    records.map((r) => ({
      Row_Number: r.rowIndex,
      Time_s: r.Time_s,
      VGT_Position_percent: r.VGT_Position_percent,
      MAP_kPa: r.MAP_kPa,
    }))
  );
  const cleanName = baseFileName.replace(/\.[^/.]+$/, '');
  triggerCsvDownload(`${cleanName}_filtered_records.csv`, csv);
}

export function exportStatisticalSummaryCsv(
  dataset: DatasetState,
  analysis: FullAnalysisResult,
  varianceMode: VarianceMode
) {
  const summary = getCleaningSummary(dataset);
  const ct = analysis.centralTendency;
  const disp = analysis.dispersion;
  const eng = analysis.engineering;

  const varianceValue = varianceMode === 'sample' ? disp.sampleVariance : disp.populationVariance;
  const stdDevValue = varianceMode === 'sample' ? disp.sampleStdDev : disp.populationStdDev;
  const modeDisplay = ct.mode.hasExactMode
    ? `${ct.mode.modes.map((m) => formatNumber(m, 3)).join('; ')} (freq=${ct.mode.frequency})`
    : 'No exact mode';

  const rows = [
    { Category: 'Dataset Metadata', Metric: 'File Name', Value: dataset.fileName, Unit: '-' },
    { Category: 'Dataset Metadata', Metric: 'Total Raw Rows', Value: String(summary?.totalRawRows ?? 0), Unit: 'rows' },
    { Category: 'Dataset Metadata', Metric: 'Valid Analyzed Rows', Value: String(analysis.recordCount), Unit: 'rows' },
    { Category: 'Dataset Metadata', Metric: 'Excluded Rows', Value: String(summary?.excludedRowsCount ?? 0), Unit: 'rows' },
    { Category: 'Dataset Metadata', Metric: 'Variance Basis', Value: varianceMode === 'sample' ? 'Sample (n - 1)' : 'Population (n)', Unit: '-' },
    { Category: 'Dataset Metadata', Metric: 'Quartile Method', Value: QUARTILE_METHOD_NAME, Unit: '-' },
    { Category: 'Central Tendency (MAP)', Metric: 'Mean', Value: formatNumber(ct.mean, 4), Unit: 'kPa' },
    { Category: 'Central Tendency (MAP)', Metric: 'Median (Q2)', Value: formatNumber(ct.median, 4), Unit: 'kPa' },
    { Category: 'Central Tendency (MAP)', Metric: 'Exact Mode', Value: modeDisplay, Unit: 'kPa' },
    { Category: 'Central Tendency (MAP)', Metric: 'Histogram Modal Class', Value: `${ct.modalClassLabel} (n=${ct.modalClassFrequency}, ${formatNumber(ct.modalClassPercentage, 1)}%)`, Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Minimum', Value: formatNumber(disp.min, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Q1 (25th Percentile)', Value: formatNumber(disp.q1, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Q2 (50th Percentile / Median)', Value: formatNumber(disp.q2, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Q3 (75th Percentile)', Value: formatNumber(disp.q3, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Maximum', Value: formatNumber(disp.max, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Range', Value: formatNumber(disp.range, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Interquartile Range (IQR)', Value: formatNumber(disp.iqr, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: varianceMode === 'sample' ? 'Sample Variance (s²)' : 'Population Variance (σ²)', Value: formatNumber(varianceValue, 4), Unit: 'kPa²' },
    { Category: 'Dispersion (MAP)', Metric: varianceMode === 'sample' ? 'Sample Standard Deviation (s)' : 'Population Standard Deviation (σ)', Value: formatNumber(stdDevValue, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: '1.5x IQR Lower Fence', Value: formatNumber(disp.boxPlot.lowerFence, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: '1.5x IQR Upper Fence', Value: formatNumber(disp.boxPlot.upperFence, 4), Unit: 'kPa' },
    { Category: 'Dispersion (MAP)', Metric: 'Potential Outliers Detected', Value: String(disp.boxPlot.outliers.length), Unit: 'records' },
    { Category: 'VGT & Time Context', Metric: 'Average VGT Position', Value: formatNumber(eng.vgtMean, 4), Unit: '%' },
    { Category: 'VGT & Time Context', Metric: 'VGT Position Range', Value: `${formatNumber(eng.vgtMin, 2)} to ${formatNumber(eng.vgtMax, 2)}`, Unit: '%' },
    { Category: 'VGT & Time Context', Metric: 'Time Span', Value: formatNumber(eng.timeSpanSeconds, 3), Unit: 's' },
    { Category: 'VGT & MAP Relationship', Metric: 'Pearson Correlation (r)', Value: eng.correlation.available ? formatNumber(eng.correlation.r, 4) : 'N/A', Unit: '-' },
    { Category: 'VGT & MAP Relationship', Metric: 'Coefficient of Determination (r²)', Value: eng.correlation.available ? formatNumber(eng.correlation.rSquared, 4) : 'N/A', Unit: '-' },
  ];

  const csv = Papa.unparse(rows);
  const cleanName = dataset.fileName.replace(/\.[^/.]+$/, '');
  triggerCsvDownload(`${cleanName}_statistical_summary.csv`, csv);
}
