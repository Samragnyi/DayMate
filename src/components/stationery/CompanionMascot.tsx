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

/**
 * Clean peeking smiling bunny with both curled paws resting on a soft bottom ledge,
 * matching the Daily Space banner bunny without any background grid or stray shapes.
 */
const PeekingDailyBunny: React.FC = () => (
  <div
    role="img"
    aria-label="Smiling pastel white bunny peeking inside a lavender box with both paws resting on the lower border"
    className="relative w-[68px] h-[58px] shrink-0 select-none"
  >
    {/* Rounded lavender portrait box clipping her body cleanly behind the lower border */}
    <div className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-[#e3d5fb] dark:border-[#493a7a] bg-gradient-to-b from-[#f3ebff] via-[#fce7f3] to-[#e9d5ff] dark:from-[#2d2154] dark:via-[#3f2964] dark:to-[#221840] shadow-sm">
      {/* Soft dreamy glow behind her ears */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[4px] w-[52px] h-[40px] rounded-full bg-white/45 dark:bg-[#c4b5fd]/22 blur-md"
      />

      <motion.div
        animate={{ y: [0, -1.5, 0], rotate: [-1.2, 1.2, -1.2] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: 'center bottom' }}
        className="relative mx-auto mt-[3px] w-[62px] aspect-[702/991]"
      >
        <img
          src="/src/assets/images/bunny_body_torso.png"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain pointer-events-none"
        />
        <svg
          viewBox="0 0 702 991"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Mask the two inner arm-crease lines visible above her paws in the close-up box */}
          <path
            d="M 139 484 Q 152 506 164 518"
            stroke="#fbeae2"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 133 476 C 126 506, 126 532, 134 556 L 152 552 L 152 478 Z"
            fill="#fbeae2"
          />
          <path
            d="M 133 476 C 126 506, 126 532, 134 556"
            stroke="#795144"
            strokeWidth="10.5"
            strokeLinecap="round"
          />
          <path
            d="M 559 428 L 499 514"
            stroke="#fbeae2"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M 573 576 L 556 596"
            stroke="#fbeae2"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 567 420 C 566 472, 570 536, 578 604"
            stroke="#795144"
            strokeWidth="10.5"
            strokeLinecap="round"
          />

          {/* Happy curved smiling eyes (with a sweet occasional blink open) */}
          <g transform="translate(241 377.5) rotate(6.96)">
            <motion.path
              d="M -20 7 Q 0 -16 20 7"
              stroke="#795144"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
              animate={{ opacity: [1, 1, 0, 1, 1] }}
              transition={{ duration: 4.4, times: [0, 0.72, 0.77, 0.84, 1], repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.g
              animate={{ opacity: [0, 0, 1, 0, 0], scaleY: [0.2, 0.2, 1, 0.2, 0.2] }}
              transition={{ duration: 4.4, times: [0, 0.72, 0.77, 0.84, 1], repeat: Infinity, ease: 'easeInOut' }}
            >
              <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
              <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.7" />
            </motion.g>
          </g>
          <g transform="translate(413 398.5) rotate(6.96)">
            <motion.path
              d="M -20 7 Q 0 -16 20 7"
              stroke="#795144"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
              animate={{ opacity: [1, 1, 0, 1, 1] }}
              transition={{ duration: 4.4, times: [0, 0.72, 0.77, 0.84, 1], repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.g
              animate={{ opacity: [0, 0, 1, 0, 0], scaleY: [0.2, 0.2, 1, 0.2, 0.2] }}
              transition={{ duration: 4.4, times: [0, 0.72, 0.77, 0.84, 1], repeat: Infinity, ease: 'easeInOut' }}
            >
              <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
              <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.7" />
            </motion.g>
          </g>
          {/* Nose & sweet :3 smile */}
          <g transform="translate(318 408) rotate(6.96)">
            <path d="M -11 -12 Q 0 -15 11 -12 Q 11.5 -5.5 0 -1 Q -11.5 -5.5 -11 -12 Z" fill="#7b5147" />
            <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="#795144" strokeWidth="6.5" strokeLinecap="round" />
            <path
              d="M -32 4 Q -16 24 0 3 Q 16 24 32 4"
              stroke="#795144"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      </motion.div>
    </div>

    {/* Both curled bunny paws resting neatly over the lower border of the box */}
    <div className="pointer-events-none absolute inset-x-[7px] -bottom-[4px] flex items-end justify-between z-10">
      {[0, 1].map((idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 42 30"
          fill="none"
          aria-hidden="true"
          animate={{ scaleY: [1, 0.95, 1] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'center bottom' }}
          className={`w-[18px] h-auto drop-shadow-[0_2px_4px_rgba(44,34,66,0.28)] ${idx === 0 ? '-rotate-[6deg]' : 'rotate-[6deg]'}`}
        >
          <path
            d="M 4 17 C 4 7.5, 11.5 2.5, 21 2.5 C 30.5 2.5, 38 7.5, 38 17 C 38 23.5, 32.5 27, 21 27 C 9.5 27, 4 23.5, 4 17 Z"
            fill="#fbeae2"
            stroke="#795144"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M 15.5 17 C 15.2 20, 15.5 23, 16.2 25.2" stroke="#795144" strokeWidth="2.3" strokeLinecap="round" opacity="0.72" />
          <path d="M 26.5 17 C 26.8 20, 26.5 23, 25.8 25.2" stroke="#795144" strokeWidth="2.3" strokeLinecap="round" opacity="0.72" />
        </motion.svg>
      ))}
    </div>
  </div>
);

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
        <PeekingDailyBunny />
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
