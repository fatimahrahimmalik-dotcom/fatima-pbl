import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer } from './components/ToastContainer';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { DatasetExplorerPage } from './pages/DatasetExplorerPage';
import { EngineeringAnalysisPage } from './pages/EngineeringAnalysisPage';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { ReportGeneratorPage } from './pages/ReportGeneratorPage';
import { StatisticalAnalysisPage } from './pages/StatisticalAnalysisPage';
import { UploadDatasetPage } from './pages/UploadDatasetPage';
import { VisualizationsPage } from './pages/VisualizationsPage';
import {
  AppNotification,
  ConfirmDialogState,
  DatasetState,
  NavSectionId,
  VarianceMode,
} from './types/analytics';
import { getActiveRecords, getCleaningSummary } from './utils/fileParser';
import { loadSampleEngineDataset } from './utils/sampleDataset';
import { analyzeDataset } from './utils/statistics';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [dataset, setDataset] = useState<DatasetState | null>(null);
  const [varianceMode, setVarianceMode] = useState<VarianceMode>('sample');
  const [histogramBins, setHistogramBins] = useState<number | null>(null);
  const [vgtGroupMode, setVgtGroupMode] = useState<'auto' | 'discrete' | 'binned'>('auto');
  const [vgtGroupBins, setVgtGroupBins] = useState<number>(5);

  // Light mode default (Premium Emerald & White), with full Dark Mode preference persistence
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('vgt_analytics_theme') === 'dark';
  });

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'primary',
    onConfirm: () => {},
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('vgt_analytics_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('vgt_analytics_theme', 'light');
    }
  }, [isDark]);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entry: AppNotification = {
        id,
        type,
        title,
        message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 25));
      setToasts((prev) => [entry, ...prev].slice(0, 4));

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeRecords = useMemo(() => getActiveRecords(dataset), [dataset]);
  const cleaning = useMemo(() => getCleaningSummary(dataset), [dataset]);

  const analysis = useMemo(
    () =>
      analyzeDataset(activeRecords, {
        histogramBins: histogramBins ?? undefined,
        vgtGroupMode,
        vgtGroupBins,
      }),
    [activeRecords, histogramBins, vgtGroupMode, vgtGroupBins]
  );

  const handleDatasetLoaded = useCallback((nextDataset: DatasetState) => {
    setDataset(nextDataset);
    setHistogramBins(null); // reset to Sturges' rule recommendation for new dataset
    setVgtGroupMode('auto');
  }, []);

  const handleLoadSampleDataset = useCallback(async () => {
    const result = await loadSampleEngineDataset();
    if (!result.ok) {
      notify('error', result.errorTitle, result.errorMessage);
      return;
    }
    handleDatasetLoaded(result.dataset);
    const validCount = result.dataset.deduplicatedRecords.length;
    const excludedCount =
      result.dataset.invalidRecords.length + result.dataset.duplicateRecords.length;
    notify(
      'success',
      'Sample Diesel Dataset Loaded',
      `${result.dataset.fileName}: ${validCount.toLocaleString()} valid rows ready (${excludedCount} excluded during cleaning).`
    );
  }, [handleDatasetLoaded, notify]);

  const handleToggleExcludeDuplicates = useCallback(
    (exclude: boolean) => {
      setDataset((prev) => {
        if (!prev) return prev;
        return { ...prev, excludeDuplicates: exclude };
      });
      notify(
        'info',
        'Duplicate Policy Updated',
        exclude
          ? 'Exact duplicate records are now excluded from statistical calculations.'
          : 'Exact duplicate records are now included in statistical calculations.'
      );
    },
    [notify]
  );

  const handleRequestRemoveDataset = useCallback(() => {
    if (!dataset) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Remove Active Dataset?',
      message: `This will clear "${dataset.fileName}" and reset all calculated KPIs, charts, and report previews back to empty states. Your local file on disk is unaffected.`,
      confirmLabel: 'Remove Dataset',
      variant: 'danger',
      onConfirm: () => {
        const oldName = dataset.fileName;
        setDataset(null);
        setHistogramBins(null);
        setVgtGroupMode('auto');
        notify('info', 'Dataset Removed', `Cleared "${oldName}" from the active workspace.`);
      },
    });
  }, [dataset, notify]);

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const handleClearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        dataset={dataset}
        activeRecordCount={activeRecords.length}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        onClearNotifications={handleClearNotifications}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      >
        {activeSection === 'overview' && (
          <OverviewDashboard
            dataset={dataset}
            cleaning={cleaning}
            analysis={analysis}
            varianceMode={varianceMode}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
          />
        )}

        {activeSection === 'upload' && (
          <UploadDatasetPage
            dataset={dataset}
            activeRecords={activeRecords}
            cleaning={cleaning}
            onDatasetLoaded={handleDatasetLoaded}
            onLoadSampleDataset={handleLoadSampleDataset}
            onToggleExcludeDuplicates={handleToggleExcludeDuplicates}
            onRequestRemoveDataset={handleRequestRemoveDataset}
            onNotify={notify}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'explorer' && (
          <DatasetExplorerPage
            dataset={dataset}
            records={activeRecords}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
            onNotify={notify}
          />
        )}

        {activeSection === 'statistics' && (
          <StatisticalAnalysisPage
            dataset={dataset}
            analysis={analysis}
            varianceMode={varianceMode}
            onChangeVarianceMode={setVarianceMode}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
            onNotify={notify}
          />
        )}

        {activeSection === 'visualizations' && (
          <VisualizationsPage
            dataset={dataset}
            records={activeRecords}
            histogramBins={histogramBins}
            onChangeHistogramBins={setHistogramBins}
            vgtGroupMode={vgtGroupMode}
            onChangeVgtGroupMode={setVgtGroupMode}
            vgtGroupBins={vgtGroupBins}
            onChangeVgtGroupBins={setVgtGroupBins}
            isDark={isDark}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
          />
        )}

        {activeSection === 'engineering' && (
          <EngineeringAnalysisPage
            dataset={dataset}
            records={activeRecords}
            analysis={analysis}
            isDark={isDark}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
          />
        )}

        {activeSection === 'report' && (
          <ReportGeneratorPage
            dataset={dataset}
            records={activeRecords}
            cleaning={cleaning}
            analysis={analysis}
            varianceMode={varianceMode}
            onChangeVarianceMode={setVarianceMode}
            onNavigate={setActiveSection}
            onLoadSampleDataset={handleLoadSampleDataset}
            onNotify={notify}
          />
        )}

        {activeSection === 'about' && <AboutProjectPage />}
      </AppShell>

      <ConfirmModal
        dialog={confirmDialog}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
