import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { playReminderTone } from '../../lib/sound';
import { getTodayKey } from '../../lib/utils';
import type { FocusSession } from '../../types/daymate';
import { PressedLavenderSprig, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, CircularProgress, Input, Select } from '../ui/Primitives';

type TimerMode = 'focus' | 'short_break' | 'long_break';

export const FocusTimerView: React.FC = () => {
  const { focusSessions, logFocusSession, profile } = useDayMate();

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(15);
  const [roundsBeforeLongBreak, setRoundsBeforeLongBreak] = useState(4);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(120);

  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [category, setCategory] = useState<FocusSession['category']>('study');
  const [label, setLabel] = useState('');
  const [zenMode, setZenMode] = useState(false);

  const todayKey = getTodayKey();
  const totalDurationSec =
    (mode === 'focus' ? focusMinutes : mode === 'short_break' ? shortBreakMinutes : longBreakMinutes) * 60;

  useEffect(() => {
    if (!zenMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZenMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zenMode]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  // Handle session completion when secondsLeft hits 0
  useEffect(() => {
    if (secondsLeft !== 0 || !running) return;
    setRunning(false);
    playReminderTone(profile?.reminderSound || 'chime');

    const loggedMinutes =
      mode === 'focus' ? focusMinutes : mode === 'short_break' ? shortBreakMinutes : longBreakMinutes;
    logFocusSession({
      category,
      durationMinutes: loggedMinutes,
      mode,
      label: label.trim() || `${category} session`,
      date: todayKey,
    });

    if (mode === 'focus') {
      const nextRounds = completedRounds + 1;
      setCompletedRounds(nextRounds);
      if (nextRounds % roundsBeforeLongBreak === 0) {
        setMode('long_break');
        setSecondsLeft(longBreakMinutes * 60);
      } else {
        setMode('short_break');
        setSecondsLeft(shortBreakMinutes * 60);
      }
    } else {
      setMode('focus');
      setSecondsLeft(focusMinutes * 60);
    }
  }, [secondsLeft, running]);

  const switchMode = (next: TimerMode) => {
    setRunning(false);
    setMode(next);
    const mins = next === 'focus' ? focusMinutes : next === 'short_break' ? shortBreakMinutes : longBreakMinutes;
    setSecondsLeft(mins * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(totalDurationSec);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = totalDurationSec > 0 ? Math.round(((totalDurationSec - secondsLeft) / totalDurationSec) * 100) : 0;

  const todayFocusTotal = focusSessions
    .filter((s) => s.date === todayKey && s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className={zenMode ? 'fixed inset-0 z-50 bg-[var(--dm-bg)] dm-paper-grid p-6 flex items-center justify-center overflow-y-auto' : 'space-y-6'}>
      <div className={zenMode ? 'max-w-xl w-full space-y-6' : 'space-y-6'}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Quiet Study Table</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">Focus &amp; Study Timer</h1>
            <p className="text-sm text-[var(--dm-text-muted)]">
              Gentle Pomodoro sprints paired with tea breaks and calm restorative pacing.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setZenMode((z) => !z)}>
            {zenMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span>{zenMode ? 'Exit Distraction-Free' : 'Distraction-Free'}</span>
          </Button>
        </div>

        <div className={zenMode ? 'grid grid-cols-1 gap-6' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'}>
          <Card
            className={
              zenMode
                ? 'relative overflow-visible dm-lavender-tint text-center space-y-6 py-10'
                : 'relative overflow-visible dm-lavender-tint lg:col-span-7 flex flex-col items-center justify-center text-center space-y-6 py-8'
            }
          >
            <WashiTape tone="lavender" className="absolute -top-2 left-1/2 -translate-x-1/2 -rotate-1" />
            <PressedLavenderSprig className="hidden sm:block absolute -left-3 -bottom-4 w-20 h-24 opacity-45" />
            <SparkleCluster className="hidden sm:block absolute right-5 top-5 w-11 h-11 opacity-70" />

            <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface)]/85 relative z-10">
              {(
                [
                  { id: 'focus', label: 'Focus' },
                  { id: 'short_break', label: 'Short Break' },
                  { id: 'long_break', label: 'Long Break' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchMode(t.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    mode === t.id ? 'bg-[var(--dm-accent)] text-white shadow-xs' : 'text-[var(--dm-text-muted)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex items-center justify-center z-10">
              <CircularProgress
                percent={progressPct}
                size={220}
                strokeWidth={13}
                centerNode={
                  <div className="flex flex-col items-center justify-center">
                    <span className="font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-[var(--dm-text)]">
                      {mm}:{ss}
                    </span>
                    <span className="text-xs text-[var(--dm-text-muted)] mt-1 capitalize">
                      {mode.replace('_', ' ')} · {category}
                    </span>
                    <span className="font-hand text-base font-bold text-[var(--dm-accent)] mt-0.5">
                      Round {(completedRounds % roundsBeforeLongBreak) + 1} of {roundsBeforeLongBreak}
                    </span>
                  </div>
                }
              />
            </div>

            <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative z-10">
              <Select value={category} onChange={(e) => setCategory(e.target.value as FocusSession['category'])}>
                <option value="study">Study</option>
                <option value="work">Work</option>
                <option value="reading">Reading</option>
                <option value="creative">Creative</option>
              </Select>
              <Input
                value={label}
                maxLength={120}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Session label (optional)"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 relative z-10">
              <Button size="lg" onClick={() => setRunning((r) => !r)}>
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Pause' : secondsLeft < totalDurationSec ? 'Resume' : 'Start Focus'}
              </Button>
              <Button variant="outline" size="lg" onClick={resetTimer}>
                <RotateCcw className="w-4 h-4" />
                Reset
              </Button>
              {mode !== 'focus' && (
                <Button variant="sage" size="lg" onClick={() => switchMode('focus')}>
                  <SkipForward className="w-4 h-4" />
                  Skip Break
                </Button>
              )}
            </div>
          </Card>

          {!zenMode && (
            <div className="lg:col-span-5 space-y-6">
              <Card className="relative overflow-visible dm-cream-tint p-3.5">
                <WashiTape tone="sage" className="absolute -top-2 right-8 rotate-2" />
                <div className="rounded-2xl overflow-hidden border border-[var(--dm-border)]">
                  <img
                    src="/src/assets/images/wellness_pastel_botanical_1798620774961.jpg"
                    alt="Warm herbal teacup beside botanicals and dot-grid notebook"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <p className="font-hand text-xl font-bold text-[var(--dm-text)] mt-2.5 px-1">
                  Sip water or tea between rounds — steady beats rushed.
                </p>
              </Card>

              <Card className="space-y-4">
                <h2 className="font-display text-base font-semibold">Custom Durations &amp; Daily Goal</h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[var(--dm-text-muted)] mb-1">Focus (min)</label>
                    <Input
                      type="number"
                      min={1}
                      max={180}
                      value={focusMinutes}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value));
                        setFocusMinutes(v);
                        if (mode === 'focus' && !running) setSecondsLeft(v * 60);
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--dm-text-muted)] mb-1">Short break (min)</label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={shortBreakMinutes}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value));
                        setShortBreakMinutes(v);
                        if (mode === 'short_break' && !running) setSecondsLeft(v * 60);
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--dm-text-muted)] mb-1">Long break (min)</label>
                    <Input
                      type="number"
                      min={1}
                      max={90}
                      value={longBreakMinutes}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value));
                        setLongBreakMinutes(v);
                        if (mode === 'long_break' && !running) setSecondsLeft(v * 60);
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--dm-text-muted)] mb-1">Daily goal (min)</label>
                    <Input
                      type="number"
                      min={15}
                      max={600}
                      value={dailyGoalMinutes}
                      onChange={(e) => setDailyGoalMinutes(Math.max(15, Number(e.target.value)))}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[var(--dm-text-muted)] mb-1">Rounds before long break</label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={roundsBeforeLongBreak}
                      onChange={(e) => setRoundsBeforeLongBreak(Math.max(1, Math.min(10, Number(e.target.value))))}
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--dm-border)] text-xs flex items-center justify-between font-mono tabular-nums">
                  <span className="text-[var(--dm-text-muted)]">Today&apos;s focus progress</span>
                  <span className="font-semibold text-[var(--dm-accent)]">
                    {todayFocusTotal} / {dailyGoalMinutes} min
                  </span>
                </div>
              </Card>
            </div>
          )}
        </div>

        {!zenMode && (
          <Card className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Recent Focus Sessions</h2>
            {focusSessions.length === 0 ? (
              <p className="text-sm text-[var(--dm-text-muted)]">Complete a focus session to see your history here.</p>
            ) : (
              <div className="divide-y divide-[var(--dm-border)]">
                {focusSessions.slice(0, 10).map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium">{s.label || s.category}</p>
                      <p className="text-[var(--dm-text-muted)] capitalize">
                        {s.category} · {s.mode.replace('_', ' ')} · {s.date}
                      </p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-[var(--dm-accent)]">{s.durationMinutes} min</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
};
