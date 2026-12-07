import React, { useMemo, useState } from 'react';
import { Check, Edit2, Flame, Plus, Target, Trash2 } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, getTodayKey } from '../../lib/utils';
import {
  GOAL_CATEGORIES,
  type GoalCategory,
  type GoalItem,
  type GoalTimeframe,
  type HabitItem,
} from '../../types/daymate';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

interface GoalsHabitsViewProps {
  externalCreateGoalOpen?: boolean;
  onExternalCreateHandled?: () => void;
}

export const GoalsHabitsView: React.FC<GoalsHabitsViewProps> = ({
  externalCreateGoalOpen,
  onExternalCreateHandled,
}) => {
  const { goals, habits, upsertGoal, deleteGoal, upsertHabit, toggleHabitDate, deleteHabit } = useDayMate();
  const [activeTab, setActiveTab] = useState<'goals' | 'habits'>('goals');
  const [habitCalendarView, setHabitCalendarView] = useState<'weekly' | 'monthly'>('weekly');

  const [goalCategoryFilter, setGoalCategoryFilter] = useState<string>('all');
  const [goalTimeframeFilter, setGoalTimeframeFilter] = useState<string>('all');

  // Goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCategory, setGCategory] = useState<GoalCategory>('Health');
  const [gTimeframe, setGTimeframe] = useState<GoalTimeframe>('daily');
  const [gTarget, setGTarget] = useState(8);
  const [gCurrent, setGCurrent] = useState(0);
  const [gUnit, setGUnit] = useState('glasses');
  const [gDeadline, setGDeadline] = useState('');
  const [gReminder, setGReminder] = useState(false);

  // Habit modal state
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);
  const [hTitle, setHTitle] = useState('');
  const [hCategory, setHCategory] = useState('Health');
  const [hFreq, setHFreq] = useState<'daily' | 'weekly'>('daily');
  const [hTargetDays, setHTargetDays] = useState(5);

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGTitle('');
    setGDesc('');
    setGCategory('Health');
    setGTimeframe('daily');
    setGTarget(8);
    setGCurrent(0);
    setGUnit('glasses');
    setGDeadline('');
    setGReminder(false);
    setGoalModalOpen(true);
  };

  React.useEffect(() => {
    if (externalCreateGoalOpen) {
      setActiveTab('goals');
      openCreateGoal();
      onExternalCreateHandled?.();
    }
  }, [externalCreateGoalOpen]);

  const openEditGoal = (g: GoalItem) => {
    setEditingGoal(g);
    setGTitle(g.title);
    setGDesc(g.description || '');
    setGCategory(g.category);
    setGTimeframe(g.timeframe);
    setGTarget(g.targetValue);
    setGCurrent(g.currentValue);
    setGUnit(g.unit);
    setGDeadline(g.deadline || '');
    setGReminder(Boolean(g.reminderEnabled));
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    await upsertGoal(
      {
        title: gTitle.trim(),
        description: gDesc.trim(),
        category: gCategory,
        timeframe: gTimeframe,
        targetValue: Math.max(1, gTarget),
        currentValue: Math.max(0, gCurrent),
        unit: gUnit.trim() || 'times',
        deadline: gDeadline,
        reminderEnabled: gReminder,
        completed: gCurrent >= gTarget,
      },
      editingGoal?.id
    );
    setGoalModalOpen(false);
  };

  const openCreateHabit = () => {
    setEditingHabit(null);
    setHTitle('');
    setHCategory('Health');
    setHFreq('daily');
    setHTargetDays(5);
    setHabitModalOpen(true);
  };

  const openEditHabit = (h: HabitItem) => {
    setEditingHabit(h);
    setHTitle(h.title);
    setHCategory(h.category);
    setHFreq(h.frequency);
    setHTargetDays(h.targetDaysPerWeek ?? 5);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hTitle.trim()) return;
    await upsertHabit(
      {
        title: hTitle.trim(),
        category: hCategory.trim() || 'Health',
        frequency: hFreq,
        targetDaysPerWeek: hFreq === 'daily' ? 7 : hTargetDays,
        streak: editingHabit?.streak ?? 0,
        bestStreak: editingHabit?.bestStreak ?? 0,
        completedDates: editingHabit?.completedDates ?? [],
        lastCompletedDate: editingHabit?.lastCompletedDate ?? '',
      },
      editingHabit?.id
    );
    setHTitle('');
    setEditingHabit(null);
    setHabitModalOpen(false);
  };

  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      if (goalCategoryFilter !== 'all' && g.category !== goalCategoryFilter) return false;
      if (goalTimeframeFilter !== 'all' && g.timeframe !== goalTimeframeFilter) return false;
      return true;
    });
  }, [goals, goalCategoryFilter, goalTimeframeFilter]);

  const todayKey = getTodayKey();
  const last7Days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysToKey(todayKey, i - 6)), [todayKey]);
  const last30Days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDaysToKey(todayKey, i - 29)), [todayKey]);

  const getEncouragementForHabit = (h: HabitItem) => {
    const doneToday = (h.completedDates || []).includes(todayKey);
    if (doneToday) return 'Checked in today — wonderful consistency!';
    if ((h.streak || 0) > 0) return `Keep your ${h.streak}-day rhythm going whenever you're ready.`;
    return 'Every fresh day is a welcoming place to restart gently.';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Goals & Habit Tracker</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Set meaningful milestones and nurture supportive daily habits without pressure.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeTab === 'goals' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs' : 'text-[var(--dm-text-muted)]'
              }`}
            >
              Goals ({goals.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeTab === 'habits' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs' : 'text-[var(--dm-text-muted)]'
              }`}
            >
              Habits ({habits.length})
            </button>
          </div>
          {activeTab === 'goals' ? (
            <Button onClick={openCreateGoal}>
              <Plus className="w-4 h-4" />
              Add Goal
            </Button>
          ) : (
            <Button onClick={openCreateHabit}>
              <Plus className="w-4 h-4" />
              Add Habit
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'goals' && (
        <>
          {goals.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Select
                  value={goalCategoryFilter}
                  onChange={(e) => setGoalCategoryFilter(e.target.value)}
                  className="w-auto min-w-[160px] h-9 text-xs"
                  aria-label="Filter goals by category"
                >
                  <option value="all">All Categories</option>
                  {GOAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
                <Select
                  value={goalTimeframeFilter}
                  onChange={(e) => setGoalTimeframeFilter(e.target.value)}
                  className="w-auto min-w-[140px] h-9 text-xs"
                  aria-label="Filter goals by timeframe"
                >
                  <option value="all">All Timeframes</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="long_term">Long-term</option>
                  <option value="custom">Custom</option>
                </Select>
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
                {filteredGoals.filter((g) => g.completed).length} completed · {filteredGoals.filter((g) => !g.completed).length} active
              </span>
            </div>
          )}

          {filteredGoals.length === 0 ? (
            <Card className="py-12 text-center space-y-3">
              <Target className="w-8 h-8 mx-auto text-[var(--dm-text-soft)]" />
              <p className="font-display text-lg font-semibold">
                {goals.length === 0 ? 'No goals created yet' : 'No goals match these filters'}
              </p>
              <p className="text-sm text-[var(--dm-text-muted)] max-w-md mx-auto">
                Examples: Walk 30 minutes, Read 10 pages, Study 3 hours, or Save $200 this month.
              </p>
              <Button onClick={openCreateGoal}>Create Goal</Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGoals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
                return (
                  <Card key={g.id} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-[var(--dm-accent)] font-medium">
                          {g.category} · {g.timeframe.replace('_', ' ')}
                        </p>
                        <h3 className="font-display font-semibold text-base">{g.title}</h3>
                        {g.description && <p className="text-xs text-[var(--dm-text-muted)]">{g.description}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button size="sm" variant="ghost" onClick={() => openEditGoal(g)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm(`Delete goal "${g.title}"?`)) deleteGoal(g.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span>
                          {g.currentValue} / {g.targetValue} {g.unit}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--dm-accent)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const nextVal = Math.min(g.targetValue, g.currentValue + 1);
                            upsertGoal({ ...g, currentValue: nextVal, completed: nextVal >= g.targetValue }, g.id);
                          }}
                        >
                          +1 {g.unit}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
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
                        >
                          {g.completed ? 'Reopen' : 'Complete'}
                        </Button>
                      </div>
                      {g.deadline && (
                        <span className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                          Due {g.deadline}
                        </span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'habits' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--dm-text-muted)]">
              Missed a day? That&apos;s normal—your best consistency stays recorded and you can pick right back up today.
            </p>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
              <button
                type="button"
                onClick={() => setHabitCalendarView('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  habitCalendarView === 'weekly' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)]' : 'text-[var(--dm-text-muted)]'
                }`}
              >
                7-Day
              </button>
              <button
                type="button"
                onClick={() => setHabitCalendarView('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  habitCalendarView === 'monthly' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)]' : 'text-[var(--dm-text-muted)]'
                }`}
              >
                30-Day
              </button>
            </div>
          </div>

          {habits.length === 0 ? (
            <Card className="py-12 text-center space-y-3">
              <Flame className="w-8 h-8 mx-auto text-[var(--dm-text-soft)]" />
              <p className="font-display text-lg font-semibold">No habits tracked yet</p>
              <p className="text-sm text-[var(--dm-text-muted)]">
                Add habits like &ldquo;Wake up at 5:30 AM&rdquo;, &ldquo;Read 10 pages&rdquo;, or &ldquo;Sleep before 10 PM&rdquo;.
              </p>
              <Button onClick={openCreateHabit}>Add First Habit</Button>
            </Card>
          ) : (
            <div className="space-y-4">
              {habits.map((h) => {
                const completedSet = new Set(h.completedDates || []);
                const doneToday = completedSet.has(todayKey);
                const daysWindow = habitCalendarView === 'weekly' ? last7Days : last30Days;
                const windowCount = daysWindow.filter((d) => completedSet.has(d)).length;
                const pct = Math.round((windowCount / daysWindow.length) * 100);

                return (
                  <Card key={h.id} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-display font-semibold text-base">{h.title}</h3>
                          <span className="text-xs font-mono tabular-nums text-[var(--dm-accent)]">
                            {h.streak}d streak · Best {h.bestStreak}d
                          </span>
                        </div>
                        <p className="text-xs text-[var(--dm-text-muted)]">
                          {h.category} · {pct}% over last {daysWindow.length} days · {getEncouragementForHabit(h)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant={doneToday ? 'secondary' : 'primary'}
                          onClick={() => toggleHabitDate(h, todayKey)}
                        >
                          <Check className="w-4 h-4" />
                          {doneToday ? 'Completed Today' : 'Check In Today'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEditHabit(h)} title="Edit habit">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm(`Delete habit "${h.title}"?`)) deleteHabit(h.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {daysWindow.map((dayKey) => {
                        const checked = completedSet.has(dayKey);
                        return (
                          <button
                            key={dayKey}
                            type="button"
                            onClick={() => toggleHabitDate(h, dayKey)}
                            title={`${dayKey} — click to toggle`}
                            className={`h-8 min-w-[32px] px-1.5 rounded-lg text-[11px] font-mono tabular-nums border cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[var(--dm-accent)] text-white border-[var(--dm-accent)]'
                                : 'bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)] border-[var(--dm-border)] hover:border-[var(--dm-accent)]'
                            }`}
                          >
                            {dayKey.slice(-2)}
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Goal Modal */}
      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title={editingGoal ? 'Edit Goal' : 'Create Goal'}>
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Goal name</label>
            <Input
              value={gTitle}
              maxLength={140}
              onChange={(e) => setGTitle(e.target.value)}
              placeholder="e.g., Read 10 pages daily"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <Select value={gCategory} onChange={(e) => setGCategory(e.target.value as GoalCategory)}>
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Timeframe</label>
              <Select value={gTimeframe} onChange={(e) => setGTimeframe(e.target.value as GoalTimeframe)}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="long_term">Long-term</option>
                <option value="custom">Custom</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Current</label>
              <Input type="number" min={0} value={gCurrent} onChange={(e) => setGCurrent(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target</label>
              <Input type="number" min={1} value={gTarget} onChange={(e) => setGTarget(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Unit</label>
              <Input value={gUnit} maxLength={30} onChange={(e) => setGUnit(e.target.value)} placeholder="pages, min..." />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Deadline (optional)</label>
            <Input type="date" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea rows={2} maxLength={600} value={gDesc} onChange={(e) => setGDesc(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={gReminder} onChange={(e) => setGReminder(e.target.checked)} />
            <span>Keep reminder active for this goal</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingGoal ? 'Save Goal' : 'Create Goal'}</Button>
          </div>
        </form>
      </Modal>

      {/* Habit Modal */}
      <Modal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        title={editingHabit ? 'Edit Habit' : 'Create Habit'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveHabit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Habit name</label>
            <Input
              value={hTitle}
              maxLength={120}
              onChange={(e) => setHTitle(e.target.value)}
              placeholder="e.g., Wake up at 5:30 AM"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <Input value={hCategory} maxLength={50} onChange={(e) => setHCategory(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Frequency</label>
              <Select value={hFreq} onChange={(e) => setHFreq(e.target.value as 'daily' | 'weekly')}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly target</option>
              </Select>
            </div>
          </div>
          {hFreq === 'weekly' && (
            <div>
              <label className="block text-xs font-medium mb-1">Days per week</label>
              <Input type="number" min={1} max={7} value={hTargetDays} onChange={(e) => setHTargetDays(Number(e.target.value))} />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setHabitModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingHabit ? 'Save Habit' : 'Add Habit'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
