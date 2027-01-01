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

const WavingBunnyAvatar: React.FC = () => (
  <div
    role="img"
    aria-label="Pastel white bunny resting one paw on the lower border and waving her other paw with blinking eyes and a warm smile"
    className="relative w-14 h-14 shrink-0"
  >
    {/* Clipped rounded portrait box */}
    <div className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-[#e3d5fb] dark:border-[#493a7a] bg-gradient-to-b from-[#f3ebff] via-[#fce7f3] to-[#e9d5ff] dark:from-[#2d2154] dark:via-[#3f2964] dark:to-[#221840] shadow-sm">
      <motion.div
        animate={{ y: [0, -1.2, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-[8%] -top-[4px] w-[120%] aspect-[702/991]"
      >
        {/* Right arm cheerful waving (left arm rests connected to the lower border) */}
        <motion.img
          src="/src/assets/images/bunny_arm_right.png"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          animate={{ rotate: [-34, 12, -34] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '78.21% 52.47%' }}
          className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
        />
        {/* Torso / head / ears / hair clip / rosy cheeks */}
        <img
          src="/src/assets/images/bunny_body_torso.png"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="relative z-10 w-full h-full object-contain pointer-events-none"
        />
        {/* Animated SVG blinking eyes & smile locked to 702x991 coordinates */}
        <svg
          viewBox="0 0 702 991"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 z-20 w-full h-full pointer-events-none"
        >
          <defs>
            <clipPath id="dm-daily-bunny-smile-clip">
              <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" />
            </clipPath>
          </defs>

          {/* Left eye */}
          <g transform="translate(241 377.5) rotate(6.96)">
            <motion.g
              animate={{
                scaleY: [1, 1, 0.08, 0.08, 1, 1],
                opacity: [1, 1, 0, 0, 1, 1],
              }}
              transition={{
                duration: 3.0,
                times: [0, 0.62, 0.66, 0.74, 0.78, 1],
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <ellipse cx="0" cy="0" rx="18" ry="18.5" fill="#805347" />
              <ellipse cx="-5" cy="-6" rx="5" ry="4.5" fill="#fff6f0" opacity="0.65" />
            </motion.g>
            <motion.path
              d="M -18 5 Q 0 -14 18 5"
              stroke="#795144"
              strokeWidth="7.5"
              strokeLinecap="round"
              fill="none"
              animate={{ opacity: [0, 0, 1, 1, 0, 0] }}
              transition={{
                duration: 3.0,
                times: [0, 0.62, 0.66, 0.74, 0.78, 1],
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </g>

          {/* Right eye */}
          <g transform="translate(413 398.5) rotate(6.96)">
            <motion.g
              animate={{
                scaleY: [1, 1, 0.08, 0.08, 1, 1],
                opacity: [1, 1, 0, 0, 1, 1],
              }}
              transition={{
                duration: 3.0,
                times: [0, 0.62, 0.66, 0.74, 0.78, 1],
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <ellipse cx="0" cy="0" rx="18" ry="18.5" fill="#805347" />
              <ellipse cx="-5" cy="-6" rx="5" ry="4.5" fill="#fff6f0" opacity="0.65" />
            </motion.g>
            <motion.path
              d="M -18 5 Q 0 -14 18 5"
              stroke="#795144"
              strokeWidth="7.5"
              strokeLinecap="round"
              fill="none"
              animate={{ opacity: [0, 0, 1, 1, 0, 0] }}
              transition={{
                duration: 3.0,
                times: [0, 0.62, 0.66, 0.74, 0.78, 1],
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </g>

          {/* Nose & animated smile */}
          <g transform="translate(318 408) rotate(6.96)">
            <path d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z" fill="#7b5147" />
            <line x1="0" y1="-4" x2="0" y2="3" stroke="#795144" strokeWidth="5.5" strokeLinecap="round" />

            <motion.path
              d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
              stroke="#795144"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.g
              animate={{ opacity: [0, 1, 0], scaleY: [0.2, 1.02, 0.2] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" fill="#c96f80" />
              <g clipPath="url(#dm-daily-bunny-smile-clip)">
                <ellipse cx="0" cy="23" rx="15" ry="9" fill="#f7b2c1" />
              </g>
              <path
                d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                stroke="#795144"
                strokeWidth="5.5"
                strokeLinejoin="round"
                fill="none"
              />
            </motion.g>
          </g>
        </svg>
      </motion.div>
    </div>

    {/* Continuous left arm growing straight from her shoulder into the paw resting on the lower border */}
    <motion.svg
      viewBox="0 0 702 991"
      fill="none"
      aria-hidden="true"
      animate={{ scaleY: [1, 1.012, 1] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      style={{
        left: '-2.16px',
        top: '-2px',
        width: '62.4px',
        height: '88.08px',
        transformOrigin: '28% 66%',
      }}
      className="pointer-events-none select-none absolute z-30"
    >
      <defs>
        <linearGradient id="dm-daily-bunny-arm-fade" x1="0" y1="506" x2="0" y2="552" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbeae2" stopOpacity="0" />
          <stop offset="100%" stopColor="#fbeae2" stopOpacity="1" />
        </linearGradient>
      </defs>

      {/* Seamless arm fill blending directly out of her left shoulder */}
      <path
        d="M 130 510 C 118 558, 112 606, 120 638 C 130 664, 156 670, 194 670 C 232 670, 256 664, 266 636 C 274 608, 262 566, 238 524 L 130 510 Z"
        fill="url(#dm-daily-bunny-arm-fade)"
      />

      {/* Continuous outer left arm contour -> curled resting paw -> inner forearm crease */}
      <path
        d="M 130 546 C 119 576, 114 608, 120 638 C 130 664, 156 670, 194 670 C 232 670, 256 664, 266 636 C 274 608, 262 572, 238 544"
        stroke="#795144"
        strokeWidth="10.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle wrist fold separating her forearm from her curled fingers resting over the border */}
      <path
        d="M 142 612 C 168 598, 218 598, 242 612"
        stroke="#795144"
        strokeWidth="7.5"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Dainty curled paw toe lines */}
      <path
        d="M 171 638 C 170 650, 171 660, 173 668"
        stroke="#795144"
        strokeWidth="7.5"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M 215 638 C 216 650, 215 660, 213 668"
        stroke="#795144"
        strokeWidth="7.5"
        strokeLinecap="round"
        opacity="0.72"
      />
    </motion.svg>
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
        <WavingBunnyAvatar />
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
