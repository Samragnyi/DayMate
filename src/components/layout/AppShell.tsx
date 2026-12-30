import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  Camera,
  Check,
  CheckCheck,
  CheckSquare,
  Clock,
  Flower2,
  HeartHandshake,
  Home,
  Menu,
  MessageSquare,
  Plus,
  RotateCcw,
  Settings,
  Target,
  Timer,
  User as UserIcon,
  UserPlus,
  WifiOff,
  X,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { getZonedClock, isWithinQuietHours, resolveUserTimeZone } from '../../lib/reminderEngine';
import type { AppRoute, SmartReminder } from '../../types/daymate';
import { cn, formatTime12, getTodayKey } from '../../lib/utils';
import { DayMateLogo } from '../DayMateLogo';
import { PWAInstallButton } from '../PWAInstallButton';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { PastelButterfly, SatinBow } from '../stationery/StationeryDecor';
import { Button, Input, Modal } from '../ui/Primitives';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Daily Journal',
    items: [
      { id: 'dashboard', label: 'Home Overview', icon: <Home className="w-4 h-4" /> },
      { id: 'routine', label: 'My Routine', icon: <Clock className="w-4 h-4" /> },
      { id: 'calendar', label: 'Planner Calendar', icon: <CalendarIcon className="w-4 h-4" /> },
      { id: 'tasks', label: 'To-Do Notes', icon: <CheckSquare className="w-4 h-4" /> },
      { id: 'reminders', label: 'Reminders', icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    title: 'Blooms & Wellness',
    items: [
      { id: 'goals', label: 'Goals & Habits', icon: <Target className="w-4 h-4" /> },
      { id: 'wellness', label: 'Wellness & Sleep', icon: <Activity className="w-4 h-4" /> },
      { id: 'womens-wellness', label: "Women's Wellness", icon: <HeartHandshake className="w-4 h-4" /> },
      { id: 'achievements', label: 'Scrapbook Proofs', icon: <Camera className="w-4 h-4" /> },
      { id: 'analytics', label: 'Insights & Trends', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'focus', label: 'Focus Sanctuary', icon: <Timer className="w-4 h-4" /> },
    ],
  },
  {
    title: 'Themes & Companion',
    items: [
      { id: 'assistant', label: 'Journal Companion', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
      { id: 'settings', label: 'Themes & Settings', icon: <Settings className="w-4 h-4" /> },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function getCompleteLabel(sourceType?: SmartReminder['sourceType']): string {
  if (sourceType === 'task') return 'Complete Task';
  if (sourceType === 'activity') return 'Complete Activity';
  return 'Done';
}

function getSourceBadge(sourceType?: SmartReminder['sourceType']): string {
  switch (sourceType) {
    case 'activity':
      return 'Activity';
    case 'task':
      return 'Task';
    case 'water':
      return 'Hydration';
    case 'sleep':
      return 'Sleep';
    case 'medicine':
      return 'Medicine';
    case 'cycle':
      return 'Wellness';
    default:
      return 'Reminder';
  }
}

function getActionBadgeLabel(actionTaken?: string): { label: string; tone: string } | null {
  if (!actionTaken) return null;
  switch (actionTaken) {
    case 'completed':
      return { label: 'Completed', tone: 'text-emerald-600 dark:text-emerald-400' };
    case 'snoozed':
      return { label: 'Snoozed', tone: 'text-amber-600 dark:text-amber-400' };
    case 'rescheduled':
      return { label: 'Rescheduled', tone: 'text-[var(--dm-accent)]' };
    case 'dismissed':
      return { label: 'Dismissed', tone: 'text-[var(--dm-text-soft)]' };
    case 'missed':
      return { label: 'Missed', tone: 'text-amber-600 dark:text-amber-400' };
    case 'push_failed':
      return { label: 'Push Failed', tone: 'text-red-600 dark:text-red-400' };
    case 'quiet_deferred':
      return { label: 'Quiet Hours', tone: 'text-[var(--dm-text-muted)]' };
    case 'push_sent':
      return { label: 'Push Sent', tone: 'text-emerald-600 dark:text-emerald-400' };
    case 'in_app_fallback':
      return { label: 'In-App', tone: 'text-[var(--dm-accent)]' };
    default:
      return { label: actionTaken.replace(/_/g, ' '), tone: 'text-[var(--dm-accent)]' };
  }
}

interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  canGoBack?: boolean;
  onBack?: () => void;
  onQuickAddTask: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  onNavigate,
  canGoBack = false,
  onBack,
  onQuickAddTask,
  children,
}) => {
  const {
    user,
    profile,
    theme,
    setTheme,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    activeDueReminder,
    missedReminders,
    snoozeReminder,
    completeReminder,
    rescheduleReminder,
    dismissReminder,
    isDemoMode,
    exitDemoMode,
    resetDemoData,
  } = useDayMate();
  const isOnline = useOnlineStatus();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<SmartReminder | null>(null);
  const [rescheduleTime, setRescheduleTime] = useState('09:00');
  const [rescheduleDate, setRescheduleDate] = useState('');

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const fallbackAlerts = [
    ...(activeDueReminder ? [activeDueReminder] : []),
    ...missedReminders.filter((m) => m.id !== activeDueReminder?.id),
  ];
  const badgeCount = unreadCount + missedReminders.length;
  const currentTitle = ALL_NAV_ITEMS.find((i) => i.id === currentRoute)?.label || 'DayMate';

  const zonedClock = getZonedClock(new Date(), profile?.timezone);
  const inQuietHoursNow = isWithinQuietHours(
    zonedClock.minutes,
    profile?.quietHoursStart || '22:30',
    profile?.quietHoursEnd || '06:30'
  );

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileMoreOpen(false);
    setNotifOpen(false);
  };

  const openReschedule = (rem: SmartReminder) => {
    setRescheduleTarget(rem);
    setRescheduleTime(rem.time || '09:00');
    setRescheduleDate(rem.repeat === 'once' ? rem.date || getTodayKey() : rem.date || '');
    setNotifOpen(false);
  };

  return (
    <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark text-[var(--dm-text)] flex">
      {/* Desktop Lavender Stationery Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-68 shrink-0 border-r border-[var(--dm-border)] bg-[var(--dm-cream)]/92 dark:bg-[var(--dm-surface)]/95 backdrop-blur-md sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-[var(--dm-border)] flex items-center justify-between gap-2">
          <button type="button" onClick={() => handleNav('dashboard')} className="cursor-pointer">
            <DayMateLogo />
          </button>
          <SatinBow className="w-7 h-5 opacity-85" tone="blush" />
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3.5 font-hand text-base font-bold text-[var(--dm-accent)] tracking-wide">
                {group.title}
              </p>
              {group.items.map((item) => {
                const active = currentRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all cursor-pointer text-left',
                      active
                        ? 'bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] shadow-xs border border-[var(--dm-border-strong)]/60'
                        : 'text-[var(--dm-text-muted)] hover:bg-[var(--dm-bg-subtle)] hover:text-[var(--dm-text)]'
                    )}
                  >
                    <span className="flex items-center gap-3 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'reminders' && badgeCount > 0 ? (
                      <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)] font-semibold">
                        {badgeCount}
                      </span>
                    ) : active ? (
                      <Flower2 className="w-3.5 h-3.5 text-[var(--dm-blush)] shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[var(--dm-border)] space-y-3 bg-[var(--dm-bg-subtle)]/40">
          <PWAInstallButton />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-hand text-base font-bold text-[var(--dm-text)] truncate leading-none">
                {profile?.preferredName || profile?.name || 'Dear Friend'}
              </p>
              <p className="text-[11px] text-[var(--dm-text-soft)] truncate mt-0.5">
                {theme === 'dark' ? 'Lavender Night' : 'Pastel Daylight'}
              </p>
            </div>
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Workspace Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 items-center justify-between gap-4 px-8 py-3 border-b border-[var(--dm-border)] bg-[var(--dm-surface)]/88 backdrop-blur-md">
          <div className="min-w-0 flex items-center gap-3">
            {(canGoBack || currentRoute !== 'dashboard') && onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)] text-xs font-medium text-[var(--dm-text)] hover:bg-[var(--dm-accent-soft)] transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
            <h2 className="font-display text-base font-semibold text-[var(--dm-text)] truncate">{currentTitle}</h2>
            <span className="text-xs text-[var(--dm-text-soft)]">·</span>
            <span className="font-hand text-lg text-[var(--dm-text-muted)] truncate">
              {isDemoMode && !user ? 'Interactive Diary Preview' : profile?.primaryPurpose || 'Personal Lavender Journal'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PastelButterfly className="w-7 h-6 hidden xl:block opacity-85" />
            <Button size="sm" variant="secondary" onClick={onQuickAddTask}>
              <Plus className="w-4 h-4" />
              Quick Task
            </Button>

            <div ref={notifRef} className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Toggle notification center"
              >
                <Bell className="w-4 h-4" />
                <span className="tabular-nums">{badgeCount}</span>
              </Button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-96 max-w-[92vw] dm-card rounded-3xl p-4 z-40 shadow-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm">In-App Reminder Center</span>
                    <div className="flex items-center gap-2.5">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 text-xs text-[var(--dm-text-muted)] hover:text-[var(--dm-text)] cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleNav('reminders')}
                        className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer"
                      >
                        Open All
                      </button>
                    </div>
                  </div>

                  {fallbackAlerts.length > 0 && (
                    <div className="space-y-2 pb-2 border-b border-[var(--dm-border)]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Due &amp; Missed Alerts ({fallbackAlerts.length})
                      </p>
                      <div className="space-y-2 max-h-52 overflow-y-auto">
                        {fallbackAlerts.slice(0, 4).map((rem) => {
                          const isFailed = rem.lastDeliveryStatus === 'failed';
                          const isDue = activeDueReminder?.id === rem.id;
                          const maskCycle = rem.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
                          const displayTitle = maskCycle ? 'DayMate Personal Check-in' : rem.title;
                          return (
                            <div
                              key={rem.id}
                              className="p-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/8 text-xs space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-semibold text-[var(--dm-text)] truncate">{displayTitle}</p>
                                  <p className="text-[var(--dm-text-muted)]">
                                    {formatTime12(rem.time)} · {getSourceBadge(rem.sourceType)}
                                  </p>
                                </div>
                                <span
                                  className={cn(
                                    'text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0',
                                    isFailed
                                      ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                      : isDue
                                      ? 'bg-[var(--dm-accent-soft)] text-[var(--dm-accent)]'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  )}
                                >
                                  {isFailed ? 'Failed' : isDue ? 'Due' : 'Missed'}
                                </span>
                              </div>
                              {rem.lastFailureReason && (
                                <p className="text-[11px] text-red-600 dark:text-red-400 line-clamp-2">
                                  {rem.lastFailureReason}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Button size="sm" onClick={() => completeReminder(rem)} className="h-7 px-2.5 text-[11px]">
                                  <Check className="w-3 h-3" />
                                  {getCompleteLabel(rem.sourceType)}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => snoozeReminder(rem, 10)}
                                  className="h-7 px-2 text-[11px]"
                                >
                                  Snooze 10m
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openReschedule(rem)}
                                  className="h-7 px-2 text-[11px]"
                                >
                                  Reschedule
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => dismissReminder(rem)}
                                  className="h-7 px-2 text-[11px]"
                                >
                                  Dismiss
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {notifications.length === 0 ? (
                    <p className="text-xs text-[var(--dm-text-muted)] py-2">No recent alerts yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {notifications.slice(0, 8).map((n) => {
                        const badge = getActionBadgeLabel(n.actionTaken);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full text-left p-2.5 rounded-2xl border text-xs cursor-pointer ${
                              n.read
                                ? 'border-[var(--dm-border)] opacity-75'
                                : 'border-[var(--dm-accent)]/40 bg-[var(--dm-accent-soft)]/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium text-[var(--dm-text)]">{n.title}</p>
                              {badge && (
                                <span className={cn('text-[10px] font-medium shrink-0', badge.tone)}>
                                  {badge.label}
                                </span>
                              )}
                            </div>
                            <p className="text-[var(--dm-text-muted)] mt-0.5">{n.body}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
          </div>
        </header>

        {/* Top Mobile/Tablet Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--dm-border)] bg-[var(--dm-surface)]/92 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            {(canGoBack || currentRoute !== 'dashboard') && onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="h-8 w-8 rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)] flex items-center justify-center text-[var(--dm-text)] hover:bg-[var(--dm-accent-soft)] shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button type="button" onClick={() => handleNav('dashboard')} className="cursor-pointer shrink-0">
              <DayMateLogo size={26} />
            </button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton compact />
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <button
              type="button"
              onClick={onQuickAddTask}
              aria-label="Quick add task"
              className="h-8 px-2.5 rounded-2xl bg-[var(--dm-accent)] text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Task</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMoreOpen(true)}
              aria-label="Open menu"
              className="h-8 w-8 rounded-2xl border border-[var(--dm-border-strong)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Demo Mode Preview Strip */}
        {isDemoMode && !user && (
          <div className="border-b border-[var(--dm-border)] bg-[var(--dm-accent-soft)]/55 px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <p className="text-[var(--dm-text)]">
                <span className="font-semibold">Journal Preview</span> · Sample routines and pages are editable here. Create a free account to keep them synced across devices.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="ghost" onClick={resetDemoData}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo
                </Button>
                <Button size="sm" onClick={exitDemoMode}>
                  <UserPlus className="w-3.5 h-3.5" />
                  Create Free Account
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Active Due Smart Reminder Banner */}
        {activeDueReminder && (
          <div className="sticky top-12 lg:top-14 z-40 px-4 pt-3 max-w-6xl w-full mx-auto">
            <div className="dm-card rounded-3xl p-4 border-[var(--dm-accent)] bg-[var(--dm-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[var(--dm-accent)] font-medium">
                      {getSourceBadge(activeDueReminder.sourceType)} · {formatTime12(activeDueReminder.time)}
                    </span>
                    <span className="text-[var(--dm-text-soft)]">
                      {resolveUserTimeZone(activeDueReminder.timezone || profile?.timezone)}
                    </span>
                    {inQuietHoursNow && (
                      <span className="text-[var(--dm-text-muted)] font-medium">· Quiet Hours</span>
                    )}
                  </div>
                  <p className="font-display font-semibold text-sm text-[var(--dm-text)]">
                    {activeDueReminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
                      ? 'DayMate Personal Check-in'
                      : activeDueReminder.title}
                  </p>
                  {(activeDueReminder.message || activeDueReminder.sourceType === 'cycle') && (
                    <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">
                      {activeDueReminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
                        ? 'Open DayMate to view your private reminder.'
                        : activeDueReminder.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button size="sm" onClick={() => completeReminder(activeDueReminder)}>
                  <Check className="w-3.5 h-3.5" />
                  {getCompleteLabel(activeDueReminder.sourceType)}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => snoozeReminder(activeDueReminder, 5)}>
                  Snooze 5m
                </Button>
                <Button size="sm" variant="secondary" onClick={() => snoozeReminder(activeDueReminder, 10)}>
                  10m
                </Button>
                <Button size="sm" variant="outline" onClick={() => snoozeReminder(activeDueReminder, 15)}>
                  15m
                </Button>
                <Button size="sm" variant="outline" onClick={() => openReschedule(activeDueReminder)}>
                  Reschedule
                </Button>
                <Button size="sm" variant="ghost" onClick={() => dismissReminder(activeDueReminder)}>
                  Dismiss
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/95 backdrop-blur-md px-3 h-[58px] flex items-center justify-around"
        aria-label="Mobile quick navigation"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: <Home className="w-4 h-4" /> },
            { id: 'routine', label: 'Routine', icon: <Clock className="w-4 h-4" /> },
          ] as NavItem[]
        ).map((item) => {
          const active = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-2xl text-[11px] font-medium whitespace-nowrap cursor-pointer min-w-[54px]',
                active ? 'text-[var(--dm-accent)] font-semibold' : 'text-[var(--dm-text-muted)]'
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onQuickAddTask}
          aria-label="Quick add task"
          className="w-12 h-12 -mt-5 rounded-full bg-gradient-to-br from-[#B49DFC] via-[#8B74EB] to-[#EA7FAE] text-white shadow-lg border-4 border-[var(--dm-bg)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => handleNav('goals')}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-2xl text-[11px] font-medium whitespace-nowrap cursor-pointer min-w-[54px]',
            currentRoute === 'goals' ? 'text-[var(--dm-accent)] font-semibold' : 'text-[var(--dm-text-muted)]'
          )}
        >
          <Target className="w-4 h-4" />
          <span>Goals</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-2xl text-[11px] font-medium text-[var(--dm-text-muted)] whitespace-nowrap cursor-pointer min-w-[54px]"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
          {badgeCount > 0 && (
            <span className="absolute top-0.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[var(--dm-accent)]" />
          )}
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-[#21153a]/45 backdrop-blur-xs">
          <div className="w-72 max-w-[85vw] h-full bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)] border-l border-[var(--dm-border)] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--dm-border)]">
              <DayMateLogo size={28} />
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close navigation menu"
                className="h-9 w-9 rounded-2xl flex items-center justify-center text-[var(--dm-text-muted)] hover:bg-[var(--dm-bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="px-3.5 font-hand text-base font-bold text-[var(--dm-accent)]">
                    {group.title}
                  </p>
                  {group.items.map((item) => {
                    const active = currentRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={cn(
                          'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium cursor-pointer text-left',
                          active
                            ? 'bg-[var(--dm-accent-soft)] text-[var(--dm-accent)]'
                            : 'text-[var(--dm-text-muted)] hover:bg-[var(--dm-bg-subtle)]'
                        )}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-2xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>Offline Mode — Changes will sync when reconnected</span>
        </div>
      )}

      {/* Quick Inline Reschedule Modal */}
      <Modal
        open={!!rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        title={
          rescheduleTarget
            ? `Reschedule "${
                rescheduleTarget.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
                  ? 'DayMate Personal Check-in'
                  : rescheduleTarget.title
              }"`
            : 'Reschedule Reminder'
        }
        maxWidthClass="max-w-sm"
      >
        {rescheduleTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await rescheduleReminder(
                rescheduleTarget,
                rescheduleTime,
                rescheduleTarget.repeat === 'once' ? rescheduleDate || getTodayKey() : rescheduleDate || undefined
              );
              setRescheduleTarget(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">New time</label>
              <Input
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                required
              />
            </div>
            {(rescheduleTarget.repeat === 'once' || rescheduleTarget.repeat === 'weekly') && (
              <div>
                <label className="block text-xs font-medium mb-1">Date</label>
                <Input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRescheduleTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save New Time</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
