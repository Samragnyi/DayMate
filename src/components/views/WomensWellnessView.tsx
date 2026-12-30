import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  HeartHandshake,
  Info,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, cn, downloadTextFile, formatDateReadable, getTodayKey } from '../../lib/utils';
import type { MenstrualCycle } from '../../types/daymate';
import { PressedLavenderSprig, SatinBow, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function diffDaysInclusive(startKey: string, endKey: string): number | null {
  if (!startKey || !endKey || endKey < startKey) return null;
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const startUtc = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endUtc = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((endUtc - startUtc) / 86_400_000) + 1;
}

function getMonthGridKeys(year: number, monthIndex: number): Array<{ dateKey: string; day: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  const firstWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: Array<{ dateKey: string; day: number; inMonth: boolean }> = [];

  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const dt = new Date(year, monthIndex - 1, d);
    cells.push({ dateKey: getTodayKey(dt), day: d, inMonth: false });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, monthIndex, d);
    cells.push({ dateKey: getTodayKey(dt), day: d, inMonth: true });
  }

  while (cells.length % 7 !== 0) {
    const offset = cells.length - (firstWeekday + daysInMonth) + 1;
    const dt = new Date(year, monthIndex + 1, offset);
    cells.push({ dateKey: getTodayKey(dt), day: dt.getDate(), inMonth: false });
  }

  return cells;
}

export const WomensWellnessView: React.FC = () => {
  const {
    profile,
    cycles,
    reminders,
    saveProfile,
    upsertMenstrualCycle,
    deleteMenstrualCycle,
    upsertReminder,
    deleteReminder,
  } = useDayMate();

  const todayKey = getTodayKey();
  const nowDate = useMemo(() => new Date(), []);
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>({
    year: nowDate.getFullYear(),
    month: nowDate.getMonth(),
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);

  // Cycle modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenstrualCycle | null>(null);
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState('');
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(2);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [savingCycle, setSavingCycle] = useState(false);

  // Profile cycle settings state
  const [avgCycleInput, setAvgCycleInput] = useState<number>(profile?.cycleAvgLength || 28);
  const [avgPeriodInput, setAvgPeriodInput] = useState<number>(profile?.cycleAvgPeriodLength || 5);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Cycle reminder state
  const [leadDaysInput, setLeadDaysInput] = useState<number>(profile?.cycleReminderDaysBefore ?? 2);
  const [reminderTimeInput, setReminderTimeInput] = useState<string>('09:00');
  const [reminderSaved, setReminderSaved] = useState('');

  // Sync local inputs cleanly when profile loads
  React.useEffect(() => {
    if (profile?.cycleAvgLength) setAvgCycleInput(profile.cycleAvgLength);
    if (profile?.cycleAvgPeriodLength) setAvgPeriodInput(profile.cycleAvgPeriodLength);
    if (typeof profile?.cycleReminderDaysBefore === 'number') setLeadDaysInput(profile.cycleReminderDaysBefore);
  }, [profile?.cycleAvgLength, profile?.cycleAvgPeriodLength, profile?.cycleReminderDaysBefore]);

  const sortedCycles = useMemo(() => {
    return [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [cycles]);

  const latestCycle = sortedCycles[0];

  const observedStats = useMemo(() => {
    if (sortedCycles.length === 0) return { avgCycle: null as number | null, avgPeriod: null as number | null };
    const intervals: number[] = [];
    for (let i = 0; i < sortedCycles.length - 1; i += 1) {
      const gap = diffDaysInclusive(sortedCycles[i + 1].startDate, sortedCycles[i].startDate);
      if (gap !== null) {
        const diff = gap - 1;
        if (diff >= 15 && diff <= 60) intervals.push(diff);
      }
    }
    const avgCycle =
      intervals.length > 0
        ? Math.round(intervals.reduce((s, n) => s + n, 0) / intervals.length)
        : Math.round(sortedCycles.reduce((s, c) => s + (c.cycleLength || 28), 0) / sortedCycles.length);
    const avgPeriod = Math.round(
      sortedCycles.reduce((s, c) => s + (c.periodLength || 5), 0) / sortedCycles.length
    );
    return { avgCycle, avgPeriod };
  }, [sortedCycles]);

  const effectiveCycleLength = Math.max(15, Math.min(60, profile?.cycleAvgLength || observedStats.avgCycle || 28));
  const effectivePeriodLength = Math.max(1, Math.min(15, profile?.cycleAvgPeriodLength || observedStats.avgPeriod || 5));

  const upcomingEstimates = useMemo(() => {
    if (!latestCycle) return [];
    const list: Array<{ index: number; startDate: string; endDate: string }> = [];
    for (let i = 1; i <= 6; i += 1) {
      const estStart = addDaysToKey(latestCycle.startDate, effectiveCycleLength * i);
      const estEnd = addDaysToKey(estStart, effectivePeriodLength - 1);
      list.push({ index: i, startDate: estStart, endDate: estEnd });
    }
    return list;
  }, [latestCycle, effectiveCycleLength, effectivePeriodLength]);

  const nextEstimate = upcomingEstimates[0] || null;

  const monthCells = useMemo(
    () => getMonthGridKeys(calendarMonth.year, calendarMonth.month),
    [calendarMonth.year, calendarMonth.month]
  );

  const dayStatusMap = useMemo(() => {
    const map = new Map<
      string,
      {
        loggedCycle?: MenstrualCycle;
        estimatedWindow?: { index: number; startDate: string; endDate: string };
      }
    >();

    for (const c of sortedCycles) {
      const len = diffDaysInclusive(c.startDate, c.endDate || '') ?? (c.periodLength || effectivePeriodLength);
      const safeLen = Math.max(1, Math.min(15, len));
      for (let d = 0; d < safeLen; d += 1) {
        const dk = addDaysToKey(c.startDate, d);
        if (!map.get(dk)?.loggedCycle) {
          map.set(dk, { ...map.get(dk), loggedCycle: c });
        }
      }
    }

    for (const est of upcomingEstimates) {
      for (let d = 0; d < effectivePeriodLength; d += 1) {
        const dk = addDaysToKey(est.startDate, d);
        if (!map.get(dk)?.loggedCycle) {
          map.set(dk, { ...map.get(dk), estimatedWindow: est });
        }
      }
    }

    return map;
  }, [sortedCycles, upcomingEstimates, effectivePeriodLength]);

  const selectedDayInfo = dayStatusMap.get(selectedDay);

  const cycleReminders = useMemo(
    () => reminders.filter((r) => r.sourceType === 'cycle'),
    [reminders]
  );

  const allowPreviewDetails = profile?.cycleAllowNotificationDetails === true;
  const dateFormat = profile?.dateFormat || 'MM/DD/YYYY';

  const openCreate = (prefillStart?: string) => {
    setEditing(null);
    setFormError('');
    setStartDate(prefillStart || todayKey);
    setEndDate('');
    setCycleLength(effectiveCycleLength);
    setPeriodLength(effectivePeriodLength);
    setReminderDaysBefore(leadDaysInput);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: MenstrualCycle) => {
    setEditing(c);
    setFormError('');
    setStartDate(c.startDate);
    setEndDate(c.endDate || '');
    setCycleLength(c.cycleLength);
    setPeriodLength(c.periodLength);
    setReminderDaysBefore(c.reminderDaysBefore ?? leadDaysInput);
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!startDate) {
      setFormError('Please select a period start date.');
      return;
    }
    if (endDate && endDate < startDate) {
      setFormError('Period end date cannot be earlier than the start date.');
      return;
    }
    const derivedDuration = endDate ? diffDaysInclusive(startDate, endDate) : null;
    const finalPeriodLength = Math.max(
      1,
      Math.min(15, derivedDuration ?? periodLength)
    );
    setSavingCycle(true);
    try {
      await upsertMenstrualCycle(
        {
          startDate,
          endDate: endDate || '',
          cycleLength: Math.max(15, Math.min(60, Number(cycleLength) || 28)),
          periodLength: finalPeriodLength,
          reminderDaysBefore: Math.max(0, Math.min(14, Number(reminderDaysBefore) || 0)),
          notes: notes.trim(),
        },
        editing?.id
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save cycle record.');
    } finally {
      setSavingCycle(false);
    }
  };

  const handleSaveCycleAverages = async (e: React.FormEvent) => {
    e.preventDefault();
    const clampedCycle = Math.max(15, Math.min(60, Number(avgCycleInput) || 28));
    const clampedPeriod = Math.max(1, Math.min(15, Number(avgPeriodInput) || 5));
    setAvgCycleInput(clampedCycle);
    setAvgPeriodInput(clampedPeriod);
    await saveProfile({
      cycleAvgLength: clampedCycle,
      cycleAvgPeriodLength: clampedPeriod,
    });
    setSettingsSavedMsg('Saved cycle & period averages.');
    setTimeout(() => setSettingsSavedMsg(''), 3000);
  };

  const handleApplyObservedAverages = async () => {
    if (!observedStats.avgCycle || !observedStats.avgPeriod) return;
    setAvgCycleInput(observedStats.avgCycle);
    setAvgPeriodInput(observedStats.avgPeriod);
    await saveProfile({
      cycleAvgLength: observedStats.avgCycle,
      cycleAvgPeriodLength: observedStats.avgPeriod,
    });
    setSettingsSavedMsg('Updated preferences from logged history.');
    setTimeout(() => setSettingsSavedMsg(''), 3000);
  };

  const handleTogglePreviewConsent = async (checked: boolean) => {
    await saveProfile({ cycleAllowNotificationDetails: checked });
    const existing = cycleReminders[0];
    if (existing && nextEstimate) {
      await upsertReminder(
        {
          ...existing,
          title: checked ? 'Upcoming Estimated Cycle Window' : 'DayMate Personal Check-in',
          message: checked
            ? `Estimated cycle start date is ${nextEstimate.startDate} (estimate only).`
            : 'Open DayMate to view your private reminder.',
        },
        existing.id
      );
    }
  };

  const handleSaveEstimateReminder = async () => {
    if (!nextEstimate) return;
    const safeLead = Math.max(0, Math.min(14, Number(leadDaysInput) || 0));
    const remDate = addDaysToKey(nextEstimate.startDate, -safeLead);
    await saveProfile({ cycleReminderDaysBefore: safeLead });

    const existing =
      cycleReminders.find((r) => r.sourceId === 'cycle_next_estimate') || cycleReminders[0];

    await upsertReminder(
      {
        title: allowPreviewDetails ? 'Upcoming Estimated Cycle Window' : 'DayMate Personal Check-in',
        message: allowPreviewDetails
          ? `Estimated cycle start date is ${nextEstimate.startDate} (estimate only).`
          : 'Open DayMate to view your private reminder.',
        time: reminderTimeInput || '09:00',
        date: remDate,
        repeat: 'once',
        sound: profile?.reminderSound || 'soft',
        enabled: true,
        snoozedUntil: '',
        status: 'scheduled',
        sourceType: 'cycle',
        sourceId: 'cycle_next_estimate',
      },
      existing?.id
    );

    setReminderSaved(
      `Private reminder scheduled for ${formatDateReadable(remDate, dateFormat)} at ${reminderTimeInput}.`
    );
    setTimeout(() => setReminderSaved(''), 4000);
  };

  const goPrevMonth = () => {
    setCalendarMonth((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const goNextMonth = () => {
    setCalendarMonth((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
  };

  const goTodayMonth = () => {
    const now = new Date();
    setCalendarMonth({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDay(todayKey);
  };

  // Explicit opt-in gate — never auto-enabled based on gender
  if (!profile?.womensWellnessEnabled) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="relative overflow-visible dm-blush-tint space-y-5 p-6 sm:p-8">
          <WashiTape tone="blush" className="absolute -top-2 left-10 -rotate-2" />
          <SparkleCluster className="hidden sm:block absolute right-6 top-6 w-10 h-10 opacity-75" />

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--dm-surface)] text-[var(--dm-blush)] flex items-center justify-center shadow-xs">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <SatinBow className="w-8 h-5" tone="blush" />
          </div>
          <div className="space-y-2">
            <p className="font-hand text-2xl font-bold text-[var(--dm-blush)] leading-none">Private Sanctuary</p>
            <h1 className="font-display text-2xl font-bold">Optional Women&apos;s Wellness &amp; Cycle Tracker</h1>
            <p className="text-sm text-[var(--dm-text-muted)] leading-relaxed">
              This module is completely optional and never turned on automatically. If you choose to activate it, you can record period dates, customize your average cycle and period durations, browse a monthly estimate calendar, and manage private discreet reminders.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--dm-surface)]/85 border border-[var(--dm-border)] space-y-2 text-xs text-[var(--dm-text-muted)]">
            <p className="font-semibold text-[var(--dm-text)] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--dm-accent)]" />
              Privacy &amp; Medical Clarity
            </p>
            <p>• Strictly restricted to your authenticated account via Firebase owner-only security rules.</p>
            <p>• Notification previews stay masked as generic check-ins unless you explicitly opt in.</p>
            <p>• Never shared on public profiles; exportable or deletable at any time.</p>
            <p>• Upcoming dates are simple calendar estimates only — not medical diagnoses, fertility guidance, or treatment recommendations.</p>
          </div>
          <Button variant="blush" onClick={() => saveProfile({ womensWellnessEnabled: true })}>
            Enable Women&apos;s Wellness Tracking
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="font-hand text-2xl text-[var(--dm-blush)] leading-none">Gentle Self-Care Log</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">Women&apos;s Wellness</h1>
            <p className="text-sm text-[var(--dm-text-muted)]">
              Private menstrual cycle log, soft monthly calendar view, and optional discreet reminders.
            </p>
          </div>
          <SatinBow className="hidden sm:block w-8 h-5" tone="blush" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTextFile(
                'daymate-cycle-records.json',
                JSON.stringify(sortedCycles, null, 2),
                'application/json'
              )
            }
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => saveProfile({ womensWellnessEnabled: false })}
          >
            Hide Feature
          </Button>
          <Button onClick={() => openCreate()}>
            <Plus className="w-4 h-4" />
            Log Period Dates
          </Button>
        </div>
      </div>

      {/* Clear Estimate & Non-Medical Disclaimer Banner */}
      <div className="p-3.5 rounded-2xl dm-blush-tint flex items-start gap-2.5 text-xs text-[var(--dm-text-muted)]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--dm-blush)]" />
        <p>
          <strong className="text-[var(--dm-text)]">Calendar estimates only:</strong> Upcoming cycle windows are calculated from your configured averages for personal planning. They are not medical diagnoses, contraception/fertility advice, or treatment recommendations.
        </p>
      </div>

      {/* Top Metrics + Cycle Averages Configuration + Private Reminder Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="relative overflow-hidden dm-blush-tint space-y-3">
          <PressedLavenderSprig className="hidden sm:block absolute -right-4 -bottom-5 w-20 h-24 opacity-40" />
          <div className="flex items-center justify-between relative z-10">
            <p className="text-xs font-medium text-[var(--dm-text-muted)]">Estimated Upcoming Dates</p>
            <span className="text-[11px] font-medium text-[var(--dm-blush)]">Estimate only</span>
          </div>
          {nextEstimate ? (
            <div className="space-y-2.5 relative z-10">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {formatDateReadable(nextEstimate.startDate, dateFormat)}
                </p>
                <p className="text-xs text-[var(--dm-text-muted)]">
                  Estimated window: {formatDateReadable(nextEstimate.startDate, dateFormat)} →{' '}
                  {formatDateReadable(nextEstimate.endDate, dateFormat)} ({effectivePeriodLength}d)
                </p>
              </div>
              <div className="pt-2 border-t border-[var(--dm-border)] space-y-1">
                <p className="text-[11px] font-medium text-[var(--dm-text-muted)]">Next Projected Windows</p>
                {upcomingEstimates.slice(1, 3).map((est) => (
                  <p key={est.index} className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
                    Cycle +{est.index}: {formatDateReadable(est.startDate, dateFormat)} –{' '}
                    {formatDateReadable(est.endDate, dateFormat)}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2 py-2 relative z-10">
              <p className="font-display text-lg font-semibold text-[var(--dm-text-muted)]">
                Log your first period start date
              </p>
              <p className="text-xs text-[var(--dm-text-soft)]">
                Once at least one record is saved, upcoming estimated windows appear here and on your monthly calendar.
              </p>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--dm-text-muted)]">Average Cycle &amp; Period Settings</p>
            {observedStats.avgCycle && observedStats.avgPeriod && (
              <button
                type="button"
                onClick={handleApplyObservedAverages}
                className="text-[11px] font-medium text-[var(--dm-accent)] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Use observed ({observedStats.avgCycle}d / {observedStats.avgPeriod}d)
              </button>
            )}
          </div>
          <form onSubmit={handleSaveCycleAverages} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[var(--dm-text-muted)] mb-1">
                  Avg cycle length (days)
                </label>
                <Input
                  type="number"
                  min={15}
                  max={60}
                  value={avgCycleInput}
                  onChange={(e) => setAvgCycleInput(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--dm-text-muted)] mb-1">
                  Avg period duration (days)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={15}
                  value={avgPeriodInput}
                  onChange={(e) => setAvgPeriodInput(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Button size="sm" type="submit" variant="secondary">
                Save Averages
              </Button>
              {settingsSavedMsg && (
                <span className="text-xs text-[var(--dm-sage)] font-medium">{settingsSavedMsg}</span>
              )}
            </div>
          </form>
        </Card>

        <Card className="dm-lavender-tint space-y-3">
          <p className="text-xs font-medium text-[var(--dm-text-muted)] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--dm-accent)]" />
            Optional Private Reminders
          </p>

          <label className="flex items-start gap-2 text-xs cursor-pointer leading-snug">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={allowPreviewDetails}
              onChange={(e) => handleTogglePreviewConsent(e.target.checked)}
            />
            <span>
              Allow cycle details in notification previews{' '}
              <span className="text-[var(--dm-text-soft)]">
                (kept generic as &ldquo;DayMate Personal Check-in&rdquo; unless checked)
              </span>
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-[var(--dm-text-muted)] mb-1">Lead time</label>
              <Select
                value={leadDaysInput}
                onChange={(e) => setLeadDaysInput(Number(e.target.value))}
              >
                <option value={0}>On estimated start</option>
                <option value={1}>1 day before</option>
                <option value={2}>2 days before</option>
                <option value={3}>3 days before</option>
                <option value={5}>5 days before</option>
                <option value={7}>7 days before</option>
              </Select>
            </div>
            <div>
              <label className="block text-[11px] text-[var(--dm-text-muted)] mb-1">Alert time</label>
              <Input
                type="time"
                value={reminderTimeInput}
                onChange={(e) => setReminderTimeInput(e.target.value)}
              />
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            disabled={!nextEstimate}
            onClick={handleSaveEstimateReminder}
          >
            <Bell className="w-3.5 h-3.5" />
            {cycleReminders.length > 0 ? 'Update Cycle Reminder' : 'Schedule Cycle Reminder'}
          </Button>

          {reminderSaved && (
            <p className="text-xs text-[var(--dm-sage)] font-medium">{reminderSaved}</p>
          )}
        </Card>
      </div>

      {/* Monthly Calendar */}
      <Card className="relative overflow-visible dm-dot-paper space-y-4">
        <WashiTape tone="blush" className="absolute -top-2 left-10 -rotate-1" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[var(--dm-blush)]" />
            <h2 className="font-display text-lg font-semibold">
              {MONTH_NAMES[calendarMonth.month]} {calendarMonth.year}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <div className="flex items-center gap-3 text-xs text-[var(--dm-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--dm-blush)]" /> Logged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-[var(--dm-blush)] bg-[var(--dm-blush-soft)]" />{' '}
                Estimated
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={goPrevMonth} aria-label="Previous month">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={goTodayMonth}>
                Today
              </Button>
              <Button size="sm" variant="outline" onClick={goNextMonth} aria-label="Next month">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--dm-text-soft)]">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthCells.map((cell) => {
            const info = dayStatusMap.get(cell.dateKey);
            const isLogged = Boolean(info?.loggedCycle);
            const isEstimated = !isLogged && Boolean(info?.estimatedWindow);
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDay;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDay(cell.dateKey)}
                className={cn(
                  'h-11 sm:h-12 rounded-2xl text-xs font-mono tabular-nums flex flex-col items-center justify-center border cursor-pointer transition-colors relative',
                  !cell.inMonth && 'opacity-45',
                  isLogged
                    ? 'bg-[var(--dm-blush)] text-white border-[var(--dm-blush)] font-semibold'
                    : isEstimated
                    ? 'bg-[var(--dm-blush-soft)] text-[var(--dm-blush)] border-dashed border-[var(--dm-blush)] font-medium'
                    : isToday
                    ? 'border-[var(--dm-accent)] text-[var(--dm-accent)] font-bold bg-[var(--dm-accent-soft)]/50'
                    : 'border-[var(--dm-border)] text-[var(--dm-text)] bg-[var(--dm-surface)]/80 hover:bg-[var(--dm-bg-subtle)]',
                  isSelected && 'ring-2 ring-[var(--dm-accent)] ring-offset-1 ring-offset-[var(--dm-surface)]'
                )}
              >
                <span>{cell.day}</span>
                {isLogged && <span className="text-[9px] leading-none opacity-90">Logged</span>}
                {isEstimated && <span className="text-[9px] leading-none opacity-85">Est.</span>}
              </button>
            );
          })}
        </div>

        {/* Selected Day Contextual Details */}
        <div className="p-3.5 rounded-2xl bg-[var(--dm-surface)]/90 border border-[var(--dm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <p className="font-mono font-semibold text-sm">
              {formatDateReadable(selectedDay, dateFormat)}
              {selectedDay === todayKey ? ' (Today)' : ''}
            </p>
            {selectedDayInfo?.loggedCycle ? (
              <p className="text-[var(--dm-text-muted)]">
                Logged period ({formatDateReadable(selectedDayInfo.loggedCycle.startDate, dateFormat)}
                {selectedDayInfo.loggedCycle.endDate
                  ? ` → ${formatDateReadable(selectedDayInfo.loggedCycle.endDate, dateFormat)}`
                  : ` · ${selectedDayInfo.loggedCycle.periodLength}d`}
                )
                {selectedDayInfo.loggedCycle.notes ? ` — ${selectedDayInfo.loggedCycle.notes}` : ''}
              </p>
            ) : selectedDayInfo?.estimatedWindow ? (
              <p className="text-[var(--dm-text-muted)]">
                Estimated period window ({formatDateReadable(selectedDayInfo.estimatedWindow.startDate, dateFormat)} →{' '}
                {formatDateReadable(selectedDayInfo.estimatedWindow.endDate, dateFormat)}) · Calendar estimate only
              </p>
            ) : (
              <p className="text-[var(--dm-text-muted)]">No cycle entry logged on this date.</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {selectedDayInfo?.loggedCycle ? (
              <Button size="sm" variant="outline" onClick={() => openEdit(selectedDayInfo.loggedCycle!)}>
                <Edit3 className="w-3.5 h-3.5" />
                Edit Record
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => openCreate(selectedDay)}>
                <Plus className="w-3.5 h-3.5" />
                Log Period Starting Here
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Active Cycle Reminders */}
      {cycleReminders.length > 0 && (
        <Card className="space-y-3">
          <h2 className="font-display text-base font-semibold">Scheduled Cycle Reminders</h2>
          <div className="divide-y divide-[var(--dm-border)]">
            {cycleReminders.map((rem) => {
              const displayTitle = allowPreviewDetails ? rem.title : 'DayMate Personal Check-in';
              const displayBody = allowPreviewDetails
                ? rem.message
                : 'Private details masked in notification previews.';
              return (
                <div key={rem.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-sm">
                      {displayTitle} · <span className="font-mono">{rem.date || 'Scheduled'} {rem.time}</span>
                    </p>
                    <p className="text-[var(--dm-text-muted)]">{displayBody}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => upsertReminder({ ...rem, enabled: !rem.enabled }, rem.id)}
                      title={rem.enabled ? 'Pause reminder' : 'Enable reminder'}
                    >
                      {rem.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4 text-[var(--dm-text-soft)]" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteReminder(rem.id)}
                      title="Delete reminder"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Cycle History */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Cycle History</h2>
          <span className="text-xs font-mono text-[var(--dm-text-muted)]">
            {sortedCycles.length} record{sortedCycles.length === 1 ? '' : 's'}
          </span>
        </div>
        {sortedCycles.length === 0 ? (
          <p className="text-sm text-[var(--dm-text-muted)] py-4">
            No cycle records saved yet. Add a start date to view monthly estimates and personal history.
          </p>
        ) : (
          <div className="divide-y divide-[var(--dm-border)]">
            {sortedCycles.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-mono text-sm font-semibold tabular-nums">
                    {formatDateReadable(c.startDate, dateFormat)}{' '}
                    {c.endDate ? `→ ${formatDateReadable(c.endDate, dateFormat)}` : ''}
                  </p>
                  <p className="text-xs text-[var(--dm-text-muted)]">
                    Cycle length: {c.cycleLength}d · Period duration: {c.periodLength}d · Reminder:{' '}
                    {c.reminderDaysBefore ?? 2}d before
                  </p>
                  {c.notes && <p className="text-xs text-[var(--dm-text-muted)] mt-1">{c.notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Delete cycle record"
                    onClick={() => {
                      if (window.confirm('Delete this cycle record permanently?')) {
                        deleteMenstrualCycle(c.id);
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Log / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Update Cycle Record' : 'Record Period Dates'}
      >
        <form onSubmit={handleSaveCycle} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Period start date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFormError('');
                }}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Period end date (optional)</label>
              <Input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setEndDate(val);
                  setFormError('');
                  const d = diffDaysInclusive(startDate, val);
                  if (d !== null) {
                    setPeriodLength(Math.max(1, Math.min(15, d)));
                  }
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Cycle length (days)</label>
              <Input
                type="number"
                min={15}
                max={60}
                value={cycleLength}
                onChange={(e) => setCycleLength(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Period duration (days)</label>
              <Input
                type="number"
                min={1}
                max={15}
                value={periodLength}
                onChange={(e) => setPeriodLength(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Remind before</label>
              <Select
                value={reminderDaysBefore}
                onChange={(e) => setReminderDaysBefore(Number(e.target.value))}
              >
                <option value={0}>Expected start date</option>
                <option value={1}>1 day before</option>
                <option value={2}>2 days before</option>
                <option value={3}>3 days before</option>
                <option value={5}>5 days before</option>
                <option value={7}>7 days before</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Private notes (optional)</label>
            <Textarea
              rows={2}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional personal notes..."
            />
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingCycle}>
              {savingCycle ? 'Saving...' : editing ? 'Update Record' : 'Save Record'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
