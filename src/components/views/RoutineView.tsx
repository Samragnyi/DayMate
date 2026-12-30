import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  Copy,
  Edit2,
  LayoutTemplate,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { formatTimestampReadable } from '../../lib/photoValidation';
import { ROUTINE_TEMPLATES } from '../../lib/templates';
import {
  addDaysToKey,
  findOverlappingActivities,
  formatTime12,
  getCategoryAccent,
  getTodayKey,
  isActivityScheduledOnDate,
  timeToMinutes,
} from '../../lib/utils';
import {
  ACTIVITY_CATEGORIES,
  type PriorityLevel,
  type RepeatFrequency,
  type RoutineActivity,
  type RoutinePlan,
} from '../../types/daymate';
import { QuickProofModal } from '../modals/QuickProofModal';
import { BloomingFlowerProgress } from '../stationery/BloomingFlowerProgress';
import { SatinBow, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROUTINE_COLOR_OPTIONS = ['#8b74eb', '#ea7fae', '#5ea885', '#78a6f2', '#d99b38'];

interface RoutineViewProps {
  externalCreateOpen?: boolean;
  onExternalCreateHandled?: () => void;
}

export const RoutineView: React.FC<RoutineViewProps> = ({
  externalCreateOpen,
  onExternalCreateHandled,
}) => {
  const {
    routines,
    activities,
    completions,
    upsertRoutine,
    deleteRoutine,
    upsertActivity,
    deleteActivity,
    setActivityCompletion,
    applyRoutineTemplate,
  } = useDayMate();

  const [filterMode, setFilterMode] = useState<'all' | 'weekdays' | 'weekends' | 'paused'>('all');
  const [routineFilter, setRoutineFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [editing, setEditing] = useState<RoutineActivity | null>(null);
  const [proofTarget, setProofTarget] = useState<RoutineActivity | null>(null);
  const [proofModalOpen, setProofModalOpen] = useState(false);

  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutinePlan | null>(null);
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineDescription, setRoutineDescription] = useState('');
  const [routineScheduleType, setRoutineScheduleType] = useState<RoutinePlan['scheduleType']>('daily');
  const [routineColorTag, setRoutineColorTag] = useState('#8b74eb');
  const [routineActive, setRoutineActive] = useState(true);
  const [savingRoutine, setSavingRoutine] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Morning routine');
  const [customCategory, setCustomCategory] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('08:30');
  const [date, setDate] = useState(getTodayKey());
  const [repeatFrequency, setRepeatFrequency] = useState<RepeatFrequency>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(5);
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [notes, setNotes] = useState('');
  const [requirePhotoProof, setRequirePhotoProof] = useState(false);
  const [routineId, setRoutineId] = useState('');
  const [overlapWarning, setOverlapWarning] = useState<RoutineActivity[]>([]);
  const [confirmOverlap, setConfirmOverlap] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreateRoutineModal = () => {
    setEditingRoutine(null);
    setRoutineTitle('');
    setRoutineDescription('');
    setRoutineScheduleType('daily');
    setRoutineColorTag('#8b74eb');
    setRoutineActive(true);
    setRoutineModalOpen(true);
  };

  const openEditRoutineModal = (plan: RoutinePlan) => {
    setEditingRoutine(plan);
    setRoutineTitle(plan.title);
    setRoutineDescription(plan.description || '');
    setRoutineScheduleType(plan.scheduleType);
    setRoutineColorTag(plan.colorTag || '#8b74eb');
    setRoutineActive(plan.active);
    setRoutineModalOpen(true);
  };

  const handleSaveRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineTitle.trim()) return;
    setSavingRoutine(true);
    try {
      await upsertRoutine(
        {
          title: routineTitle.trim(),
          description: routineDescription.trim(),
          scheduleType: routineScheduleType,
          active: routineActive,
          colorTag: routineColorTag,
        },
        editingRoutine?.id
      );
      setRoutineModalOpen(false);
    } finally {
      setSavingRoutine(false);
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Morning routine');
    setCustomCategory('');
    setStartTime('08:00');
    setEndTime('08:30');
    setDate(getTodayKey());
    setRepeatFrequency('daily');
    setWeekdays([1, 2, 3, 4, 5]);
    setReminderEnabled(true);
    setReminderMinutesBefore(5);
    setPriority('medium');
    setNotes('');
    setRequirePhotoProof(false);
    setRoutineId(routineFilter !== 'all' ? routineFilter : '');
    setOverlapWarning([]);
    setConfirmOverlap(false);
    setFormError(null);
    setModalOpen(true);
  };

  React.useEffect(() => {
    if (externalCreateOpen) {
      openCreateModal();
      onExternalCreateHandled?.();
    }
  }, [externalCreateOpen]);

  const openEditModal = (act: RoutineActivity) => {
    setEditing(act);
    setTitle(act.title);
    setDescription(act.description || '');
    const isStandard = (ACTIVITY_CATEGORIES as readonly string[]).includes(act.category);
    setCategory(isStandard ? act.category : 'Custom');
    setCustomCategory(isStandard ? '' : act.category);
    setStartTime(act.startTime);
    setEndTime(act.endTime);
    setDate(act.date || getTodayKey());
    setRepeatFrequency(act.repeatFrequency);
    setWeekdays(act.weekdays || []);
    setReminderEnabled(Boolean(act.reminderEnabled));
    setReminderMinutesBefore(act.reminderMinutesBefore ?? 5);
    setPriority(act.priority);
    setNotes(act.notes || '');
    setRequirePhotoProof(Boolean(act.requirePhotoProof));
    setRoutineId(act.routineId || '');
    setOverlapWarning([]);
    setConfirmOverlap(false);
    setFormError(null);
    setModalOpen(true);
  };

  const usedCategories = useMemo(() => {
    const set = new Set<string>();
    activities.forEach((a) => set.add(a.category));
    return Array.from(set).sort();
  }, [activities]);

  const sortedActivities = useMemo(() => {
    return [...activities]
      .filter((a) => {
        if (filterMode === 'paused') return a.paused;
        if (filterMode === 'weekdays') return !a.paused && (a.repeatFrequency === 'weekdays' || a.repeatFrequency === 'daily');
        if (filterMode === 'weekends') return !a.paused && (a.repeatFrequency === 'weekends' || a.repeatFrequency === 'daily');
        return true;
      })
      .filter((a) => (routineFilter === 'all' ? true : a.routineId === routineFilter))
      .filter((a) => (categoryFilter === 'all' ? true : a.category === categoryFilter))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime) || (a.order ?? 0) - (b.order ?? 0));
  }, [activities, filterMode, routineFilter, categoryFilter]);

  const timeBlockSummary = useMemo(() => {
    let morning = 0;
    let afternoon = 0;
    let evening = 0;
    sortedActivities.forEach((a) => {
      const m = timeToMinutes(a.startTime);
      if (m < 12 * 60) morning += 1;
      else if (m < 17 * 60) afternoon += 1;
      else evening += 1;
    });
    return { morning, afternoon, evening };
  }, [sortedActivities]);

  const todayKey = getTodayKey();
  const tomorrowKey = addDaysToKey(todayKey, 1);

  const todayScheduledCount = useMemo(
    () => activities.filter((a) => isActivityScheduledOnDate(a, todayKey)).length,
    [activities, todayKey]
  );
  const todayCompletedCount = useMemo(() => {
    const scheduledIds = new Set(activities.filter((a) => isActivityScheduledOnDate(a, todayKey)).map((a) => a.id));
    return completions.filter(
      (c) =>
        c.date === todayKey &&
        scheduledIds.has(c.activityId) &&
        (c.status === 'completed_with_photo' || c.status === 'completed_without_photo')
    ).length;
  }, [activities, completions, todayKey]);
  const todayRoutinePct =
    todayScheduledCount > 0 ? Math.round((todayCompletedCount / todayScheduledCount) * 100) : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) return setFormError('Please give this activity a title.');
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      return setFormError('End time must be later than start time.');
    }
    const finalCat = category === 'Custom' ? customCategory.trim() || 'Custom' : category;

    if (!editing) {
      const duplicate = activities.find(
        (a) => a.title.toLowerCase() === title.trim().toLowerCase() && a.startTime === startTime && a.repeatFrequency === repeatFrequency
      );
      if (duplicate) {
        return setFormError('An identical activity already exists at this time.');
      }
    }

    const overlaps = findOverlappingActivities(
      { id: editing?.id, startTime, endTime, repeatFrequency, date, weekdays },
      activities
    );
    if (overlaps.length > 0 && !confirmOverlap) {
      setOverlapWarning(overlaps);
      return;
    }

    setSaving(true);
    try {
      await upsertActivity(
        {
          routineId: routineId || '',
          title: title.trim(),
          description: description.trim(),
          category: finalCat,
          startTime,
          endTime,
          date: repeatFrequency === 'once' ? date : '',
          repeatFrequency,
          weekdays: repeatFrequency === 'custom' || repeatFrequency === 'weekly' ? weekdays : [],
          reminderEnabled,
          reminderMinutesBefore,
          priority,
          notes: notes.trim(),
          requirePhotoProof,
          paused: editing?.paused ?? false,
          order: editing?.order ?? activities.length,
        },
        editing?.id
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save activity.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveOrder = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sortedActivities.length) return;
    const current = sortedActivities[index];
    const swap = sortedActivities[targetIdx];
    await upsertActivity({ ...current, order: targetIdx }, current.id);
    await upsertActivity({ ...swap, order: index }, swap.id);
  };

  const handleDuplicate = async (act: RoutineActivity) => {
    await upsertActivity({
      ...act,
      title: `${act.title} (Copy)`,
      order: activities.length,
    });
  };

  const handleMoveUnfinishedToTomorrow = async (act: RoutineActivity) => {
    await upsertActivity({
      ...act,
      date: tomorrowKey,
      repeatFrequency: 'once',
      order: activities.length,
    });
    await setActivityCompletion(act, todayKey, 'rescheduled', { rescheduledTo: tomorrowKey });
  };

  return (
    <div className="space-y-6">
      {/* Routine Bloom Hero Header */}
      <Card className="dm-lavender-tint relative overflow-visible">
        <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-1" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <SatinBow className="w-7 h-5" tone="blush" />
              <span className="font-hand text-xl font-bold text-[var(--dm-accent)]">Daily Routine Garden</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">My Daily Routine</h1>
            <p className="text-sm text-[var(--dm-text-muted)] max-w-xl">
              Build flexible weekday, weekend, or custom blocks. Every finished ritual helps your flower bloom.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button variant="outline" onClick={() => setTemplatesOpen(true)}>
                <LayoutTemplate className="w-4 h-4" />
                Starter Templates
              </Button>
              <Button onClick={openCreateModal}>
                <Plus className="w-4 h-4" />
                Add Activity
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-5 self-start md:self-center rounded-3xl bg-[var(--dm-surface)]/85 border border-[var(--dm-border)] px-5 py-3.5 shrink-0">
            <BloomingFlowerProgress percent={todayRoutinePct} size={88} />
            <div className="space-y-1 text-xs">
              <p className="font-hand text-lg font-bold text-[var(--dm-text)]">Today&apos;s Bloom</p>
              <p className="font-mono tabular-nums text-[var(--dm-text-muted)]">
                {todayCompletedCount}/{todayScheduledCount} blocks done
              </p>
              <p className="text-[11px] text-[var(--dm-text-soft)]">
                Morning {timeBlockSummary.morning} · Afternoon {timeBlockSummary.afternoon} · Eve {timeBlockSummary.evening}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Routine Plans Strip */}
      <Card className="p-4 sm:p-5 space-y-3 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold">Routine Plans</h2>
            <p className="text-xs text-[var(--dm-text-muted)]">
              Organize separate morning, weekday, or weekend routine plans and filter your schedule below.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={openCreateRoutineModal}>
            <Plus className="w-3.5 h-3.5" />
            New Routine Plan
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRoutineFilter('all')}
            className={`px-3 py-2 rounded-2xl border text-xs font-medium cursor-pointer transition-colors ${
              routineFilter === 'all'
                ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)] text-[var(--dm-accent)]'
                : 'border-[var(--dm-border)] bg-[var(--dm-surface)] text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
            }`}
          >
            All Plans ({activities.length})
          </button>

          {routines.map((plan) => {
            const count = activities.filter((a) => a.routineId === plan.id).length;
            const selected = routineFilter === plan.id;
            return (
              <div
                key={plan.id}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs transition-colors ${
                  selected
                    ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)]'
                    : 'border-[var(--dm-border)] bg-[var(--dm-surface)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setRoutineFilter(selected ? 'all' : plan.id)}
                  className="inline-flex items-center gap-2 cursor-pointer text-left"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: plan.colorTag || '#8b74eb' }}
                    aria-hidden="true"
                  />
                  <span className={`font-medium ${!plan.active ? 'opacity-60 line-through' : ''}`}>{plan.title}</span>
                  <span className="text-[var(--dm-text-muted)] font-mono tabular-nums">
                    ({count} · {plan.scheduleType})
                  </span>
                </button>
                <button
                  type="button"
                  title={plan.active ? 'Pause routine plan' : 'Activate routine plan'}
                  onClick={() => upsertRoutine({ ...plan, active: !plan.active }, plan.id)}
                  className="p-1 text-[var(--dm-text-muted)] hover:text-[var(--dm-text)] cursor-pointer"
                >
                  {plan.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  title="Edit routine plan"
                  onClick={() => openEditRoutineModal(plan)}
                  className="p-1 text-[var(--dm-text-muted)] hover:text-[var(--dm-text)] cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete routine plan"
                  onClick={() => {
                    if (window.confirm(`Delete routine plan "${plan.title}"? Activities will stay in All Plans.`)) {
                      if (routineFilter === plan.id) setRoutineFilter('all');
                      deleteRoutine(plan.id);
                    }
                  }}
                  className="p-1 text-red-500 hover:opacity-80 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Filter Tabs & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]">
            {(
              [
                { id: 'all', label: 'All Activities' },
                { id: 'weekdays', label: 'Weekdays' },
                { id: 'weekends', label: 'Weekends' },
                { id: 'paused', label: 'Paused' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  filterMode === tab.id
                    ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                    : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {usedCategories.length > 0 && (
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-auto min-w-[160px] h-9 text-xs"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {usedCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          )}
        </div>
        <span className="text-xs font-mono tabular-nums text-[var(--dm-text-muted)]">
          {sortedActivities.length} total activities
        </span>
      </div>

      {sortedActivities.length === 0 ? (
        <Card className="py-14 text-center space-y-4">
          <p className="font-display text-lg font-semibold">No routine activities in this view</p>
          <p className="text-sm text-[var(--dm-text-muted)] max-w-md mx-auto">
            Create your own schedule from scratch or import one of DayMate&apos;s customizable templates.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => setTemplatesOpen(true)}>Browse Templates</Button>
            <Button onClick={openCreateModal}>Add Activity</Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedActivities.map((act, idx) => {
            const comp = completions.find((c) => c.activityId === act.id && c.date === todayKey);
            return (
              <Card key={act.id} className="p-4 sm:p-5 dm-card-lift flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: getCategoryAccent(act.category) }}
                      aria-hidden="true"
                    />
                    <h3 className={`font-display font-semibold text-base ${act.paused ? 'opacity-60' : ''}`}>
                      {act.title}
                    </h3>
                    {act.paused && <span className="text-xs text-amber-600 dark:text-amber-400">Paused</span>}
                    {comp?.status && (
                      <span className="text-xs text-[var(--dm-accent)]">
                        · Today: {comp.status.replace(/_/g, ' ')}
                        {comp.completedAt ? ` (${formatTimestampReadable(comp.completedAt)})` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                    {formatTime12(act.startTime)} – {formatTime12(act.endTime)} · {act.category} ·{' '}
                    {act.repeatFrequency === 'custom' && act.weekdays?.length
                      ? act.weekdays.map((d) => WEEKDAY_LABELS[d]).join(', ')
                      : act.repeatFrequency}{' '}
                    · Priority: {act.priority}
                    {act.requirePhotoProof ? ' · Photo proof required' : ''}
                  </p>
                  {act.description && (
                    <p className="text-xs text-[var(--dm-text-muted)]">{act.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant={act.requirePhotoProof ? 'secondary' : 'outline'}
                    title={
                      act.requirePhotoProof
                        ? 'Disable required photo proof for this activity'
                        : 'Require photo proof when completing this activity'
                    }
                    onClick={() =>
                      upsertActivity({ ...act, requirePhotoProof: !act.requirePhotoProof }, act.id)
                    }
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {act.requirePhotoProof ? 'Photo Proof: On' : 'Photo Proof: Off'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    title="Attach a personal completion photo"
                    onClick={() => {
                      setProofTarget(act);
                      setProofModalOpen(true);
                    }}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Attach Photo
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Move up"
                    onClick={() => handleMoveOrder(idx, -1)}
                    disabled={idx === 0}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Move down"
                    onClick={() => handleMoveOrder(idx, 1)}
                    disabled={idx === sortedActivities.length - 1}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMoveUnfinishedToTomorrow(act)}
                    title="Create a one-time recovery copy for tomorrow"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    Tomorrow
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title={act.paused ? 'Resume activity' : 'Pause activity'}
                    onClick={() => upsertActivity({ ...act, paused: !act.paused }, act.id)}
                  >
                    {act.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </Button>
                  <Button size="sm" variant="ghost" title="Duplicate" onClick={() => handleDuplicate(act)}>
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" title="Edit" onClick={() => openEditModal(act)}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Delete"
                    onClick={() => {
                      if (window.confirm(`Delete "${act.title}" from your routine?`)) {
                        deleteActivity(act.id);
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Routine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Routine Activity' : 'Add Routine Activity'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Activity title</label>
            <Input
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Morning Walk & Sunlight"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {ACTIVITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            {category === 'Custom' ? (
              <div>
                <label className="block text-xs font-medium mb-1">Custom category name</label>
                <Input
                  value={customCategory}
                  maxLength={50}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g., Music Practice"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium mb-1">Priority</label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Start time</label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setConfirmOverlap(false);
                }}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End time</label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setConfirmOverlap(false);
                }}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Repeat frequency</label>
              <Select value={repeatFrequency} onChange={(e) => setRepeatFrequency(e.target.value as RepeatFrequency)}>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekends">Weekends (Sat–Sun)</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom weekdays</option>
                <option value="once">One-time date</option>
              </Select>
            </div>
            {repeatFrequency === 'once' && (
              <div>
                <label className="block text-xs font-medium mb-1">Date</label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
            )}
          </div>

          {(repeatFrequency === 'custom' || repeatFrequency === 'weekly') && (
            <div>
              <label className="block text-xs font-medium mb-1.5">Select weekdays</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_LABELS.map((lbl, idx) => {
                  const active = weekdays.includes(idx);
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        setWeekdays((prev) =>
                          prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-[var(--dm-accent)] text-white border-[var(--dm-accent)]'
                          : 'border-[var(--dm-border-strong)] text-[var(--dm-text-muted)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea
              rows={2}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this activity involve?"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Personal notes (optional)</label>
            <Input
              value={notes}
              maxLength={1000}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Checklist or helpful tips"
            />
          </div>

          {routines.length > 0 && (
            <div>
              <label className="block text-xs font-medium mb-1">Routine plan (optional)</label>
              <Select value={routineId} onChange={(e) => setRoutineId(e.target.value)}>
                <option value="">General Schedule (Unassigned)</option>
                {routines.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.title} ({plan.scheduleType})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 items-center">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
              />
              <span>Enable reminder</span>
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={requirePhotoProof}
                onChange={(e) => setRequirePhotoProof(e.target.checked)}
              />
              <span>Require photo proof for completion</span>
            </label>
          </div>

          {reminderEnabled && (
            <div>
              <label className="block text-xs font-medium mb-1">Remind me before start</label>
              <Select
                value={String(reminderMinutesBefore)}
                onChange={(e) => setReminderMinutesBefore(Number(e.target.value))}
              >
                <option value="0">At start time</option>
                <option value="5">5 minutes before</option>
                <option value="10">10 minutes before</option>
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
              </Select>
            </div>
          )}

          {overlapWarning.length > 0 && !confirmOverlap && (
            <div className="rounded-2xl border border-amber-500/50 bg-amber-500/10 p-3 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Time overlap detected with {overlapWarning.map((o) => o.title).join(', ')}</span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmOverlap}
                  onChange={(e) => setConfirmOverlap(e.target.checked)}
                />
                <span>Allow overlapping time block intentionally</span>
              </label>
            </div>
          )}

          {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add to Routine'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Starter Templates Modal */}
      <Modal open={templatesOpen} onClose={() => setTemplatesOpen(false)} title="Starter Routine Templates" maxWidthClass="max-w-xl">
        <div className="space-y-3">
          <p className="text-xs text-[var(--dm-text-muted)]">
            Adding a template appends its activities to your existing routine so nothing you already created is overwritten.
          </p>
          {ROUTINE_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="p-4 rounded-2xl border border-[var(--dm-border)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-sm">{tpl.name}</h3>
                  <p className="text-xs text-[var(--dm-text-muted)]">{tpl.audience} · {tpl.activities.length} activities</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await applyRoutineTemplate(tpl);
                    setTemplatesOpen(false);
                  }}
                >
                  Apply Template
                </Button>
              </div>
              <p className="text-xs text-[var(--dm-text-muted)]">{tpl.summary}</p>
            </div>
          ))}
        </div>
      </Modal>

      {/* Create / Edit Routine Plan Modal */}
      <Modal
        open={routineModalOpen}
        onClose={() => setRoutineModalOpen(false)}
        title={editingRoutine ? 'Edit Routine Plan' : 'New Routine Plan'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveRoutine} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Plan name</label>
            <Input
              value={routineTitle}
              maxLength={120}
              onChange={(e) => setRoutineTitle(e.target.value)}
              placeholder="e.g., Calm Weekday Morning"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Schedule type</label>
            <Select
              value={routineScheduleType}
              onChange={(e) => setRoutineScheduleType(e.target.value as RoutinePlan['scheduleType'])}
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekends">Weekends</option>
              <option value="custom">Custom</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description (optional)</label>
            <Textarea
              rows={2}
              maxLength={400}
              value={routineDescription}
              onChange={(e) => setRoutineDescription(e.target.value)}
              placeholder="What is the intention of this routine plan?"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Color tag</label>
            <div className="flex items-center gap-2">
              {ROUTINE_COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setRoutineColorTag(hex)}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                    routineColorTag === hex ? 'border-[var(--dm-text)] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={routineActive}
              onChange={(e) => setRoutineActive(e.target.checked)}
            />
            <span>Active routine plan</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setRoutineModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingRoutine}>
              {savingRoutine ? 'Saving...' : editingRoutine ? 'Save Plan' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Modal>

      <QuickProofModal
        open={proofModalOpen}
        onClose={() => setProofModalOpen(false)}
        activity={proofTarget}
        defaultDate={todayKey}
      />
    </div>
  );
};
