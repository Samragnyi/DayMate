import React, { useState } from 'react';
import { Check, Plus, Send, Sparkles } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { getTodayKey } from '../../lib/utils';
import type { GoalCategory, GoalTimeframe, PriorityLevel, TaskPriorityLevel } from '../../types/daymate';
import { CompanionMascot } from '../stationery/CompanionMascot';
import { SparkleCluster, WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input } from '../ui/Primitives';

interface ProposedActivity {
  title: string;
  category: string;
  startTime: string;
  endTime: string;
  description?: string;
  priority?: string;
}

interface ProposedTask {
  title: string;
  category: string;
  priority?: string;
  deadline?: string;
}

interface ProposedGoal {
  title: string;
  category: string;
  timeframe?: string;
  targetValue?: number;
  unit?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedActivities?: ProposedActivity[];
  suggestedTasks?: ProposedTask[];
  suggestedGoals?: ProposedGoal[];
}

const STARTER_PROMPTS = [
  'Create a morning routine for me.',
  'I study from 9 AM to 2 PM. Organize my remaining day.',
  'I missed my morning walk. Please help me adjust today’s routine.',
  'Suggest a healthy and realistic daily schedule.',
  'Summarize my weekly progress.',
];

export const AIAssistantView: React.FC = () => {
  const { user, isDemoMode, profile, activities, tasks, goals, wellnessLogs, upsertActivity, upsertTask, upsertGoal } =
    useDayMate();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi ${profile?.preferredName || 'there'}! I can help you design routines, reorganize missed blocks, balance study or work hours, and suggest realistic goals. I will always ask for your confirmation before adding anything to your schedule.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedItems, setConfirmedItems] = useState<Set<string>>(new Set());

  const buildDemoAssistantReply = (prompt: string): Omit<ChatMessage, 'id' | 'role'> => {
    const q = prompt.toLowerCase();
    const todayLog = wellnessLogs.find((w) => w.date === getTodayKey());
    const pendingTasksCount = tasks.filter((t) => t.status !== 'completed').length;
    const completedGoals = goals.filter((g) => g.completed).length;

    if (q.includes('morning')) {
      return {
        text: `Here is a gentle, grounding morning routine tailored around your ${profile?.wakeUpTime || '06:30'} wake-up anchor. Confirm any block below to add it to your schedule:`,
        suggestedActivities: [
          { title: 'Sunlight & Hydration Anchor', category: 'Morning routine', startTime: '07:00', endTime: '07:20', priority: 'high' },
          { title: 'Calm Breakfast & Priority Check', category: 'Breakfast', startTime: '07:30', endTime: '08:00', priority: 'medium' },
        ],
        suggestedGoals: [{ title: 'Drink 500 ml water before 9 AM', category: 'Health', timeframe: 'daily', targetValue: 500, unit: 'ml' }],
      };
    }

    if (q.includes('missed') || q.includes('adjust') || q.includes('walk')) {
      return {
        text: `No worries at all about missing an earlier block — consistency is built over weeks, not one morning. I can help you shift movement to late afternoon without crowding your current ${activities.length} activities:`,
        suggestedActivities: [
          { title: 'Recovery Afternoon Walk', category: 'Evening walk', startTime: '17:30', endTime: '18:00', priority: 'medium' },
        ],
        suggestedTasks: [{ title: '10-minute gentle stretch before dinner', category: 'Wellness', priority: 'low' }],
      };
    }

    if (q.includes('study') || q.includes('9 am') || q.includes('organize')) {
      return {
        text: `Since your core study or work window runs through early afternoon, protecting a midday reset and focused wrap-up will prevent fatigue. Review these optional additions:`,
        suggestedActivities: [
          { title: 'Screen-Free Midday Reset', category: 'Lunch', startTime: '14:00', endTime: '14:45', priority: 'medium' },
          { title: 'Afternoon Review & Prep', category: 'Study', startTime: '15:30', endTime: '16:30', priority: 'high' },
        ],
        suggestedTasks: [{ title: 'Pick top 2 priorities for tomorrow', category: 'Planning', priority: 'medium' }],
      };
    }

    if (q.includes('summary') || q.includes('weekly') || q.includes('progress')) {
      return {
        text: `Here is a snapshot from your workspace right now:\n• Scheduled routine blocks: ${activities.length}\n• Active tasks remaining: ${pendingTasksCount}\n• Goals completed: ${completedGoals} of ${goals.length}\n• Water logged today: ${todayLog?.waterMl ?? 0} ml\n\nWould you like to add a light evening wind-down goal to protect tomorrow's energy?`,
        suggestedGoals: [{ title: 'Screen-free wind-down', category: 'Lifestyle', timeframe: 'daily', targetValue: 20, unit: 'min' }],
      };
    }

    return {
      text: `Looking at your ${activities.length} routine blocks and ${pendingTasksCount} open tasks, keeping one protected hydration break and a calm evening reset can make today feel lighter. Confirm any suggestion below if you'd like to add it:`,
      suggestedActivities: [
        { title: 'Mindful Tea & Stretch Break', category: 'Relaxation', startTime: '16:00', endTime: '16:20', priority: 'low' },
      ],
      suggestedTasks: [{ title: 'Review tomorrow’s top priority before bed', category: 'Personal', priority: 'medium' }],
    };
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || (!user && !isDemoMode)) return;
    setError(null);

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    if (isDemoMode && !user) {
      window.setTimeout(() => {
        const reply = buildDemoAssistantReply(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            ...reply,
          },
        ]);
        setLoading(false);
      }, 300);
      return;
    }

    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const idToken = await user.getIdToken();
      const todayLog = wellnessLogs.find((w) => w.date === getTodayKey());
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          context: {
            wakeUpTime: profile?.wakeUpTime,
            bedtime: profile?.bedtime,
            workSchedule: profile?.workSchedule,
            activities: activities.slice(0, 20).map((a) => ({
              title: a.title,
              category: a.category,
              startTime: a.startTime,
              endTime: a.endTime,
              repeatFrequency: a.repeatFrequency,
            })),
            pendingTasks: tasks.filter((t) => t.status !== 'completed').slice(0, 12).map((t) => t.title),
            goals: goals.slice(0, 10).map((g) => `${g.title} (${g.currentValue}/${g.targetValue} ${g.unit})`),
            todayWaterMl: todayLog?.waterMl ?? 0,
          },
        }),
      });

      const rawText = await res.text();
      let data: {
        error?: string;
        reply?: string;
        suggestedActivities?: ProposedActivity[];
        suggestedTasks?: ProposedTask[];
        suggestedGoals?: ProposedGoal[];
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        throw new Error(data.error || `Assistant request failed (HTTP ${res.status}).`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: typeof data.reply === 'string' && data.reply.trim()
            ? data.reply
            : 'Here are some suggestions for your schedule.',
          suggestedActivities: Array.isArray(data.suggestedActivities) ? data.suggestedActivities : [],
          suggestedTasks: Array.isArray(data.suggestedTasks) ? data.suggestedTasks : [],
          suggestedGoals: Array.isArray(data.suggestedGoals) ? data.suggestedGoals : [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-[var(--dm-accent)] leading-none">Gentle Planner Helper</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">AI Personal Companion</h1>
          <p className="text-sm text-[var(--dm-text-muted)]">
            Ask for cozy schedule suggestions and soft routine adjustments. Nothing is added without your confirmation.
            {isDemoMode && !user ? ' (Preview planner active — create a free account for live Gemini AI.)' : ''}
          </p>
        </div>
      </div>

      <Card className="dm-lavender-tint p-4 sm:p-5 flex items-center justify-between gap-4">
        <CompanionMascot
          compact
          mood="calm"
          customNote="Tell me your schedule or what changed today, and I will sketch calm adjustments."
        />
        <SparkleCluster className="hidden sm:block w-10 h-10 shrink-0 opacity-75" />
      </Card>

      {/* Quick Prompt Starters */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(p)}
            className="px-3.5 py-2 rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] hover:bg-[var(--dm-accent-soft)]/50 text-xs text-[var(--dm-text)] cursor-pointer transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <Card className="relative overflow-visible dm-cream-tint space-y-4 min-h-[380px] max-h-[58vh] overflow-y-auto">
        <WashiTape tone="blush" className="sticky top-0 left-8 -rotate-1 z-10 mx-auto" />
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                msg.role === 'user'
                  ? 'bg-[var(--dm-accent)] text-white'
                  : 'bg-[var(--dm-surface)] border border-[var(--dm-border)] text-[var(--dm-text)]'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>

            {/* Proposed Activities requiring explicit user confirmation */}
            {msg.suggestedActivities && msg.suggestedActivities.length > 0 && (
              <div className="mt-3 w-full max-w-xl space-y-2">
                <p className="text-xs font-medium text-[var(--dm-text-muted)]">
                  Proposed Routine Blocks (Confirm to add):
                </p>
                {msg.suggestedActivities.map((act, idx) => {
                  const key = `${msg.id}_act_${idx}`;
                  const added = confirmedItems.has(key);
                  return (
                    <div key={key} className="p-3.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface)] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{act.title}</p>
                        <p className="text-xs text-[var(--dm-text-muted)] font-mono tabular-nums">
                          {act.startTime} – {act.endTime} · {act.category}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={added ? 'sage' : 'primary'}
                        disabled={added}
                        onClick={async () => {
                          const p = (act.priority?.toLowerCase() || 'medium') as PriorityLevel;
                          await upsertActivity({
                            title: act.title,
                            description: act.description || '',
                            category: act.category || 'Custom',
                            startTime: /^\d{2}:\d{2}$/.test(act.startTime) ? act.startTime : '09:00',
                            endTime: /^\d{2}:\d{2}$/.test(act.endTime) ? act.endTime : '09:30',
                            date: '',
                            repeatFrequency: 'daily',
                            weekdays: [],
                            reminderEnabled: true,
                            reminderMinutesBefore: 5,
                            priority: ['low', 'medium', 'high'].includes(p) ? p : 'medium',
                            notes: '',
                            requirePhotoProof: false,
                            paused: false,
                          });
                          setConfirmedItems((prev) => new Set(prev).add(key));
                        }}
                      >
                        {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        {added ? 'Added' : 'Confirm & Add'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
              <div className="mt-3 w-full max-w-xl space-y-2">
                <p className="text-xs font-medium text-[var(--dm-text-muted)]">Proposed Tasks:</p>
                {msg.suggestedTasks.map((t, idx) => {
                  const key = `${msg.id}_tsk_${idx}`;
                  const added = confirmedItems.has(key);
                  return (
                    <div key={key} className="p-3.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface)] flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm">{t.title}</p>
                        <p className="text-xs text-[var(--dm-text-muted)]">{t.category}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={added ? 'sage' : 'outline'}
                        disabled={added}
                        onClick={async () => {
                          const p = (t.priority?.toLowerCase() || 'medium') as TaskPriorityLevel;
                          await upsertTask({
                            title: t.title,
                            description: '',
                            deadline: t.deadline || getTodayKey(),
                            priority: ['low', 'medium', 'high', 'urgent'].includes(p) ? p : 'medium',
                            category: t.category || 'Personal',
                            status: 'pending',
                            subtasks: [],
                            reminderAt: '',
                          });
                          setConfirmedItems((prev) => new Set(prev).add(key));
                        }}
                      >
                        {added ? 'Added' : 'Confirm & Add'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {msg.suggestedGoals && msg.suggestedGoals.length > 0 && (
              <div className="mt-3 w-full max-w-xl space-y-2">
                <p className="text-xs font-medium text-[var(--dm-text-muted)]">Proposed Goals:</p>
                {msg.suggestedGoals.map((g, idx) => {
                  const key = `${msg.id}_gol_${idx}`;
                  const added = confirmedItems.has(key);
                  return (
                    <div key={key} className="p-3.5 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-surface)] flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm">{g.title}</p>
                        <p className="text-xs text-[var(--dm-text-muted)]">
                          Target: {g.targetValue || 1} {g.unit || 'times'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={added ? 'sage' : 'outline'}
                        disabled={added}
                        onClick={async () => {
                          await upsertGoal({
                            title: g.title,
                            description: '',
                            category: (g.category as GoalCategory) || 'Personal development',
                            timeframe: (g.timeframe as GoalTimeframe) || 'daily',
                            targetValue: Math.max(1, g.targetValue || 1),
                            currentValue: 0,
                            unit: g.unit || 'times',
                            deadline: '',
                            reminderEnabled: false,
                            completed: false,
                          });
                          setConfirmedItems((prev) => new Set(prev).add(key));
                        }}
                      >
                        {added ? 'Added' : 'Confirm & Add'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-[var(--dm-text-muted)]">
            <Sparkles className="w-4 h-4 text-[var(--dm-accent)]" />
            <span>Thinking through a balanced plan...</span>
          </div>
        )}
      </Card>

      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2.5"
      >
        <Input
          value={input}
          maxLength={1500}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask DayMate to build a routine, reschedule missed items, or review your week..."
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          <Send className="w-4 h-4" />
          Send
        </Button>
      </form>
    </div>
  );
};
