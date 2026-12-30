import React, { useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { PressedLavenderSprig, SatinBow, SparkleCluster, WashiTape } from './StationeryDecor';

export type CompanionMood = 'joy' | 'calm' | 'sleepy';

interface CompanionSpec {
  id: CompanionMood;
  label: string;
  src: string;
  alt: string;
  note: string;
}

const COMPANIONS: Record<CompanionMood, CompanionSpec> = {
  joy: {
    id: 'joy',
    label: 'Bright',
    src: '/src/assets/images/companion_joy_1798620772834.jpg',
    alt: 'Your pastel lavender DayMate companion smiling with a tiny journal',
    note: 'One gentle page at a time — your day is waiting for your brightest small wins.',
  },
  calm: {
    id: 'calm',
    label: 'Calm Tea',
    src: '/src/assets/images/companion_tea_calm_1798620774060.jpg',
    alt: 'Your DayMate companion enjoying a peaceful warm chamomile cup with eucalyptus leaves',
    note: 'Breathe slowly, sip warm tea, and let calm focus unfold without rushing.',
  },
  sleepy: {
    id: 'sleepy',
    label: 'Cozy Rest',
    src: '/src/assets/images/companion_sleepy_cloud_1798620773912.jpg',
    alt: 'Your DayMate companion hugging a fluffy lavender cloud pillow beneath pastel stars',
    note: 'Soft evenings build bright mornings. Wind down when your quiet hours call.',
  },
};

interface CompanionMascotProps {
  mood?: CompanionMood;
  onMoodChange?: (mood: CompanionMood) => void;
  interactive?: boolean;
  compact?: boolean;
  customNote?: string;
  className?: string;
}

export const CompanionMascot: React.FC<CompanionMascotProps> = ({
  mood: controlledMood,
  onMoodChange,
  interactive = true,
  compact = false,
  customNote,
  className,
}) => {
  const [internalMood, setInternalMood] = useState<CompanionMood>('joy');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const mood = controlledMood ?? internalMood;
  const spec = COMPANIONS[mood];

  const handleSelect = (next: CompanionMood) => {
    setInternalMood(next);
    onMoodChange?.(next);
  };

  if (compact) {
    return (
      <div className={cn('inline-flex items-center gap-3', className)}>
        <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#e3d5fb] dark:border-[#493a7a] bg-[var(--dm-accent-soft)] shrink-0 shadow-sm">
          {!imgFailed[spec.src] ? (
            <img
              src={spec.src}
              alt={spec.alt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed((prev) => ({ ...prev, [spec.src]: true }))}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-hand text-sm text-[var(--dm-accent)]">
              DayMate
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-hand text-lg font-bold text-[var(--dm-text)] leading-none">Daily Note</p>
          <p className="text-xs text-[var(--dm-text-muted)] line-clamp-2 mt-1">{customNote || spec.note}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <PressedLavenderSprig className="hidden sm:block absolute -left-8 -bottom-6 w-24 h-28 opacity-75 z-0" />
      <SparkleCluster className="hidden sm:block absolute -right-4 top-6 w-12 h-12 z-20" />

      <div className="relative dm-card rounded-[28px] p-4 sm:p-5 bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] border-[var(--dm-border-strong)] overflow-visible">
        <WashiTape tone="blush" className="absolute -top-2 left-8 -rotate-2 z-20" />
        <WashiTape tone="lavender" className="absolute -top-2 right-8 rotate-2 z-20" />

        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <SatinBow className="w-7 h-5 shrink-0" tone="blush" />
            <span className="font-hand text-xl font-bold text-[var(--dm-text)] truncate">
              Your Journal Companion
            </span>
          </div>
          {interactive && (
            <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--dm-bg-subtle)] border border-[var(--dm-border)] shrink-0">
              {(Object.keys(COMPANIONS) as CompanionMood[]).map((key) => {
                const active = mood === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelect(key)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all',
                      active
                        ? 'bg-[var(--dm-surface)] text-[var(--dm-accent)] shadow-xs'
                        : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
                    )}
                  >
                    {COMPANIONS[key].label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <motion.div
          key={mood}
          initial={{ opacity: 0.7, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="relative aspect-square max-h-[340px] w-full mx-auto rounded-2xl overflow-hidden border border-[var(--dm-border)] bg-[var(--dm-accent-soft)]"
        >
          {!imgFailed[spec.src] ? (
            <img
              src={spec.src}
              alt={spec.alt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed((prev) => ({ ...prev, [spec.src]: true }))}
              className="w-full h-full object-cover dm-float"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center dm-lavender-tint">
              <SatinBow className="w-12 h-8 mb-2" />
              <p className="font-hand text-2xl font-bold text-[var(--dm-text)]">DayMate · {spec.label}</p>
            </div>
          )}
        </motion.div>

        <div className="mt-3.5 rounded-2xl dm-lavender-tint px-4 py-3 flex items-start gap-2.5">
          <span className="font-hand text-lg font-bold text-[var(--dm-accent)] shrink-0">Note:</span>
          <p className="font-hand text-xl text-[var(--dm-text)] leading-snug">{customNote || spec.note}</p>
        </div>
      </div>
    </div>
  );
};
