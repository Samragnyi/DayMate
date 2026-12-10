import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Bell, Check, Droplets, Moon, Pill, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, getTodayKey } from '../../lib/utils';
import type { ExerciseEntry, MedicineEntry, SelfCareEntry } from '../../types/daymate';
import { Button, Card, CircularProgress, Input, Select } from '../ui/Primitives';

export const WellnessView: React.FC = () => {
  const { profile, wellnessLogs, saveWellnessLog, upsertReminder } = useDayMate();
  const todayKey = getTodayKey();
  const todayLog = wellnessLogs.find((w) => w.date === todayKey);

  const waterMl = todayLog?.waterMl ?? 0;
  const waterTargetMl = todayLog?.waterTargetMl ?? 2200;
  const glassSizeMl = todayLog?.glassSizeMl ?? 250;

  const [targetInput, setTargetInput] = useState(waterTargetMl);
  const [glassInput, setGlassInput] = useState(glassSizeMl);
  const [waterReminderMsg, setWaterReminderMsg] = useState(false);

  const [bedtime, setBedtime] = useState(todayLog?.plannedBedtime || profile?.bedtime || '22:30');
  const [wakeTime, setWakeTime] = useState(todayLog?.wakeUpTime || profile?.wakeUpTime || '06:30');
  const [sleepHours, setSleepHours] = useState(todayLog?.recordedSleepHours ?? 7.5);
  const [sleepQuality, setSleepQuality] = useState<'rested' | 'okay' | 'tired' | 'unset'>(
    todayLog?.sleepQuality || 'rested'
  );
  const [sleepSavedMsg, setSleepSavedMsg] = useState(false);

  useEffect(() => {
    setTargetInput(todayLog?.waterTargetMl ?? 2200);
    setGlassInput(todayLog?.glassSizeMl ?? 250);
    setBedtime(todayLog?.plannedBedtime || profile?.bedtime || '22:30');
    setWakeTime(todayLog?.wakeUpTime || profile?.wakeUpTime || '06:30');
    setSleepHours(todayLog?.recordedSleepHours ?? 7.5);
    setSleepQuality(todayLog?.sleepQuality || 'rested');
  }, [
    todayLog?.waterTargetMl,
    todayLog?.glassSizeMl,
    todayLog?.plannedBedtime,
    todayLog?.wakeUpTime,
    todayLog?.recordedSleepHours,
    todayLog?.sleepQuality,
    profile?.bedtime,
    profile?.wakeUpTime,
  ]);

  // Exercise form
  const [exType, setExType] = useState('Walking');
  const [exMinutes, setExMinutes] = useState(30);
  const [exNotes, setExNotes] = useState('');

  // Self-care form
  const [scTitle, setScTitle] = useState('');
  const [scCat, setScCat] = useState('Skincare');

  // Medicine form (strictly user-entered schedule, never medical advice)
  const [medName, setMedName] = useState('');
  const [medSchedule, setMedSchedule] = useState('After breakfast');
  const [medTime, setMedTime] = useState('08:30');
  const [medNotes, setMedNotes] = useState('');

  const last7Days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysToKey(todayKey, i - 6)), [todayKey]);

  const weeklyExerciseTotal = useMemo(() => {
    return last7Days.reduce((sum, d) => {
      const log = wellnessLogs.find((w) => w.date === d);
      return sum + (log?.exercises || []).reduce((s, e) => s + e.durationMinutes, 0);
    }, 0);
  }, [last7Days, wellnessLogs]);

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterTargetMl)) * 100));

  const addExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const list: ExerciseEntry[] = [...(todayLog?.exercises || [])];
    list.push({
      id: `ex_${Date.now()}`,
      type: exType,
      durationMinutes: Math.max(1, Math.min(600, exMinutes)),
      notes: exNotes.trim(),
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    await saveWellnessLog(todayKey, { exercises: list });
    setExNotes('');
  };

  const addSelfCare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scTitle.trim()) return;
    const list: SelfCareEntry[] = [...(todayLog?.selfCare || [])];
    list.push({
      id: `sc_${Date.now()}`,
      title: scTitle.trim(),
      category: scCat,
      completed: false,
    });
    await saveWellnessLog(todayKey, { selfCare: list });
    setScTitle('');
  };

  const addMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    const list: MedicineEntry[] = [...(todayLog?.medicines || [])];
    list.push({
      id: `med_${Date.now()}`,
      name: medName.trim(),
      scheduleNote: medSchedule.trim(),
      reminderTime: medTime,
      status: 'pending',
      notes: medNotes.trim(),
    });
    await saveWellnessLog(todayKey, { medicines: list });
    await upsertReminder({
      title: `Medication: ${medName.trim()}`,
      message: `${medSchedule.trim()} — User-entered reminder`,
      time: medTime,
      date: todayKey,
      repeat: 'daily',
      sound: profile?.reminderSound || 'chime',
      enabled: true,
      snoozedUntil: '',
      status: 'scheduled',
      sourceType: 'medicine',
      sourceId: todayKey,
    });
    setMedName('');
    setMedNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Calm Visual Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Card className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-xs font-medium text-[var(--dm-accent)]">Personal Wellness Center</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">Nurture body, rest, and calm</h1>
            <p className="text-sm text-[var(--dm-text-muted)] mt-2">
              Track daily hydration, self-logged sleep consistency, movement, personal self-care rituals, and your own medication schedule.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-[var(--dm-bg-subtle)]">
              <p className="text-xs text-[var(--dm-text-muted)]">Hydration</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">{waterPct}%</p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--dm-bg-subtle)]">
              <p className="text-xs text-[var(--dm-text-muted)]">Sleep Logged</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {todayLog?.recordedSleepHours ? `${todayLog.recordedSleepHours}h` : '—'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--dm-bg-subtle)]">
              <p className="text-xs text-[var(--dm-text-muted)]">Movement (7d)</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {(todayLog?.exercises || []).reduce((s, e) => s + e.durationMinutes, 0)}m{' '}
                <span className="text-xs font-normal text-[var(--dm-text-muted)]">/ {weeklyExerciseTotal}m</span>
              </p>
            </div>
          </div>
        </Card>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[var(--dm-border)] bg-[var(--dm-surface)]">
          <img
            src="/src/assets/images/daymate_wellness_botanical_1796657483497.jpg"
            alt="DayMate hydration and calm wellness"
            referrerPolicy="no-referrer"
            className="w-full h-52 lg:h-full object-cover"
          />
        </div>
      </div>

      {/* Water & Sleep Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[var(--dm-sky)]" />
              <h2 className="font-display text-lg font-semibold">Water Tracker</h2>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await upsertReminder({
                  title: 'Hydration Check-in',
                  message: 'Pause for a refreshing glass of water.',
                  time: '11:00',
                  date: todayKey,
                  repeat: 'daily',
                  sound: profile?.reminderSound || 'soft',
                  enabled: true,
                  snoozedUntil: '',
                  status: 'scheduled',
                  sourceType: 'water',
                });
                setWaterReminderMsg(true);
                setTimeout(() => setWaterReminderMsg(false), 2500);
              }}
            >
              <Bell className="w-3.5 h-3.5" />
              Add Daily Reminder
            </Button>
          </div>
          {waterReminderMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">Daily 11:00 AM water reminder scheduled.</p>}

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <CircularProgress percent={waterPct} size={112} label="Goal" />
            <div className="flex-1 space-y-3 w-full">
              <p className="font-mono text-2xl font-bold tabular-nums">
                {waterMl} <span className="text-sm font-normal text-[var(--dm-text-muted)]">/ {waterTargetMl} ml</span>
              </p>
              <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                Remaining today: {Math.max(0, waterTargetMl - waterMl)} ml
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => saveWellnessLog(todayKey, { waterMl: waterMl + glassSizeMl })}>
                  +1 Glass ({glassSizeMl} ml)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => saveWellnessLog(todayKey, { waterMl: Math.max(0, waterMl - glassSizeMl) })}
                >
                  Undo
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--dm-border)]">
            <div>
              <label className="block text-xs text-[var(--dm-text-muted)] mb-1">Daily target (ml)</label>
              <div className="flex gap-2">
                <Input type="number" min={250} max={10000} value={targetInput} onChange={(e) => setTargetInput(Number(e.target.value))} />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const clamped = Math.max(250, Math.min(10000, Math.round(targetInput || 2200)));
                    setTargetInput(clamped);
                    saveWellnessLog(todayKey, { waterTargetMl: clamped });
                  }}
                >
                  Set
                </Button>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--dm-text-muted)] mb-1">Glass size (ml)</label>
              <div className="flex gap-2">
                <Input type="number" min={50} max={2000} value={glassInput} onChange={(e) => setGlassInput(Number(e.target.value))} />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const clamped = Math.max(50, Math.min(2000, Math.round(glassInput || 250)));
                    setGlassInput(clamped);
                    saveWellnessLog(todayKey, { glassSizeMl: clamped });
                  }}
                >
                  Set
                </Button>
              </div>
            </div>
          </div>

          {/* 7-day Hydration History */}
          <div>
            <p className="text-xs text-[var(--dm-text-muted)] mb-2">7-Day Hydration History</p>
            <div className="grid grid-cols-7 gap-2 items-end h-20">
              {last7Days.map((d) => {
                const log = wellnessLogs.find((w) => w.date === d);
                const pct = log ? Math.min(100, Math.round((log.waterMl / Math.max(1, log.waterTargetMl)) * 100)) : 0;
                return (
                  <div key={d} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full bg-[var(--dm-bg-subtle)] rounded-md h-14 flex items-end overflow-hidden">
                      <div className="w-full bg-[var(--dm-sky)] rounded-md transition-all" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--dm-text-muted)]">{d.slice(-2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Sleep Tracker */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon className="w-5 h-5 text-[var(--dm-accent)]" />
              <h2 className="font-display text-lg font-semibold">Sleep Schedule</h2>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                upsertReminder({
                  title: 'Bedtime Wind-down',
                  message: 'Time to dim screens and prepare for restful sleep.',
                  time: bedtime,
                  date: todayKey,
                  repeat: 'daily',
                  sound: 'soft',
                  enabled: true,
                  snoozedUntil: '',
                  status: 'scheduled',
                  sourceType: 'sleep',
                })
              }
            >
              <Bell className="w-3.5 h-3.5" />
              Bedtime Alert
            </Button>
          </div>
          <p className="text-xs text-[var(--dm-text-muted)]">
            Self-logged sleep schedule and consistency tracker (not a medical-grade sleep diagnostic).
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Planned bedtime</label>
              <Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Wake-up time</label>
              <Input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Recorded sleep (hours)</label>
              <Input
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Morning feeling</label>
              <Select value={sleepQuality} onChange={(e) => setSleepQuality(e.target.value as typeof sleepQuality)}>
                <option value="rested">Rested</option>
                <option value="okay">Okay</option>
                <option value="tired">Tired</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={async () => {
                await saveWellnessLog(todayKey, {
                  plannedBedtime: bedtime,
                  wakeUpTime: wakeTime,
                  recordedSleepHours: sleepHours,
                  sleepQuality,
                });
                setSleepSavedMsg(true);
                setTimeout(() => setSleepSavedMsg(false), 2500);
              }}
            >
              Save Sleep Record
            </Button>
            {sleepSavedMsg && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400">Sleep record saved</span>
            )}
          </div>

          <div className="pt-2 border-t border-[var(--dm-border)]">
            <p className="text-xs text-[var(--dm-text-muted)] mb-2">7-Day Recorded Sleep Hours</p>
            <div className="grid grid-cols-7 gap-2 items-end h-20">
              {last7Days.map((d) => {
                const log = wellnessLogs.find((w) => w.date === d);
                const hrs = log?.recordedSleepHours ?? 0;
                const pct = Math.min(100, Math.round((hrs / 10) * 100));
                return (
                  <div key={d} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full bg-[var(--dm-bg-subtle)] rounded-md h-14 flex items-end overflow-hidden" title={`${hrs}h`}>
                      <div className="w-full bg-[var(--dm-accent)] rounded-md transition-all" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--dm-text-muted)]">{d.slice(-2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* Exercise, Self-Care, and Medication Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exercise Tracker */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display text-lg font-semibold">Exercise Log</h2>
          </div>
          <form onSubmit={addExercise} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <Select value={exType} onChange={(e) => setExType(e.target.value)}>
                <option value="Walking">Walking</option>
                <option value="Running">Running</option>
                <option value="Gym">Gym</option>
                <option value="Yoga">Yoga</option>
                <option value="Stretching">Stretching</option>
                <option value="Other">Other</option>
              </Select>
              <Input
                type="number"
                min={1}
                max={600}
                value={exMinutes}
                onChange={(e) => setExMinutes(Number(e.target.value))}
                placeholder="Minutes"
              />
            </div>
            <div className="flex gap-2">
              <Input value={exNotes} onChange={(e) => setExNotes(e.target.value)} placeholder="Notes (optional)" />
              <Button type="submit" size="sm">
                <Plus className="w-4 h-4" />
                Log
              </Button>
            </div>
          </form>
          <div className="space-y-2">
            {(todayLog?.exercises || []).map((ex) => (
              <div key={ex.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <div>
                  <p className="font-medium">{ex.type} · {ex.durationMinutes} min</p>
                  {ex.notes && <p className="text-[var(--dm-text-muted)]">{ex.notes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    saveWellnessLog(todayKey, {
                      exercises: (todayLog?.exercises || []).filter((x) => x.id !== ex.id),
                    })
                  }
                  className="text-red-500 cursor-pointer"
                  aria-label="Remove exercise"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Self-care Tracker */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--dm-blush)]" />
            <h2 className="font-display text-lg font-semibold">Self-Care Tracker</h2>
          </div>
          <form onSubmit={addSelfCare} className="space-y-2.5">
            <Select value={scCat} onChange={(e) => setScCat(e.target.value)}>
              <option value="Skincare">Skincare</option>
              <option value="Bathing">Bathing</option>
              <option value="Hair care">Hair care</option>
              <option value="Relaxation">Relaxation</option>
              <option value="Breaks">Mindful break</option>
              <option value="Personal wellness">Personal wellness</option>
            </Select>
            <div className="flex gap-2">
              <Input
                value={scTitle}
                onChange={(e) => setScTitle(e.target.value)}
                placeholder="e.g., Evening skincare routine"
                required
              />
              <Button type="submit" size="sm">Add</Button>
            </div>
          </form>
          <div className="space-y-2">
            {(todayLog?.selfCare || []).map((sc) => (
              <div key={sc.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <button
                  type="button"
                  onClick={() =>
                    saveWellnessLog(todayKey, {
                      selfCare: (todayLog?.selfCare || []).map((x) =>
                        x.id === sc.id ? { ...x, completed: !x.completed } : x
                      ),
                    })
                  }
                  className="flex items-center gap-2 cursor-pointer text-left"
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center ${
                      sc.completed ? 'bg-[var(--dm-accent)] border-[var(--dm-accent)] text-white' : 'border-[var(--dm-border-strong)]'
                    }`}
                  >
                    {sc.completed && <Check className="w-3 h-3" />}
                  </span>
                  <span className={sc.completed ? 'line-through text-[var(--dm-text-soft)]' : ''}>
                    {sc.title} ({sc.category})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveWellnessLog(todayKey, {
                      selfCare: (todayLog?.selfCare || []).filter((x) => x.id !== sc.id),
                    })
                  }
                  className="text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* User-entered Medicine Reminders */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-[var(--dm-accent)]" />
            <h2 className="font-display text-lg font-semibold">Medicine Schedule</h2>
          </div>
          <p className="text-xs text-[var(--dm-text-muted)]">
            Store your own personal medication schedule and reminder times. DayMate never recommends medicines or dosages.
          </p>
          <form onSubmit={addMedicine} className="space-y-2.5">
            <Input
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              placeholder="Medicine or vitamin name"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={medSchedule}
                onChange={(e) => setMedSchedule(e.target.value)}
                placeholder="Schedule note"
              />
              <Input type="time" value={medTime} onChange={(e) => setMedTime(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Input value={medNotes} onChange={(e) => setMedNotes(e.target.value)} placeholder="Notes (optional)" />
              <Button type="submit" size="sm">Add</Button>
            </div>
          </form>
          <div className="space-y-2">
            {(todayLog?.medicines || []).map((m) => (
              <div key={m.id} className="p-2.5 rounded-xl bg-[var(--dm-bg-subtle)] text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{m.name} · {m.reminderTime}</span>
                  <button
                    type="button"
                    onClick={() =>
                      saveWellnessLog(todayKey, {
                        medicines: (todayLog?.medicines || []).filter((x) => x.id !== m.id),
                      })
                    }
                    className="text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[var(--dm-text-muted)]">{m.scheduleNote}</p>
                <div className="flex gap-1.5">
                  {(['taken', 'skipped', 'pending'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        saveWellnessLog(todayKey, {
                          medicines: (todayLog?.medicines || []).map((x) =>
                            x.id === m.id ? { ...x, status: st } : x
                          ),
                        })
                      }
                      className={`px-2 py-1 rounded-md capitalize cursor-pointer ${
                        m.status === st
                          ? 'bg-[var(--dm-accent)] text-white'
                          : 'bg-[var(--dm-surface)] text-[var(--dm-text-muted)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
