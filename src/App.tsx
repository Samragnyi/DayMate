/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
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
  const { authReady, user, profile, profileLoading, isDemoMode } = useDayMate();
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const param = new URLSearchParams(window.location.search).get('route') as AppRoute | null;
    return param && VALID_ROUTES.includes(param) ? param : 'dashboard';
  });
  const [triggerRoutineCreate, setTriggerRoutineCreate] = useState(false);
  const [triggerTaskCreate, setTriggerTaskCreate] = useState(false);
  const [triggerGoalCreate, setTriggerGoalCreate] = useState(false);
  const [triggerReminderCreate, setTriggerReminderCreate] = useState(false);

  if (!authReady || (user && user.emailVerified && profileLoading && !profile)) {
    return (
      <div className="min-h-screen bg-[var(--dm-bg)] flex flex-col items-center justify-center gap-4">
        <DayMateLogo size={42} />
        <p className="text-xs text-[var(--dm-text-muted)]">Preparing your personal workspace...</p>
      </div>
    );
  }

  if (!isDemoMode && (!user || !user.emailVerified)) {
    return <AuthFlow />;
  }

  if (profile && !profile.onboardingCompleted) {
    return <OnboardingFlow />;
  }

  return (
    <AppShell
      currentRoute={route}
      onNavigate={setRoute}
      onQuickAddTask={() => {
        setRoute('tasks');
        setTriggerTaskCreate(true);
      }}
    >
      {route === 'dashboard' && (
        <DashboardView
          onNavigate={setRoute}
          onOpenNewRoutine={() => {
            setRoute('routine');
            setTriggerRoutineCreate(true);
          }}
          onOpenNewTask={() => {
            setRoute('tasks');
            setTriggerTaskCreate(true);
          }}
          onOpenNewGoal={() => {
            setRoute('goals');
            setTriggerGoalCreate(true);
          }}
          onOpenNewReminder={() => {
            setRoute('reminders');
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
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <DayMateProvider>
        <DayMateRouter />
      </DayMateProvider>
    </ErrorBoundary>
  );
}
