/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LifeOSProvider, useLifeOS } from './context/LifeOSContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/ui/DesignSystem';
import { DashboardView } from './modules/DashboardView';
import { EducationModule } from './modules/EducationModule';
import { SkillsModule } from './modules/SkillsModule';
import { FinanceModule } from './modules/FinanceModule';
import { HealthModule } from './modules/HealthModule';
import { WorshipModule } from './modules/WorshipModule';
import { RoutineModule } from './modules/RoutineModule';
import { GoalsModule } from './modules/GoalsModule';
import { MemoriesModule } from './modules/MemoriesModule';
import { AIAssistantModule } from './modules/AIAssistantModule';
import { GlobalSearchModule } from './modules/GlobalSearchModule';
import { ReportsModule } from './modules/ReportsModule';
import { NotificationsModule } from './modules/NotificationsModule';
import { TestingLabModule } from './modules/TestingLabModule';
import { SettingsModule } from './modules/SettingsModule';

const LifeOSRouter: React.FC = () => {
  const { authReady, user, dataLoading, activeModule, toasts, dismissToast, dict } = useLifeOS();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070B16] text-slate-200">
        <div className="flex flex-col items-center gap-3">
          <img src="/icon.svg" alt="MY LIFE OS" className="w-12 h-12 rounded-2xl" />
          <p className="text-sm font-medium text-slate-400">{dict.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardView />;
      case 'education':
        return <EducationModule />;
      case 'skills':
        return <SkillsModule />;
      case 'finance':
        return <FinanceModule />;
      case 'health':
        return <HealthModule />;
      case 'worship':
        return <WorshipModule />;
      case 'routine':
        return <RoutineModule />;
      case 'goals':
        return <GoalsModule />;
      case 'memories':
        return <MemoriesModule />;
      case 'ai':
        return <AIAssistantModule />;
      case 'search':
        return <GlobalSearchModule />;
      case 'reports':
        return <ReportsModule />;
      case 'notifications':
        return <NotificationsModule />;
      case 'testing':
        return <TestingLabModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>
        {dataLoading ? (
          <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
            {dict.common.loading}
          </div>
        ) : (
          renderModule()
        )}
      </AppShell>
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LifeOSProvider>
        <LifeOSRouter />
      </LifeOSProvider>
    </ErrorBoundary>
  );
}
