import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Bell, Check, Droplets, Moon, Pill, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, formatTime12, getTodayKey, parseDateKey } from '../../lib/utils';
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
  const [bedtimeAlertMsg, setBedtimeAlertMsg] = useState(false);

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

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterTargetMl)) * 100));

  const loggedSleepHours = todayLog?.recordedSleepHours ?? 0;
  const wholeHours = Math.floor(loggedSleepHours);
  const minsPart = Math.round((loggedSleepHours - wholeHours) * 60);
  const sleepReadout =
    loggedSleepHours > 0 ? `${wholeHours}h ${String(minsPart).padStart(2, '0')}m` : 'Not logged';

  const sleepScore = useMemo(() => {
    if (loggedSleepHours <= 0) return 0;
    const durationScore = Math.min(75, Math.round((loggedSleepHours / 8) * 75));
    const feelingBonus =
      sleepQuality === 'rested' ? 25 : sleepQuality === 'okay' ? 18 : sleepQuality === 'tired' ? 8 : 15;
    return Math.min(100, durationScore + feelingBonus);
  }, [loggedSleepHours, sleepQuality]);

  const sleepConsistencyPct = useMemo(() => {
    const loggedDays = last7Days.filter((d) => {
      const log = wellnessLogs.find((w) => w.date === d);
      return (log?.recordedSleepHours ?? 0) >= 6.5;
    }).length;
    return Math.round((loggedDays / 7) * 100);
  }, [last7Days, wellnessLogs]);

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
      {/* Screen 3 Hero + 3-Up Stats + Sleep Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Main Sleep Night-Sky Card (matches Screen 3 top + sub-cards) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="rounded-3xl dm-hero-gradient text-white p-6 relative overflow-hidden">
            {/* Crescent Moon & Twinkling Stars */}
            <svg
              viewBox="0 0 220 140"
              fill="none"
              aria-hidden="true"
              className="absolute right-2 top-2 w-48 h-32 opacity-25 pointer-events-none"
            >
              <path
                d="M170 22C155 24 144 37 144 52C144 69 158 83 175 83C181 83 186 81 190 79C182 91 168 97 154 94C135 90 123 71 127 52C131 33 150 20 170 22Z"
                fill="white"
                className="dm-float-slow"
              />
              <circle cx="96" cy="28" r="2.5" fill="white" className="dm-twinkle" />
              <circle cx="122" cy="18" r="2" fill="white" className="dm-twinkle" />
              <circle cx="54" cy="40" r="2.2" fill="white" className="dm-twinkle" />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-white/90" />
                  <span className="text-xs font-semibold tracking-wide text-white/90">Sleep &amp; Rest</span>
                </div>
                <p className="text-xs text-white/80">Last night</p>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                  {sleepReadout}
                </p>
                <div className="flex items-center gap-2 text-xs font-medium text-white/95">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      sleepQuality === 'rested'
                        ? 'bg-[#7CE555]'
                        : sleepQuality === 'okay'
                        ? 'bg-amber-300'
                        : 'bg-white/70'
                    }`}
                  />
                  <span className="capitalize">
                    {loggedSleepHours > 0 ? (sleepQuality === 'unset' ? 'Logged' : sleepQuality) : 'Tap below to log'}
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <CircularProgress
                  percent={sleepScore}
                  size={108}
                  strokeWidth={10}
                  variant="hero"
                  centerNode={
                    <div className="text-center">
                      <p className="font-display text-2xl font-bold tabular-nums text-white">{sleepScore}</p>
                      <p className="text-[10px] text-white/80">Rest score</p>
                    </div>
                  }
                />
              </div>
            </div>
          </div>

          {/* 3 Crisp Sleep Stats Sub-Row */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4 space-y-1 dm-card-lift">
              <p className="text-[11px] font-medium text-[var(--dm-text-muted)]">Bedtime</p>
              <p className="font-display text-base sm:text-lg font-bold tabular-nums">
                {formatTime12(bedtime)}
              </p>
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">Planned</p>
            </Card>
            <Card className="p-4 space-y-1 dm-card-lift">
              <p className="text-[11px] font-medium text-[var(--dm-text-muted)]">Wake-up</p>
              <p className="font-display text-base sm:text-lg font-bold tabular-nums">
                {formatTime12(wakeTime)}
              </p>
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">Target</p>
            </Card>
            <Card className="p-4 space-y-1 dm-card-lift">
              <p className="text-[11px] font-medium text-[var(--dm-text-muted)]">Consistency</p>
              <p className="font-display text-base sm:text-lg font-bold tabular-nums">
                {sleepConsistencyPct}%
              </p>
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                {sleepConsistencyPct >= 70 ? 'Good' : 'Building'}
              </p>
            </Card>
          </div>

          {/* Pale-Lavender Insights Card (Screen 3 match) */}
          <div className="rounded-3xl dm-lavender-tint p-5 flex items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h2 className="font-display text-base font-bold text-[var(--dm-text)]">Insights</h2>
              <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">
                {loggedSleepHours >= 7
                  ? `You logged ${sleepReadout} of rest. Keeping a steady ${formatTime12(bedtime)} wind-down supports calmer mornings.`
                  : 'Log your self-reported sleep hours below to track how your bedtime rhythm affects daily energy.'}
              </p>
              <p className="text-[10px] text-[var(--dm-text-soft)]">
                Self-logged personal sleep summary (not a medical diagnostic).
              </p>
            </div>
            <div className="w-28 h-24 sm:w-36 sm:h-28 rounded-2xl overflow-hidden border border-[var(--dm-border)]/70 shrink-0 bg-[#f2eefd] dm-float-slow">
              <img
                src="/src/assets/images/sleep_rest_lavender_1798534658742.jpg"
                alt="Restful sleep illustration"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Sleep Consistency Chart + Editable Sleep Form */}
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Sleep Schedule &amp; Consistency</h2>
              <p className="text-xs text-[var(--dm-text-muted)]">Update last night&apos;s hours and bedtime alert</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await upsertReminder({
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
                });
                setBedtimeAlertMsg(true);
                setTimeout(() => setBedtimeAlertMsg(false), 2500);
              }}
            >
              <Bell className="w-3.5 h-3.5" />
              Alert
            </Button>
          </div>
          {bedtimeAlertMsg && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">Daily bedtime alert scheduled.</p>
          )}

          {/* 7-day Sleep Consistency vertical periwinkle bars */}
          <div className="rounded-2xl bg-[var(--dm-bg-subtle)] p-4 flex items-end justify-between gap-4">
            <div className="space-y-1 shrink-0">
              <p className="text-xs text-[var(--dm-text-muted)]">Sleep consistency</p>
              <p className="font-display text-2xl font-bold tabular-nums">{sleepConsistencyPct}%</p>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {sleepConsistencyPct >= 70 ? 'Good' : 'Steady'}
              </p>
            </div>
            <div className="flex-1 grid grid-cols-7 gap-2 items-end h-20">
              {last7Days.map((d) => {
                const log = wellnessLogs.find((w) => w.date === d);
                const hrs = log?.recordedSleepHours ?? 0;
                const pct = Math.min(100, Math.round((hrs / 10) * 100));
                const letter = parseDateKey(d).toLocaleDateString(undefined, { weekday: 'narrow' });
                return (
                  <div key={d} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      className="w-2.5 sm:w-3 bg-[var(--dm-surface)] rounded-full h-14 flex items-end overflow-hidden"
                      title={`${d}: ${hrs}h`}
                    >
                      <div
                        className="w-full bg-[var(--dm-accent)] rounded-full transition-all duration-300"
                        style={{ height: `${Math.max(hrs > 0 ? 15 : 6, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[var(--dm-text-muted)]">{letter}</span>
                  </div>
                );
              })}
            </div>
          </div>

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
        </Card>
      </div>

      {/* Water Tracker Card */}
      <Card className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-500 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">Hydration Tracker</h2>
              <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                {waterMl} / {waterTargetMl} ml today · {Math.max(0, waterTargetMl - waterMl)} ml remaining
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex items-center gap-5">
            <CircularProgress percent={waterPct} size={108} label="Goal" />
            <div className="space-y-2.5">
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
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    min={250}
                    max={10000}
                    value={targetInput}
                    onChange={(e) => setTargetInput(Number(e.target.value))}
                    className="h-8 text-xs"
                    aria-label="Daily target ml"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const clamped = Math.max(250, Math.min(10000, Math.round(targetInput || 2200)));
                      setTargetInput(clamped);
                      saveWellnessLog(todayKey, { waterTargetMl: clamped });
                    }}
                    className="h-8 px-2.5"
                  >
                    Target
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    min={50}
                    max={2000}
                    value={glassInput}
                    onChange={(e) => setGlassInput(Number(e.target.value))}
                    className="h-8 text-xs"
                    aria-label="Glass size ml"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const clamped = Math.max(50, Math.min(2000, Math.round(glassInput || 250)));
                      setGlassInput(clamped);
                      saveWellnessLog(todayKey, { glassSizeMl: clamped });
                    }}
                    className="h-8 px-2.5"
                  >
                    Glass
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs text-[var(--dm-text-muted)] mb-2">7-Day Hydration History</p>
            <div className="grid grid-cols-7 gap-2 items-end h-20">
              {last7Days.map((d) => {
                const log = wellnessLogs.find((w) => w.date === d);
                const pct = log ? Math.min(100, Math.round((log.waterMl / Math.max(1, log.waterTargetMl)) * 100)) : 0;
                const letter = parseDateKey(d).toLocaleDateString(undefined, { weekday: 'narrow' });
                return (
                  <div key={d} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-3 sm:w-3.5 bg-[var(--dm-bg-subtle)] rounded-full h-14 flex items-end overflow-hidden" title={`${d}: ${pct}%`}>
                      <div className="w-full bg-[var(--dm-sky)] rounded-full transition-all" style={{ height: `${Math.max(pct > 0 ? 12 : 4, pct)}%` }} />
                    </div>
                    <span className="text-[10px] font-medium text-[var(--dm-text-muted)]">{letter}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Exercise, Self-Care, and Medication Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exercise Tracker */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </span>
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
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-pink-100 dark:bg-pink-500/20 text-pink-500 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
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
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      sc.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-[var(--dm-border-strong)]'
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
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-500/20 text-[#7462EE] flex items-center justify-center shrink-0">
              <Pill className="w-4 h-4" />
            </span>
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
