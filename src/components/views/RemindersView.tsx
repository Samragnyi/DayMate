import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarClock,
  Check,
  CheckCheck,
  Clock,
  Edit3,
  Globe,
  Info,
  Plus,
  Send,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { hasVapidKeyConfigured } from '../../lib/firebase';
import {
  buildActivityReminderMessage,
  computeActivityReminderTime,
  getZonedClock,
  isWithinQuietHours,
  mapActivityRepeatToReminder,
  resolveUserTimeZone,
} from '../../lib/reminderEngine';
import { playReminderTone } from '../../lib/sound';
import { cn, formatTime12, getTodayKey, minutesToTime, timeToMinutes } from '../../lib/utils';
import type { ReminderDeliveryStatus, ReminderRepeat, ReminderSound, SmartReminder } from '../../types/daymate';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

interface RemindersViewProps {
  externalCreateOpen?: boolean;
  onExternalCreateHandled?: () => void;
}

const WEEKDAY_OPTIONS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

function getSourceLabel(sourceType?: SmartReminder['sourceType']): string {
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
      return 'Private Wellness';
    default:
      return 'Manual';
  }
}

function getCompleteLabel(sourceType?: SmartReminder['sourceType']): string {
  if (sourceType === 'task') return 'Complete Task';
  if (sourceType === 'activity') return 'Complete Activity';
  return 'Done';
}

function getDeliveryBadge(status?: ReminderDeliveryStatus): { label: string; className: string } | null {
  if (!status || status === 'pending') return null;
  switch (status) {
    case 'sent':
      return { label: 'Delivered', className: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' };
    case 'missed':
      return { label: 'Missed', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' };
    case 'failed':
      return { label: 'Failed', className: 'bg-red-500/15 text-red-600 dark:text-red-400' };
    case 'quiet_deferred':
      return { label: 'Quiet Deferred', className: 'bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)]' };
    default:
      return null;
  }
}

function formatRepeatSummary(rem: SmartReminder): string {
  if (rem.repeat === 'custom' && rem.weekdays && rem.weekdays.length > 0) {
    const names = rem.weekdays
      .slice()
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.label || String(d));
    return `Custom (${names.join(', ')})`;
  }
  if (rem.repeat === 'once' && rem.date) {
    return `Once (${rem.date})`;
  }
  return rem.repeat.charAt(0).toUpperCase() + rem.repeat.slice(1);
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  externalCreateOpen,
  onExternalCreateHandled,
}) => {
  const {
    profile,
    activities,
    tasks,
    reminders,
    missedReminders,
    notifications,
    pushTokens,
    pushStatusMessage,
    enablePushNotifications,
    disablePushNotifications,
    upsertReminder,
    snoozeReminder,
    completeReminder,
    rescheduleReminder,
    dismissReminder,
    deleteReminder,
    markAllNotificationsRead,
    sendTestNotification,
  } = useDayMate();

  const [permStatus, setPermStatus] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });
  const [swActive, setSwActive] = useState<boolean>(false);
  const [testNotice, setTestNotice] = useState<{ ok: boolean; detail: string } | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'snoozed' | 'missed' | 'completed'>('all');
  const [historyFilter, setHistoryFilter] = useState<
    'all' | 'completed' | 'snoozed' | 'rescheduled' | 'missed_failed' | 'push_sent'
  >('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SmartReminder | null>(null);
  const [linkedSelection, setLinkedSelection] = useState('');
  const [sourceType, setSourceType] = useState<SmartReminder['sourceType']>('manual');
  const [sourceId, setSourceId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [time, setTime] = useState('08:00');
  const [date, setDate] = useState(getTodayKey());
  const [repeat, setRepeat] = useState<ReminderRepeat>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [timezone, setTimezone] = useState(() => resolveUserTimeZone(profile?.timezone));
  const [sound, setSound] = useState<ReminderSound>('chime');

  const [customSnoozeRem, setCustomSnoozeRem] = useState<SmartReminder | null>(null);
  const [customMinutes, setCustomMinutes] = useState(20);

  const [rescheduleTarget, setRescheduleTarget] = useState<SmartReminder | null>(null);
  const [rescheduleTime, setRescheduleTime] = useState('09:00');
  const [rescheduleDate, setRescheduleDate] = useState('');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => setSwActive(!!reg?.active))
        .catch(() => setSwActive(false));
    }
  }, [pushTokens]);

  const activeTimeZone = resolveUserTimeZone(profile?.timezone);
  const timezoneChoices = useMemo(() => {
    const set = new Set([activeTimeZone, ...COMMON_TIMEZONES]);
    return Array.from(set);
  }, [activeTimeZone]);

  const openCreate = () => {
    setEditing(null);
    setLinkedSelection('');
    setSourceType('manual');
    setSourceId('');
    setTitle('');
    setMessage('');
    setTime('08:00');
    setDate(getTodayKey());
    setRepeat('daily');
    setWeekdays([1, 2, 3, 4, 5]);
    setTimezone(activeTimeZone);
    setSound(profile?.reminderSound || 'chime');
    setModalOpen(true);
  };

  useEffect(() => {
    if (externalCreateOpen) {
      openCreate();
      onExternalCreateHandled?.();
    }
  }, [externalCreateOpen]);

  const openEdit = (rem: SmartReminder) => {
    setEditing(rem);
    if (rem.sourceType === 'activity' && rem.sourceId) {
      setLinkedSelection(`activity:${rem.sourceId}`);
    } else if (rem.sourceType === 'task' && rem.sourceId) {
      setLinkedSelection(`task:${rem.sourceId}`);
    } else {
      setLinkedSelection('');
    }
    const maskCycle = rem.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
    setSourceType(rem.sourceType || 'manual');
    setSourceId(rem.sourceId || '');
    setTitle(maskCycle ? 'DayMate Personal Check-in' : rem.title);
    setMessage(maskCycle ? 'Open DayMate to view your private reminder.' : rem.message || '');
    setTime(rem.time);
    setDate(rem.date || getTodayKey());
    setRepeat(rem.repeat);
    setWeekdays(rem.weekdays && rem.weekdays.length > 0 ? rem.weekdays : [1, 2, 3, 4, 5]);
    setTimezone(resolveUserTimeZone(rem.timezone || profile?.timezone));
    setSound(rem.sound);
    setModalOpen(true);
  };

  const openReschedule = (rem: SmartReminder) => {
    setRescheduleTarget(rem);
    setRescheduleTime(rem.time || '09:00');
    setRescheduleDate(rem.repeat === 'once' ? rem.date || getTodayKey() : rem.date || '');
  };

  const handleLinkChange = (value: string) => {
    setLinkedSelection(value);
    if (!value) {
      setSourceType('manual');
      setSourceId('');
      return;
    }
    const [kind, id] = value.split(':');
    if (kind === 'activity') {
      const act = activities.find((a) => a.id === id);
      if (act) {
        const remTime = computeActivityReminderTime(act.startTime, act.reminderMinutesBefore ?? 0);
        setSourceType('activity');
        setSourceId(act.id);
        setTitle(act.title);
        setTime(remTime);
        setRepeat(mapActivityRepeatToReminder(act.repeatFrequency));
        setWeekdays(act.weekdays && act.weekdays.length > 0 ? act.weekdays : [1, 2, 3, 4, 5]);
        setDate(act.date || getTodayKey());
        setMessage(buildActivityReminderMessage(act.title, act.startTime, act.reminderMinutesBefore ?? 0));
      }
    } else if (kind === 'task') {
      const task = tasks.find((t) => t.id === id);
      if (task) {
        setSourceType('task');
        setSourceId(task.id);
        setTitle(task.title);
        const deadlineDate = task.deadline ? task.deadline.slice(0, 10) : getTodayKey();
        const deadlineTime = task.deadline && task.deadline.includes('T') ? task.deadline.slice(11, 16) : '09:00';
        setTime(deadlineTime || '09:00');
        setDate(deadlineDate);
        setRepeat('once');
        setMessage(`Task reminder: ${task.title}`);
      }
    }
  };

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const activePushDevices = pushTokens.filter((t) => t.enabled).length;
  const vapidConfigured = hasVapidKeyConfigured();

  const handleToggleAlerts = async () => {
    if (profile?.browserNotifications) {
      await disablePushNotifications();
    } else {
      await enablePushNotifications();
    }
    if (typeof Notification !== 'undefined') {
      setPermStatus(Notification.permission);
    }
  };

  const handleSendTest = async () => {
    const res = await sendTestNotification();
    setTestNotice(res);
    if (typeof Notification !== 'undefined') {
      setPermStatus(Notification.permission);
    }
  };

  const isMaskedCycleEdit =
    editing?.sourceType === 'cycle' && profile?.cycleAllowNotificationDetails !== true;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedTitle = isMaskedCycleEdit ? editing!.title : title.trim();
    const resolvedMessage = isMaskedCycleEdit
      ? editing!.message || ''
      : message.trim() || `Reminder for ${resolvedTitle}`;
    if (!resolvedTitle) return;
    await upsertReminder(
      {
        title: resolvedTitle,
        message: resolvedMessage,
        time,
        date: repeat === 'once' || repeat === 'weekly' ? date : '',
        repeat,
        weekdays: repeat === 'custom' ? weekdays : [],
        timezone: resolveUserTimeZone(timezone),
        sound,
        enabled: editing ? editing.enabled : true,
        snoozedUntil: '',
        status: 'scheduled',
        sourceType: sourceType || 'manual',
        sourceId: sourceId || '',
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const missedIds = useMemo(() => new Set(missedReminders.map((m) => m.id)), [missedReminders]);

  const sortedReminders = [...reminders]
    .filter((r) => {
      if (statusFilter === 'active') return r.enabled && r.status !== 'completed' && r.status !== 'dismissed' && r.status !== 'snoozed';
      if (statusFilter === 'snoozed') return r.status === 'snoozed';
      if (statusFilter === 'missed') return missedIds.has(r.id);
      if (statusFilter === 'completed') return r.status === 'completed' || r.status === 'dismissed';
      return true;
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  const filteredHistory = useMemo(() => {
    return notifications.filter((n) => {
      if (historyFilter === 'all') return true;
      if (historyFilter === 'completed') return n.actionTaken === 'completed';
      if (historyFilter === 'snoozed') return n.actionTaken === 'snoozed';
      if (historyFilter === 'rescheduled') return n.actionTaken === 'rescheduled';
      if (historyFilter === 'missed_failed') return n.actionTaken === 'missed' || n.actionTaken === 'push_failed';
      if (historyFilter === 'push_sent') return n.actionTaken === 'push_sent' || n.actionTaken === 'in_app_fallback';
      return true;
    });
  }, [notifications, historyFilter]);

  const unreadHistoryCount = notifications.filter((n) => !n.read).length;

  const zonedClock = getZonedClock(new Date(), activeTimeZone);
  const inQuietHoursNow = isWithinQuietHours(
    zonedClock.minutes,
    profile?.quietHoursStart || '22:30',
    profile?.quietHoursEnd || '06:30'
  );

  const pendingTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'archived');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Smart Reminders &amp; Notification Center</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Activity-linked reminders, recurring schedules, quiet hours, timezone/DST tracking, and an in-app fallback center.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          New Reminder
        </Button>
      </div>

      {/* In-App Reminder Center Fallback & Missed Schedules */}
      {missedReminders.length > 0 && (
        <Card className="space-y-3 border-amber-500/40 bg-amber-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold">
                  Missed or Failed Reminders ({missedReminders.length})
                </h2>
                <p className="text-xs text-[var(--dm-text-muted)]">
                  Surfaced by DayMate&apos;s In-App Reminder Center whenever a scheduled time passed or device delivery failed.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {missedReminders.map((rem) => {
              const isFailed = rem.lastDeliveryStatus === 'failed';
              const maskCycle = rem.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
              const safeTitle = maskCycle ? 'DayMate Personal Check-in' : rem.title;
              const safeMessage = maskCycle
                ? 'Private reminder details hidden (manage in Women’s Wellness).'
                : rem.message;
              return (
                <div
                  key={rem.id}
                  className="p-3.5 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-surface)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold tabular-nums text-[var(--dm-accent)]">
                        {formatTime12(rem.time)}
                      </span>
                      <span className="font-display font-semibold text-sm">{safeTitle}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)]">
                        {getSourceLabel(rem.sourceType)}
                      </span>
                      <span
                        className={cn(
                          'text-[11px] font-medium px-2 py-0.5 rounded-md',
                          isFailed
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        )}
                      >
                        {isFailed ? 'Delivery Failed' : 'Missed Schedule'}
                      </span>
                    </div>
                    {safeMessage && <p className="text-xs text-[var(--dm-text-muted)]">{safeMessage}</p>}
                    {rem.lastFailureReason && (
                      <p className="text-xs text-red-600 dark:text-red-400">Reason: {rem.lastFailureReason}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button size="sm" onClick={() => completeReminder(rem)}>
                      <Check className="w-3.5 h-3.5" />
                      {getCompleteLabel(rem.sourceType)}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => snoozeReminder(rem, 10)}>
                      Snooze 10m
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openReschedule(rem)}>
                      <CalendarClock className="w-3.5 h-3.5" />
                      Reschedule
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => dismissReminder(rem)}>
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Browser Permission, Timezone & Delivery Transparency Card */}
      <Card className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-display font-semibold text-sm flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Browser Permission:{' '}
                <span
                  className={cn(
                    'capitalize',
                    permStatus === 'granted'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : permStatus === 'denied'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-[var(--dm-accent)]'
                  )}
                >
                  {permStatus}
                </span>
              </span>
              <span className="text-xs font-normal text-[var(--dm-text-muted)]">
                · Service Worker: {swActive ? 'Ready' : 'Inactive'}
              </span>
              {activePushDevices > 0 && (
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  · {activePushDevices} FCM device{activePushDevices === 1 ? '' : 's'}
                </span>
              )}
            </p>
            <p className="text-xs text-[var(--dm-text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-[var(--dm-accent)]" />
                Timezone: <strong className="text-[var(--dm-text)]">{activeTimeZone}</strong> (DST-aware)
              </span>
              <span>
                · Quiet hours {formatTime12(profile?.quietHoursStart || '22:30')} –{' '}
                {formatTime12(profile?.quietHoursEnd || '06:30')}
                {inQuietHoursNow ? ' (active now · sounds muted)' : ' (sounds active)'}
              </span>
            </p>
            {pushStatusMessage && <p className="text-xs text-[var(--dm-accent)]">{pushStatusMessage}</p>}
          </div>

          <div className="flex flex-wrap gap-2">
            {permStatus !== 'unsupported' && (
              <Button
                size="sm"
                variant={profile?.browserNotifications ? 'outline' : 'secondary'}
                onClick={handleToggleAlerts}
              >
                {profile?.browserNotifications ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                {profile?.browserNotifications ? 'Pause Push Alerts' : 'Enable Push Alerts'}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={handleSendTest}>
              <Send className="w-4 h-4" />
              Send Test Notification
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => playReminderTone(profile?.reminderSound || 'chime')}
            >
              <Volume2 className="w-4 h-4" />
              Test Tone
            </Button>
          </div>
        </div>

        {testNotice && (
          <div
            className={cn(
              'p-3 rounded-xl text-xs border',
              testNotice.ok
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            )}
          >
            {testNotice.detail}
          </div>
        )}

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--dm-bg-subtle)] text-xs text-[var(--dm-text-muted)] leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--dm-accent)]" />
          <div className="space-y-1">
            <p className="font-medium text-[var(--dm-text)]">Browser, Service Worker &amp; OS Limitations</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>
                {vapidConfigured
                  ? 'Firebase Cloud Messaging (FCM) is configured with a VAPID key, allowing the server scheduler (every 5 min) to push alerts when tabs are closed.'
                  : 'VITE_FIREBASE_VAPID_KEY is not set yet, so background FCM push tokens cannot register. In-app and open-tab browser notifications still work, and adding the VAPID key + deploying Cloud Functions enables closed-tab push.'}
              </li>
              <li>
                <strong>Closed or sleeping tabs:</strong> Browsers throttle or pause JavaScript timers when tabs are backgrounded or closed; reliable closed-tab delivery depends on FCM push plus the server-side scheduler.
              </li>
              <li>
                <strong>Mobile &amp; OS limits:</strong> iOS/iPadOS Safari only allows Web Push after installing DayMate via <em>Add to Home Screen</em> (iOS 16.4+). Android Doze mode, battery savers, and OS Focus / Do Not Disturb can delay background pushes by several minutes.
              </li>
              {permStatus === 'denied' && (
                <li className="text-red-600 dark:text-red-400">
                  <strong>Permission blocked:</strong> Notifications are currently blocked in your browser site settings. Re-enable Notifications in the address bar site-info icon to restore OS alerts.
                </li>
              )}
              <li>
                <strong>In-App Fallback:</strong> Any missed schedule, quiet-hour deferral, or failed delivery is logged in this Reminder Center so nothing slips through.
              </li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Reminder Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'snoozed', label: 'Snoozed' },
              { id: 'missed', label: `Missed (${missedReminders.length})` },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                  : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
          {sortedReminders.length} reminder(s)
        </span>
      </div>

      {/* Reminders List */}
      {sortedReminders.length === 0 ? (
        <Card className="py-12 text-center space-y-3">
          <Bell className="w-8 h-8 mx-auto text-[var(--dm-text-soft)]" />
          <p className="font-display text-lg font-semibold">
            {reminders.length === 0 ? 'No reminders scheduled yet' : 'No reminders in this view'}
          </p>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Create a custom reminder or link one directly to a Routine Activity or To-Do Task.
          </p>
          <Button onClick={openCreate}>Create Reminder</Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedReminders.map((rem) => {
            const deliveryBadge = getDeliveryBadge(rem.lastDeliveryStatus);
            const isMissed = missedIds.has(rem.id);
            const maskCycle = rem.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
            const safeTitle = maskCycle ? 'DayMate Personal Check-in' : rem.title;
            const safeMessage = maskCycle
              ? 'Private reminder details hidden (manage in Women’s Wellness).'
              : rem.message;
            return (
              <Card
                key={rem.id}
                className={cn(
                  'p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4',
                  isMissed && 'border-amber-500/40'
                )}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-bold tabular-nums text-[var(--dm-accent)]">
                      {formatTime12(rem.time)}
                    </span>
                    <h3 className={`font-display font-semibold text-base ${!rem.enabled ? 'opacity-50' : ''}`}>
                      {safeTitle}
                    </h3>
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)]">
                      {getSourceLabel(rem.sourceType)}
                    </span>
                    {deliveryBadge && (
                      <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-md', deliveryBadge.className)}>
                        {deliveryBadge.label}
                      </span>
                    )}
                  </div>
                  {safeMessage && <p className="text-xs text-[var(--dm-text-muted)]">{safeMessage}</p>}
                  <p className="text-xs text-[var(--dm-text-soft)]">
                    Repeat: {formatRepeatSummary(rem)} · Tone: {rem.sound} · Status: {rem.status}
                    {rem.timezone ? ` · ${rem.timezone}` : ''}
                    {rem.status === 'snoozed' && rem.snoozedUntil
                      ? ` · Next: ${getZonedClock(new Date(rem.snoozedUntil), rem.timezone || activeTimeZone).hhmm}`
                      : ''}
                    {(rem.missedCount || 0) > 0 ? ` · Missed ${rem.missedCount}×` : ''}
                  </p>
                  {rem.lastFailureReason && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Last delivery error: {rem.lastFailureReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => completeReminder(rem)}>
                    <Check className="w-3.5 h-3.5" />
                    {getCompleteLabel(rem.sourceType)}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => snoozeReminder(rem, 5)}>
                    5m
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => snoozeReminder(rem, 10)}>
                    10m
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => snoozeReminder(rem, 15)}>
                    15m
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCustomSnoozeRem(rem);
                      setCustomMinutes(20);
                    }}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Custom
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openReschedule(rem)}>
                    <CalendarClock className="w-3.5 h-3.5" />
                    Reschedule
                  </Button>
                  {(isMissed || rem.status === 'snoozed') && (
                    <Button size="sm" variant="ghost" onClick={() => dismissReminder(rem)}>
                      Dismiss
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => openEdit(rem)} title="Edit reminder">
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => upsertReminder({ ...rem, enabled: !rem.enabled }, rem.id)}
                    title={rem.enabled ? 'Disable reminder' : 'Enable reminder'}
                  >
                    {rem.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4 text-[var(--dm-text-soft)]" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (window.confirm(`Delete reminder "${safeTitle}"?`)) {
                        deleteReminder(rem.id);
                      }
                    }}
                    title="Delete reminder"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Reminder History */}
      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Reminder History</h2>
          {unreadHistoryCount > 0 && (
            <Button size="sm" variant="ghost" onClick={markAllNotificationsRead}>
              <CheckCheck className="w-4 h-4" />
              Mark all read ({unreadHistoryCount})
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'completed', label: 'Completed' },
              { id: 'snoozed', label: 'Snoozed' },
              { id: 'rescheduled', label: 'Rescheduled' },
              { id: 'missed_failed', label: 'Missed / Failed' },
              { id: 'push_sent', label: 'Push & Fallback' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setHistoryFilter(f.id)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border transition-colors',
                historyFilter === f.id
                  ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)] text-[var(--dm-accent)]'
                  : 'border-[var(--dm-border)] text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filteredHistory.length === 0 ? (
          <p className="text-xs text-[var(--dm-text-muted)]">
            {notifications.length === 0
              ? 'Actions you take on reminders and delivery events will appear here.'
              : 'No history entries match this filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--dm-border)] max-h-72 overflow-y-auto">
            {filteredHistory.slice(0, 25).map((n) => (
              <div key={n.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className={cn('font-medium', !n.read && 'text-[var(--dm-text)] font-semibold')}>{n.title}</p>
                  <p className="text-[var(--dm-text-muted)]">{n.body}</p>
                </div>
                {n.actionTaken && (
                  <span
                    className={cn(
                      'capitalize shrink-0 font-medium',
                      n.actionTaken === 'push_failed'
                        ? 'text-red-600 dark:text-red-400'
                        : n.actionTaken === 'missed'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-[var(--dm-accent)]'
                    )}
                  >
                    {n.actionTaken.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Smart Reminder' : 'Create Smart Reminder'}>
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (activities.length > 0 || pendingTasks.length > 0) && (
            <div>
              <label className="block text-xs font-medium mb-1">Link to Routine Activity or Task (optional)</label>
              <Select value={linkedSelection} onChange={(e) => handleLinkChange(e.target.value)}>
                <option value="">Custom standalone reminder</option>
                {activities.length > 0 && (
                  <optgroup label="Routine Activities">
                    {activities.map((a) => (
                      <option key={a.id} value={`activity:${a.id}`}>
                        {a.title} ({formatTime12(a.startTime)})
                      </option>
                    ))}
                  </optgroup>
                )}
                {pendingTasks.length > 0 && (
                  <optgroup label="To-Do Tasks">
                    {pendingTasks.map((t) => (
                      <option key={t.id} value={`task:${t.id}`}>
                        {t.title}
                      </option>
                    ))}
                  </optgroup>
                )}
              </Select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Reminder title</label>
            <Input
              value={title}
              maxLength={140}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Breakfast Time"
              disabled={isMaskedCycleEdit}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Custom reminder message</label>
            <Textarea
              rows={2}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isMaskedCycleEdit}
              placeholder="Good morning! It's breakfast time. Take a break and enjoy your meal."
            />
            {isMaskedCycleEdit && (
              <p className="text-[11px] text-[var(--dm-text-soft)] mt-1">
                Private cycle wording is managed inside Women&apos;s Wellness. You can still update time, sound, or timezone here.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Time</label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Repeat</label>
              <Select value={repeat} onChange={(e) => setRepeat(e.target.value as ReminderRepeat)}>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekends">Weekends (Sat–Sun)</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom Days</option>
                <option value="once">One time</option>
              </Select>
            </div>
          </div>

          {repeat === 'custom' && (
            <div>
              <label className="block text-xs font-medium mb-1.5">Repeat on days</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_OPTIONS.map((d) => {
                  const selected = weekdays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleWeekday(d.value)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors',
                        selected
                          ? 'border-[var(--dm-accent)] bg-[var(--dm-accent)] text-white'
                          : 'border-[var(--dm-border)] text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
                      )}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(repeat === 'once' || repeat === 'weekly') && (
            <div>
              <label className="block text-xs font-medium mb-1">
                {repeat === 'weekly' ? 'Reference date (picks weekday)' : 'Date'}
              </label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Timezone (DST-aware)</label>
              <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                {timezoneChoices.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reminder sound</label>
              <div className="flex gap-2">
                <Select value={sound} onChange={(e) => setSound(e.target.value as ReminderSound)}>
                  <option value="chime">Warm Chime</option>
                  <option value="bell">Clear Bell</option>
                  <option value="soft">Soft Tone</option>
                  <option value="none">Silent</option>
                </Select>
                <Button type="button" variant="outline" onClick={() => playReminderTone(sound)}>
                  Preview
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Reminder' : 'Create Reminder'}</Button>
          </div>
        </form>
      </Modal>

      {/* Inline Reschedule Modal */}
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
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+30 min', mins: 30 },
                { label: '+1 hour', mins: 60 },
              ].map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const base = timeToMinutes(rescheduleTime);
                    setRescheduleTime(minutesToTime((base >= 0 ? base : zonedClock.minutes) + preset.mins));
                  }}
                >
                  {preset.label}
                </Button>
              ))}
              <Button type="button" size="sm" variant="outline" onClick={() => setRescheduleTime('09:00')}>
                9:00 AM
              </Button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">New time</label>
              <Input type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} required />
            </div>
            {(rescheduleTarget.repeat === 'once' || rescheduleTarget.repeat === 'weekly') && (
              <div>
                <label className="block text-xs font-medium mb-1">Date</label>
                <Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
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

      {/* Custom Snooze Modal */}
      <Modal open={!!customSnoozeRem} onClose={() => setCustomSnoozeRem(null)} title="Custom Snooze Duration" maxWidthClass="max-w-sm">
        {customSnoozeRem && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await snoozeReminder(customSnoozeRem, Math.max(1, Math.min(240, customMinutes)));
              setCustomSnoozeRem(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Minutes to snooze</label>
              <Input
                type="number"
                min={1}
                max={240}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCustomSnoozeRem(null)}>
                Cancel
              </Button>
              <Button type="submit">Snooze</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
