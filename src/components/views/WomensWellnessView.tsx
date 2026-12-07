import React, { useMemo, useState } from 'react';
import { Bell, Download, HeartHandshake, Lock, Plus, Shield, Trash2 } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, downloadTextFile, getTodayKey } from '../../lib/utils';
import type { MenstrualCycle } from '../../types/daymate';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

export const WomensWellnessView: React.FC = () => {
  const { profile, cycles, saveProfile, upsertMenstrualCycle, deleteMenstrualCycle, upsertReminder } = useDayMate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenstrualCycle | null>(null);
  const [startDate, setStartDate] = useState(getTodayKey());
  const [endDate, setEndDate] = useState('');
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(2);
  const [notes, setNotes] = useState('');
  const [discreetReminder, setDiscreetReminder] = useState(true);
  const [reminderSaved, setReminderSaved] = useState(false);

  const sortedCycles = useMemo(() => {
    return [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [cycles]);

  const latestCycle = sortedCycles[0];
  const avgCycleLength = useMemo(() => {
    if (sortedCycles.length === 0) return 28;
    const sum = sortedCycles.reduce((s, c) => s + c.cycleLength, 0);
    return Math.round(sum / sortedCycles.length);
  }, [sortedCycles]);

  const estimatedNextStart = useMemo(() => {
    if (!latestCycle) return null;
    return addDaysToKey(latestCycle.startDate, avgCycleLength);
  }, [latestCycle, avgCycleLength]);

  const calendarStripDays = useMemo(() => {
    const today = getTodayKey();
    const startOffset = -14;
    return Array.from({ length: 42 }, (_, idx) => {
      const dk = addDaysToKey(today, startOffset + idx);
      const isLoggedPeriod = sortedCycles.some((c) => {
        const end = c.endDate || addDaysToKey(c.startDate, (c.periodLength || 5) - 1);
        return dk >= c.startDate && dk <= end;
      });
      const isEstimatedPeriod = Boolean(
        estimatedNextStart &&
          dk >= estimatedNextStart &&
          dk <= addDaysToKey(estimatedNextStart, (latestCycle?.periodLength || 5) - 1)
      );
      return { dateKey: dk, isToday: dk === today, isLoggedPeriod, isEstimatedPeriod };
    });
  }, [sortedCycles, estimatedNextStart, latestCycle?.periodLength]);

  const openCreate = () => {
    setEditing(null);
    setStartDate(getTodayKey());
    setEndDate('');
    setCycleLength(avgCycleLength);
    setPeriodLength(latestCycle?.periodLength || 5);
    setReminderDaysBefore(2);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: MenstrualCycle) => {
    setEditing(c);
    setStartDate(c.startDate);
    setEndDate(c.endDate || '');
    setCycleLength(c.cycleLength);
    setPeriodLength(c.periodLength);
    setReminderDaysBefore(c.reminderDaysBefore ?? 2);
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertMenstrualCycle(
      {
        startDate,
        endDate,
        cycleLength,
        periodLength,
        reminderDaysBefore,
        notes: notes.trim(),
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const handleScheduleEstimateReminder = async () => {
    if (!estimatedNextStart) return;
    const remDate = addDaysToKey(estimatedNextStart, -(latestCycle?.reminderDaysBefore ?? 2));
    await upsertReminder({
      title: discreetReminder ? 'DayMate Personal Wellness Reminder' : 'Estimated Cycle Reminder',
      message: discreetReminder
        ? 'Check your private Women’s Wellness calendar inside DayMate.'
        : `Estimated cycle start date is ${estimatedNextStart}.`,
      time: '09:00',
      date: remDate,
      repeat: 'once',
      sound: 'soft',
      enabled: true,
      snoozedUntil: '',
      status: 'scheduled',
      sourceType: 'cycle',
    });
    setReminderSaved(true);
    setTimeout(() => setReminderSaved(false), 3000);
  };

  // Explicit opt-in gate
  if (!profile?.womensWellnessEnabled) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="space-y-5 p-6 sm:p-8">
          <div className="w-12 h-12 rounded-2xl bg-[var(--dm-blush-soft)] text-[var(--dm-blush)] flex items-center justify-center">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold">Optional Women&apos;s Wellness & Cycle Tracker</h1>
            <p className="text-sm text-[var(--dm-text-muted)] leading-relaxed">
              This feature is completely optional and never enabled automatically. If you choose to activate it, you can log cycle dates, view monthly estimates, and manage discreet private reminders.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--dm-bg-subtle)] space-y-2 text-xs text-[var(--dm-text-muted)]">
            <p className="font-semibold text-[var(--dm-text)] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--dm-accent)]" />
              Privacy & Medical Clarity
            </p>
            <p>• Strictly locked to your authenticated account via Firestore security rules.</p>
            <p>• Never shared publicly, never used for advertising, and exportable or deletable anytime.</p>
            <p>• Cycle dates are simple calendar estimates, not medical diagnoses.</p>
          </div>
          <Button onClick={() => saveProfile({ womensWellnessEnabled: true })}>
            Enable Women&apos;s Wellness Tracking
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Women&apos;s Wellness</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Private menstrual cycle log and estimated next-cycle calendar. Predictions are estimates only, not medical diagnoses.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadTextFile('daymate-cycle-records.json', JSON.stringify(sortedCycles, null, 2), 'application/json')}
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
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Log Cycle
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="space-y-1">
          <p className="text-xs text-[var(--dm-text-muted)]">Average Cycle Length</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{avgCycleLength} days</p>
        </Card>
        <Card className="space-y-1">
          <p className="text-xs text-[var(--dm-text-muted)]">Estimated Next Cycle Start</p>
          <p className="font-mono text-2xl font-bold tabular-nums">
            {estimatedNextStart || 'Log first cycle'}
          </p>
          <p className="text-[11px] text-[var(--dm-text-soft)]">Estimate only · Not a medical diagnosis</p>
        </Card>
        <Card className="space-y-2">
          <p className="text-xs text-[var(--dm-text-muted)] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--dm-accent)]" />
            Discreet Reminders
          </p>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={discreetReminder}
              onChange={(e) => setDiscreetReminder(e.target.checked)}
            />
            <span>Hide cycle details in notification previews</span>
          </label>
          <Button size="sm" variant="secondary" disabled={!estimatedNextStart} onClick={handleScheduleEstimateReminder}>
            <Bell className="w-3.5 h-3.5" />
            Schedule Estimate Alert
          </Button>
          {reminderSaved && <p className="text-xs text-emerald-600 dark:text-emerald-400">Private reminder scheduled.</p>}
        </Card>
      </div>

      {/* 6-Week Calendar Estimate Preview */}
      {sortedCycles.length > 0 && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold">6-Week Cycle Calendar Preview</h2>
              <p className="text-xs text-[var(--dm-text-muted)]">Calendar Estimate · Non-diagnostic personal reference</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--dm-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--dm-blush)]" /> Logged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-[var(--dm-blush)] bg-[var(--dm-blush-soft)]" /> Estimated
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendarStripDays.map((d) => (
              <div
                key={d.dateKey}
                title={d.dateKey}
                className={`h-9 rounded-lg text-[11px] font-mono tabular-nums flex items-center justify-center border ${
                  d.isLoggedPeriod
                    ? 'bg-[var(--dm-blush)] text-white border-[var(--dm-blush)] font-semibold'
                    : d.isEstimatedPeriod
                    ? 'bg-[var(--dm-blush-soft)] text-[var(--dm-blush)] border-dashed border-[var(--dm-blush)]'
                    : d.isToday
                    ? 'border-[var(--dm-accent)] text-[var(--dm-accent)] font-bold bg-[var(--dm-accent-soft)]/30'
                    : 'border-[var(--dm-border)] text-[var(--dm-text-muted)] bg-[var(--dm-bg-subtle)]/50'
                }`}
              >
                {d.dateKey.slice(5)}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Cycle History */}
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Cycle History</h2>
        {sortedCycles.length === 0 ? (
          <p className="text-sm text-[var(--dm-text-muted)] py-4">
            No cycle records saved yet. Add a start date to view estimates and history.
          </p>
        ) : (
          <div className="divide-y divide-[var(--dm-border)]">
            {sortedCycles.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-semibold tabular-nums">
                    {c.startDate} {c.endDate ? `→ ${c.endDate}` : ''}
                  </p>
                  <p className="text-xs text-[var(--dm-text-muted)]">
                    Cycle length: {c.cycleLength}d · Period duration: {c.periodLength}d · Reminder: {c.reminderDaysBefore ?? 2}d before
                  </p>
                  {c.notes && <p className="text-xs text-[var(--dm-text-muted)] mt-1">{c.notes}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Update Cycle Record' : 'Record Cycle Dates'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Period start date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Period end date (optional)</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Cycle length (days)</label>
              <Input type="number" min={15} max={60} value={cycleLength} onChange={(e) => setCycleLength(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Period duration</label>
              <Input type="number" min={1} max={15} value={periodLength} onChange={(e) => setPeriodLength(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Remind before</label>
              <Select value={reminderDaysBefore} onChange={(e) => setReminderDaysBefore(Number(e.target.value))}>
                <option value={3}>3 days before</option>
                <option value={2}>2 days before</option>
                <option value={1}>1 day before</option>
                <option value={0}>Expected start date</option>
                <option value={5}>5 days before</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Private notes (optional)</label>
            <Textarea rows={2} maxLength={600} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update Record' : 'Save Record'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
