import React, { useMemo, useState } from 'react';
import { Check, Edit2, Mic, MicOff, Plus, Search, Trash2 } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { cn, getTodayKey } from '../../lib/utils';
import type { SubtaskItem, TaskPriorityLevel, TaskStatus, TodoTask } from '../../types/daymate';
import { PastelButterfly, PressedLavenderSprig, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Modal, Select, Textarea } from '../ui/Primitives';

interface TasksViewProps {
  externalCreateOpen?: boolean;
  onExternalCreateHandled?: () => void;
}

const PRIORITY_DOT: Record<TaskPriorityLevel, string> = {
  urgent: 'bg-[#ea7fae]',
  high: 'bg-[#8b74eb]',
  medium: 'bg-[#5ea885]',
  low: 'bg-[#d99b38]',
};

export const TasksView: React.FC<TasksViewProps> = ({
  externalCreateOpen,
  onExternalCreateHandled,
}) => {
  const { tasks, upsertTask, deleteTask } = useDayMate();

  const [statusFilter, setStatusFilter] = useState<'active' | TaskStatus | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority'>('deadline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TodoTask | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(getTodayKey());
  const [priority, setPriority] = useState<TaskPriorityLevel>('medium');
  const [category, setCategory] = useState('Personal');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [reminderAt, setReminderAt] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDeadline(getTodayKey());
    setPriority('medium');
    setCategory('Personal');
    setStatus('pending');
    setSubtasks([]);
    setNewSubtask('');
    setReminderAt('');
    setModalOpen(true);
  };

  React.useEffect(() => {
    if (externalCreateOpen) {
      openCreate();
      onExternalCreateHandled?.();
    }
  }, [externalCreateOpen]);

  const openEdit = (task: TodoTask) => {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setDeadline(task.deadline || '');
    setPriority(task.priority);
    setCategory(task.category);
    setStatus(task.status);
    setSubtasks(task.subtasks || []);
    setNewSubtask('');
    setReminderAt(task.reminderAt || '');
    setModalOpen(true);
  };

  const handleVoiceEntry = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus('Voice entry is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);
    setVoiceStatus('Listening... speak your task.');
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        upsertTask({
          title: spoken.slice(0, 160),
          description: 'Added via voice entry',
          deadline: getTodayKey(),
          priority: 'medium',
          category: 'Personal',
          status: 'pending',
          subtasks: [],
          reminderAt: '',
        });
        setVoiceStatus(`Added task: "${spoken}"`);
      }
    };
    recognition.onerror = () => setVoiceStatus('Could not capture voice audio.');
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const priorityRank: Record<TaskPriorityLevel, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

  const filteredTasks = useMemo(() => {
    const today = getTodayKey();
    return tasks
      .map((t) => {
        if (
          t.status !== 'completed' &&
          t.status !== 'archived' &&
          t.status !== 'skipped' &&
          t.deadline &&
          t.deadline < today
        ) {
          return { ...t, status: 'overdue' as TaskStatus };
        }
        return t;
      })
      .filter((t) => {
        if (statusFilter === 'active') return t.status !== 'completed' && t.status !== 'archived';
        if (statusFilter !== 'all') return t.status === statusFilter;
        return true;
      })
      .filter((t) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
        return (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31');
      });
  }, [tasks, statusFilter, searchQuery, sortBy]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await upsertTask(
      {
        title: title.trim(),
        description: description.trim(),
        deadline,
        priority,
        category: category.trim() || 'Personal',
        status,
        subtasks,
        reminderAt,
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const toggleSubtaskInList = async (task: TodoTask, subId: string) => {
    const nextSubs = (task.subtasks || []).map((s) =>
      s.id === subId ? { ...s, completed: !s.completed } : s
    );
    await upsertTask({ ...task, subtasks: nextSubs }, task.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Paper To-Do List</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">To-Do &amp; Task Manager</h1>
            <p className="text-sm text-[var(--dm-text-muted)]">
              Organize assignments, errands, bills, and study checklists in soft pastel order.
            </p>
          </div>
          <PastelButterfly className="hidden sm:block w-10 h-9 opacity-85" />
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={handleVoiceEntry}>
            {listening ? <MicOff className="w-4 h-4 text-red-500" /> : <Mic className="w-4 h-4" />}
            <span>{listening ? 'Listening...' : 'Voice Task'}</span>
          </Button>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Task
          </Button>
        </div>
      </div>

      {voiceStatus && (
        <p className="text-xs text-[var(--dm-accent)] font-medium">{voiceStatus}</p>
      )}

      {/* Quick Inline Add & Summary Strip */}
      <Card className="relative overflow-visible dm-cream-tint p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <WashiTape tone="sage" className="absolute -top-2 left-8 -rotate-1" />
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!quickTitle.trim()) return;
            await upsertTask({
              title: quickTitle.trim(),
              description: '',
              deadline: getTodayKey(),
              priority: 'medium',
              category: 'Personal',
              status: 'pending',
              subtasks: [],
              reminderAt: '',
            });
            setQuickTitle('');
          }}
          className="flex flex-1 gap-2"
        >
          <Input
            value={quickTitle}
            maxLength={160}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Jot down a quick task for today..."
          />
          <Button type="submit" size="sm" variant="secondary">
            <Plus className="w-4 h-4" />
            Quick Add
          </Button>
        </form>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[var(--dm-text-muted)] shrink-0">
          <span>Active {tasks.filter((t) => t.status !== 'completed' && t.status !== 'archived').length}</span>
          <span>·</span>
          <span>
            Overdue{' '}
            {
              tasks.filter(
                (t) =>
                  t.status !== 'completed' &&
                  t.status !== 'archived' &&
                  t.status !== 'skipped' &&
                  t.deadline &&
                  t.deadline < getTodayKey()
              ).length
            }
          </span>
          <span>·</span>
          <span>Done {tasks.filter((t) => t.status === 'completed').length}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--dm-text-soft)]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, categories, notes..."
            className="pl-10"
          />
        </div>
        <div className="md:col-span-4">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
            <option value="active">Active Tasks</option>
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
            <option value="skipped">Skipped</option>
            <option value="archived">Archived</option>
          </Select>
        </div>
        <div className="md:col-span-3">
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority')}>
            <option value="deadline">Sort by Deadline</option>
            <option value="priority">Sort by Priority</option>
          </Select>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <Card className="relative overflow-hidden py-12 text-center space-y-3 dm-lavender-tint">
          <PressedLavenderSprig className="w-20 h-24 mx-auto opacity-85" />
          <p className="font-hand text-2xl font-bold text-[var(--dm-text)]">A clean, quiet to-do page</p>
          <p className="text-sm text-[var(--dm-text-muted)]">No tasks match this filter. Add an errand, assignment, or reminder.</p>
          <Button onClick={openCreate}>Create First Task</Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const done = task.status === 'completed';
            return (
              <Card key={task.id} className={cn('p-4 sm:p-5 space-y-3 dm-card-lift', done && 'opacity-75')}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        upsertTask(
                          { ...task, status: done ? 'pending' : 'completed' },
                          task.id
                        )
                      }
                      aria-label={`Toggle task ${task.title}`}
                      className={cn(
                        'mt-0.5 w-6 h-6 rounded-xl border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors',
                        done
                          ? 'bg-[var(--dm-sage)] border-[var(--dm-sage)] text-white'
                          : 'border-[var(--dm-border-strong)] hover:border-[var(--dm-accent)]'
                      )}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_DOT[task.priority])} />
                        <p className={cn('font-display font-semibold text-sm', done && 'line-through text-[var(--dm-text-soft)]')}>
                          {task.title}
                        </p>
                      </div>
                      <p className="text-xs text-[var(--dm-text-muted)] mt-1 font-mono tabular-nums">
                        {task.category} · Priority: {task.priority} · Status: {task.status.replace('_', ' ')}
                        {task.deadline ? ` · Due ${task.deadline}` : ''}
                        {task.reminderAt ? ` · Alert ${task.reminderAt.replace('T', ' ')}` : ''}
                      </p>
                      {task.description && (
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">{task.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pl-9 sm:pl-0 shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(task)} title="Edit task">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (window.confirm(`Delete task "${task.title}"?`)) {
                          deleteTask(task.id);
                        }
                      }}
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                {(task.subtasks || []).length > 0 && (
                  <div className="pl-9 space-y-1.5 pt-2.5 border-t border-[var(--dm-border)]">
                    {(task.subtasks || []).map((sub) => (
                      <label key={sub.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => toggleSubtaskInList(task, sub.id)}
                        />
                        <span className={sub.completed ? 'line-through text-[var(--dm-text-soft)]' : ''}>
                          {sub.title}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'New Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Task title</label>
            <Input
              value={title}
              maxLength={160}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Submit assignment or pay electricity bill"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Deadline</label>
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriorityLevel)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <Input value={category} maxLength={50} onChange={(e) => setCategory(e.target.value)} placeholder="Work, Study, Home..." />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
                <option value="skipped">Skipped</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reminder date &amp; time (optional)</label>
            <Input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <Textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details or helpful links"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Subtasks</label>
            <div className="flex gap-2">
              <Input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a step..."
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!newSubtask.trim() || subtasks.length >= 20) return;
                  setSubtasks((prev) => [
                    ...prev,
                    { id: `sub_${Date.now()}`, title: newSubtask.trim(), completed: false },
                  ]);
                  setNewSubtask('');
                }}
              >
                Add
              </Button>
            </div>
            {subtasks.length > 0 && (
              <div className="mt-2 space-y-1">
                {subtasks.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bg-[var(--dm-bg-subtle)]">
                    <span>{s.title}</span>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== s.id))}
                      className="text-red-500 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Task' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
