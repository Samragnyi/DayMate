import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useDayMate } from '../../context/DayMateContext';
import { ROUTINE_TEMPLATES } from '../../lib/templates';
import { DayMateLogo } from '../DayMateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { CompanionMascot } from '../stationery/CompanionMascot';
import { WashiTape } from '../stationery/StationeryDecor';
import { Button, Card, Input, Select } from '../ui/Primitives';

const INTEREST_OPTIONS = [
  'Morning walks',
  'Fitness & exercise',
  'Deep study',
  'Career focus',
  'Hydration',
  'Consistent sleep',
  'Mindfulness & reading',
  'Skincare & self-care',
  'Household rhythm',
  'Journaling',
];

export const OnboardingFlow: React.FC = () => {
  const { profile, theme, setTheme, saveProfile, applyRoutineTemplate, isDemoMode, exitDemoMode } = useDayMate();

  const [step, setStep] = useState(0);
  const [preferredName, setPreferredName] = useState(profile?.preferredName || profile?.name || '');
  const [primaryPurpose, setPrimaryPurpose] = useState(profile?.primaryPurpose || 'Organize daily routine');
  const [wakeUpTime, setWakeUpTime] = useState(profile?.wakeUpTime || '06:30');
  const [bedtime, setBedtime] = useState(profile?.bedtime || '22:30');
  const [workSchedule, setWorkSchedule] = useState(profile?.workSchedule || '09:00 - 17:00');
  const [mealTimes, setMealTimes] = useState(profile?.mealTimes || '08:00, 13:00, 19:30');
  const [interests, setInterests] = useState<string[]>(profile?.interests || ['Hydration', 'Consistent sleep']);
  const [browserNotifications, setBrowserNotifications] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('none');
  const [saving, setSaving] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : prev.length < 12 ? [...prev, item] : prev
    );
  };

  const finishOnboarding = async (skipTemplate = false) => {
    setSaving(true);
    try {
      if (browserNotifications && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      await saveProfile({
        preferredName: preferredName.trim() || profile?.name || 'Friend',
        primaryPurpose,
        wakeUpTime,
        bedtime,
        workSchedule,
        mealTimes,
        interests,
        browserNotifications,
        theme,
        onboardingCompleted: true,
      });
      if (!skipTemplate && selectedTemplateId !== 'none') {
        const tpl = ROUTINE_TEMPLATES.find((t) => t.id === selectedTemplateId);
        if (tpl) {
          await applyRoutineTemplate(tpl);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 max-w-4xl w-full mx-auto">
        <DayMateLogo />
        <div className="flex items-center gap-3">
          <ThemeSwitcher theme={theme} onChange={setTheme} compact />
          <Button variant="ghost" size="sm" onClick={() => finishOnboarding(true)} disabled={saving}>
            Skip Setup
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="max-w-2xl w-full space-y-3">
          {(step > 0 || isDemoMode) && (
            <div className="flex justify-start">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => (step > 0 ? setStep((s) => Math.max(0, s - 1)) : exitDemoMode())}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </div>
          )}

          <Card className="w-full space-y-6 p-6 sm:p-8 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] relative overflow-visible">
            <WashiTape tone="blush" className="absolute -top-2 left-10 -rotate-2" />
            <div className="flex items-center justify-between gap-4">
              <CompanionMascot
                compact
                mood={step === 1 ? 'sleepy' : step === 2 ? 'calm' : 'joy'}
                customNote={
                  step === 0
                    ? "Hi! Let's personalize the first page of your journal."
                    : step === 1
                    ? 'Set your gentle wake and sleep hours for quiet protection.'
                    : step === 2
                    ? 'Pick the habits and gentle self-care areas you enjoy.'
                    : 'Choose a cozy starter schedule—you can change anything anytime!'
                }
              />
              <span className="font-hand text-xl font-bold text-[var(--dm-accent)] shrink-0">
                Page {step + 1}/4
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[var(--dm-bg-subtle)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#B49DFC] via-[#8B74EB] to-[#EA7FAE] transition-all duration-300"
                style={{ width: `${((step + 1) / 4) * 100}%` }}
              />
            </div>

            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl font-bold">Let&apos;s tailor DayMate to your life</h1>
                  <p className="text-sm text-[var(--dm-text-muted)] mt-1">
                    Everything here is optional and can be updated anytime in your profile.
                  </p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">What should we call you?</label>
                    <Input
                      value={preferredName}
                      maxLength={80}
                      onChange={(e) => setPreferredName(e.target.value)}
                      placeholder="Your preferred name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Primary purpose for using DayMate</label>
                    <Select value={primaryPurpose} onChange={(e) => setPrimaryPurpose(e.target.value)}>
                      <option value="Organize daily routine">Organize my daily routine</option>
                      <option value="Stay consistent with study">Stay consistent with study &amp; exams</option>
                      <option value="Balance work and wellness">Balance work, health, and rest</option>
                      <option value="Build fitness and hydration habits">Build fitness &amp; hydration habits</option>
                      <option value="Remember daily responsibilities">Remember daily tasks &amp; responsibilities</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Preferred journal appearance</label>
                    <ThemeSwitcher theme={theme} onChange={setTheme} />
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold">Your natural daily rhythm</h2>
                  <p className="text-sm text-[var(--dm-text-muted)] mt-1">
                    DayMate uses your wake, sleep, and work hours to suggest gentle reminders without crowding your rest.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Preferred wake-up time</label>
                    <Input type="time" value={wakeUpTime} onChange={(e) => setWakeUpTime(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Preferred bedtime</label>
                    <Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Typical work or study schedule</label>
                  <Input
                    value={workSchedule}
                    maxLength={120}
                    onChange={(e) => setWorkSchedule(e.target.value)}
                    placeholder="e.g., 9:00 AM - 5:00 PM weekdays"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-medium">Preferred meal times (optional)</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'Early', value: '07:30, 12:30, 18:30' },
                        { label: 'Classic', value: '08:00, 13:00, 19:30' },
                        { label: 'Late Shift', value: '10:00, 15:00, 21:00' },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setMealTimes(preset.value)}
                          className="px-2.5 py-0.5 rounded-xl border border-[var(--dm-border)] text-[11px] text-[var(--dm-text-muted)] hover:text-[var(--dm-text)] hover:bg-[var(--dm-bg-subtle)] cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Input
                    value={mealTimes}
                    maxLength={160}
                    onChange={(e) => setMealTimes(e.target.value)}
                    placeholder="e.g., Breakfast 8:00 AM, Lunch 1:00 PM, Dinner 7:30 PM"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold">Interests &amp; reminder preferences</h2>
                  <p className="text-sm text-[var(--dm-text-muted)] mt-1">
                    Pick any areas you care about tracking. You are always in control.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const selected = interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-3.5 py-2 rounded-2xl text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--dm-accent)] text-white border-[var(--dm-accent)]'
                            : 'bg-[var(--dm-surface)] text-[var(--dm-text)] border-[var(--dm-border-strong)] hover:bg-[var(--dm-bg-subtle)]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={browserNotifications}
                    onChange={(e) => setBrowserNotifications(e.target.checked)}
                    className="mt-1"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--dm-text)]">Enable browser reminders when supported</p>
                    <p className="text-[var(--dm-text-muted)] mt-0.5">
                      DayMate always provides an in-app Reminder Center as fallback, since device sleep or browser settings can pause background alerts.
                    </p>
                  </div>
                </label>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold">Choose an optional starter routine</h2>
                  <p className="text-sm text-[var(--dm-text-muted)] mt-1">
                    Start with a customizable template or begin with a blank slate—every activity can be edited, paused, or removed later.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => setSelectedTemplateId('none')}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedTemplateId === 'none'
                        ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)]/50'
                        : 'border-[var(--dm-border)] hover:bg-[var(--dm-bg-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-semibold text-sm">Start Fresh (Empty Routine)</span>
                      {selectedTemplateId === 'none' && <Check className="w-4 h-4 text-[var(--dm-accent)]" />}
                    </div>
                    <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                      Build your schedule one activity at a time from scratch.
                    </p>
                  </button>

                  {ROUTINE_TEMPLATES.map((tpl) => {
                    const selected = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplateId(tpl.id)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--dm-accent)] bg-[var(--dm-accent-soft)]/50'
                            : 'border-[var(--dm-border)] hover:bg-[var(--dm-bg-subtle)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold text-sm">{tpl.name}</span>
                          <span className="text-xs text-[var(--dm-text-muted)] tabular-nums">{tpl.activities.length} activities</span>
                        </div>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">{tpl.summary}</p>
                        {selected && (
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--dm-border)] flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--dm-text-muted)]">
                            {tpl.activities.slice(0, 3).map((act) => (
                              <span key={act.title} className="font-mono tabular-nums">
                                {act.startTime} {act.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-2xl dm-lavender-tint text-xs text-[var(--dm-text-muted)] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Ready for <strong className="text-[var(--dm-text)]">{preferredName.trim() || profile?.name || 'you'}</strong> · Wake {wakeUpTime} · Sleep {bedtime}
                  </span>
                  <span className="tabular-nums">{interests.length} interests selected</span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-[var(--dm-border)]">
              <Button
                variant="ghost"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0 || saving}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>

              {step < 3 ? (
                <Button onClick={() => setStep((s) => s + 1)}>
                  Next
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button onClick={() => finishOnboarding(false)} disabled={saving}>
                  <Sparkles className="w-4 h-4" />
                  {saving ? 'Saving workspace...' : 'Enter DayMate'}
                </Button>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};
