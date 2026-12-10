import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Moon,
  Plus,
  RefreshCw,
  SkipForward,
  Target,
  Timer,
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
import { BotanicalCornerAccent } from '../DayMateLogo';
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
      <div className="w-full h-56 rounded-xl bg-[var(--dm-bg-subtle)] flex flex-col items-center justify-center text-xs text-[var(--dm-text-soft)]">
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
      className="w-full max-h-80 rounded-xl object-cover"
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
    const map = new Map<string, typeof completions[number]>();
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

  const todayFocusMinutes = focusSessions
    .filter((s) => s.date === todayKey && s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const activeRemindersCount = reminders.filter((r) => r.enabled && r.status !== 'completed').length;
  const unreadNotifs = notifications.filter((n) => !n.read);

  const displayName = profile?.preferredName || profile?.name || 'Friend';
  const greeting = getGreeting(now);
  const formattedDay = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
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

  return (
    <div className="space-y-6">
      {/* A. Welcome Header */}
      <Card className="relative overflow-hidden dm-glass">
        <BotanicalCornerAccent className="absolute -top-2 -right-2 w-44 h-32" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile?.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border border-[var(--dm-border)] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center font-display text-xl font-bold shrink-0">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs text-[var(--dm-text-muted)]">{formattedDay}</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {greeting}, {displayName}!
              </h1>
              <p className="text-xs text-[var(--dm-text-muted)] mt-0.5">{dailyMessage}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <div ref={notifRef} className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Toggle notification center"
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
                            n.read ? 'border-[var(--dm-border)] opacity-75' : 'border-[var(--dm-accent)]/40 bg-[var(--dm-accent-soft)]/30'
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

        {/* G. Quick Actions Row */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-[var(--dm-border)]">
          <Button size="sm" onClick={onOpenNewRoutine}>
            <Plus className="w-4 h-4" />
            Add Routine
          </Button>
          <Button size="sm" variant="secondary" onClick={onOpenNewTask}>
            <Plus className="w-4 h-4" />
            Add Task
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenNewGoal}>
            <Target className="w-4 h-4" />
            Add Goal
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenNewReminder}>
            <Bell className="w-4 h-4" />
            Set Reminder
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
            <Camera className="w-4 h-4" />
            Upload Completion Photo
          </Button>
        </div>
      </Card>

      {/* Top Row: B. Daily Progress + E. Upcoming Activity Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 flex flex-col sm:flex-row items-center gap-6 dm-glass">
          <CircularProgress percent={stats.pct} label="Today" />
          <div className="flex-1 w-full space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Daily Progress</h2>
              <p className="text-xs text-[var(--dm-text-muted)]">
                {stats.total === 0
                  ? 'Add activities to track your daily rhythm.'
                  : stats.completed === stats.total
                  ? 'All planned activities completed today!'
                  : "You're making steady progress today."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <p className="text-[var(--dm-text-muted)]">Completed</p>
                <p className="font-mono text-base font-semibold tabular-nums mt-0.5">{stats.completed}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <p className="text-[var(--dm-text-muted)]">Pending</p>
                <p className="font-mono text-base font-semibold tabular-nums mt-0.5">{stats.pending}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <p className="text-[var(--dm-text-muted)]">Missed</p>
                <p className="font-mono text-base font-semibold tabular-nums mt-0.5">{stats.missed}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                <p className="text-[var(--dm-text-muted)]">Upcoming</p>
                <p className="font-mono text-base font-semibold tabular-nums mt-0.5">{stats.upcoming}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7 flex flex-col justify-between">
          {nextActivity ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--dm-accent)]">
                    Next Activity · {countdownText}
                  </p>
                  <h2 className="font-display text-xl font-bold mt-1">{nextActivity.title}</h2>
                  <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                    {formatTime12(nextActivity.startTime)} – {formatTime12(nextActivity.endTime)} · {nextActivity.category} ·{' '}
                    {nextActivity.reminderEnabled ? 'Reminder on' : 'No reminder'}
                    {nextActivity.requirePhotoProof ? ' · Photo proof required' : ''}
                  </p>
                </div>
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
              </div>
              {nextActivity.description && (
                <p className="text-sm text-[var(--dm-text-muted)]">{nextActivity.description}</p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {!nextActivity.requirePhotoProof && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setReplaceProofTarget(null);
                      setProofTarget(nextActivity);
                      setProofModalOpen(true);
                    }}
                  >
                    <Camera className="w-4 h-4" />
                    Add Photo
                  </Button>
                )}
                {nextActivity.requirePhotoProof && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActivityCompletion(nextActivity, todayKey, 'completed_without_photo')}
                  >
                    <Check className="w-4 h-4" />
                    Done Without Photo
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
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setActivityCompletion(nextActivity, todayKey, 'skipped')}
                >
                  Skip Today
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 h-full">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[var(--dm-accent)]">Next Activity</p>
                <h2 className="font-display text-xl font-bold">
                  {todaysSchedule.length === 0 ? 'Your schedule is open' : 'All caught up for today'}
                </h2>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  {todaysSchedule.length === 0
                    ? 'Add your first routine block or apply a starter template.'
                    : 'Take a moment to hydrate, reflect, or enjoy some quiet rest.'}
                </p>
              </div>
              <Button variant="secondary" onClick={() => onNavigate('routine')}>
                Open My Routine
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Middle Row: C. Today's Schedule + D. Today's Goals */}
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
            <div className="divide-y divide-[var(--dm-border)]">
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
                  <div key={act.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2.5">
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
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            isDone
                              ? 'bg-[var(--dm-accent)] border-[var(--dm-accent)] text-white'
                              : 'border-[var(--dm-border-strong)] hover:border-[var(--dm-accent)]'
                          }`}
                        >
                          {isDone && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: getCategoryAccent(act.category) }}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={() => setDetailTarget(act)}
                          className={`font-medium text-sm text-left truncate cursor-pointer hover:underline ${
                            isDone || isSkipped ? 'line-through text-[var(--dm-text-soft)]' : 'text-[var(--dm-text)]'
                          }`}
                        >
                          {act.title}
                        </button>
                      </div>
                      <p className="text-xs text-[var(--dm-text-muted)] pl-7 font-mono tabular-nums">
                        {formatTime12(act.startTime)} – {formatTime12(act.endTime)} · {act.category}
                        {act.requirePhotoProof && !isDone ? ' · Photo required' : ''} ·{' '}
                        {status === 'completed_with_photo'
                          ? `Completed with photo${completedStamp ? ` · ${completedStamp}` : ''}`
                          : status === 'completed_without_photo'
                          ? `Completed${completedStamp ? ` · ${completedStamp}` : ''}`
                          : status === 'skipped'
                          ? 'Skipped'
                          : status === 'rescheduled'
                          ? 'Rescheduled'
                          : status === 'missed'
                          ? 'Missed — reschedule anytime'
                          : 'Pending'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pl-7 sm:pl-0 shrink-0">
                      {linkedProof && (
                        <Button
                          size="sm"
                          variant="outline"
                          title="View uploaded completion photo"
                          onClick={() => setPreviewProofId(linkedProof.id)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Photo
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
              All Goals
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
                        className="flex items-center gap-2 text-sm font-medium text-left cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            g.completed ? 'bg-[var(--dm-accent)] border-[var(--dm-accent)] text-white' : 'border-[var(--dm-border-strong)]'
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
                        className="h-full bg-[var(--dm-accent)] transition-all duration-300"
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

      {/* F. Quick Access Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Water Intake</span>
            <Droplets className="w-4 h-4 text-[var(--dm-sky)]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">
            {waterMl} <span className="text-xs font-normal text-[var(--dm-text-muted)]">/ {waterTargetMl} ml</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => saveWellnessLog(todayKey, { waterMl: waterMl + glassSizeMl })}
            >
              + {glassSizeMl} ml
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onNavigate('wellness')}>
              Wellness
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Sleep & Rest</span>
            <Moon className="w-4 h-4 text-[var(--dm-accent)]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">
            {todayWellness?.recordedSleepHours ? `${todayWellness.recordedSleepHours}h` : 'Not logged'}
          </p>
          <p className="text-xs text-[var(--dm-text-muted)]">
            Target bedtime {formatTime12(todayWellness?.plannedBedtime || profile?.bedtime || '22:30')}
          </p>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('wellness')}>
            Log Sleep
          </Button>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Exercise Today</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">
            {(todayWellness?.exercises || []).reduce((s, e) => s + e.durationMinutes, 0)} min
          </p>
          <p className="text-xs text-[var(--dm-text-muted)]">
            {(todayWellness?.exercises || []).length} session(s) recorded
          </p>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('wellness')}>
            Record Exercise
          </Button>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Focus Sessions</span>
            <Timer className="w-4 h-4 text-[var(--dm-accent)]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">{todayFocusMinutes} min</p>
          <p className="text-xs text-[var(--dm-text-muted)]">Deep work & study logged today</p>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('focus')}>
            Start Focus Timer
          </Button>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Upcoming Reminders</span>
            <Bell className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">{activeRemindersCount}</p>
          <p className="text-xs text-[var(--dm-text-muted)]">Active scheduled reminders</p>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('reminders')}>
            Manage Reminders
          </Button>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--dm-text-muted)]">Recent Achievements</span>
            <Award className="w-4 h-4 text-[var(--dm-blush)]" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums">{proofs.length}</p>
          <p className="text-xs text-[var(--dm-text-muted)]">Private completion photo memories</p>
          <Button size="sm" variant="ghost" onClick={() => onNavigate('achievements')}>
            View Gallery
          </Button>
        </Card>
      </div>

      {/* Daily Reflection & Mood Journal */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">Daily Reflection & Mood Check-in</h2>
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
