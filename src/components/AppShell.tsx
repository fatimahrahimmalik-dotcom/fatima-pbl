import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  Gauge,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  Sigma,
  Sun,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { AppNotification, DatasetState, NavSectionId } from '../types/analytics';
import { BrandLogo } from './BrandLogo';

interface NavItem {
  id: NavSectionId;
  label: string;
  shortTitle: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview Dashboard', shortTitle: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', shortTitle: 'Upload Dataset', icon: UploadCloud },
  { id: 'explorer', label: 'Dataset Explorer', shortTitle: 'Dataset Explorer', icon: Database },
  { id: 'statistics', label: 'Statistical Analysis', shortTitle: 'Statistical Analysis', icon: Sigma },
  { id: 'visualizations', label: 'Data Visualizations', shortTitle: 'Data Visualizations', icon: BarChart3 },
  { id: 'engineering', label: 'VGT Engineering Analysis', shortTitle: 'VGT Engineering Analysis', icon: Gauge },
  { id: 'report', label: 'Report Generator', shortTitle: 'Report Generator', icon: FileText },
  { id: 'about', label: 'About Project', shortTitle: 'About Project', icon: Info },
];

interface AppShellProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  dataset: DatasetState | null;
  activeRecordCount: number;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  dataset,
  activeRecordCount,
  notifications,
  onMarkAllRead,
  onClearNotifications,
  isDark,
  onToggleTheme,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNavClick = (id: NavSectionId) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#07110D] text-[#0F172A] dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col bg-white dark:bg-[#0B1712] border-r border-[#E2E8F0] dark:border-emerald-950/80 transition-[width,transform] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[264px]'
        } w-[264px] ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-emerald-950/80 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded-lg"
          >
            <BrandLogo collapsed={sidebarCollapsed} />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#064E3B] text-white dark:bg-[#059669] dark:text-white shadow-xs'
                    : 'text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-emerald-950/50 hover:text-[#0F172A] dark:hover:text-white'
                } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#D1FAE5] dark:text-white' : 'text-[#64748B] dark:text-slate-400'
                  }`}
                />
                <span className={sidebarCollapsed ? 'lg:hidden truncate' : 'truncate'}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Collapse Toggle & Dataset Quick Info */}
        <div className="p-3 border-t border-[#E2E8F0] dark:border-emerald-950/80 shrink-0 space-y-2">
          {!sidebarCollapsed && (
            <div className="px-3 py-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#07110D] border border-[#E2E8F0] dark:border-emerald-950/70">
              <div className="flex items-center gap-2 text-xs font-medium text-[#064E3B] dark:text-[#10B981]">
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {dataset ? 'Dataset Loaded' : 'Awaiting Dataset'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 truncate">
                {dataset
                  ? `${dataset.fileName} (${activeRecordCount.toLocaleString()} rows)`
                  : 'Upload CSV or Excel to begin'}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-emerald-950/50 transition-colors"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0B1712]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-emerald-950/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left Zone: Mobile Menu + Current Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 dark:hover:bg-emerald-950/60 dark:hover:text-white lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="lg:hidden">
              <BrandLogo collapsed size="sm" />
            </div>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-white tracking-tight truncate">
                {activeNav.shortTitle}
              </h1>
            </div>
          </div>

          {/* Right Zone: Dataset Status + Theme + Notifications + Profile */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Clean Unboxed Dataset Status */}
            <button
              type="button"
              onClick={() => onSelectSection('upload')}
              className="hidden md:flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 hover:text-[#059669] dark:hover:text-[#10B981] transition-colors whitespace-nowrap"
              title="Manage uploaded dataset"
            >
              <Database className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981] shrink-0" />
              {dataset ? (
                <span>
                  <span className="font-medium text-[#0F172A] dark:text-slate-200 max-w-[180px] inline-block truncate align-bottom">
                    {dataset.fileName}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeRecordCount.toLocaleString()} records</span>
                </span>
              ) : (
                <span>No dataset loaded</span>
              )}
            </button>

            <div className="hidden md:block h-5 w-px bg-[#E2E8F0] dark:bg-emerald-950" aria-hidden="true" />

            {/* Theme Appearance Control */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-lg text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Area */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors"
                aria-label="Open notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#059669]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-900/70 shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-emerald-950/70 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      Activity Notifications
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-[#059669] dark:text-[#10B981] hover:underline font-medium"
                        >
                          Mark read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearNotifications}
                          className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-emerald-950/70">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#64748B] dark:text-slate-400">
                        No notifications yet. Upload a dataset or export a report to see activity logs here.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 text-xs ${
                            n.read
                              ? 'bg-transparent'
                              : 'bg-[#D1FAE5]/25 dark:bg-emerald-950/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0F172A] dark:text-white">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#64748B] dark:text-slate-500 font-mono">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="mt-1 text-[#64748B] dark:text-slate-400 leading-relaxed">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Control */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors"
                aria-label="Workspace profile"
              >
                <div className="w-7 h-7 rounded-lg bg-[#064E3B] dark:bg-[#059669] text-white flex items-center justify-center text-xs font-semibold">
                  <User className="w-3.5 h-3.5" />
                </div>
                <span className="hidden sm:inline text-xs font-medium text-[#0F172A] dark:text-slate-200 whitespace-nowrap">
                  Engineering Analyst
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-900/70 shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3.5 border-b border-[#E2E8F0] dark:border-emerald-950/70">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      Engineering Analyst
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      Quantitative Reasoning-I (GE-120)
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-500">
                      Department of Computer Science
                    </p>
                  </div>
                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSelectSection('upload');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      Manage Dataset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSelectSection('report');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      Generate PDF Report
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSelectSection('about');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      About Project
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
