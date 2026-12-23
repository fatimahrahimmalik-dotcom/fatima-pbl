import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
} from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import { DatasetState, EngineRecord, NavSectionId } from '../types/analytics';
import { exportFilteredRecordsCsv } from '../utils/fileParser';
import { formatCompactNumber, formatNumber } from '../utils/statistics';

interface DatasetExplorerPageProps {
  dataset: DatasetState | null;
  records: EngineRecord[];
  onNavigate: (section: NavSectionId) => void;
  onLoadSampleDataset: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

type SortKey = 'rowIndex' | 'Time_s' | 'VGT_Position_percent' | 'MAP_kPa';
type SortDir = 'asc' | 'desc';

export function DatasetExplorerPage({
  dataset,
  records,
  onNavigate,
  onLoadSampleDataset,
  onNotify,
}: DatasetExplorerPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [vgtMin, setVgtMin] = useState('');
  const [vgtMax, setVgtMax] = useState('');
  const [mapMin, setMapMin] = useState('');
  const [mapMax, setMapMax] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('rowIndex');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const columnStats = useMemo(() => {
    if (records.length === 0) return null;
    let minT = Infinity, maxT = -Infinity;
    let minV = Infinity, maxV = -Infinity;
    let minM = Infinity, maxM = -Infinity;
    for (const r of records) {
      if (r.Time_s < minT) minT = r.Time_s;
      if (r.Time_s > maxT) maxT = r.Time_s;
      if (r.VGT_Position_percent < minV) minV = r.VGT_Position_percent;
      if (r.VGT_Position_percent > maxV) maxV = r.VGT_Position_percent;
      if (r.MAP_kPa < minM) minM = r.MAP_kPa;
      if (r.MAP_kPa > maxM) maxM = r.MAP_kPa;
    }
    return {
      time: { min: minT, max: maxT },
      vgt: { min: minV, max: maxV },
      map: { min: minM, max: maxM },
    };
  }, [records]);

  const filteredAndSorted = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const vMin = vgtMin.trim() !== '' ? Number(vgtMin) : null;
    const vMax = vgtMax.trim() !== '' ? Number(vgtMax) : null;
    const mMin = mapMin.trim() !== '' ? Number(mapMin) : null;
    const mMax = mapMax.trim() !== '' ? Number(mapMax) : null;

    const filtered = records.filter((rec) => {
      if (vMin !== null && !Number.isNaN(vMin) && rec.VGT_Position_percent < vMin) return false;
      if (vMax !== null && !Number.isNaN(vMax) && rec.VGT_Position_percent > vMax) return false;
      if (mMin !== null && !Number.isNaN(mMin) && rec.MAP_kPa < mMin) return false;
      if (mMax !== null && !Number.isNaN(mMax) && rec.MAP_kPa > mMax) return false;

      if (q) {
        const hay = `${rec.rowIndex} ${rec.Time_s} ${rec.VGT_Position_percent} ${rec.MAP_kPa}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'asc' ? diff : -diff;
    });

    return filtered;
  }, [records, searchTerm, vgtMin, vgtMax, mapMin, mapMax, sortKey, sortDir]);

  if (!dataset || records.length === 0) {
    return (
      <EmptyDatasetState
        title="No Dataset Loaded for Exploration"
        description="Upload a diesel engine CSV or Excel file to search, sort, filter, and inspect individual Time_s, VGT_Position_percent, and MAP_kPa records."
        onNavigate={onNavigate}
        onLoadSampleDataset={onLoadSampleDataset}
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRecords = filteredAndSorted.slice(startIdx, startIdx + pageSize);

  const hasFilters = Boolean(searchTerm || vgtMin || vgtMax || mapMin || mapMax);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setVgtMin('');
    setVgtMax('');
    setMapMin('');
    setMapMax('');
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    exportFilteredRecordsCsv(filteredAndSorted, dataset.fileName);
    onNotify(
      'success',
      'Filtered CSV Exported',
      `Exported ${filteredAndSorted.length.toLocaleString()} record(s) from ${dataset.fileName}.`
    );
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3.5 h-3.5 opacity-45" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Column Information Summary Strip */}
      {columnStats && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              col: 'Time_s',
              unit: 'seconds (s)',
              range: `${formatCompactNumber(columnStats.time.min, 2)} to ${formatCompactNumber(columnStats.time.max, 2)} s`,
              desc: 'Elapsed telemetry timestamp',
            },
            {
              col: 'VGT_Position_percent',
              unit: 'percent (%)',
              range: `${formatCompactNumber(columnStats.vgt.min, 2)}% to ${formatCompactNumber(columnStats.vgt.max, 2)}%`,
              desc: 'Turbocharger vane actuator setting',
            },
            {
              col: 'MAP_kPa',
              unit: 'kilopascals (kPa)',
              range: `${formatNumber(columnStats.map.min, 2)} to ${formatNumber(columnStats.map.max, 2)} kPa`,
              desc: 'Intake manifold absolute pressure',
            },
          ].map((meta) => (
            <div
              key={meta.col}
              className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#064E3B] dark:text-[#10B981]">
                  {meta.col}
                </span>
                <span className="text-xs text-[#64748B] dark:text-slate-400">{meta.unit}</span>
              </div>
              <p className="mt-1.5 text-sm font-mono tabular-nums font-semibold text-[#0F172A] dark:text-white">
                {meta.range}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{meta.desc}</p>
            </div>
          ))}
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-end">
          <div className="xl:col-span-4">
            <label
              htmlFor="explorer-search"
              className="block text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1.5"
            >
              Search Records
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="explorer-search"
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search row #, Time, VGT, or MAP..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
            </div>
          </div>

          <div className="xl:col-span-3">
            <span className="block text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1.5">
              Filter VGT Position (%)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="any"
                value={vgtMin}
                onChange={(e) => {
                  setVgtMin(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Min %"
                aria-label="Minimum VGT position"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm font-mono tabular-nums text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
              <span className="text-xs text-[#64748B]">–</span>
              <input
                type="number"
                step="any"
                value={vgtMax}
                onChange={(e) => {
                  setVgtMax(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Max %"
                aria-label="Maximum VGT position"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm font-mono tabular-nums text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
            </div>
          </div>

          <div className="xl:col-span-3">
            <span className="block text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1.5">
              Filter MAP Range (kPa)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="any"
                value={mapMin}
                onChange={(e) => {
                  setMapMin(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Min kPa"
                aria-label="Minimum MAP kPa"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm font-mono tabular-nums text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
              <span className="text-xs text-[#64748B]">–</span>
              <input
                type="number"
                step="any"
                value={mapMax}
                onChange={(e) => {
                  setMapMax(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Max kPa"
                aria-label="Maximum MAP kPa"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-sm font-mono tabular-nums text-[#0F172A] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:border-[#059669]"
              />
            </div>
          </div>

          <div className="xl:col-span-2 flex items-center justify-end gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 text-xs font-medium text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredAndSorted.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Data Table */}
      <section className="rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-emerald-950/70 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#64748B] dark:text-slate-400">
            Showing{' '}
            <span className="font-mono font-semibold text-[#0F172A] dark:text-white">
              {filteredAndSorted.length.toLocaleString()}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold text-[#0F172A] dark:text-white">
              {records.length.toLocaleString()}
            </span>{' '}
            valid records
            {hasFilters ? ' (filtered)' : ''}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
            <label htmlFor="rows-per-page">Rows per page:</label>
            <select
              id="rows-per-page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-[#F8FAFC] dark:bg-[#09140F] text-[#0F172A] dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#059669]/40"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F8FAFC] dark:bg-[#09140F] border-b border-[#E2E8F0] dark:border-emerald-950/70 text-xs text-[#64748B] dark:text-slate-400">
              <tr>
                <th className="py-3 px-5 font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSort('rowIndex')}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F172A] dark:hover:text-white"
                  >
                    Original Row #{renderSortIcon('rowIndex')}
                  </button>
                </th>
                <th className="py-3 px-5 font-semibold text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('Time_s')}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F172A] dark:hover:text-white ml-auto"
                  >
                    Time_s (seconds){renderSortIcon('Time_s')}
                  </button>
                </th>
                <th className="py-3 px-5 font-semibold text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('VGT_Position_percent')}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F172A] dark:hover:text-white ml-auto"
                  >
                    VGT_Position_percent (%){renderSortIcon('VGT_Position_percent')}
                  </button>
                </th>
                <th className="py-3 px-5 font-semibold text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('MAP_kPa')}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F172A] dark:hover:text-white ml-auto"
                  >
                    MAP_kPa (kPa){renderSortIcon('MAP_kPa')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-950/60 font-mono tabular-nums text-xs">
              {pageRecords.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center font-sans text-sm text-[#64748B] dark:text-slate-400">
                    No records match your current search or numeric filter ranges.
                  </td>
                </tr>
              ) : (
                pageRecords.map((rec) => (
                  <tr
                    key={rec.rowIndex}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/30 transition-colors"
                  >
                    <td className="py-2.5 px-5 text-[#64748B] dark:text-slate-400">
                      #{rec.rowIndex}
                    </td>
                    <td className="py-2.5 px-5 text-right text-[#0F172A] dark:text-slate-200">
                      {formatCompactNumber(rec.Time_s, 3)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-[#0F172A] dark:text-slate-200">
                      {formatCompactNumber(rec.VGT_Position_percent, 2)}
                    </td>
                    <td className="py-2.5 px-5 text-right font-semibold text-[#064E3B] dark:text-[#10B981]">
                      {formatNumber(rec.MAP_kPa, 2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-emerald-950/70 bg-[#F8FAFC] dark:bg-[#09140F] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0D1A14] text-[#0F172A] dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 bg-white dark:bg-[#0D1A14] text-[#0F172A] dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-emerald-950/50 transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
