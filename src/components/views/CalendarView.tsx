import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Droplets, Moon, Smile } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import {
  addDaysToKey,
  formatTime12,
  getCategoryAccent,
  getTodayKey,
  isActivityScheduledOnDate,
  timeToMinutes,
} from '../../lib/utils';
import { PastelButterfly, StickyNote, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card } from '../ui/Primitives';

const LEGEND_CATEGORIES = ['Wake-up', 'Exercise', 'Breakfast', 'Study', 'Work', 'Skincare', 'Sleep'];

export const CalendarView: React.FC = () => {
  const { activities, completions, tasks, wellnessLogs, reflections, setActivityCompletion } = useDayMate();
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [selectedDate, setSelectedDate] = useState(() => getTodayKey());

  const selectedObj = useMemo(() => new Date(selectedDate + 'T00:00:00'), [selectedDate]);
  const year = selectedObj.getFullYear();
  const month = selectedObj.getMonth();

  const monthDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const dow = selectedObj.getDay();
    const start = addDaysToKey(selectedDate, -dow);
    return Array.from({ length: 7 }, (_, i) => addDaysToKey(start, i));
  }, [selectedDate, selectedObj]);

  const navigatePeriod = (delta: number) => {
    if (viewMode === 'daily') setSelectedDate(addDaysToKey(selectedDate, delta));
    else if (viewMode === 'weekly') setSelectedDate(addDaysToKey(selectedDate, delta * 7));
    else {
      const next = new Date(year, month + delta, 1);
      setSelectedDate(getTodayKey(next));
    }
  };

  const dayActivities = useMemo(() => {
    return activities
      .filter((a) => isActivityScheduledOnDate(a, selectedDate))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [activities, selectedDate]);

  const dayTasks = useMemo(() => {
    return tasks.filter((t) => t.deadline?.startsWith(selectedDate));
  }, [tasks, selectedDate]);

  const dayWellness = wellnessLogs.find((w) => w.date === selectedDate);
  const dayReflection = reflections.find((r) => r.date === selectedDate);

  const hourlySlots = useMemo(() => {
    const hours = new Set<number>();
    for (let h = 6; h <= 22; h++) hours.add(h);
    dayActivities.forEach((a) => hours.add(Math.floor(timeToMinutes(a.startTime) / 60)));
    return Array.from(hours).sort((a, b) => a - b);
  }, [dayActivities]);

  return (
    <div className="space-y-6">
      {/* Scrapbook Planner Header Banner */}
      <Card className="p-0 overflow-hidden bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-hand text-xl font-bold text-[var(--dm-accent)] leading-none">
                  Lavender Scrapbook Planner
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  {selectedObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h1>
                <p className="text-sm text-[var(--dm-text-muted)] mt-1">
                  Flip between daily schedules, weekly pages, and monthly calendar blooms.
                </p>
              </div>
              <PastelButterfly className="w-8 h-7 hidden sm:block shrink-0" />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
                {(['daily', 'weekly', 'monthly'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewMode(m)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer ${
                      viewMode === m
                        ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                        : 'text-[var(--dm-text-muted)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(getTodayKey())}>
                Today
              </Button>
              <div className="inline-flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => navigatePeriod(-1)} aria-label="Previous">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigatePeriod(1)} aria-label="Next">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 min-h-[150px] border-t md:border-t-0 md:border-l border-[var(--dm-border)] overflow-hidden relative bg-[var(--dm-bg-subtle)]">
            <img
              src="/src/assets/images/planner_lavender_scrapbook_1798620773396.jpg"
              alt="Lavender scrapbook journal flat-lay"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </Card>

      {/* Category Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--dm-text-muted)] px-1">
        {LEGEND_CATEGORIES.map((cat) => (
          <span key={cat} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getCategoryAccent(cat) }} />
            <span>{cat}</span>
          </span>
        ))}
      </div>

      {viewMode === 'daily' && (
        <Card className="space-y-4 dm-dot-paper bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] relative overflow-visible">
          <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-1" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-hand text-2xl font-bold text-[var(--dm-text)]">
                {selectedObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h2>
              <p className="text-xs text-[var(--dm-text-muted)]">Hourly time-block journal page</p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)]">
              {dayActivities.length} routine block(s)
            </span>
          </div>

          <div className="divide-y divide-[var(--dm-border)]">
            {hourlySlots.map((hour) => {
              const slotActs = dayActivities.filter((a) => Math.floor(timeToMinutes(a.startTime) / 60) === hour);
              const hourLabel = formatTime12(`${String(hour).padStart(2, '0')}:00`);
              return (
                <div key={hour} className="py-2.5 grid grid-cols-12 gap-3 items-start">
                  <div className="col-span-3 sm:col-span-2 text-xs font-mono tabular-nums text-[var(--dm-text-soft)] pt-1">
                    {hourLabel}
                  </div>
                  <div className="col-span-9 sm:col-span-10 space-y-2">
                    {slotActs.length === 0 ? (
                      <div className="h-5 border-b border-dashed border-[var(--dm-border)]/60" />
                    ) : (
                      slotActs.map((act) => {
                        const comp = completions.find((c) => c.activityId === act.id && c.date === selectedDate);
                        const done =
                          comp?.status === 'completed_with_photo' || comp?.status === 'completed_without_photo';
                        return (
                          <div
                            key={act.id}
                            className="p-3 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface)] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: getCategoryAccent(act.category) }}
                              />
                              <div className="min-w-0">
                                <p className={`text-sm font-medium truncate ${done ? 'line-through text-[var(--dm-text-soft)]' : ''}`}>
                                  {act.title}
                                </p>
                                <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                                  {formatTime12(act.startTime)} – {formatTime12(act.endTime)} · {act.category}
                                </p>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant={done ? 'sage' : 'outline'}
                              onClick={() =>
                                setActivityCompletion(act, selectedDate, done ? 'pending' : 'completed_without_photo')
                              }
                            >
                              <Check className="w-3.5 h-3.5" />
                              {done ? 'Done' : 'Complete'}
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {viewMode === 'monthly' && (
        <Card className="space-y-4 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] relative overflow-visible">
          <WashiTape tone="blush" className="absolute -top-2 right-10 rotate-2" />
          <div className="flex items-center justify-between">
            <h2 className="font-hand text-2xl font-bold text-[var(--dm-text)]">
              {selectedObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
            <span className="text-xs text-[var(--dm-text-muted)]">Select any day to view its journal page</span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-[var(--dm-text-muted)]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 font-hand text-base font-bold text-[var(--dm-accent)]">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthDays.map((dayKey, i) => {
              if (!dayKey) return <div key={`empty_${i}`} className="h-20 sm:h-24 rounded-2xl" />;
              const scheduled = activities.filter((a) => isActivityScheduledOnDate(a, dayKey));
              const comps = completions.filter((c) => c.date === dayKey);
              const doneCount = comps.filter(
                (c) => c.status === 'completed_with_photo' || c.status === 'completed_without_photo'
              ).length;
              const isSelected = dayKey === selectedDate;
              const isToday = dayKey === getTodayKey();

              return (
                <button
                  key={dayKey}
                  type="button"
                  onClick={() => setSelectedDate(dayKey)}
                  className={`h-20 sm:h-24 p-2 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)]/70 shadow-xs'
                      : 'border-[var(--dm-border)] bg-[var(--dm-surface)] hover:bg-[var(--dm-bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday
                          ? 'font-bold text-white bg-[var(--dm-accent)] px-1.5 py-0.5 rounded-lg'
                          : 'text-[var(--dm-text)]'
                      }`}
                    >
                      {Number(dayKey.slice(-2))}
                    </span>
                    {scheduled.length > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-[var(--dm-text-muted)]">
                        {doneCount}/{scheduled.length}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {scheduled.slice(0, 4).map((a) => (
                      <span
                        key={a.id}
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getCategoryAccent(a.category) }}
                        title={a.title}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((dayKey) => {
            const dt = new Date(dayKey + 'T00:00:00');
            const scheduled = activities
              .filter((a) => isActivityScheduledOnDate(a, dayKey))
              .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
            const isSelected = dayKey === selectedDate;
            return (
              <Card
                key={dayKey}
                onClick={() => setSelectedDate(dayKey)}
                className={`p-3.5 cursor-pointer space-y-2.5 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] ${
                  isSelected ? 'border-[var(--dm-accent)] ring-2 ring-[var(--dm-accent)]/20' : ''
                }`}
              >
                <div>
                  <p className="font-hand text-base font-bold text-[var(--dm-accent)] leading-none">
                    {dt.toLocaleDateString(undefined, { weekday: 'short' })}
                  </p>
                  <p className="font-display font-semibold text-base tabular-nums mt-0.5">
                    {dt.getDate()} {dt.toLocaleDateString(undefined, { month: 'short' })}
                  </p>
                </div>
                {scheduled.length === 0 ? (
                  <p className="text-xs text-[var(--dm-text-soft)]">Open page</p>
                ) : (
                  <div className="space-y-1.5">
                    {scheduled.map((a) => (
                      <div key={a.id} className="text-xs p-2 rounded-xl bg-[var(--dm-surface)] border border-[var(--dm-border)] flex items-start gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: getCategoryAccent(a.category) }}
                        />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{a.title}</p>
                          <p className="text-[11px] font-mono tabular-nums text-[var(--dm-text-muted)]">
                            {formatTime12(a.startTime)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Selected Date Complete Schedule & Scrapbook Sticky Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Schedule for {selectedObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              </h2>
              <p className="text-xs text-[var(--dm-text-muted)]">
                {dayActivities.length} routine item(s) · {dayTasks.length} task deadline(s)
              </p>
            </div>
          </div>

          {dayActivities.length === 0 && dayTasks.length === 0 ? (
            <p className="text-sm text-[var(--dm-text-muted)] py-4">No scheduled routines or task deadlines on this date.</p>
          ) : (
            <div className="divide-y divide-[var(--dm-border)]">
              {dayActivities.map((act) => {
                const comp = completions.find((c) => c.activityId === act.id && c.date === selectedDate);
                const done =
                  comp?.status === 'completed_with_photo' || comp?.status === 'completed_without_photo';
                return (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: getCategoryAccent(act.category) }}
                      />
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${done ? 'line-through text-[var(--dm-text-soft)]' : ''}`}>
                          {act.title}
                        </p>
                        <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                          {formatTime12(act.startTime)} – {formatTime12(act.endTime)} · {act.category}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={done ? 'sage' : 'outline'}
                      onClick={() =>
                        setActivityCompletion(act, selectedDate, done ? 'pending' : 'completed_without_photo')
                      }
                    >
                      <Check className="w-3.5 h-3.5" />
                      {done ? 'Done' : 'Complete'}
                    </Button>
                  </div>
                );
              })}

              {dayTasks.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Task Deadline: {t.title}</p>
                    <p className="text-xs text-[var(--dm-text-muted)]">
                      {t.category} · Priority: {t.priority} · Status: {t.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-4 space-y-4">
          <StickyNote title="Day Snapshot" tone="lavender" className="space-y-3 p-5">
            <div className="space-y-2.5 text-xs pt-1">
              <div className="p-3 rounded-2xl bg-[var(--dm-surface)] border border-[var(--dm-border)] flex items-center justify-between">
                <span className="flex items-center gap-2 text-[var(--dm-text-muted)]">
                  <Droplets className="w-4 h-4 text-[var(--dm-sky)]" />
                  Water Logged
                </span>
                <span className="font-mono font-semibold tabular-nums text-[var(--dm-text)]">
                  {dayWellness ? `${dayWellness.waterMl} ml` : '—'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--dm-surface)] border border-[var(--dm-border)] flex items-center justify-between">
                <span className="flex items-center gap-2 text-[var(--dm-text-muted)]">
                  <Moon className="w-4 h-4 text-[var(--dm-accent)]" />
                  Sleep Recorded
                </span>
                <span className="font-mono font-semibold tabular-nums text-[var(--dm-text)]">
                  {dayWellness?.recordedSleepHours ? `${dayWellness.recordedSleepHours}h` : '—'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--dm-surface)] border border-[var(--dm-border)] space-y-1">
                <span className="flex items-center gap-2 text-[var(--dm-text-muted)]">
                  <Smile className="w-4 h-4 text-[var(--dm-blush)]" />
                  Mood &amp; Note
                </span>
                <p className="font-medium capitalize text-[var(--dm-text)]">
                  {dayReflection ? dayReflection.mood : 'No note logged'}
                </p>
                {dayReflection?.highlight && (
                  <p className="font-hand text-lg text-[var(--dm-text-muted)] leading-snug">
                    {dayReflection.highlight}
                  </p>
                )}
              </div>
            </div>
          </StickyNote>
        </div>
      </div>
    </div>
  );
};
