import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Code2,
  Wallet,
  HeartPulse,
  MoonStar,
  CalendarCheck,
  Target,
  BookHeart,
  Sparkles,
  Search,
  BarChart3,
  Bell,
  FlaskConical,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  RefreshCw,
  WifiOff,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useLifeOS } from '../../context/LifeOSContext';
import { Button, PWAInstallButton } from '../ui/DesignSystem';
import type { ModuleId } from '../../shared/types';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'core' | 'life' | 'system';
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    data,
    dict,
    language,
    theme,
    isOnline,
    syncState,
    pendingCount,
    activeModule,
    setActiveModule,
    updateProfile,
    syncNow,
    logOut,
  } = useLifeOS();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [swUpdateReady, setSwUpdateReady] = useState(false);

  useEffect(() => {
    // Register PWA service worker update listener
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        registerSW({
          onNeedRefresh() {
            setSwUpdateReady(true);
          },
        });
      })
      .catch(() => {
        // Safe fallback if virtual module unavailable
      });
  }, []);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: dict.nav.dashboard, icon: LayoutDashboard, group: 'core' },
    { id: 'ai', label: dict.nav.ai, icon: Sparkles, group: 'core' },
    { id: 'education', label: dict.nav.education, icon: GraduationCap, group: 'life' },
    { id: 'skills', label: dict.nav.skills, icon: Code2, group: 'life' },
    { id: 'finance', label: dict.nav.finance, icon: Wallet, group: 'life' },
    { id: 'health', label: dict.nav.health, icon: HeartPulse, group: 'life' },
    { id: 'worship', label: dict.nav.worship, icon: MoonStar, group: 'life' },
    { id: 'routine', label: dict.nav.routine, icon: CalendarCheck, group: 'life' },
    { id: 'goals', label: dict.nav.goals, icon: Target, group: 'life' },
    { id: 'memories', label: dict.nav.memories, icon: BookHeart, group: 'life' },
    { id: 'search', label: dict.nav.search, icon: Search, group: 'system' },
    { id: 'reports', label: dict.nav.reports, icon: BarChart3, group: 'system' },
    { id: 'notifications', label: dict.nav.notifications, icon: Bell, group: 'system' },
    { id: 'testing', label: dict.nav.testing, icon: FlaskConical, group: 'system' },
    { id: 'settings', label: dict.nav.settings, icon: Settings, group: 'system' },
  ];

  const unreadNotifs = data.notifications.filter((n) => !n.read && !n.dismissed).length;
  const pendingApprovals = data.aiApprovals.filter((a) => a.status === 'pending').length;

  const activeItem = navItems.find((n) => n.id === activeModule) || navItems[0];

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    void updateProfile({ theme: next });
  };

  const toggleLanguage = () => {
    void updateProfile({ language: language === 'en' ? 'so' : 'en' });
  };

  const navigate = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  const renderSyncPill = () => {
    if (!isOnline || syncState === 'offline') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>{dict.sync.offline}</span>
          {pendingCount > 0 && <span className="font-mono">({pendingCount})</span>}
        </button>
      );
    }
    if (syncState === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          {dict.sync.syncing}
        </span>
      );
    }
    if (syncState === 'error' || syncState === 'pending') {
      return (
        <button
          type="button"
          onClick={() => void syncNow()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {syncState === 'error' ? <AlertCircle className="w-3.5 h-3.5 text-red-500" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>{dict.sync.syncNow}</span>
          {pendingCount > 0 && <span className="font-mono">({pendingCount})</span>}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => void syncNow()}
        title={dict.sync.onlineSynced}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{dict.sync.onlineSynced}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B16] text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200/80 dark:border-slate-800/90 bg-[#0B132B] text-slate-100 shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="MY LIFE OS" className="w-8 h-8 rounded-lg shrink-0" />
            {!collapsed && (
              <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap truncate">
                MY LIFE OS
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(['core', 'life', 'system'] as const).map((group) => (
            <div key={group} className="space-y-1">
              {navItems
                .filter((i) => i.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  const badge =
                    item.id === 'notifications' && unreadNotifs > 0
                      ? unreadNotifs
                      : item.id === 'ai' && pendingApprovals > 0
                      ? pendingApprovals
                      : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? item.id === 'ai'
                            ? 'bg-violet-600/20 text-violet-200 border border-violet-500/30'
                            : 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${item.id === 'ai' && !active ? 'text-violet-400' : ''}`} />
                      {!collapsed && <span className="flex-1 text-left truncate whitespace-nowrap">{item.label}</span>}
                      {!collapsed && badge > 0 && (
                        <span className="font-mono text-[11px] text-blue-300">{badge}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-2">
          {!collapsed && (
            <div className="px-2 py-1.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600/25 border border-blue-500/30 flex items-center justify-center text-xs font-bold text-blue-200 shrink-0">
                {(data.profile?.displayName || user?.email || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{data.profile?.displayName || 'Owner'}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{dict.auth.signOut}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (compact <= 56px on mobile to honor <= 15% sticky cap) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {swUpdateReady && (
              <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
                {dict.common.refreshApp}
              </Button>
            )}
            <div className="hidden sm:block">
              <PWAInstallButton installLabel={dict.common.installApp} iosLabel={dict.common.installIos} />
            </div>
            {renderSyncPill()}
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'SO' : 'EN'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label={dict.nav.notifications}
              className="relative min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-blue-600 text-[10px] font-mono text-white flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Offline Banner (non-sticky so it doesn't consume viewport) */}
        {!isOnline && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900/70 px-4 sm:px-6 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
            <span>{dict.sync.offlineBanner}</span>
            <span className="font-mono shrink-0">{pendingCount} {dict.sync.pendingItems}</span>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (compact h-14 + safe area) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 pb-safe bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {[
          { id: 'dashboard' as ModuleId, icon: LayoutDashboard, label: dict.nav.dashboard },
          { id: 'routine' as ModuleId, icon: CalendarCheck, label: dict.nav.routine.split(' ')[0] },
          { id: 'finance' as ModuleId, icon: Wallet, label: dict.nav.finance },
          { id: 'ai' as ModuleId, icon: Sparkles, label: 'AI' },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active
                  ? tab.id === 'ai'
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[68px]">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span>{dict.nav.more}</span>
        </button>
      </nav>

      {/* Mobile Full Modules Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[82%] max-w-xs h-full bg-[#0B132B] text-slate-100 flex flex-col border-r border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <img src="/icon.svg" alt="MY LIFE OS" className="w-7 h-7 rounded-lg" />
                <span className="font-display text-sm font-bold text-white">MY LIFE OS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-800 space-y-3">
              <PWAInstallButton installLabel={dict.common.installApp} iosLabel={dict.common.installIos} />
              <button
                type="button"
                onClick={() => void logOut()}
                className="w-full min-h-[44px] flex items-center gap-2 rounded-xl px-3 text-sm text-slate-300 hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4" />
                <span>{dict.auth.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
