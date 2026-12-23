import { FileParseResult, parseEngineDatasetFile } from './fileParser';

export const SAMPLE_DATASET_FILENAME = 'diesel_vgt_map_sample_dataset.csv';

/**
 * Generates a realistic deterministic diesel engine VGT & MAP test-cycle CSV.
 * Spans 0.0 s to 59.5 s (0.5 s sampling) across 5 VGT actuator regimes (20%, 35%, 50%, 65%, 80%)
 * including realistic transient lag, pressure variation, 3 genuine high-boost outlier spikes,
 * 1 exact duplicate row, and 1 missing-value row to demonstrate transparent data cleaning.
 */
export function buildSampleEngineCsv(): string {
  const rows: string[] = ['Time_s,VGT_Position_percent,MAP_kPa'];

  // Deterministic pseudo-random helper so every load produces identical reproducible statistics
  const wave = (i: number) =>
    Math.sin(i * 0.73) * 3.4 + Math.cos(i * 1.41) * 1.9 + Math.sin(i * 0.29) * 1.6;

  // Test cycle schedule: [startIdx, endIdx, vgtPercent, targetMapKpa]
  const schedule: Array<[number, number, number, number]> = [
    [0, 19, 20, 108.5],   // Low load / idle-cruise
    [20, 43, 35, 134.0],  // Light acceleration
    [44, 67, 50, 166.5],  // Mid-load boost
    [68, 91, 65, 196.0],  // High-load boost
    [92, 107, 80, 189.5], // High vane closure (slight backpressure drop — demonstrates non-monotonic behavior)
    [108, 119, 35, 131.5], // Deceleration return
  ];

  let prevMap = 105.0;

  for (let i = 0; i < 120; i++) {
    const time = Number((i * 0.5).toFixed(1));
    const seg = schedule.find(([s, e]) => i >= s && i <= e) ?? schedule[0];
    const vgt = seg[2];
    const target = seg[3];

    // First-order turbocharger spool lag + deterministic sensor variation
    prevMap = prevMap + 0.42 * (target - prevMap);
    let mapVal = prevMap + wave(i);

    // Inject 2 realistic transient overboost pressure spikes (detectable as 1.5xIQR upper outliers)
    if (i === 77) mapVal = 294.4;
    if (i === 83) mapVal = 302.8;

    const formattedMap = Number(mapVal.toFixed(2));

    // Include 1 transparent missing-value row to showcase data cleaning audit
    if (i === 52) {
      rows.push(`${time},${vgt},`);
      continue;
    }

    rows.push(`${time},${vgt},${formattedMap}`);

    // Include 1 exact duplicate row to showcase duplicate detection & toggle
    if (i === 30) {
      rows.push(`${time},${vgt},${formattedMap}`);
    }
  }

  return rows.join('\n') + '\n';
}

export async function loadSampleEngineDataset(
  onProgress?: (percent: number) => void
): Promise<FileParseResult> {
  const csvText = buildSampleEngineCsv();
  const sampleFile = new File([csvText], SAMPLE_DATASET_FILENAME, {
    type: 'text/csv;charset=utf-8',
  });
  return parseEngineDatasetFile(sampleFile, onProgress);
}

export function downloadSampleEngineCsv() {
  const csvText = buildSampleEngineCsv();
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', SAMPLE_DATASET_FILENAME);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
