import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Bell,
  Camera,
  Check,
  Clock,
  Droplets,
  Edit3,
  Eye,
  Heart,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Target,
  Timer,
  Wind,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { loadLocalPhoto } from '../../lib/localPhotoStore';
import { formatFileSize, formatTimestampReadable } from '../../lib/photoValidation';
import { DAILY_ENCOURAGEMENTS } from '../../lib/templates';
import {
  formatDateReadable,
  formatTime12,
  getCategoryAccent,
  getGreeting,
  getTodayKey,
  isActivityScheduledOnDate,
  timeToMinutes,
} from '../../lib/utils';
import type { AppRoute, MoodType, PhotoProof, RoutineActivity } from '../../types/daymate';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { QuickProofModal } from '../modals/QuickProofModal';
import { Button, Card, CircularProgress, Input, Modal, Select } from '../ui/Primitives';

const DashboardProofPreview: React.FC<{ proof: PhotoProof }> = ({ proof }) => {
  const [src, setSrc] = useState<string>(proof.imageUrl?.startsWith('http') ? proof.imageUrl : '');

  useEffect(() => {
    let active = true;
    if (proof.imageUrl?.startsWith('local://')) {
      loadLocalPhoto(proof.id).then((dataUrl) => {
        if (active && dataUrl) setSrc(dataUrl);
      });
    } else if (proof.imageUrl) {
      setSrc(proof.imageUrl);
    }
    return () => {
      active = false;
    };
  }, [proof.id, proof.imageUrl]);

  if (!src) {
    return (
      <div className="w-full h-56 rounded-2xl bg-[var(--dm-bg-subtle)] flex flex-col items-center justify-center text-xs text-[var(--dm-text-soft)]">
        <Camera className="w-6 h-6 mb-1" />
        <span>Loading photo...</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={proof.activityTitle}
      referrerPolicy="no-referrer"
      className="w-full max-h-80 rounded-2xl object-cover"
    />
  );
};

interface DashboardViewProps {
  onNavigate: (route: AppRoute) => void;
  onOpenNewRoutine: () => void;
  onOpenNewTask: () => void;
  onOpenNewGoal: () => void;
  onOpenNewReminder: () => void;
}

const BREATH_CYCLE_SECONDS = 14; // 4s inhale + 4s hold + 6s exhale
function getBreathCue(remainingSeconds: number): { label: string; hint: string } {
  const elapsed = (120 - remainingSeconds) % BREATH_CYCLE_SECONDS;
  if (elapsed < 4) return { label: 'Inhale gently', hint: 'Breathe in slowly through your nose' };
  if (elapsed < 8) return { label: 'Hold softly', hint: 'Let your shoulders drop and relax' };
  return { label: 'Exhale slowly', hint: 'Release tension out with a long breath' };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenNewRoutine,
  onOpenNewTask,
  onOpenNewGoal,
  onOpenNewReminder,
}) => {
  const {
    profile,
    theme,
    setTheme,
    activities,
    completions,
    goals,
    habits,
    reminders,
    wellnessLogs,
    focusSessions,
    proofs,
    notifications,
    reflections,
    setActivityCompletion,
    upsertActivity,
    upsertGoal,
    saveWellnessLog,
    saveReflection,
    markNotificationRead,
  } = useDayMate();

  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [proofTarget, setProofTarget] = useState<RoutineActivity | null>(null);
  const [replaceProofTarget, setReplaceProofTarget] = useState<PhotoProof | null>(null);
  const [proofModalOpen, setProofModalOpen] = useState(false);
  const [previewProofId, setPreviewProofId] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<RoutineActivity | null>(null);
  const [rescheduleStart, setRescheduleStart] = useState('');
  const [rescheduleEnd, setRescheduleEnd] = useState('');
  const [detailTarget, setDetailTarget] = useState<RoutineActivity | null>(null);

  // Interactive 2-Minute Guided Breathing State ("Mindful Moment")
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingSecondsLeft, setBreathingSecondsLeft] = useState(120);
  const [breathingCompletedToday, setBreathingCompletedToday] = useState(false);

  useEffect(() => {
    if (!breathingActive) return;
    const id = window.setInterval(() => {
      setBreathingSecondsLeft((prev) => {
        if (prev <= 1) {
          setBreathingActive(false);
          setBreathingCompletedToday(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathingActive]);

  const previewProof = useMemo(
    () => (previewProofId ? proofs.find((p) => p.id === previewProofId) || null : null),
    [proofs, previewProofId]
  );

  const todayKey = getTodayKey(now);
  const todayReflection = reflections.find((r) => r.date === todayKey);
  const [reflectionMood, setReflectionMood] = useState<MoodType>(todayReflection?.mood || 'peaceful');
  const [reflectionNote, setReflectionNote] = useState(todayReflection?.highlight || '');
  const [reflectionSavedMsg, setReflectionSavedMsg] = useState(false);

  useEffect(() => {
    if (todayReflection) {
      setReflectionMood(todayReflection.mood);
      setReflectionNote(todayReflection.highlight || '');
    }
  }, [todayReflection?.id, todayReflection?.mood, todayReflection?.highlight]);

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

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todaysSchedule = useMemo(() => {
    return activities
      .filter((a) => isActivityScheduledOnDate(a, todayKey))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [activities, todayKey]);

  const completionMap = useMemo(() => {
    const map = new Map<string, (typeof completions)[number]>();
    completions.filter((c) => c.date === todayKey).forEach((c) => map.set(c.activityId, c));
    return map;
  }, [completions, todayKey]);

  const stats = useMemo(() => {
    let completed = 0;
    let missed = 0;
    let upcoming = 0;
    let pending = 0;
    for (const act of todaysSchedule) {
      const comp = completionMap.get(act.id);
      if (comp?.status === 'completed_with_photo' || comp?.status === 'completed_without_photo') {
        completed += 1;
      } else if (comp?.status === 'skipped') {
        pending += 0;
      } else if (comp?.status === 'missed' || timeToMinutes(act.endTime) < currentMinutes) {
        missed += 1;
      } else if (timeToMinutes(act.startTime) > currentMinutes) {
        upcoming += 1;
        pending += 1;
      } else {
        pending += 1;
      }
    }
    const total = todaysSchedule.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, missed, upcoming, pending, total, pct };
  }, [todaysSchedule, completionMap, currentMinutes]);

  const nextActivity = useMemo(() => {
    return todaysSchedule.find((act) => {
      const comp = completionMap.get(act.id);
      const done =
        comp?.status === 'completed_with_photo' ||
        comp?.status === 'completed_without_photo' ||
        comp?.status === 'skipped';
      return !done && timeToMinutes(act.endTime) >= currentMinutes;
    });
  }, [todaysSchedule, completionMap, currentMinutes]);

  const countdownText = useMemo(() => {
    if (!nextActivity) return '';
    const diff = timeToMinutes(nextActivity.startTime) - currentMinutes;
    if (diff <= 0) return 'Happening now';
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return h > 0 ? `Starts in ${h}h ${m}m` : `Starts in ${m}m`;
  }, [nextActivity, currentMinutes]);

  const todayWellness = wellnessLogs.find((w) => w.date === todayKey);
  const waterMl = todayWellness?.waterMl ?? 0;
  const waterTargetMl = todayWellness?.waterTargetMl ?? 2200;
  const glassSizeMl = todayWellness?.glassSizeMl ?? 250;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterTargetMl)) * 100));

  const todayFocusMinutes = focusSessions
    .filter((s) => s.date === todayKey && s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const todayExerciseMinutes = (todayWellness?.exercises || []).reduce((s, e) => s + e.durationMinutes, 0);
  const activeMinutesToday = todayFocusMinutes + todayExerciseMinutes;
  const activeMinutesPct = Math.min(100, Math.round((activeMinutesToday / 60) * 100));

  const sleepHoursToday = todayWellness?.recordedSleepHours ?? 0;
  const sleepPct = Math.min(100, Math.round((sleepHoursToday / 8) * 100));

  const habitsCompletedToday = habits.filter((h) => (h.completedDates || []).includes(todayKey)).length;
  const habitPct = habits.length > 0 ? Math.round((habitsCompletedToday / habits.length) * 100) : stats.pct;

  // Holistic Daily Rhythm Score (0–100) across active pillars
  const dailyScore = useMemo(() => {
    const factors: number[] = [];
    if (stats.total > 0) factors.push(stats.pct);
    if (habits.length > 0) factors.push(habitPct);
    factors.push(waterPct);
    if (sleepHoursToday > 0) factors.push(sleepPct);
    if (activeMinutesToday > 0) factors.push(activeMinutesPct);
    if (factors.length === 0) return 0;
    return Math.round(factors.reduce((a, b) => a + b, 0) / factors.length);
  }, [stats.total, stats.pct, habits.length, habitPct, waterPct, sleepHoursToday, sleepPct, activeMinutesToday, activeMinutesPct]);

  const scoreQuality =
    dailyScore >= 80
      ? { label: 'Excellent', dot: 'bg-[#7CE555]' }
      : dailyScore >= 50
      ? { label: 'On track', dot: 'bg-amber-300' }
      : { label: 'Gentle start', dot: 'bg-white/70' };

  const activeRemindersCount = reminders.filter((r) => r.enabled && r.status !== 'completed').length;
  const unreadNotifs = notifications.filter((n) => !n.read);

  const displayName = profile?.preferredName || profile?.name || 'Friend';
  const greeting = getGreeting(now);
  const formattedDay = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const dailyMessage = DAILY_ENCOURAGEMENTS[now.getDate() % DAILY_ENCOURAGEMENTS.length];

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    await upsertActivity(
      {
        title: rescheduleTarget.title,
        description: rescheduleTarget.description,
        category: rescheduleTarget.category,
        startTime: rescheduleStart,
        endTime: rescheduleEnd,
        date: rescheduleTarget.date,
        repeatFrequency: rescheduleTarget.repeatFrequency,
        weekdays: rescheduleTarget.weekdays,
        reminderEnabled: rescheduleTarget.reminderEnabled,
        reminderMinutesBefore: rescheduleTarget.reminderMinutesBefore,
        priority: rescheduleTarget.priority,
        notes: rescheduleTarget.notes,
        requirePhotoProof: rescheduleTarget.requirePhotoProof,
        paused: rescheduleTarget.paused,
        order: rescheduleTarget.order,
      },
      rescheduleTarget.id
    );
    await setActivityCompletion(rescheduleTarget, todayKey, 'rescheduled', {
      rescheduledTo: `${rescheduleStart}-${rescheduleEnd}`,
    });
    setRescheduleTarget(null);
  };

  const breathCue = getBreathCue(breathingSecondsLeft);
  const breathMins = Math.floor(breathingSecondsLeft / 60);
  const breathSecs = String(breathingSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* A. Editorial Greeting Row (matching clean calm top of Screen 1) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] shadow-xs shrink-0 dm-float-slow">
            <img
              src={profile?.photoUrl || '/src/assets/images/daymate_overview_avatar_1798534659580.jpg'}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--dm-text-muted)] truncate">
              {greeting}, {displayName} · {formattedDay}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--dm-text)] mt-0.5">
              Here&apos;s your day overview
            </h1>
            <p className="text-xs text-[var(--dm-text-muted)] mt-1 line-clamp-1">{dailyMessage}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <ThemeSwitcher theme={theme} onChange={setTheme} compact />
          <div ref={notifRef} className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Toggle notification center"
              className="rounded-full h-9 px-3"
            >
              <Bell className="w-4 h-4" />
              <span className="tabular-nums">{unreadNotifs.length}</span>
            </Button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] dm-card rounded-2xl p-4 z-40 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display font-semibold text-sm">Notifications</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('reminders');
                    }}
                    className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer"
                  >
                    Open Reminders
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[var(--dm-text-muted)] py-2">No recent alerts yet.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs cursor-pointer ${
                          n.read
                            ? 'border-[var(--dm-border)] opacity-75'
                            : 'border-[var(--dm-accent)]/40 bg-[var(--dm-accent-soft)]/30'
                        }`}
                      >
                        <p className="font-medium text-[var(--dm-text)]">{n.title}</p>
                        <p className="text-[var(--dm-text-muted)] mt-0.5">{n.body}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* B. Signature Periwinkle Daily Score Hero + Next Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-3xl dm-hero-gradient text-white p-6 relative overflow-hidden flex items-center justify-between gap-4">
          {/* Soft decorative botanical arcs */}
          <svg
            viewBox="0 0 180 140"
            fill="none"
            aria-hidden="true"
            className="absolute -right-4 -bottom-4 w-44 h-36 opacity-15 pointer-events-none"
          >
            <path d="M160 12C120 26 96 62 94 110C132 100 158 64 160 12Z" fill="white" />
            <circle cx="48" cy="24" r="22" fill="white" fillOpacity="0.4" />
          </svg>

          <div className="relative z-10 space-y-2 min-w-0">
            <p className="text-xs font-medium text-white/85">Daily Rhythm Score</p>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight">
                {dailyScore}
              </span>
              <span className="text-sm font-medium text-white/75">/ 100</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-white/95">
              <span className={`w-2 h-2 rounded-full ${scoreQuality.dot}`} aria-hidden="true" />
              <span>{scoreQuality.label}</span>
            </div>
            <p className="text-xs text-white/80 tabular-nums pt-0.5">
              {stats.completed}/{stats.total} routine blocks · {stats.pending} pending
            </p>
          </div>

          <div className="relative z-10 shrink-0">
            <CircularProgress
              percent={dailyScore}
              size={112}
              strokeWidth={10}
              variant="hero"
              centerNode={
                <motion.div
                  animate={{ scale: [1, 1.12, 1] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center"
                >
                  <Heart className="w-6 h-6 text-white fill-white" />
                </motion.div>
              }
            />
          </div>
        </div>

        <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
          {nextActivity ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--dm-accent)]">
                    Next Activity · {countdownText}
                  </p>
                  <h2 className="font-display text-xl font-bold mt-0.5 truncate">{nextActivity.title}</h2>
                  <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                    {formatTime12(nextActivity.startTime)} – {formatTime12(nextActivity.endTime)} · {nextActivity.category}
                    {nextActivity.reminderEnabled ? ' · Reminder on' : ''}
                    {nextActivity.requirePhotoProof ? ' · Photo proof required' : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {nextActivity.requirePhotoProof ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setReplaceProofTarget(null);
                        setProofTarget(nextActivity);
                        setProofModalOpen(true);
                      }}
                    >
                      <Camera className="w-4 h-4" />
                      Complete with Photo
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => setActivityCompletion(nextActivity, todayKey, 'completed_without_photo')}
                    >
                      <Check className="w-4 h-4" />
                      Mark Done
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRescheduleTarget(nextActivity);
                      setRescheduleStart(nextActivity.startTime);
                      setRescheduleEnd(nextActivity.endTime);
                    }}
                  >
                    Reschedule
                  </Button>
                </div>
              </div>
              {nextActivity.description && (
                <p className="text-xs text-[var(--dm-text-muted)] line-clamp-2">{nextActivity.description}</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--dm-accent)]">Next Activity</p>
                <h2 className="font-display text-xl font-bold mt-0.5">
                  {todaysSchedule.length === 0 ? 'Your schedule is open' : 'All caught up for today'}
                </h2>
                <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                  {todaysSchedule.length === 0
                    ? 'Add your first routine block or apply a starter template.'
                    : 'Take a mindful breath, hydrate, or enjoy quiet rest.'}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => onNavigate('routine')}>
                Open Routine
              </Button>
            </div>
          )}

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--dm-border)]">
            <Button size="sm" onClick={onOpenNewRoutine}>
              <Plus className="w-3.5 h-3.5" />
              Routine
            </Button>
            <Button size="sm" variant="secondary" onClick={onOpenNewTask}>
              <Plus className="w-3.5 h-3.5" />
              Task
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenNewGoal}>
              <Target className="w-3.5 h-3.5" />
              Goal
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenNewReminder}>
              <Bell className="w-3.5 h-3.5" />
              Reminder
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReplaceProofTarget(null);
                setProofTarget(null);
                setProofModalOpen(true);
              }}
            >
              <Camera className="w-3.5 h-3.5" />
              Upload Photo
            </Button>
          </div>
        </Card>
      </div>

      {/* C. "Today at a glance" 4-up Mini Metric Grid + "Mindful Moment" Pale-Lavender Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-base font-bold text-[var(--dm-text)]">Today at a glance</h2>
            <button
              type="button"
              onClick={() => onNavigate('wellness')}
              className="text-xs font-medium text-[var(--dm-accent)] hover:underline cursor-pointer"
            >
              Edit goals
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {/* Tile 1: Routine Blocks */}
            <button
              type="button"
              onClick={() => onNavigate('routine')}
              className="dm-card dm-card-lift rounded-2xl p-4 text-left space-y-3 hover:border-[var(--dm-accent)]/50 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-500/20 text-[#7462EE] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <span className="text-xs font-medium text-[var(--dm-text-muted)] truncate">Routine Blocks</span>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[var(--dm-text)]">
                  {stats.completed}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-soft)]">
                  /{stats.total || 0} planned
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#7462EE] transition-all duration-300"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </button>

            {/* Tile 2: Active & Focus Minutes */}
            <button
              type="button"
              onClick={() => onNavigate('focus')}
              className="dm-card dm-card-lift rounded-2xl p-4 text-left space-y-3 hover:border-rose-400/50 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0">
                  <Timer className="w-4 h-4" />
                </span>
                <span className="text-xs font-medium text-[var(--dm-text-muted)] truncate">Active Minutes</span>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[var(--dm-text)]">
                  {activeMinutesToday}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-soft)]">/60 min</p>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${activeMinutesPct}%` }}
                />
              </div>
            </button>

            {/* Tile 3: Hydration (with quick +glass tap) */}
            <div className="dm-card dm-card-lift rounded-2xl p-4 space-y-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('wellness')}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
                >
                  <span className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-500 flex items-center justify-center shrink-0">
                    <Droplets className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-medium text-[var(--dm-text-muted)] truncate">Water</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveWellnessLog(todayKey, { waterMl: waterMl + glassSizeMl })}
                  className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer shrink-0"
                >
                  +{glassSizeMl}ml
                </button>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[var(--dm-text)]">
                  {waterMl}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-soft)]">
                  /{waterTargetMl} ml
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
            </div>

            {/* Tile 4: Sleep Logged */}
            <button
              type="button"
              onClick={() => onNavigate('wellness')}
              className="dm-card dm-card-lift rounded-2xl p-4 text-left space-y-3 hover:border-amber-400/50 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                  <Moon className="w-4 h-4" />
                </span>
                <span className="text-xs font-medium text-[var(--dm-text-muted)] truncate">Sleep Rest</span>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[var(--dm-text)]">
                  {sleepHoursToday > 0 ? `${sleepHoursToday}h` : '—'}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-soft)]">/8h target</p>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${sleepPct}%` }}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Mindful Moment Lavender Card (interactive 2-minute guided breathing break) */}
        <div className="lg:col-span-5 rounded-3xl dm-lavender-tint p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--dm-accent)]">
                <Wind className="w-4 h-4 shrink-0" />
                <span>Mindful Moment</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[var(--dm-text)]">
                {breathingOpen ? breathCue.label : 'Take a 2-minute breathing break'}
              </h2>
              <p className="text-xs text-[var(--dm-text-muted)]">
                {breathingCompletedToday && !breathingOpen
                  ? 'Completed today — wonderful moment of calm.'
                  : breathingOpen
                  ? breathCue.hint
                  : 'Pause notifications for two quiet minutes and reset your focus.'}
              </p>
            </div>
            <motion.div
              animate={breathingActive ? { scale: [1, 1.09, 1] } : { y: [0, -4, 0] }}
              transition={{ duration: breathingActive ? 4.2 : 5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-28 h-24 sm:w-32 sm:h-28 rounded-2xl overflow-hidden border border-[var(--dm-border)]/70 shrink-0 bg-[#f2eefd]"
            >
              <img
                src="/src/assets/images/mindful_moment_lavender_1798534659663.jpg"
                alt="Mindful breathing illustration"
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>

          {breathingOpen ? (
            <div className="rounded-2xl bg-[var(--dm-surface)]/90 border border-[var(--dm-border)] p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-[var(--dm-accent)]">
                  {breathMins}:{breathSecs}
                </p>
                <p className="text-[11px] text-[var(--dm-text-muted)]">Guided 4-4-6 pace</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setBreathingActive((a) => !a)}
                >
                  {breathingActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {breathingActive ? 'Pause' : breathingSecondsLeft === 0 ? 'Done' : 'Resume'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setBreathingActive(false);
                    setBreathingSecondsLeft(120);
                  }}
                  aria-label="Reset breathing timer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setBreathingActive(false);
                    setBreathingOpen(false);
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Button
                size="md"
                onClick={() => {
                  setBreathingSecondsLeft(120);
                  setBreathingOpen(true);
                  setBreathingActive(true);
                }}
                className="rounded-2xl px-6"
              >
                {breathingCompletedToday ? 'Breathe Again' : 'Start'}
              </Button>
              <Button size="md" variant="ghost" onClick={() => onNavigate('focus')}>
                Open Focus Timer
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* D. Today's Schedule + Today's Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Today&apos;s Schedule</h2>
              <p className="text-xs text-[var(--dm-text-muted)]">
                Chronological view of your planned routine blocks
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('routine')}>
              Manage Routine
            </Button>
          </div>

          {todaysSchedule.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-[var(--dm-border)] rounded-2xl">
              <Clock className="w-8 h-8 mx-auto text-[var(--dm-text-soft)]" />
              <p className="text-sm text-[var(--dm-text-muted)]">No activities scheduled for today yet.</p>
              <Button size="sm" onClick={onOpenNewRoutine}>Create First Activity</Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {todaysSchedule.map((act) => {
                const comp = completionMap.get(act.id);
                const status =
                  comp?.status ||
                  (timeToMinutes(act.endTime) < currentMinutes ? 'missed' : 'pending');
                const isDone = status === 'completed_with_photo' || status === 'completed_without_photo';
                const isSkipped = status === 'skipped';
                const linkedProof = comp?.photoProofId
                  ? proofs.find((p) => p.id === comp.photoProofId)
                  : undefined;
                const completedStamp = isDone
                  ? formatTimestampReadable(comp?.completedAt || comp?.updatedAt)
                  : '';

                return (
                  <div
                    key={act.id}
                    className="p-3.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface-elevated)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-semibold"
                        style={{ backgroundColor: getCategoryAccent(act.category) }}
                        aria-hidden="true"
                      >
                        {act.category.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(act)}
                          className={`font-medium text-sm text-left truncate block cursor-pointer hover:underline ${
                            isDone || isSkipped ? 'line-through text-[var(--dm-text-soft)]' : 'text-[var(--dm-text)]'
                          }`}
                        >
                          {act.title}
                        </button>
                        <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums truncate">
                          {formatTime12(act.startTime)} – {formatTime12(act.endTime)} ·{' '}
                          {status === 'completed_with_photo'
                            ? `Photo logged${completedStamp ? ` · ${completedStamp}` : ''}`
                            : status === 'completed_without_photo'
                            ? `Done${completedStamp ? ` · ${completedStamp}` : ''}`
                            : status === 'skipped'
                            ? 'Skipped'
                            : status === 'rescheduled'
                            ? 'Rescheduled'
                            : status === 'missed'
                            ? 'Missed — reschedule'
                            : act.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pl-12 sm:pl-0 shrink-0">
                      {linkedProof && (
                        <Button
                          size="sm"
                          variant="outline"
                          title="View uploaded completion photo"
                          onClick={() => setPreviewProofId(linkedProof.id)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Photo
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        title={linkedProof ? 'Attach another photo' : 'Upload completion photo'}
                        onClick={() => {
                          setReplaceProofTarget(null);
                          setProofTarget(act);
                          setProofModalOpen(true);
                        }}
                      >
                        <Camera className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Reschedule time"
                        onClick={() => {
                          setRescheduleTarget(act);
                          setRescheduleStart(act.startTime);
                          setRescheduleEnd(act.endTime);
                        }}
                      >
                        <Edit3 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Skip today"
                        onClick={() => setActivityCompletion(act, todayKey, 'skipped')}
                      >
                        <SkipForward className="w-4 h-4" />
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isDone) {
                            setActivityCompletion(act, todayKey, 'pending');
                          } else if (act.requirePhotoProof) {
                            setReplaceProofTarget(null);
                            setProofTarget(act);
                            setProofModalOpen(true);
                          } else {
                            setActivityCompletion(act, todayKey, 'completed_without_photo');
                          }
                        }}
                        aria-label={`Toggle completion for ${act.title}`}
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-[var(--dm-border-strong)] hover:border-emerald-500'
                        }`}
                      >
                        {isDone && <Check className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Today&apos;s Goals</h2>
              <p className="text-xs text-[var(--dm-text-muted)] tabular-nums">
                {goals.filter((g) => g.completed).length} completed · {goals.filter((g) => !g.completed).length} remaining
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('goals')}>
              All Goals &amp; Habits
            </Button>
          </div>

          {goals.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-[var(--dm-border)] rounded-2xl">
              <Target className="w-8 h-8 mx-auto text-[var(--dm-text-soft)]" />
              <p className="text-sm text-[var(--dm-text-muted)]">No personal goals added yet.</p>
              <Button size="sm" onClick={onOpenNewGoal}>Add a Goal</Button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {goals.slice(0, 5).map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
                return (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          upsertGoal(
                            {
                              ...g,
                              currentValue: g.completed ? 0 : g.targetValue,
                              completed: !g.completed,
                            },
                            g.id
                          )
                        }
                        className="flex items-center gap-2.5 text-sm font-medium text-left cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            g.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-[var(--dm-border-strong)]'
                          }`}
                        >
                          {g.completed && <Check className="w-3 h-3" />}
                        </span>
                        <span className={g.completed ? 'line-through text-[var(--dm-text-soft)]' : ''}>{g.title}</span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
                          {g.currentValue}/{g.targetValue} {g.unit}
                        </span>
                        {!g.completed && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextVal = Math.min(g.targetValue, g.currentValue + 1);
                              upsertGoal(
                                {
                                  ...g,
                                  currentValue: nextVal,
                                  completed: nextVal >= g.targetValue,
                                },
                                g.id
                              );
                            }}
                            aria-label={`Increment ${g.title}`}
                            className="h-6 px-2 rounded-lg border border-[var(--dm-border-strong)] text-[11px] font-mono tabular-nums hover:bg-[var(--dm-accent-soft)] hover:text-[var(--dm-accent)] cursor-pointer"
                          >
                            +1
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--dm-accent)] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* E. Compact Secondary Shortcuts (Reminders, Exercise, Achievements) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-[var(--dm-text-muted)]">Movement Today</p>
              <p className="font-display text-lg font-bold tabular-nums">{todayExerciseMinutes} min</p>
            </div>
          </div>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('wellness')}>
            Log
          </Button>
        </Card>

        <Card className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-[var(--dm-text-muted)]">Active Reminders</p>
              <p className="font-display text-lg font-bold tabular-nums">{activeRemindersCount}</p>
            </div>
          </div>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('reminders')}>
            Manage
          </Button>
        </Card>

        <Card className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-pink-100 dark:bg-pink-500/20 text-pink-500 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-[var(--dm-text-muted)]">Photo Memories</p>
              <p className="font-display text-lg font-bold tabular-nums">{proofs.length}</p>
            </div>
          </div>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('achievements')}>
            Gallery
          </Button>
        </Card>
      </div>

      {/* Daily Reflection & Mood Journal */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">Daily Reflection &amp; Mood Check-in</h2>
            <p className="text-xs text-[var(--dm-text-muted)]">Capture how today feels in a sentence or two.</p>
          </div>
          {reflectionSavedMsg && <span className="text-xs text-emerald-600 dark:text-emerald-400">Saved for today</span>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-medium mb-1">Mood</label>
            <Select value={reflectionMood} onChange={(e) => setReflectionMood(e.target.value as MoodType)}>
              <option value="peaceful">Peaceful</option>
              <option value="energized">Energized</option>
              <option value="focused">Focused</option>
              <option value="grateful">Grateful</option>
              <option value="tired">Tired</option>
              <option value="stressed">Stressed</option>
            </Select>
          </div>
          <div className="md:col-span-7">
            <label className="block text-xs font-medium mb-1">Highlight or note</label>
            <Input
              value={reflectionNote}
              maxLength={600}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="One win, gratitude, or gentle thought for tomorrow..."
            />
          </div>
          <div className="md:col-span-2">
            <Button
              className="w-full"
              onClick={async () => {
                await saveReflection(todayKey, {
                  mood: reflectionMood,
                  highlight: reflectionNote,
                });
                setReflectionSavedMsg(true);
                setTimeout(() => setReflectionSavedMsg(false), 2000);
              }}
            >
              Save Note
            </Button>
          </div>
        </div>

        {reflections.filter((r) => r.date !== todayKey).length > 0 && (
          <div className="pt-3 border-t border-[var(--dm-border)]">
            <p className="text-xs font-medium text-[var(--dm-text-muted)] mb-2">Recent Reflections</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {reflections
                .filter((r) => r.date !== todayKey)
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 3)
                .map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-[var(--dm-bg-subtle)] text-xs space-y-1">
                    <div className="flex items-center justify-between text-[var(--dm-text-muted)]">
                      <span className="font-mono tabular-nums">{formatDateReadable(r.date, profile?.dateFormat)}</span>
                      <span className="capitalize font-medium text-[var(--dm-accent)]">{r.mood}</span>
                    </div>
                    {r.highlight && <p className="text-[var(--dm-text)] line-clamp-2">{r.highlight}</p>}
                  </div>
                ))}
            </div>
          </div>
        )}
      </Card>

      {/* Modals */}
      <QuickProofModal
        open={proofModalOpen}
        onClose={() => {
          setProofModalOpen(false);
          setReplaceProofTarget(null);
        }}
        activity={proofTarget}
        defaultDate={todayKey}
        replaceTarget={replaceProofTarget}
      />

      <Modal
        open={!!previewProof}
        onClose={() => setPreviewProofId(null)}
        title={previewProof?.activityTitle || 'Completion Photo'}
        maxWidthClass="max-w-lg"
      >
        {previewProof && (
          <div className="space-y-4">
            <DashboardProofPreview proof={previewProof} />
            <div className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums space-y-1">
              <p>
                {previewProof.date} · {previewProof.category}
                {previewProof.sizeBytes ? ` · ${formatFileSize(previewProof.sizeBytes)}` : ''}
              </p>
              {formatTimestampReadable(previewProof.createdAt) && (
                <p>Saved {formatTimestampReadable(previewProof.createdAt)} · Private personal photo</p>
              )}
            </div>
            {previewProof.caption && (
              <p className="text-sm text-[var(--dm-text)]">{previewProof.caption}</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const target = previewProof;
                  setPreviewProofId(null);
                  setProofTarget(null);
                  setReplaceProofTarget(target);
                  setProofModalOpen(true);
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Replace Photo
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPreviewProofId(null);
                  onNavigate('achievements');
                }}
              >
                Open Gallery
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule Activity">
        {rescheduleTarget && (
          <form onSubmit={handleSaveReschedule} className="space-y-4">
            <p className="text-sm font-medium">{rescheduleTarget.title}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">New start time</label>
                <Input type="time" value={rescheduleStart} onChange={(e) => setRescheduleStart(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">New end time</label>
                <Input type="time" value={rescheduleEnd} onChange={(e) => setRescheduleEnd(e.target.value)} required />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
              <Button type="submit">Save New Time</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!detailTarget} onClose={() => setDetailTarget(null)} title={detailTarget?.title || 'Activity Details'}>
        {detailTarget && (
          <div className="space-y-3 text-sm">
            <p className="text-xs text-[var(--dm-text-muted)]">
              {formatTime12(detailTarget.startTime)} – {formatTime12(detailTarget.endTime)} · {detailTarget.category} · Priority: {detailTarget.priority}
            </p>
            {detailTarget.requirePhotoProof && (
              <p className="text-xs text-[var(--dm-accent)] font-medium">
                Photo proof is enabled for this activity.
              </p>
            )}
            {detailTarget.description && <p>{detailTarget.description}</p>}
            {detailTarget.notes && (
              <div className="p-3 rounded-xl bg-[var(--dm-bg-subtle)] text-xs text-[var(--dm-text-muted)]">
                {detailTarget.notes}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                size="sm"
                variant={detailTarget.requirePhotoProof ? 'primary' : 'outline'}
                onClick={() => {
                  const target = detailTarget;
                  setDetailTarget(null);
                  setReplaceProofTarget(null);
                  setProofTarget(target);
                  setProofModalOpen(true);
                }}
              >
                <Camera className="w-3.5 h-3.5" />
                Complete with Photo
              </Button>
              <Button
                size="sm"
                variant={detailTarget.requirePhotoProof ? 'outline' : 'primary'}
                onClick={async () => {
                  await setActivityCompletion(detailTarget, todayKey, 'completed_without_photo');
                  setDetailTarget(null);
                }}
              >
                {detailTarget.requirePhotoProof ? 'Mark Done Without Photo' : 'Mark Complete'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
