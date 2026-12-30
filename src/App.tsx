/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { DayMateProvider, useDayMate } from './context/DayMateContext';
import type { AppRoute } from './types/daymate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthFlow } from './components/auth/AuthFlow';
import { OnboardingFlow } from './components/auth/OnboardingFlow';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/views/DashboardView';
import { RoutineView } from './components/views/RoutineView';
import { CalendarView } from './components/views/CalendarView';
import { GoalsHabitsView } from './components/views/GoalsHabitsView';
import { TasksView } from './components/views/TasksView';
import { RemindersView } from './components/views/RemindersView';
import { WellnessView } from './components/views/WellnessView';
import { WomensWellnessView } from './components/views/WomensWellnessView';
import { AchievementsGalleryView } from './components/views/AchievementsGalleryView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { FocusTimerView } from './components/views/FocusTimerView';
import { AIAssistantView } from './components/views/AIAssistantView';
import { ProfileView } from './components/views/ProfileView';
import { SettingsView } from './components/views/SettingsView';
import { DayMateLogo } from './components/DayMateLogo';

const VALID_ROUTES: AppRoute[] = [
  'dashboard',
  'routine',
  'calendar',
  'goals',
  'tasks',
  'reminders',
  'wellness',
  'womens-wellness',
  'achievements',
  'analytics',
  'focus',
  'assistant',
  'profile',
  'settings',
];

const DayMateRouter: React.FC = () => {
  const { authReady, user, profile, profileLoading, isDemoMode, exitDemoMode } = useDayMate();
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const param = new URLSearchParams(window.location.search).get('route') as AppRoute | null;
    return param && VALID_ROUTES.includes(param) ? param : 'dashboard';
  });
  const [routeHistory, setRouteHistory] = useState<AppRoute[]>([]);
  const [triggerRoutineCreate, setTriggerRoutineCreate] = useState(false);
  const [triggerTaskCreate, setTriggerTaskCreate] = useState(false);
  const [triggerGoalCreate, setTriggerGoalCreate] = useState(false);
  const [triggerReminderCreate, setTriggerReminderCreate] = useState(false);

  const navigateTo = (nextRoute: AppRoute) => {
    if (nextRoute === route) return;
    setRouteHistory((prev) => [...prev.slice(-19), route]);
    setRoute(nextRoute);
  };

  const handleBack = () => {
    if (routeHistory.length > 0) {
      const previous = routeHistory[routeHistory.length - 1];
      setRouteHistory((prev) => prev.slice(0, -1));
      setRoute(previous);
      return;
    }
    if (route !== 'dashboard') {
      setRoute('dashboard');
      return;
    }
    if (isDemoMode && !user) {
      exitDemoMode();
    }
  };

  if (!authReady || (user && user.emailVerified && profileLoading && !profile)) {
    return (
      <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col items-center justify-center gap-4">
        <div className="dm-float">
          <DayMateLogo size={46} />
        </div>
        <p className="font-hand text-2xl text-[var(--dm-text-muted)]">
          Opening your lavender journal...
        </p>
      </div>
    );
  }

  if (!isDemoMode && (!user || !user.emailVerified)) {
    return <AuthFlow />;
  }

  if (profile && !profile.onboardingCompleted) {
    return <OnboardingFlow />;
  }

  const canGoBack = routeHistory.length > 0 || route !== 'dashboard' || (isDemoMode && !user);

  return (
    <AppShell
      currentRoute={route}
      onNavigate={navigateTo}
      canGoBack={canGoBack}
      onBack={handleBack}
      onQuickAddTask={() => {
        navigateTo('tasks');
        setTriggerTaskCreate(true);
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {route === 'dashboard' && (
            <DashboardView
              onNavigate={navigateTo}
              onOpenNewRoutine={() => {
                navigateTo('routine');
                setTriggerRoutineCreate(true);
              }}
              onOpenNewTask={() => {
                navigateTo('tasks');
                setTriggerTaskCreate(true);
              }}
              onOpenNewGoal={() => {
                navigateTo('goals');
                setTriggerGoalCreate(true);
              }}
              onOpenNewReminder={() => {
                navigateTo('reminders');
                setTriggerReminderCreate(true);
              }}
            />
          )}
          {route === 'routine' && (
            <RoutineView
              externalCreateOpen={triggerRoutineCreate}
              onExternalCreateHandled={() => setTriggerRoutineCreate(false)}
            />
          )}
          {route === 'calendar' && <CalendarView />}
          {route === 'goals' && (
            <GoalsHabitsView
              externalCreateGoalOpen={triggerGoalCreate}
              onExternalCreateHandled={() => setTriggerGoalCreate(false)}
            />
          )}
          {route === 'tasks' && (
            <TasksView
              externalCreateOpen={triggerTaskCreate}
              onExternalCreateHandled={() => setTriggerTaskCreate(false)}
            />
          )}
          {route === 'reminders' && (
            <RemindersView
              externalCreateOpen={triggerReminderCreate}
              onExternalCreateHandled={() => setTriggerReminderCreate(false)}
            />
          )}
          {route === 'wellness' && <WellnessView />}
          {route === 'womens-wellness' && <WomensWellnessView />}
          {route === 'achievements' && <AchievementsGalleryView />}
          {route === 'analytics' && <AnalyticsView />}
          {route === 'focus' && <FocusTimerView />}
          {route === 'assistant' && <AIAssistantView />}
          {route === 'profile' && <ProfileView />}
          {route === 'settings' && <SettingsView />}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <DayMateProvider>
          <DayMateRouter />
        </DayMateProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
