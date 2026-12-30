import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import {
  addDaysToKey,
  downloadTextFile,
  getCategoryAccent,
  getTodayKey,
  isActivityScheduledOnDate,
} from '../../lib/utils';
import { PastelButterfly, SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, CircularProgress } from '../ui/Primitives';

export const AnalyticsView: React.FC = () => {
  const { activities, completions, goals, habits, wellnessLogs, focusSessions } = useDayMate();
  const todayKey = getTodayKey();

  const computeWindowRate = (days: number) => {
    let scheduledTotal = 0;
    let completedTotal = 0;
    for (let i = 0; i < days; i++) {
      const dk = addDaysToKey(todayKey, -i);
      const dayScheduled = activities.filter((a) => isActivityScheduledOnDate(a, dk));
      scheduledTotal += dayScheduled.length;
      const dayComps = completions.filter(
        (c) =>
          c.date === dk &&
          (c.status === 'completed_with_photo' || c.status === 'completed_without_photo')
      );
      completedTotal += Math.min(dayScheduled.length, dayComps.length);
    }
    return {
      scheduledTotal,
      completedTotal,
      pct: scheduledTotal > 0 ? Math.round((completedTotal / scheduledTotal) * 100) : 0,
    };
  };

  const dailyStats = useMemo(() => computeWindowRate(1), [activities, completions, todayKey]);
  const weeklyStats = useMemo(() => computeWindowRate(7), [activities, completions, todayKey]);
  const monthlyStats = useMemo(() => computeWindowRate(30), [activities, completions, todayKey]);

  const statusBreakdown = useMemo(() => {
    const completed = completions.filter(
      (c) => c.status === 'completed_with_photo' || c.status === 'completed_without_photo'
    ).length;
    const missed = completions.filter((c) => c.status === 'missed').length;
    const rescheduled = completions.filter((c) => c.status === 'rescheduled').length;
    const skipped = completions.filter((c) => c.status === 'skipped').length;
    return { completed, missed, rescheduled, skipped };
  }, [completions]);

  const last7DaysSeries = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dk = addDaysToKey(todayKey, i - 6);
      const scheduled = activities.filter((a) => isActivityScheduledOnDate(a, dk)).length;
      const completed = completions.filter(
        (c) =>
          c.date === dk &&
          (c.status === 'completed_with_photo' || c.status === 'completed_without_photo')
      ).length;
      const pct = scheduled > 0 ? Math.min(100, Math.round((completed / scheduled) * 100)) : 0;
      const wLog = wellnessLogs.find((w) => w.date === dk);
      const waterMl = wLog?.waterMl ?? 0;
      const sleepHours = wLog?.recordedSleepHours ?? 0;
      const exerciseMin = (wLog?.exercises || []).reduce((s, e) => s + e.durationMinutes, 0);
      const focusMin = focusSessions
        .filter((f) => f.date === dk && f.mode === 'focus')
        .reduce((s, f) => s + f.durationMinutes, 0);
      return { date: dk, pct, waterMl, sleepHours, exerciseMin, focusMin };
    });
  }, [todayKey, activities, completions, wellnessLogs, focusSessions]);

  const totalExerciseMin = last7DaysSeries.reduce((s, d) => s + d.exerciseMin, 0);
  const totalFocusMin = last7DaysSeries.reduce((s, d) => s + d.focusMin, 0);
  const completedGoalsCount = goals.filter((g) => g.completed).length;

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, { category: string; scheduled: number; completed: number }>();
    for (let i = 0; i < 7; i++) {
      const dk = addDaysToKey(todayKey, -i);
      const dayActs = activities.filter((a) => isActivityScheduledOnDate(a, dk));
      dayActs.forEach((act) => {
        const entry = counts.get(act.category) || { category: act.category, scheduled: 0, completed: 0 };
        entry.scheduled += 1;
        const done = completions.some(
          (c) =>
            c.activityId === act.id &&
            c.date === dk &&
            (c.status === 'completed_with_photo' || c.status === 'completed_without_photo')
        );
        if (done) entry.completed += 1;
        counts.set(act.category, entry);
      });
    }
    return Array.from(counts.values())
      .map((item) => ({
        ...item,
        pct: item.scheduled > 0 ? Math.round((item.completed / item.scheduled) * 100) : 0,
      }))
      .sort((a, b) => b.scheduled - a.scheduled)
      .slice(0, 6);
  }, [activities, completions, todayKey]);

  const handleExportCsv = () => {
    const header = 'Date,CompletionRatePct,WaterMl,SleepHours,ExerciseMinutes,FocusMinutes\n';
    const rows = last7DaysSeries
      .map((d) => `${d.date},${d.pct},${d.waterMl},${d.sleepHours},${d.exerciseMin},${d.focusMin}`)
      .join('\n');
    downloadTextFile(`daymate-weekly-analytics-${todayKey}.csv`, header + rows, 'text/csv;charset=utf-8');
  };

  // Build SVG polyline points for completion rate line chart
  const linePoints = last7DaysSeries
    .map((d, idx) => {
      const x = 24 + idx * 46;
      const y = 110 - (d.pct / 100) * 90;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Gentle Reflection</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">Progress &amp; Analytics</h1>
            <p className="text-sm text-[var(--dm-text-muted)]">
              Computed directly from your recorded routine completions, habits, goals, focus, and wellness logs.
            </p>
          </div>
          <PastelButterfly className="hidden sm:block w-10 h-9 opacity-85" />
        </div>
        <Button variant="outline" onClick={handleExportCsv}>
          <Download className="w-4 h-4" />
          Export CSV Report
        </Button>
      </div>

      {/* Completion Rates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="dm-lavender-tint flex items-center gap-5">
          <CircularProgress percent={dailyStats.pct} size={96} strokeWidth={9} />
          <div>
            <p className="text-xs text-[var(--dm-text-muted)]">Daily Completion</p>
            <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
              {dailyStats.completedTotal} / {dailyStats.scheduledTotal}
            </p>
            <p className="text-xs text-[var(--dm-text-soft)]">Today&apos;s activities</p>
          </div>
        </Card>
        <Card className="dm-sage-tint flex items-center gap-5">
          <CircularProgress percent={weeklyStats.pct} size={96} strokeWidth={9} />
          <div>
            <p className="text-xs text-[var(--dm-text-muted)]">7-Day Completion</p>
            <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
              {weeklyStats.completedTotal} / {weeklyStats.scheduledTotal}
            </p>
            <p className="text-xs text-[var(--dm-text-soft)]">Past 7 days</p>
          </div>
        </Card>
        <Card className="dm-blush-tint flex items-center gap-5">
          <CircularProgress percent={monthlyStats.pct} size={96} strokeWidth={9} />
          <div>
            <p className="text-xs text-[var(--dm-text-muted)]">30-Day Completion</p>
            <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
              {monthlyStats.completedTotal} / {monthlyStats.scheduledTotal}
            </p>
            <p className="text-xs text-[var(--dm-text-soft)]">Past 30 days</p>
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="relative overflow-visible dm-dot-paper space-y-4">
          <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-1" />
          <SparkleCluster className="hidden sm:block absolute right-4 top-3 w-9 h-9 opacity-60" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">7-Day Routine Consistency Trend</h2>
            <span className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">% completed</span>
          </div>
          <svg viewBox="0 0 330 135" className="w-full h-44 overflow-visible">
            <line x1="20" y1="20" x2="310" y2="20" stroke="var(--dm-border)" strokeDasharray="3 3" />
            <line x1="20" y1="65" x2="310" y2="65" stroke="var(--dm-border)" strokeDasharray="3 3" />
            <line x1="20" y1="110" x2="310" y2="110" stroke="var(--dm-border)" />
            <polyline
              fill="none"
              stroke="var(--dm-accent)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePoints}
            />
            {last7DaysSeries.map((d, idx) => {
              const x = 24 + idx * 46;
              const y = 110 - (d.pct / 100) * 90;
              return (
                <g key={d.date}>
                  <circle cx={x} cy={y} r="4.5" fill="var(--dm-surface)" stroke="var(--dm-blush)" strokeWidth="2.5" />
                  <text x={x} y="128" textAnchor="middle" fontSize="10" fill="var(--dm-text-muted)" className="font-mono">
                    {d.date.slice(5)}
                  </text>
                </g>
              );
            })}
          </svg>
        </Card>

        <Card className="relative overflow-visible dm-cream-tint space-y-4">
          <WashiTape tone="sage" className="absolute -top-2 right-8 rotate-2" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Weekly Focus &amp; Exercise Minutes</h2>
            <span className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
              Focus {totalFocusMin}m · Move {totalExerciseMin}m
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {last7DaysSeries.map((d) => {
              const maxBar = 120;
              const focusH = Math.min(100, Math.round((d.focusMin / maxBar) * 100));
              const exH = Math.min(100, Math.round((d.exerciseMin / maxBar) * 100));
              return (
                <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div
                      className="w-3 bg-[var(--dm-accent)] rounded-t-lg transition-all"
                      style={{ height: `${Math.max(5, focusH)}%` }}
                      title={`Focus: ${d.focusMin}m`}
                    />
                    <div
                      className="w-3 bg-[var(--dm-sage)] rounded-t-lg transition-all"
                      style={{ height: `${Math.max(5, exH)}%` }}
                      title={`Exercise: ${d.exerciseMin}m`}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-[var(--dm-text-muted)]">{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--dm-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[var(--dm-accent)]" /> Focus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[var(--dm-sage)]" /> Exercise
            </span>
          </div>
        </Card>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="dm-lavender-tint">
          <p className="text-xs text-[var(--dm-text-muted)]">Logged Completions</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">{statusBreakdown.completed}</p>
        </Card>
        <Card className="dm-cream-tint">
          <p className="text-xs text-[var(--dm-text-muted)]">Rescheduled / Skipped</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
            {statusBreakdown.rescheduled + statusBreakdown.skipped}
          </p>
        </Card>
        <Card className="dm-sage-tint">
          <p className="text-xs text-[var(--dm-text-muted)]">Goals Achieved</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">
            {completedGoalsCount} / {goals.length}
          </p>
        </Card>
        <Card className="dm-blush-tint">
          <p className="text-xs text-[var(--dm-text-muted)]">Active Habits</p>
          <p className="font-mono text-2xl font-bold tabular-nums mt-1">{habits.length}</p>
        </Card>
      </div>

      {/* Category Breakdown & 7-Day Data Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Category Consistency (7d)</h2>
            <p className="text-xs text-[var(--dm-text-muted)]">Routine completion rate grouped by category</p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--dm-text-muted)] py-4">Add routine activities to see category consistency.</p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--dm-text)]">{item.category}</span>
                    <span className="font-mono tabular-nums text-[var(--dm-text-muted)]">
                      {item.completed}/{item.scheduled} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.pct}%`,
                        backgroundColor: getCategoryAccent(item.category),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 space-y-4 overflow-hidden">
          <div>
            <h2 className="font-display text-lg font-semibold">7-Day Wellness &amp; Focus Log</h2>
            <p className="text-xs text-[var(--dm-text-muted)]">Daily numerical summary from your recorded logs</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--dm-border)] text-[var(--dm-text-muted)]">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium text-right">Routine</th>
                  <th className="py-2 px-3 font-medium text-right">Water</th>
                  <th className="py-2 px-3 font-medium text-right">Sleep</th>
                  <th className="py-2 px-3 font-medium text-right">Move</th>
                  <th className="py-2 pl-3 font-medium text-right">Focus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--dm-border)] font-mono tabular-nums">
                {last7DaysSeries.map((row) => (
                  <tr key={row.date}>
                    <td className="py-2.5 pr-3 text-[var(--dm-text)]">{row.date}</td>
                    <td className="py-2.5 px-3 text-right text-[var(--dm-accent)] font-semibold">{row.pct}%</td>
                    <td className="py-2.5 px-3 text-right">{row.waterMl} ml</td>
                    <td className="py-2.5 px-3 text-right">{row.sleepHours ? `${row.sleepHours}h` : '—'}</td>
                    <td className="py-2.5 px-3 text-right">{row.exerciseMin}m</td>
                    <td className="py-2.5 pl-3 text-right">{row.focusMin}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
