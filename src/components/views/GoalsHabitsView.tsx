import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Apple,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Edit2,
  Flame,
  Flower2,
  Footprints,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Target,
  Trash2,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { addDaysToKey, getTodayKey, parseDateKey } from '../../lib/utils';
import {
  GOAL_CATEGORIES,
  type GoalCategory,
  type GoalItem,
  type GoalTimeframe,
  type HabitItem,
} from '../../types/daymate';
import { BloomingFlowerProgress } from '../stationery/BloomingFlowerProgress';
import { SatinBow, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

interface GoalsHabitsViewProps {
  externalCreateGoalOpen?: boolean;
  onExternalCreateHandled?: () => void;
}

function getHabitBadgeStyle(title: string, category: string): {
  icon: React.ReactNode;
  bgClass: string;
} {
  const text = `${title} ${category}`.toLowerCase();
  if (text.includes('water') || text.includes('hydrat')) {
    return {
      icon: <Droplets className="w-5 h-5 text-[var(--dm-sky)]" />,
      bgClass: 'bg-[var(--dm-sky-soft)]',
    };
  }
  if (text.includes('sleep') || text.includes('bed') || text.includes('night') || text.includes('rest')) {
    return {
      icon: <Moon className="w-5 h-5 text-[var(--dm-accent)]" />,
      bgClass: 'bg-[var(--dm-accent-soft)]',
    };
  }
  if (text.includes('walk') || text.includes('run') || text.includes('move') || text.includes('exercise') || text.includes('fitness')) {
    return {
      icon: <Footprints className="w-5 h-5 text-[var(--dm-sage)]" />,
      bgClass: 'bg-[var(--dm-sage-soft)]',
    };
  }
  if (text.includes('eat') || text.includes('meal') || text.includes('fruit') || text.includes('nutrition')) {
    return {
      icon: <Apple className="w-5 h-5 text-[var(--dm-butter)]" />,
      bgClass: 'bg-[var(--dm-butter-soft)]',
    };
  }
  if (text.includes('mindful') || text.includes('meditat') || text.includes('breath') || text.includes('journal')) {
    return {
      icon: <Flower2 className="w-5 h-5 text-[var(--dm-blush)]" />,
      bgClass: 'bg-[var(--dm-blush-soft)]',
    };
  }
  if (text.includes('sun') || text.includes('morning') || text.includes('wake')) {
    return {
      icon: <Sun className="w-5 h-5 text-[var(--dm-butter)]" />,
      bgClass: 'bg-[var(--dm-butter-soft)]',
    };
  }
  if (text.includes('read') || text.includes('study') || text.includes('learn')) {
    return {
      icon: <BookOpen className="w-5 h-5 text-[var(--dm-accent)]" />,
      bgClass: 'bg-[var(--dm-accent-soft)]',
    };
  }
  return {
    icon: <Sparkles className="w-5 h-5 text-[var(--dm-accent)]" />,
    bgClass: 'bg-[var(--dm-accent-soft)]',
  };
}

export const GoalsHabitsView: React.FC<GoalsHabitsViewProps> = ({
  externalCreateGoalOpen,
  onExternalCreateHandled,
}) => {
  const { goals, habits, upsertGoal, deleteGoal, upsertHabit, toggleHabitDate, deleteHabit } = useDayMate();
  const [activeTab, setActiveTab] = useState<'habits' | 'goals'>('habits');
  const [showMonthlyGrid, setShowMonthlyGrid] = useState(false);

  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [weekAnchorOffset, setWeekAnchorOffset] = useState(0);

  const [goalCategoryFilter, setGoalCategoryFilter] = useState<string>('all');
  const [goalTimeframeFilter, setGoalTimeframeFilter] = useState<string>('all');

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

  const weekDays = useMemo(() => {
    const anchor = parseDateKey(addDaysToKey(todayKey, weekAnchorOffset * 7));
    const dayOfWeek = anchor.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayDate = new Date(anchor);
    mondayDate.setDate(anchor.getDate() + mondayOffset);
    const mondayKey = `${mondayDate.getFullYear()}-${String(mondayDate.getMonth() + 1).padStart(2, '0')}-${String(
      mondayDate.getDate()
    ).padStart(2, '0')}`;
    return Array.from({ length: 7 }, (_, i) => {
      const key = addDaysToKey(mondayKey, i);
      const d = parseDateKey(key);
      return {
        key,
        shortDay: d.toLocaleDateString(undefined, { weekday: 'short' }),
        letter: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        dayNum: d.getDate(),
      };
    });
  }, [todayKey, weekAnchorOffset]);

  const last30Days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDaysToKey(todayKey, i - 29)), [todayKey]);

  const completedSelectedCount = habits.filter((h) => (h.completedDates || []).includes(selectedDateKey)).length;
  const habitBloomPercent = habits.length > 0 ? Math.round((completedSelectedCount / habits.length) * 100) : 0;
  const topStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);
  const topBestStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-hand text-xl font-bold text-[var(--dm-accent)] leading-none">
            {activeTab === 'habits' ? 'Habit Garden' : 'Milestones & Wishes'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            {activeTab === 'habits' ? 'Daily Habits' : 'Goals & Milestones'}
          </h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            {activeTab === 'habits'
              ? 'Check off your gentle rituals—each checkmark helps your flower bloom.'
              : 'Set meaningful targets across daily, weekly, and long-term milestones.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                activeTab === 'habits' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs' : 'text-[var(--dm-text-muted)]'
              }`}
            >
              Habits ({habits.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                activeTab === 'goals' ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs' : 'text-[var(--dm-text-muted)]'
              }`}
            >
              Goals ({goals.length})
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

      {activeTab === 'habits' && (
        <div className="space-y-5">
          {/* Interactive 7-Day Horizontal Date Strip */}
          <Card className="p-3 sm:p-4 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekAnchorOffset((o) => o - 1)}
                aria-label="Previous week"
                className="w-8 h-8 rounded-2xl flex items-center justify-center text-[var(--dm-text-muted)] hover:bg-[var(--dm-bg-subtle)] cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-2">
                {weekDays.map((day) => {
                  const isSelected = day.key === selectedDateKey;
                  const isToday = day.key === todayKey;
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setSelectedDateKey(day.key)}
                      className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--dm-accent-soft)] text-[var(--dm-accent)]'
                          : 'hover:bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)]'
                      }`}
                    >
                      <span className="text-[11px] font-medium">{day.shortDay}</span>
                      <span
                        className={`text-sm font-display font-bold tabular-nums ${
                          isSelected ? 'text-[var(--dm-accent)]' : 'text-[var(--dm-text)]'
                        }`}
                      >
                        {day.dayNum}
                      </span>
                      {isToday && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--dm-blush)]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setWeekAnchorOffset((o) => o + 1)}
                aria-label="Next week"
                className="w-8 h-8 rounded-2xl flex items-center justify-center text-[var(--dm-text-muted)] hover:bg-[var(--dm-bg-subtle)] cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </Card>

          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-base font-bold text-[var(--dm-text)]">
              {selectedDateKey === todayKey ? "Today's habits" : `Habits for ${selectedDateKey}`}
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
              {completedSelectedCount}/{habits.length} bloomed
            </span>
          </div>

          {habits.length === 0 ? (
            <Card className="py-12 text-center space-y-3">
              <BloomingFlowerProgress percent={25} size={96} className="mx-auto" />
              <p className="font-display text-lg font-semibold">No habits tracked yet</p>
              <p className="text-sm text-[var(--dm-text-muted)]">
                Add gentle rituals like &ldquo;Move your body&rdquo;, &ldquo;Drink water&rdquo;, or &ldquo;Sleep before 11 PM&rdquo;.
              </p>
              <Button onClick={openCreateHabit}>Add First Habit</Button>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-8 space-y-3">
                  {habits.map((h) => {
                    const completedSet = new Set(h.completedDates || []);
                    const doneOnSelected = completedSet.has(selectedDateKey);
                    const badge = getHabitBadgeStyle(h.title, h.category);

                    return (
                      <div
                        key={h.id}
                        className={`dm-card dm-card-lift rounded-3xl px-4 py-3.5 flex items-center justify-between gap-3 ${
                          doneOnSelected ? 'dm-sage-tint' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${badge.bgClass}`}
                          >
                            {badge.icon}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-display font-semibold text-sm sm:text-base text-[var(--dm-text)] truncate">
                              {h.title}
                            </h3>
                            <p className="text-xs text-[var(--dm-text-muted)] truncate">
                              {h.category} · {h.frequency === 'daily' ? 'Daily ritual' : `${h.targetDaysPerWeek} days/week`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                          {(h.streak || 0) > 0 && (
                            <div className="text-right pr-1 hidden xs:block sm:block">
                              <p className="font-display text-sm font-bold tabular-nums text-[var(--dm-text)]">
                                {h.streak}
                              </p>
                              <p className="text-[10px] text-[var(--dm-text-soft)]">day streak</p>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditHabit(h)}
                            title="Edit habit"
                            aria-label={`Edit ${h.title}`}
                            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--dm-text-soft)] hover:text-[var(--dm-text)] hover:bg-[var(--dm-bg-subtle)] cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete habit "${h.title}"?`)) deleteHabit(h.id);
                            }}
                            title="Delete habit"
                            aria-label={`Delete ${h.title}`}
                            className="h-8 w-8 rounded-xl flex items-center justify-center text-red-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            animate={doneOnSelected ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                            transition={{ duration: 0.22 }}
                            onClick={() => toggleHabitDate(h, selectedDateKey)}
                            aria-label={`Toggle ${h.title} for ${selectedDateKey}`}
                            className={`w-10 h-10 rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                              doneOnSelected
                                ? 'bg-[var(--dm-sage)] border-[var(--dm-sage)] text-white shadow-xs'
                                : 'border-[var(--dm-border-strong)] hover:border-[var(--dm-sage)]'
                            }`}
                          >
                            {doneOnSelected && <Check className="w-5 h-5 stroke-[2.5]" />}
                          </motion.button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Flower Bloom & Streak Summary Card */}
                <div className="lg:col-span-4 space-y-4">
                  <Card className="space-y-4 dm-lavender-tint relative overflow-visible">
                    <WashiTape tone="blush" className="absolute -top-2 right-8 rotate-2" />
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-hand text-xl font-bold text-[var(--dm-accent)] leading-none">
                          Daily Bloom
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Flame className="w-5 h-5 text-[var(--dm-butter)] fill-[var(--dm-butter)]" />
                          <span className="font-display text-2xl font-bold tabular-nums text-[var(--dm-text)]">
                            {topStreak} days
                          </span>
                        </div>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                          Best streak: {topBestStreak}d
                        </p>
                      </div>
                      <BloomingFlowerProgress percent={habitBloomPercent} size={96} />
                    </div>

                    <div className="pt-2">
                      <div className="grid grid-cols-7 gap-2 items-end h-24">
                        {weekDays.map((day) => {
                          const doneCount = habits.filter((h) => (h.completedDates || []).includes(day.key)).length;
                          const ratio = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;
                          const isSelected = day.key === selectedDateKey;
                          return (
                            <button
                              key={day.key}
                              type="button"
                              onClick={() => setSelectedDateKey(day.key)}
                              title={`${day.key}: ${doneCount}/${habits.length} completed`}
                              className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                            >
                              <div className="w-3 sm:w-3.5 bg-[var(--dm-surface)] rounded-full h-16 flex items-end overflow-hidden border border-[var(--dm-border)]">
                                <div
                                  className={`w-full rounded-full transition-all duration-300 ${
                                    isSelected ? 'bg-[var(--dm-sage)]' : 'bg-[var(--dm-sage)]/75 group-hover:bg-[var(--dm-sage)]'
                                  }`}
                                  style={{ height: `${Math.max(ratio > 0 ? 18 : 6, ratio)}%` }}
                                />
                              </div>
                              <span
                                className={`text-[11px] font-medium ${
                                  isSelected ? 'text-[var(--dm-text)] font-bold' : 'text-[var(--dm-text-muted)]'
                                }`}
                              >
                                {day.letter}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--dm-border)] flex items-center justify-between">
                      <span className="text-xs text-[var(--dm-text-muted)]">30-day check-in grid</span>
                      <button
                        type="button"
                        onClick={() => setShowMonthlyGrid((s) => !s)}
                        className="text-xs font-medium text-[var(--dm-accent)] hover:underline cursor-pointer"
                      >
                        {showMonthlyGrid ? 'Hide Grid' : 'Show 30 Days'}
                      </button>
                    </div>
                  </Card>
                </div>
              </div>

              {showMonthlyGrid && (
                <Card className="space-y-4">
                  <h3 className="font-display text-base font-semibold">30-Day Consistency Grid</h3>
                  <div className="space-y-3">
                    {habits.map((h) => {
                      const completedSet = new Set(h.completedDates || []);
                      return (
                        <div key={`grid_${h.id}`} className="space-y-1.5">
                          <p className="text-xs font-medium text-[var(--dm-text)]">{h.title}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {last30Days.map((dayKey) => {
                              const checked = completedSet.has(dayKey);
                              return (
                                <button
                                  key={dayKey}
                                  type="button"
                                  onClick={() => toggleHabitDate(h, dayKey)}
                                  title={`${dayKey} — click to toggle`}
                                  className={`h-7 min-w-[28px] px-1 rounded-xl text-[11px] font-mono tabular-nums border cursor-pointer transition-colors ${
                                    checked
                                      ? 'bg-[var(--dm-sage)] text-white border-[var(--dm-sage)]'
                                      : 'bg-[var(--dm-bg-subtle)] text-[var(--dm-text-muted)] border-[var(--dm-border)] hover:border-[var(--dm-sage)]'
                                  }`}
                                >
                                  {dayKey.slice(-2)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      )}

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
                  <Card key={g.id} className="space-y-4 dm-card-lift relative">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <SatinBow className="w-6 h-4" tone={g.completed ? 'blush' : 'lavender'} />
                          <p className="text-xs text-[var(--dm-accent)] font-medium">
                            {g.category} · {g.timeframe.replace('_', ' ')}
                          </p>
                        </div>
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
                          className={`h-full rounded-full transition-all duration-300 ${
                            g.completed ? 'bg-[var(--dm-sage)]' : 'bg-[var(--dm-accent)]'
                          }`}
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
              placeholder="e.g., Move your body 30 min"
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
