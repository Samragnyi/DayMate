import React, { useEffect, useState } from 'react';
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  Camera,
  CheckSquare,
  Clock,
  Compass,
  Eye,
  EyeOff,
  HeartHandshake,
  Home,
  Lock,
  Mail,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { isValidEmail, validatePassword } from '../../lib/validation';
import { useDayMate } from '../../context/DayMateContext';
import { DayMateLogo } from '../DayMateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { PWAInstallButton } from '../PWAInstallButton';
import {
  BunnyCloudPedestal,
  DreamyHeroBackdrop,
  PastelButterfly,
  PressedLavenderSprig,
  SparkleCluster,
  WashiTape,
} from '../stationery/StationeryDecor';
import { Button, Card, Input } from '../ui/Primitives';

type AuthScreen = 'welcome' | 'login' | 'signup' | 'forgot' | 'reset';

type PeekSide = 'top' | 'right' | 'bottom' | 'left';
const PEEK_SIDES: PeekSide[] = ['top', 'right', 'bottom', 'left'];

/**
 * Single edge-anchored transform frame per card border:
 * origin sits right ON the edge with local -Y pointing OUTWARD from the card.
 */
const PEEK_SIDE_ANCHOR: Record<PeekSide, { className: string; rotation: number }> = {
  top: { className: 'top-0 right-[92px] sm:right-[112px]', rotation: 0 },
  right: { className: 'right-0 top-[44%]', rotation: 90 },
  bottom: { className: 'bottom-0 left-[92px] sm:left-[112px]', rotation: 180 },
  left: { className: 'left-0 top-[44%]', rotation: -90 },
};

/**
 * Animated bunny hiding behind all four sides of the auth card.
 * Reuses the aligned 702x991 sprite torso + synced SVG blinking eyes and smile.
 */
const PeekingLoginBunny: React.FC<{ side: PeekSide }> = ({ side }) => {
  const { className, rotation } = PEEK_SIDE_ANCHOR[side];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={side}
        exit={{ transition: { duration: 0.36 } }}
        className={`pointer-events-none select-none absolute ${className} z-0 w-0 h-0`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <motion.div
          role="img"
          aria-label="Pastel white bunny peeking shyly around every side of the login card while blinking and smiling"
          initial={{ y: 120, rotate: 0 }}
          animate={{
            y: [120, 0, 0, 12, 0],
            rotate: [0, -2.5, 2.5, -3, 0],
          }}
          exit={{
            y: 120,
            rotate: 0,
            transition: { duration: 0.36, ease: 'easeIn' },
          }}
          transition={{
            duration: 2.6,
            times: [0, 0.18, 0.56, 0.78, 1],
            ease: 'easeInOut',
          }}
          className="relative -top-[96px] sm:-top-[108px] -ml-[72px] sm:-ml-[80px] aspect-[702/991] w-36 sm:w-40 origin-bottom drop-shadow-[0_10px_22px_rgba(139,116,235,0.24)]"
        >
          {/* Torso / head / ears / hair clip / rosy cheeks */}
          <img
            src="/src/assets/images/bunny_body_torso.png"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-contain"
          />

          {/* Aligned animated SVG eyes & smile */}
          <svg
            viewBox="0 0 702 991"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 z-20 w-full h-full"
          >
            <defs>
              <clipPath id="bunny-peek-open-smile-clip">
                <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" />
              </clipPath>
            </defs>

            {/* Left eye */}
            <g transform="translate(241 377.5) rotate(6.96)">
              <motion.g
                animate={{
                  scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1],
                  opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              >
                <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.65" />
              </motion.g>
              <motion.path
                d="M -18 5 Q 0 -14 18 5"
                stroke="#795144"
                strokeWidth="7.5"
                strokeLinecap="round"
                fill="none"
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0],
                  scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              />
            </g>

            {/* Right eye */}
            <g transform="translate(413 398.5) rotate(6.96)">
              <motion.g
                animate={{
                  scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1],
                  opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              >
                <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.65" />
              </motion.g>
              <motion.path
                d="M -18 5 Q 0 -14 18 5"
                stroke="#795144"
                strokeWidth="7.5"
                strokeLinecap="round"
                fill="none"
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0],
                  scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.28, 0.32, 0.41, 0.45, 0.68, 0.72, 0.77, 0.81],
                  ease: 'easeInOut',
                }}
              />
            </g>

            {/* Nose & shy-to-happy smile */}
            <g transform="translate(318 408) rotate(6.96)">
              <path
                d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z"
                fill="#7b5147"
              />
              <line x1="0" y1="-4" x2="0" y2="3" stroke="#795144" strokeWidth="5.5" strokeLinecap="round" />

              {/* Sweet :3 smile */}
              <motion.path
                d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
                stroke="#795144"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                animate={{ opacity: [1, 1, 0, 0, 1, 1] }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.24, 0.32, 0.66, 0.74, 1],
                  ease: 'easeInOut',
                }}
              />

              {/* Cheerful open smile while peeking happily */}
              <motion.g
                animate={{
                  opacity: [0, 0, 1, 1, 0, 0],
                  scaleY: [0.2, 0.2, 1.02, 1.02, 0.2, 0.2],
                  scaleX: [0.85, 0.85, 1.02, 1.02, 0.85, 0.85],
                }}
                transition={{
                  duration: 2.6,
                  times: [0, 0.24, 0.32, 0.66, 0.74, 1],
                  ease: 'easeInOut',
                }}
              >
                <path
                  d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                  fill="#c96f80"
                />
                <g clipPath="url(#bunny-peek-open-smile-clip)">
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
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Little curled bunny paws gripping whichever border of the login card she is peeking over.
 */
const PeekingBunnyPaws: React.FC<{ side: PeekSide }> = ({ side }) => {
  const { className, rotation } = PEEK_SIDE_ANCHOR[side];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={side}
        aria-hidden="true"
        exit={{ transition: { duration: 0.25 } }}
        className={`pointer-events-none select-none absolute ${className} z-20 w-0 h-0`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <motion.div
          initial={{ opacity: 0, scaleY: 0.4, y: 6 }}
          animate={{
            opacity: [0, 1, 1, 1, 1],
            scaleY: [0.4, 1, 1, 1, 1],
            y: [6, 0, 0, 1.5, 0],
          }}
          exit={{
            opacity: 0,
            scaleY: 0.4,
            y: 6,
            transition: { duration: 0.25, ease: 'easeIn' },
          }}
          transition={{
            duration: 2.6,
            times: [0, 0.18, 0.56, 0.78, 1],
            ease: 'easeInOut',
          }}
          className="relative -top-[10px] -ml-[42px] sm:-ml-[48px] w-[84px] sm:w-[96px] flex items-end justify-between"
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 38 24"
              fill="none"
              className="w-7 sm:w-8 h-auto drop-shadow-[0_3px_4px_rgba(44,34,66,0.22)]"
            >
              <path
                d="M 4 14 C 4 6, 11 2.5, 19 2.5 C 27 2.5, 34 6, 34 14 C 34 19, 29.5 21.5, 19 21.5 C 8.5 21.5, 4 19, 4 14 Z"
                fill="#fbeae2"
                stroke="#795144"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M 14 14.5 C 14 16.5, 14 18.5, 14.5 20" stroke="#795144" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <path d="M 24 14.5 C 24 16.5, 24 18.5, 23.5 20" stroke="#795144" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </svg>
          ))}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Compact circular rabbit avatar medallion using the patched bunny illustration + blinking eyes & smile.
 */
const RabbitAvatarBadge: React.FC<{ size?: number; className?: string }> = ({ size = 48, className = '' }) => (
  <div
    aria-hidden="true"
    style={{ width: size, height: size }}
    className={`relative shrink-0 rounded-full overflow-hidden border border-[var(--dm-border)] bg-gradient-to-b from-[#f3ebff] via-[#fce7f3] to-[#e9d5ff] dark:from-[#2d2154] dark:via-[#3f2964] dark:to-[#221840] shadow-xs ${className}`}
  >
    <div className="absolute left-1/2 -translate-x-1/2 top-[2%] w-[150%] aspect-[702/991]">
      <img
        src="/src/assets/images/bunny_body_torso.png"
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
      <svg viewBox="0 0 702 991" fill="none" className="absolute inset-0 w-full h-full">
        <g transform="translate(241 377.5) rotate(6.96)">
          <motion.g
            animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
            transition={{ duration: 3.4, times: [0, 0.72, 0.77, 0.82, 1], repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="0" cy="0" rx="18" ry="18.5" fill="#805347" />
            <ellipse cx="-5" cy="-6" rx="5" ry="4.5" fill="#fff6f0" opacity="0.7" />
          </motion.g>
        </g>
        <g transform="translate(413 398.5) rotate(6.96)">
          <motion.g
            animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
            transition={{ duration: 3.4, times: [0, 0.72, 0.77, 0.82, 1], repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="0" cy="0" rx="18" ry="18.5" fill="#805347" />
            <ellipse cx="-5" cy="-6" rx="5" ry="4.5" fill="#fff6f0" opacity="0.7" />
          </motion.g>
        </g>
        <g transform="translate(318 408) rotate(6.96)">
          <path d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z" fill="#7b5147" />
          <line x1="0" y1="-4" x2="0" y2="3" stroke="#795144" strokeWidth="5.5" strokeLinecap="round" />
          <path
            d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
            stroke="#795144"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      </svg>
    </div>
  </div>
);

/**
 * Cute 5-petal lavender blossom SVG matching the reference banner aesthetic.
 */
const TinyBlossom: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
    <g transform="translate(16 16)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="0"
          cy="-7.2"
          rx="4.4"
          ry="6.6"
          fill="#c49df8"
          stroke="#9d6fe6"
          strokeWidth="0.9"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="3.4" fill="#fde68a" />
    </g>
  </svg>
);

/**
 * Full-width peeking-bunny decorative heading banner for "Your Daily Space"
 * inspired by the pastel lavender cloud/horizon banner design.
 */
const DailySpaceHeadingBanner: React.FC<{ onOpenWorkspace: () => void }> = ({ onOpenWorkspace }) => (
  <div className="relative isolate z-0 w-full">
    {/* Decorative full-bleed sky & peeking bunny ribbon */}
    <div className="relative w-full h-[160px] sm:h-[184px] pointer-events-none select-none">
      {/* Clipped backdrop + bunny layer so the belly hides cleanly behind the curved horizon */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Sweeping dashed lavender trail across the middle */}
        <svg
          viewBox="0 0 1440 160"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[16px] w-full h-[118px] z-0"
        >
          <defs>
            <linearGradient id="dm-daily-ribbon-grad" x1="260" y1="0" x2="1080" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.15" />
              <stop offset="20%" stopColor="#c4b5fd" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#a78bfa" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 410 120 C 510 144, 598 118, 686 90 C 770 64, 868 78, 956 106"
            stroke="url(#dm-daily-ribbon-grad)"
            strokeWidth="2.4"
            strokeDasharray="7 8"
            strokeLinecap="round"
          />
        </svg>

        {/* Left pastel cloud puff */}
        <svg
          viewBox="0 0 220 120"
          fill="none"
          aria-hidden="true"
          className="absolute -left-6 sm:left-0 bottom-[16px] w-[145px] sm:w-[195px] h-auto z-0 opacity-95"
        >
          <defs>
            <linearGradient id="dm-daily-cloud-l" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e5c8ff" />
              <stop offset="55%" stopColor="#b084f5" />
              <stop offset="100%" stopColor="#7b52c9" />
            </linearGradient>
          </defs>
          <path
            d="M -10 120 L -10 20 C 16 14, 42 28, 48 54 C 70 46, 98 60, 102 82 C 122 80, 142 94, 144 120 Z"
            fill="url(#dm-daily-cloud-l)"
          />
        </svg>

        {/* Right pastel cloud puff */}
        <svg
          viewBox="0 0 240 130"
          fill="none"
          aria-hidden="true"
          className="absolute -right-6 sm:right-0 bottom-[10px] w-[155px] sm:w-[215px] h-auto z-0 opacity-95"
        >
          <defs>
            <linearGradient id="dm-daily-cloud-r" x1="220" y1="0" x2="40" y2="130" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f0d9ff" />
              <stop offset="55%" stopColor="#b084f5" />
              <stop offset="100%" stopColor="#7b52c9" />
            </linearGradient>
          </defs>
          <path
            d="M 250 130 L 250 12 C 214 8, 178 30, 172 64 C 144 58, 118 76, 114 98 C 86 98, 60 112, 50 130 Z"
            fill="url(#dm-daily-cloud-r)"
          />
        </svg>

        {/* Non-stretched blossoms, mini butterfly, sparkles, and peeking bunny */}
        <div className="max-w-7xl mx-auto relative w-full h-full px-4 sm:px-6 z-10">
          {/* Blossom near left cloud */}
          <motion.div
            animate={{ y: [0, -3, 0], rotate: [-6, 4, -6] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:block absolute left-[12%] md:left-[13%] bottom-[52px]"
          >
            <TinyBlossom size={26} className="drop-shadow-[0_2px_8px_rgba(167,139,250,0.45)]" />
          </motion.div>

          {/* Small blossom along dashed curve */}
          <motion.div
            animate={{ y: [0, -2.5, 0], rotate: [4, -4, 4] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
            className="hidden md:block absolute left-[41%] bottom-[26px]"
          >
            <TinyBlossom size={20} className="drop-shadow-[0_2px_6px_rgba(167,139,250,0.4)]" />
          </motion.div>

          {/* Blossom at peak of dashed wave */}
          <motion.div
            animate={{ y: [0, -4, 0], rotate: [-5, 6, -5] }}
            transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
            className="hidden sm:block absolute left-[62%] bottom-[44px]"
          >
            <TinyBlossom size={29} className="drop-shadow-[0_3px_10px_rgba(196,157,248,0.55)]" />
          </motion.div>

          {/* Dainty butterfly */}
          <motion.svg
            viewBox="0 0 28 24"
            fill="none"
            aria-hidden="true"
            animate={{ y: [0, -5, 0], x: [0, 3, 0], rotate: [-12, 8, -12] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden lg:block absolute left-[73%] bottom-[38px] w-5 h-auto opacity-85"
          >
            <ellipse cx="9" cy="10" rx="6" ry="4.5" transform="rotate(-24 9 10)" fill="#c49df8" />
            <ellipse cx="18.5" cy="10" rx="5.5" ry="4.2" transform="rotate(24 18.5 10)" fill="#d8b4fe" />
            <ellipse cx="10.5" cy="15.5" rx="3.8" ry="2.8" transform="rotate(-12 10.5 15.5)" fill="#a78bfa" />
            <ellipse cx="17" cy="15.5" rx="3.5" ry="2.6" transform="rotate(14 17 15.5)" fill="#c4b5fd" />
          </motion.svg>

          {/* Right blossom */}
          <motion.div
            animate={{ y: [0, -3.5, 0], rotate: [5, -5, 5] }}
            transition={{ duration: 4.0, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            className="hidden md:block absolute left-[78%] bottom-[54px]"
          >
            <TinyBlossom size={25} className="drop-shadow-[0_2px_8px_rgba(167,139,250,0.45)]" />
          </motion.div>

          {/* Soft twinkling 4-point sparkles */}
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.55, 1, 0.55] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:block absolute left-[67%] bottom-[16px] w-3.5 h-3.5"
          >
            <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" fill="#c4b5fd" />
          </motion.svg>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            animate={{ scale: [1, 0.78, 1], opacity: [0.9, 0.45, 0.9] }}
            transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
            className="hidden sm:block absolute right-[16%] bottom-[10px] w-4 h-4"
          >
            <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" fill="#e9d5ff" />
          </motion.svg>
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            animate={{ scale: [0.8, 1.1, 0.8], opacity: [0.45, 0.9, 0.45] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
            className="hidden lg:block absolute right-[10%] bottom-[64px] w-3 h-3"
          >
            <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" fill="#f9a8d4" />
          </motion.svg>

          {/* Hero bunny peeking joyfully above the curved horizon line */}
          <div className="absolute left-[14%] sm:left-[20%] md:left-[20%] bottom-0 w-[148px] sm:w-[172px]">
            {/* Playful pink exclamation marks on the upper-left */}
            <motion.svg
              viewBox="0 0 58 58"
              fill="none"
              aria-hidden="true"
              animate={{ scale: [0.94, 1.08, 0.94], rotate: [-4, 2, -4] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '80% 80%' }}
              className="absolute -left-[22px] sm:-left-[28px] top-[14px] sm:top-[18px] w-10 sm:w-12 h-auto"
            >
              <path d="M 10 24 C 6 14, 14 8, 19 14 L 30 44 C 31 47, 27 49, 24 46 Z" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M 33 13 C 32 4, 41 3, 44 10 L 42 41 C 42 44, 38 44, 37 41 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1.1" strokeLinejoin="round" />
            </motion.svg>

            {/* Cute floating pink heart outline on the right */}
            <motion.svg
              viewBox="0 0 40 36"
              fill="none"
              aria-hidden="true"
              animate={{ y: [0, -5, 0], scale: [0.94, 1.06, 0.94], rotate: [10, 16, 10] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-[24px] sm:-right-[32px] top-[62px] sm:top-[72px] w-8 sm:w-9 h-auto"
            >
              <path
                d="M 20 31 C 20 31, 5 22, 5 11.5 C 5 6.8, 8.8 3.5, 13.2 3.5 C 16.4 3.5, 18.8 5.2, 20 7.6 C 21.2 5.2, 23.6 3.5, 26.8 3.5 C 31.2 3.5, 35 6.8, 35 11.5 C 35 22, 20 31, 20 31 Z"
                stroke="#f9a8d4"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>

            {/* Peeking bunny illustration + animated happy smiling eyes */}
            <motion.div
              animate={{ y: [0, -3.5, 0], rotate: [-1.5, 1.5, -1.5] }}
              transition={{ duration: 3.0, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-full aspect-[702/991] translate-y-[40%] sm:translate-y-[39%] origin-bottom drop-shadow-[0_10px_24px_rgba(139,116,235,0.28)]"
            >
              <img
                src="/src/assets/images/bunny_body_torso.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              <svg viewBox="0 0 702 991" fill="none" aria-hidden="true" className="absolute inset-0 w-full h-full">
                {/* Happy curved closed eyes (briefly blink open sweetly) */}
                <g transform="translate(241 377.5) rotate(6.96)">
                  <motion.path
                    d="M -20 7 Q 0 -16 20 7"
                    stroke="#795144"
                    strokeWidth="10"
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
                    strokeWidth="10"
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
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </g>
              </svg>
            </motion.div>
          </div>
        </div>

        {/* Right-cloud nestled blossom */}
        <motion.div
          animate={{ rotate: [-5, 5, -5], scale: [0.97, 1.04, 0.97] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute right-[2%] sm:right-[3%] bottom-[8px] z-20"
        >
          <TinyBlossom size={38} className="drop-shadow-[0_4px_12px_rgba(167,139,250,0.5)]" />
        </motion.div>

        {/* Foreground wavy horizon curve masking the bottom half of the peeking bunny */}
        <svg
          viewBox="0 0 1440 54"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[-1px] w-full h-[38px] sm:h-[44px] z-20"
        >
          <path
            d="M 0 34 C 180 6, 360 12, 540 28 C 720 44, 980 42, 1200 22 C 1320 12, 1390 16, 1440 26 L 1440 54 L 0 54 Z"
            className="fill-[var(--dm-bg)]"
          />
          <path
            d="M 0 34 C 180 6, 360 12, 540 28 C 720 44, 980 42, 1200 22 C 1320 12, 1390 16, 1440 26"
            stroke="#a78bfa"
            strokeOpacity="0.45"
            strokeWidth="1.6"
          />
        </svg>
      </div>

      {/* Two curled bunny paws resting right over the curved ledge (unclipped sibling) */}
      <div className="absolute inset-x-0 bottom-0 z-30">
        <div className="max-w-7xl mx-auto relative w-full px-4 sm:px-6">
          <div className="absolute left-[14%] sm:left-[20%] md:left-[20%] bottom-[12px] sm:bottom-[15px] w-[148px] sm:w-[172px] flex items-end justify-between px-[8px] sm:px-[10px]">
            {[0, 1].map((idx) => (
              <motion.svg
                key={idx}
                viewBox="0 0 42 30"
                fill="none"
                aria-hidden="true"
                animate={{ scaleY: [1, 0.96, 1] }}
                transition={{ duration: 3.0, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: 'center bottom' }}
                className={`w-10 sm:w-12 h-auto drop-shadow-[0_3px_5px_rgba(44,34,66,0.28)] ${idx === 0 ? '-rotate-[6deg]' : 'rotate-[6deg]'}`}
              >
                <path
                  d="M 4 17 C 4 7.5, 11.5 2.5, 21 2.5 C 30.5 2.5, 38 7.5, 38 17 C 38 23.5, 32.5 27, 21 27 C 9.5 27, 4 23.5, 4 17 Z"
                  fill="#fbeae2"
                  stroke="#795144"
                  strokeWidth="2.9"
                  strokeLinejoin="round"
                />
                <path d="M 15.5 17 C 15.2 20, 15.5 23, 16.2 25.2" stroke="#795144" strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
                <path d="M 26.5 17 C 26.8 20, 26.5 23, 25.8 25.2" stroke="#795144" strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
              </motion.svg>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Clean heading row tucked directly beneath the curved ledge */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-1 pb-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-wide text-[var(--dm-accent)] mb-1.5">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="w-4 h-4 shrink-0">
              <path
                d="M10 2.5C11.4 2.5 12.4 3.6 12.4 5C12.4 6.4 11.4 7.5 10 7.5C8.6 7.5 7.6 6.4 7.6 5C7.6 3.6 8.6 2.5 10 2.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M10 12.5C11.4 12.5 12.4 13.6 12.4 15C12.4 16.4 11.4 17.5 10 17.5C8.6 17.5 7.6 16.4 7.6 15C7.6 13.6 8.6 12.5 10 12.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M2.5 10C2.5 8.6 3.6 7.6 5 7.6C6.4 7.6 7.5 8.6 7.5 10C7.5 11.4 6.4 12.4 5 12.4C3.6 12.4 2.5 11.4 2.5 10Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M12.5 10C12.5 8.6 13.6 7.6 15 7.6C16.4 7.6 17.5 8.6 17.5 10C17.5 11.4 16.4 12.4 15 12.4C13.6 12.4 12.5 11.4 12.5 10Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <circle cx="10" cy="10" r="1.4" fill="currentColor" />
            </svg>
            <span>01. Daily Planning &amp; Calm</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--dm-text)] tracking-tight leading-[1.1]">
            Your Daily Space
          </h2>
          <p className="text-sm text-[var(--dm-text-muted)] mt-1.5">
            Routines, calendars, sticky notes, and gentle reminders in one calm place.
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full shrink-0 self-start sm:self-auto" onClick={onOpenWorkspace}>
          Open Workspace
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  </div>
);

/**
 * Custom pastel cloud & rising-bloom chart illustration featuring our bunny avatar for Insights & Trends.
 */
const InsightsTrendsIllustration: React.FC = () => (
  <div className="relative w-full h-full bg-gradient-to-br from-[#ede4ff] via-[#f7ecff] to-[#fdebf5] dark:from-[#261b47] dark:via-[#2e1f56] dark:to-[#3b2254] overflow-hidden">
    <svg viewBox="0 0 400 300" fill="none" aria-hidden="true" className="w-full h-full">
      {/* Soft floating stars */}
      <path d="M58 54L61 63L70 66L61 69L58 78L55 69L46 66L55 63Z" fill="#FDE68A" />
      <path d="M336 46L339 54L347 57L339 60L336 68L333 60L325 57L333 54Z" fill="#FDE68A" />
      <circle cx="118" cy="48" r="4" fill="#FFFFFF" opacity="0.8" />
      <circle cx="284" cy="74" r="3.5" fill="#F9A8D4" opacity="0.8" />
      <circle cx="88" cy="112" r="3" fill="#C4B5FD" opacity="0.85" />

      {/* Gentle trend ribbon */}
      <path
        d="M52 196 C104 166, 134 178, 178 142 C218 110, 260 120, 314 78"
        stroke="#A78BFA"
        strokeWidth="3.5"
        strokeDasharray="6 6"
        strokeLinecap="round"
        opacity="0.8"
      />
      <circle cx="114" cy="172" r="6" fill="#FDE68A" stroke="#795144" strokeWidth="2" />
      <circle cx="178" cy="142" r="6" fill="#F9A8D4" stroke="#795144" strokeWidth="2" />
      <circle cx="246" cy="116" r="6" fill="#C4B5FD" stroke="#795144" strokeWidth="2" />
      <circle cx="314" cy="78" r="7" fill="#86EFAC" stroke="#795144" strokeWidth="2" />

      {/* Rounded pastel bloom bars */}
      <rect x="64" y="182" width="38" height="72" rx="14" fill="#DDD6FE" stroke="#795144" strokeWidth="2.5" />
      <rect x="120" y="154" width="38" height="100" rx="14" fill="#FBCFE8" stroke="#795144" strokeWidth="2.5" />
      <rect x="176" y="128" width="38" height="126" rx="14" fill="#C4B5FD" stroke="#795144" strokeWidth="2.5" />
      <rect x="232" y="106" width="38" height="148" rx="14" fill="#BBF7D0" stroke="#795144" strokeWidth="2.5" />
      <rect x="288" y="88" width="38" height="166" rx="14" fill="#FDE68A" stroke="#795144" strokeWidth="2.5" />

      {/* Fluffy cloud base */}
      <path
        d="M-10 250 C20 226, 60 228, 86 244 C112 222, 160 224, 186 242 C214 218, 266 222, 294 244 C324 224, 372 228, 412 252 L412 310 L-10 310 Z"
        fill="#FFFFFF"
        fillOpacity="0.88"
        stroke="#C4B5FD"
        strokeWidth="2"
      />
      {/* Tiny pastel flowers on clouds */}
      <g transform="translate(56 246)">
        <circle cx="-6" cy="0" r="5" fill="#F9A8D4" />
        <circle cx="6" cy="0" r="5" fill="#F9A8D4" />
        <circle cx="0" cy="-6" r="5" fill="#F9A8D4" />
        <circle cx="0" cy="6" r="5" fill="#F9A8D4" />
        <circle cx="0" cy="0" r="4" fill="#FEF08A" />
      </g>
      <g transform="translate(346 250)">
        <circle cx="-6" cy="0" r="5" fill="#DDD6FE" />
        <circle cx="6" cy="0" r="5" fill="#DDD6FE" />
        <circle cx="0" cy="-6" r="5" fill="#DDD6FE" />
        <circle cx="0" cy="6" r="5" fill="#DDD6FE" />
        <circle cx="0" cy="0" r="4" fill="#FEF08A" />
      </g>
    </svg>

    {/* Peeking mini rabbit avatar perched cheerfully on the cloud */}
    <div className="absolute right-4 bottom-2 pointer-events-none">
      <RabbitAvatarBadge size={74} className="border-2 border-white shadow-md" />
    </div>
  </div>
);

interface FacilityItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  image?: string;
  alt?: string;
  customVisual?: React.ReactNode;
  fallbackGradient: string;
  note?: string;
}

const DAILY_FACILITIES: FacilityItem[] = [
  {
    id: 'routine',
    title: 'My Routine',
    description: 'Plan gentle morning-to-night blocks with soft overlap checks and calm daily pacing.',
    icon: <Clock className="w-4 h-4" />,
    image: '/src/assets/images/facility_my_routine_1798794037936.jpg',
    alt: 'Cute cream bunny sitting on clouds with a lavender alarm clock and daily routine notebook',
    fallbackGradient: 'from-[#e9ddff] to-[#fce7f3]',
  },
  {
    id: 'calendar',
    title: 'Planner Calendar',
    description: 'Switch smoothly between daily, weekly, and monthly pastel scrapbook calendar views.',
    icon: <CalendarIcon className="w-4 h-4" />,
    image: '/src/assets/images/planner_lavender_scrapbook_1798620773396.jpg',
    alt: 'Lavender grid-paper scrapbook planner with pressed flowers and butterflies',
    fallbackGradient: 'from-[#f3e8ff] to-[#fef3c7]',
  },
  {
    id: 'tasks',
    title: 'To-Do Notes',
    description: 'Capture small errands, checklist tasks, and cozy reminders on pastel sticky notes.',
    icon: <CheckSquare className="w-4 h-4" />,
    image: '/src/assets/images/facility_todo_notes_1798794038014.jpg',
    alt: 'Cute cream bunny holding a lilac pen beside pastel sticky notes and a checklist pad',
    fallbackGradient: 'from-[#fce7f3] to-[#f3e8ff]',
  },
  {
    id: 'reminders',
    title: 'Reminders',
    description: 'Receive soft chimes and gentle nudges with quiet hours protection whenever you rest.',
    icon: <Bell className="w-4 h-4" />,
    image: '/src/assets/images/facility_reminders_1798794039729.jpg',
    alt: 'Cute cream bunny holding a golden pastel bell surrounded by floating sparkles and clouds',
    fallbackGradient: 'from-[#fef3c7] to-[#e9ddff]',
    note: 'Quiet hours included',
  },
];

const BLOOMS_FACILITIES: FacilityItem[] = [
  {
    id: 'goals',
    title: 'Goals & Habits',
    description: 'Watch flowers unfold with every habit check-in and personal milestone you nurture.',
    icon: <Target className="w-4 h-4" />,
    image: '/src/assets/images/facility_goals_habits_1798794039113.jpg',
    alt: 'Cute cream bunny watering blooming lavender and pink flowers on fluffy clouds',
    fallbackGradient: 'from-[#dcfce7] to-[#ede9fe]',
  },
  {
    id: 'wellness',
    title: 'Wellness & Sleep',
    description: 'Track hydration, mood check-ins, and peaceful moonlit rest beneath drifting clouds.',
    icon: <Activity className="w-4 h-4" />,
    image: '/src/assets/images/sleep_rest_lavender_1798534658742.jpg',
    alt: 'Cozy lavender starry sleep illustration with crescent moon and clouds',
    fallbackGradient: 'from-[#e0e7ff] to-[#f3e8ff]',
  },
  {
    id: 'womens-wellness',
    title: "Women's Wellness",
    description: 'An optional private self-care space for gentle cycle tracking and comfort notes.',
    icon: <HeartHandshake className="w-4 h-4" />,
    image: '/src/assets/images/facility_womens_wellness_1798794038805.jpg',
    alt: 'Cute cream bunny wrapped in a soft lilac blanket sipping herbal tea among blush lotus petals',
    fallbackGradient: 'from-[#fce7f3] to-[#f5d0fe]',
  },
  {
    id: 'achievements',
    title: 'Scrapbook Proofs',
    description: 'Keep Polaroid-style photo memories of quiet walks, tidy desks, and warm tea breaks.',
    icon: <Camera className="w-4 h-4" />,
    image: '/src/assets/images/facility_scrapbook_proofs_1798794038975.jpg',
    alt: 'Cute cream bunny holding a lilac instant camera beside Polaroid frames and pressed flowers',
    fallbackGradient: 'from-[#fce7f3] to-[#e9ddff]',
  },
  {
    id: 'analytics',
    title: 'Insights & Trends',
    description: 'See gentle 7-day charts showing your focus hours, sleep consistency, and daily blooms.',
    icon: <BarChart3 className="w-4 h-4" />,
    customVisual: <InsightsTrendsIllustration />,
    fallbackGradient: 'from-[#ede9fe] to-[#fce7f3]',
  },
  {
    id: 'focus',
    title: 'Focus Sanctuary',
    description: 'Sink into calm Pomodoro study blocks with soft desk lighting and gentle session logs.',
    icon: <Timer className="w-4 h-4" />,
    image: '/src/assets/images/daymate_focus_sanctuary_1796657484597.jpg',
    alt: 'Calm wooden desk with brass lamp, hourglass, open notebook, and warm tea',
    fallbackGradient: 'from-[#fef3c7] to-[#dcfce7]',
  },
];

const FacilityCard: React.FC<{ item: FacilityItem; onOpen: () => void }> = ({ item, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="group text-left w-full dm-card rounded-3xl overflow-hidden bg-[var(--dm-cream)]/95 dark:bg-[var(--dm-surface)] dm-card-lift flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dm-accent)]"
  >
    <div
      className={`relative w-full aspect-[4/3] overflow-hidden border-b border-[var(--dm-border)] bg-gradient-to-br ${item.fallbackGradient}`}
    >
      {item.customVisual ? (
        item.customVisual
      ) : (
        <img
          src={item.image}
          alt={item.alt || item.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      )}
    </div>

    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 w-full">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center shrink-0">
            {item.icon}
          </span>
          <h3 className="font-display text-base font-semibold text-[var(--dm-text)] leading-snug">
            {item.title}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-[var(--dm-text-muted)] leading-relaxed">
          {item.description}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--dm-border)] text-xs">
        <span className="text-[var(--dm-text-soft)]">{item.note || 'Open in workspace'}</span>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--dm-accent)] transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
      </div>
    </div>
  </button>
);

export const AuthFlow: React.FC = () => {
  const { user, theme, setTheme, logout, enterDemoMode } = useDayMate();

  const [screen, setScreen] = useState<AuthScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'resetPassword' && params.get('oobCode')) {
      return 'reset';
    }
    return 'welcome';
  });
  const [peekSide, setPeekSide] = useState<PeekSide>('top');

  useEffect(() => {
    if (screen === 'welcome') return;
    const timer = window.setInterval(() => {
      setPeekSide((prev) => PEEK_SIDES[(PEEK_SIDES.indexOf(prev) + 1) % PEEK_SIDES.length]);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [screen]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetCode, setResetCode] = useState(() => new URLSearchParams(window.location.search).get('oobCode') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [providerHelp, setProviderHelp] = useState(false);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setProviderHelp(false);
  }, [screen]);

  const mapFirebaseAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') return 'An account already exists with this email. Try logging in instead.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password. Please check your credentials or reset your password.';
    }
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a moment and try again.';
    if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing.';
    if (code === 'auth/popup-blocked') {
      return 'Browser blocked the Google sign-in popup. Please allow popups for this site or sign in with email.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is not yet authorized for "${host}". Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains, or explore the Live Demo.`;
    }
    if (code === 'auth/operation-not-allowed') {
      setProviderHelp(true);
      return 'Email/Password sign-in is not yet enabled in Firebase Console. You can sign in instantly with Google below, or explore the interactive demo.';
    }
    return err instanceof Error ? err.message : 'Authentication could not be completed.';
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Please enter your name.');
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      setNotice('Account created! Please check your inbox for the verification link.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    if (!password) return setError('Please enter your password.');

    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) return setError('Please enter the email address associated with your account.');
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resetCode.trim()) return setError('Reset code is missing or expired.');
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setBusy(true);
    try {
      await confirmPasswordReset(auth, resetCode.trim(), password);
      setNotice('Your password has been updated. You can now log in.');
      setScreen('login');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Email verification gate
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col">
        <header className="flex items-center justify-between gap-6 px-6 py-4 max-w-6xl w-full mx-auto">
          <DayMateLogo />
          <div className="flex items-center gap-3">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <Button variant="ghost" size="sm" onClick={logout}>Sign Out</Button>
          </div>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full space-y-3">
            <div className="flex justify-start">
              <Button variant="outline" size="sm" onClick={logout}>
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </div>
            <Card className="w-full space-y-5 text-center relative">
              <WashiTape tone="blush" className="absolute -top-2 left-1/2 -translate-x-1/2" />
              <div className="w-12 h-12 rounded-2xl bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] flex items-center justify-center mx-auto">
                <Mail className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold">Verify your email to continue</h1>
                <p className="text-sm text-[var(--dm-text-muted)]">
                  We sent a verification link to <strong className="text-[var(--dm-text)]">{user.email}</strong>.
                  Confirming your email keeps your routines, photos, and private wellness logs protected.
                </p>
              </div>
              {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <div className="space-y-2.5 pt-1">
                <Button
                  className="w-full"
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await auth.currentUser?.reload();
                      if (auth.currentUser?.emailVerified) {
                        window.location.reload();
                      } else {
                        setNotice('Not verified yet—please click the link in your email and try again.');
                      }
                    } catch (err) {
                      setError(mapFirebaseAuthError(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                >
                  <RefreshCw className="w-4 h-4" />
                  I&apos;ve Verified — Continue
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      if (auth.currentUser) {
                        await sendEmailVerification(auth.currentUser);
                        setNotice('Verification link resent. Check your inbox and spam folder.');
                      }
                    } catch (err) {
                      setError(mapFirebaseAuthError(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Resend Verification Email
                </Button>
                <Button variant="ghost" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                  Continue with Google instead
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--dm-bg)] dm-paper-grid dm-ambient-light dark:dm-ambient-dark flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--dm-border)] bg-[var(--dm-bg)]/88 backdrop-blur-md">
        <div className="flex items-center justify-between gap-8 px-4 sm:px-6 py-3.5 max-w-7xl w-full mx-auto">
          <a
            href="#welcome"
            onClick={(e) => {
              e.preventDefault();
              setScreen('welcome');
            }}
            className="whitespace-nowrap shrink-0"
          >
            <DayMateLogo />
          </a>

          <nav
            className="hidden md:flex items-center gap-7 lg:gap-9 px-7 h-11 rounded-full bg-white/95 dark:bg-[#19122e]/90 border border-[var(--dm-border)] shadow-[0_8px_28px_-6px_rgba(139,116,235,0.2)]"
            aria-label="Landing navigation"
          >
            <a
              href="#welcome"
              title="Home"
              aria-label="Home"
              onClick={(e) => {
                e.preventDefault();
                setScreen('welcome');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <Home className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
            <a
              href="#daily-planning"
              title="Daily Planning"
              aria-label="Daily Planning"
              onClick={() => setScreen('welcome')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <CalendarIcon className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
            <button
              type="button"
              title="Log In"
              aria-label="Log In"
              onClick={() => setScreen('login')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors cursor-pointer"
            >
              <UserIcon className="w-[18px] h-[18px] stroke-[1.8]" />
            </button>
            <a
              href="#blooms-wellness"
              title="Blooms & Wellness"
              aria-label="Blooms & Wellness"
              onClick={() => setScreen('welcome')}
              className="p-1.5 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
            >
              <Settings className="w-[18px] h-[18px] stroke-[1.8]" />
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher theme={theme} onChange={setTheme} compact />
            <Button
              size="sm"
              className="rounded-full px-5"
              onClick={() => (screen === 'login' ? setScreen('signup') : setScreen('login'))}
            >
              {screen === 'login' ? 'Create Account' : 'Log In'}
            </Button>
          </div>
        </div>
      </header>

      {screen === 'welcome' ? (
        <main className="flex-1">
          {/* Dreamy Lavender Hero Section */}
          <section
            id="welcome"
            className="relative overflow-hidden border-b border-[var(--dm-border)]"
          >
            <DreamyHeroBackdrop />

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 lg:pt-12 lg:pb-12">
              {/* Top 2-Column Hero Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
                {/* Left Copy & Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 flex flex-col justify-center gap-5"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--dm-accent)]">
                    <Sparkles className="w-4 h-4 dm-twinkle" />
                    <span>DayMate · Digital Lavender Diary &amp; Self-Care</span>
                  </div>

                  <h1
                    className="font-display font-bold tracking-tight text-[var(--dm-text)] leading-[1.08]"
                    style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.65rem)', textWrap: 'balance' }}
                  >
                    A gentle lavender journal for your{' '}
                    <span className="relative inline-block font-hand text-[var(--dm-accent)] font-bold text-[1.18em] leading-none pr-1">
                      calmest
                      <svg
                        viewBox="0 0 180 18"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-0 w-full h-3 pointer-events-none"
                      >
                        <path
                          d="M4 11C48 4 128 3 172 9"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          opacity="0.78"
                        />
                        <path
                          d="M174 3L175.5 6.5L179 8L175.5 9.5L174 13L172.5 9.5L169 8L172.5 6.5Z"
                          fill="currentColor"
                          opacity="0.85"
                        />
                      </svg>
                    </span>{' '}
                    daily rhythm.
                  </h1>

                  <p className="text-base text-[var(--dm-text-muted)] leading-relaxed max-w-xl">
                    Plan soothing routines, watch habit flowers bloom, track hydration &amp; moonlit sleep, and collect cozy photo memories inside one pastel self-care diary.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button size="lg" onClick={() => enterDemoMode(false)} className="rounded-full px-6 shadow-md">
                      <Compass className="w-4 h-4" />
                      Explore Live Workspace
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={handleGoogleSignIn}
                      disabled={busy}
                      className="rounded-full px-6 bg-[var(--dm-surface)]/80 dark:bg-[#19122e]/75 backdrop-blur-sm"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Continue with Google
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--dm-text-muted)]">
                    <button
                      type="button"
                      onClick={() => setScreen('signup')}
                      className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer"
                    >
                      Sign up with email
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setScreen('login')}
                      className="hover:text-[var(--dm-text)] hover:underline cursor-pointer"
                    >
                      Already have an account? Log in
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => enterDemoMode(true)}
                      className="hover:text-[var(--dm-text)] hover:underline cursor-pointer"
                    >
                      Preview Onboarding
                    </button>
                  </div>

                  {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                </motion.div>

                {/* Right Column: Dreamy Cloud Stage + Flowers + Sparkles + Butterflies + Jumping Bunny */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 relative min-h-[340px] sm:min-h-[395px] flex flex-col items-center justify-end pt-6 pb-2 select-none"
                >
                  {/* Delicate glowing ribbon trails around the bunny */}
                  <svg
                    viewBox="0 0 460 360"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-85"
                  >
                    <defs>
                      <linearGradient id="dmBunnyRibbon" x1="150" y1="68" x2="40" y2="310" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F5D0FE" stopOpacity="0.95" />
                        <stop offset="48%" stopColor="#C4B5FD" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.1" />
                      </linearGradient>
                      <linearGradient id="dmBunnyRibbonRight" x1="330" y1="220" x2="395" y2="278" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#F5D0FE" stopOpacity="0.7" />
                        <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M168 72C94 96 86 154 176 172C280 194 140 242 28 312"
                      stroke="url(#dmBunnyRibbon)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M326 226C364 234 388 254 374 274"
                      stroke="url(#dmBunnyRibbonRight)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Diamond sparkle at the upper swoosh tip */}
                    <path d="M170 64L172 70L178 72L172 74L170 80L168 74L162 72L168 70Z" fill="#F5D0FE" />
                  </svg>

                  {/* Paired fluttering pastel butterflies */}
                  <PastelButterfly className="absolute left-[14%] sm:left-[18%] top-2 w-11 h-10 opacity-95 pointer-events-none" />
                  <PastelButterfly className="hidden sm:block absolute right-[10%] top-8 w-8 h-7 opacity-85 rotate-12 pointer-events-none" />

                  {/* Plump golden 4-point star + sparkle cluster on left */}
                  <svg
                    viewBox="0 0 36 36"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[10%] sm:left-[13%] top-[24%] w-7 h-7 dm-twinkle"
                  >
                    <path
                      d="M18 3C20.2 12 24 15.8 33 18C24 20.2 20.2 24 18 33C15.8 24 12 20.2 3 18C12 15.8 15.8 12 18 3Z"
                      fill="#FDE68A"
                    />
                  </svg>
                  <SparkleCluster className="absolute left-[8%] sm:left-[11%] bottom-[32%] w-10 h-10 opacity-85 pointer-events-none" />

                  {/* Floating pastel 5-petal flowers beside the bunny's left side */}
                  <svg
                    viewBox="0 0 40 40"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[16%] sm:left-[21%] top-[38%] w-7 h-7 dm-float"
                  >
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="20"
                        cy="10"
                        rx="5.2"
                        ry="7.4"
                        fill="#EAB8F5"
                        stroke="#7A5DA8"
                        strokeOpacity="0.38"
                        strokeWidth="1"
                        transform={`rotate(${deg} 20 20)`}
                      />
                    ))}
                    <circle cx="20" cy="20" r="4.2" fill="#FEF08A" />
                  </svg>
                  <svg
                    viewBox="0 0 40 40"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[14%] sm:left-[18%] bottom-[26%] w-8 h-8 dm-float-slow"
                  >
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="20"
                        cy="10"
                        rx="5.4"
                        ry="7.6"
                        fill="#F8D2EC"
                        stroke="#7B5E7B"
                        strokeOpacity="0.4"
                        strokeWidth="1"
                        transform={`rotate(${deg} 20 20)`}
                      />
                    ))}
                    <circle cx="20" cy="20" r="4.4" fill="#FDE68A" />
                  </svg>

                  {/* Top-right golden star & hand-drawn pastel heart */}
                  <svg
                    viewBox="0 0 28 28"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[16%] sm:right-[20%] top-[10%] w-5 h-5 dm-twinkle"
                  >
                    <path d="M14 2L16.5 11.5L26 14L16.5 16.5L14 26L11.5 16.5L2 14L11.5 11.5Z" fill="#FDE68A" />
                  </svg>
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[12%] sm:right-[15%] top-[40%] w-7 h-7 opacity-85 dm-float"
                  >
                    <path
                      d="M18 28C18 28 5 19.5 5 11.2C5 7.4 8 4.5 11.6 4.5C14.1 4.5 16.4 6 18 8.2C19.6 6 21.9 4.5 24.4 4.5C28 4.5 31 7.4 31 11.2C31 19.5 18 28 18 28Z"
                      className="stroke-[#8b74eb]/80 dark:stroke-[#f5e8ff]/90"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <SparkleCluster className="absolute right-[6%] sm:right-[9%] top-[48%] w-10 h-10 opacity-85 pointer-events-none" />

                  <motion.div
                    animate={{
                      y: [0, -26, 0, -26, 0],
                      x: [-5, 0, 5, 0, -5],
                      rotate: [-3.5, 0, 3.5, 0, -3.5],
                      scaleY: [0.95, 1.05, 0.95, 1.05, 0.95],
                      scaleX: [1.03, 0.97, 1.03, 0.97, 1.03],
                    }}
                    transition={{
                      duration: 1.6,
                      times: [0, 0.25, 0.5, 0.75, 1],
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative z-10 origin-bottom"
                  >
                    <div
                      role="img"
                      aria-label="Pastel white bunny hopping alternately from one leg to the other while waving the opposite paw, blinking her eyes, and smiling happily"
                      className="relative aspect-[702/991] w-48 sm:w-56 md:w-60 drop-shadow-[0_14px_26px_rgba(139,116,235,0.28)]"
                    >
                      {/* Left leg (viewer's left): planted at t=0, tucked up playfully at t=0.5 */}
                      <motion.img
                        src="/src/assets/images/bunny_leg_left.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          y: [0, -8, -19, -5, 0],
                          rotate: [0, 8, 16, 4, 0],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '40.81% 84.76%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Right leg (viewer's right): tucked up playfully at t=0, planted at t=0.5 */}
                      <motion.img
                        src="/src/assets/images/bunny_leg_right.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          y: [-19, -5, 0, -8, -19],
                          rotate: [-16, -4, 0, -8, -16],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '60.54% 84.36%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Left arm (viewer's left): relaxed at t=0 (left leg planted), waves wide UP at t=0.5 (right leg planted) */}
                      <motion.img
                        src="/src/assets/images/bunny_arm_left.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          rotate: [-14, 4, 22, -6, -14],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '20.94% 52.47%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Right arm (viewer's right): waves wide UP at t=0 (left leg planted), relaxed at t=0.5 (right leg planted) */}
                      <motion.img
                        src="/src/assets/images/bunny_arm_right.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        animate={{
                          rotate: [-22, 6, 14, -4, -22],
                        }}
                        transition={{
                          duration: 1.6,
                          times: [0, 0.25, 0.5, 0.75, 1],
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ transformOrigin: '78.21% 52.47%' }}
                        className="absolute inset-0 z-0 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Bunny torso / head / belly curve sitting cleanly in front of all limbs */}
                      <img
                        src="/src/assets/images/bunny_body_torso.png"
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="relative z-10 w-full h-full object-contain pointer-events-none"
                      />
                      {/* Animated SVG face overlay locked to exact 702x991 sprite coordinates */}
                      <svg
                        viewBox="0 0 702 991"
                        fill="none"
                        aria-hidden="true"
                        className="absolute inset-0 z-20 w-full h-full pointer-events-none"
                      >
                        <defs>
                          <clipPath id="bunny-open-smile-clip">
                            <path d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z" />
                          </clipPath>
                        </defs>

                        {/* Left eye (center 241, 377.5) */}
                        <g transform="translate(241 377.5) rotate(6.96)">
                          <motion.g
                            animate={{
                              scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1, 1],
                              opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                            <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.6" />
                          </motion.g>
                          <motion.path
                            d="M -18 5 Q 0 -14 18 5"
                            stroke="#795144"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            fill="none"
                            animate={{
                              opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
                              scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6, 0.6],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />
                        </g>

                        {/* Right eye (center 413, 398.5) */}
                        <g transform="translate(413 398.5) rotate(6.96)">
                          <motion.g
                            animate={{
                              scaleY: [1, 1, 0.08, 0.08, 1, 1, 0.08, 0.08, 1, 1],
                              opacity: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <ellipse cx="0" cy="0" rx="17" ry="17.5" fill="#805347" />
                            <ellipse cx="-5" cy="-6" rx="4.5" ry="4" fill="#fff6f0" opacity="0.6" />
                          </motion.g>
                          <motion.path
                            d="M -18 5 Q 0 -14 18 5"
                            stroke="#795144"
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            fill="none"
                            animate={{
                              opacity: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
                              scaleY: [0.6, 0.6, 1, 1, 0.6, 0.6, 1, 1, 0.6, 0.6],
                            }}
                            transition={{
                              duration: 3.2,
                              times: [0, 0.17, 0.21, 0.34, 0.38, 0.65, 0.69, 0.75, 0.79, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />
                        </g>

                        {/* Nose & animated smile (center 318, 408) */}
                        <g transform="translate(318 408) rotate(6.96)">
                          {/* Cute soft brown nose */}
                          <path
                            d="M -10 -12 Q 0 -15 10 -12 Q 11 -6 0 -2 Q -11 -6 -10 -12 Z"
                            fill="#7b5147"
                          />
                          <line
                            x1="0"
                            y1="-4"
                            x2="0"
                            y2="3"
                            stroke="#795144"
                            strokeWidth="5.5"
                            strokeLinecap="round"
                          />

                          {/* Sweet closed :3 smile on landings */}
                          <motion.path
                            d="M -30 4 Q -15 21 0 3 Q 15 21 30 4"
                            stroke="#795144"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                            animate={{
                              opacity: [1, 0, 1, 0, 1],
                              scaleX: [1, 0.92, 1, 0.92, 1],
                            }}
                            transition={{
                              duration: 1.6,
                              times: [0, 0.25, 0.5, 0.75, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />

                          {/* Cheerful open rosy smile on airborne hop peaks */}
                          <motion.g
                            animate={{
                              opacity: [0, 1, 0, 1, 0],
                              scaleY: [0.18, 1.05, 0.18, 1.05, 0.18],
                              scaleX: [0.85, 1.04, 0.85, 1.04, 0.85],
                            }}
                            transition={{
                              duration: 1.6,
                              times: [0, 0.25, 0.5, 0.75, 1],
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          >
                            <path
                              d="M -23 3 Q 0 0.5 23 3 Q 21.5 25.5 0 25.5 Q -21.5 25.5 -23 3 Z"
                              fill="#c96f80"
                            />
                            <g clipPath="url(#bunny-open-smile-clip)">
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
                    </div>
                  </motion.div>

                  <motion.div
                    aria-hidden="true"
                    animate={{
                      x: [-8, 0, 8, 0, -8],
                      scaleX: [0.9, 0.66, 0.9, 0.66, 0.9],
                      opacity: [0.36, 0.14, 0.36, 0.14, 0.36],
                    }}
                    transition={{
                      duration: 1.6,
                      times: [0, 0.25, 0.5, 0.75, 1],
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative z-10 w-32 h-3.5 rounded-full bg-[#7c5ce0]/45 dark:bg-[#2a1959]/65 blur-[5px] -mt-2"
                  />

                  {/* Soft landing glow halo + flanking flowers resting seamlessly on the continuous cloud land */}
                  <BunnyCloudPedestal className="w-[330px] sm:w-[390px] -mt-24 relative z-0" />
                </motion.div>
              </div>
            </div>
          </section>

          {/* Daily Planning Facilities */}
          <section id="daily-planning" className="pt-4 pb-10 space-y-6">
            <DailySpaceHeadingBanner onOpenWorkspace={() => enterDemoMode(false)} />

            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {DAILY_FACILITIES.map((item) => (
                  <FacilityCard key={item.id} item={item} onOpen={() => enterDemoMode(false)} />
                ))}
              </div>
            </div>
          </section>

          {/* Blooms & Wellness Facilities */}
          <section id="blooms-wellness" className="border-t border-[var(--dm-border)] bg-[var(--dm-surface)]/45">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-7">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <RabbitAvatarBadge size={54} />
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--dm-accent)]">
                      Blooms &amp; Wellness
                    </h2>
                    <p className="text-sm text-[var(--dm-text-muted)] mt-0.5">
                      Habits, rest, private wellness care, photo memories, insights, and focused study blocks.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {BLOOMS_FACILITIES.map((item) => (
                  <FacilityCard key={item.id} item={item} onOpen={() => enterDemoMode(false)} />
                ))}
              </div>
            </div>
          </section>

          {/* Cozy Pastel Stationery Footer */}
          <footer className="border-t border-[var(--dm-border)] bg-[var(--dm-cream)]/90 dark:bg-[var(--dm-surface)]/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--dm-text-muted)]">
              <div className="flex items-center gap-3">
                <DayMateLogo size={28} />
                <span className="font-hand text-lg text-[var(--dm-text-muted)]">
                  Your peaceful lavender self-care journal
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <PWAInstallButton compact />
                <button type="button" onClick={() => enterDemoMode(false)} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Live Demo
                </button>
                <button type="button" onClick={() => setScreen('login')} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Log In
                </button>
                <button type="button" onClick={() => setScreen('signup')} className="hover:text-[var(--dm-text)] cursor-pointer">
                  Create Account
                </button>
              </div>
            </div>
          </footer>
        </main>
      ) : (
        /* Focused Auth Forms (Login / Sign Up / Forgot / Reset) */
        <main className="flex-1 flex flex-col px-4 sm:px-6 py-6 lg:py-8 overflow-x-clip">
          <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setNotice(null);
                if (screen === 'forgot' || screen === 'reset') {
                  setScreen('login');
                } else {
                  setScreen('welcome');
                }
              }}
            >
              <ArrowLeft className="w-4 h-4" />
              {screen === 'forgot' || screen === 'reset' ? 'Back to Log In' : 'Back'}
            </Button>

            <button
              type="button"
              onClick={() => enterDemoMode(false)}
              className="text-xs font-medium text-[var(--dm-accent)] hover:underline cursor-pointer"
            >
              Explore Interactive Demo instead
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center w-full py-24 sm:py-28">
            <div className="relative max-w-lg w-full">
              <PeekingLoginBunny side={peekSide} />
              <PeekingBunnyPaws side={peekSide} />
              <Card className="relative z-10 overflow-visible flex flex-col justify-center p-6 sm:p-8 bg-[var(--dm-cream)] dark:bg-[var(--dm-surface)]">
                  <WashiTape tone="lavender" className="absolute -top-2 left-8 -rotate-2" />
                  <PressedLavenderSprig className="absolute -bottom-3 -right-2 w-20 h-24 opacity-40 pointer-events-none" />

                  {screen === 'login' && (
                    <form onSubmit={handleLogin} className="space-y-4 relative z-10">
                      <div>
                        <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">Welcome back</p>
                        <h2 className="font-display text-2xl font-bold">Open your DayMate diary</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">Sign in to sync your routine and progress.</p>
                      </div>

                      <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                        <ShieldCheck className="w-4 h-4" />
                        Continue with Google
                      </Button>

                      <div className="flex items-center gap-3 text-xs text-[var(--dm-text-soft)]">
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                        <span>or use email</span>
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">Email address</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                            <Input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="pl-9"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium">Password</label>
                            <button
                              type="button"
                              onClick={() => setScreen('forgot')}
                              className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                            <Input
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Enter your password"
                              className="pl-9 pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-2.5 text-[var(--dm-text-soft)] hover:text-[var(--dm-text)] cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      {providerHelp && (
                        <div className="rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
                          <p className="font-medium text-[var(--dm-text)]">Enable Email/Password in Firebase Console:</p>
                          <p>Open Firebase Console → Authentication → Sign-in method → Enable Email/Password.</p>
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Signing in...' : 'Log In'}
                        <ArrowRight className="w-4 h-4" />
                      </Button>

                      <p className="text-xs text-center text-[var(--dm-text-muted)]">
                        New to DayMate?{' '}
                        <button type="button" onClick={() => setScreen('signup')} className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer">
                          Create an account
                        </button>
                      </p>
                    </form>
                  )}

                  {screen === 'signup' && (
                    <form onSubmit={handleSignUp} className="space-y-3.5 relative z-10">
                      <div>
                        <p className="font-hand text-xl font-bold text-[var(--dm-accent)]">Fresh journal page</p>
                        <h2 className="font-display text-2xl font-bold">Create your account</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">Start organizing your daily rhythm in seconds.</p>
                      </div>

                      <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={busy}>
                        <ShieldCheck className="w-4 h-4" />
                        Sign up with Google
                      </Button>

                      <div className="flex items-center gap-3 text-xs text-[var(--dm-text-soft)]">
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                        <span>or register with email</span>
                        <span className="h-px flex-1 bg-[var(--dm-border)]" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Full name</label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                          <Input
                            type="text"
                            required
                            maxLength={100}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Alex Morgan"
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Email address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--dm-text-soft)]" />
                          <Input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">Password</label>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="8+ chars, letter & num"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1">Confirm password</label>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                          />
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-[var(--dm-text-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showPassword}
                          onChange={(e) => setShowPassword(e.target.checked)}
                          className="rounded"
                        />
                        Show passwords
                      </label>

                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      {providerHelp && (
                        <div className="rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-bg-subtle)] p-3 text-xs text-[var(--dm-text-muted)] space-y-1">
                          <p className="font-medium text-[var(--dm-text)]">Enable Email/Password in Firebase Console:</p>
                          <p>Open Firebase Console → Authentication → Sign-in method → Enable Email/Password.</p>
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Creating account...' : 'Create Account'}
                      </Button>

                      <p className="text-xs text-center text-[var(--dm-text-muted)]">
                        Already have an account?{' '}
                        <button type="button" onClick={() => setScreen('login')} className="text-[var(--dm-accent)] font-medium hover:underline cursor-pointer">
                          Log in
                        </button>
                      </p>
                    </form>
                  )}

                  {screen === 'forgot' && (
                    <form onSubmit={handleForgotPassword} className="space-y-4 relative z-10">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Recover password</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                          Enter your registered email and we&apos;ll send a secure reset link.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Email address</label>
                        <Input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Sending link...' : 'Send Reset Email'}
                      </Button>
                      <div className="flex items-center justify-between text-xs">
                        <button type="button" onClick={() => setScreen('login')} className="text-[var(--dm-accent)] hover:underline cursor-pointer">
                          Back to Login
                        </button>
                        <button type="button" onClick={() => setScreen('reset')} className="text-[var(--dm-text-muted)] hover:underline cursor-pointer">
                          Have a reset code?
                        </button>
                      </div>
                    </form>
                  )}

                  {screen === 'reset' && (
                    <form onSubmit={handleConfirmReset} className="space-y-4 relative z-10">
                      <div>
                        <h2 className="font-display text-2xl font-bold">Set a new password</h2>
                        <p className="text-xs text-[var(--dm-text-muted)] mt-1">
                          Enter the verification code from your reset link and choose a new password.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Reset code</label>
                        <Input
                          type="text"
                          required
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="Paste reset code from email link"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">New password</label>
                        <Input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="8+ chars, letter & number"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Confirm new password</label>
                        <Input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                        />
                      </div>
                      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                      {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}
                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? 'Updating...' : 'Reset Password'}
                      </Button>
                      <button type="button" onClick={() => setScreen('login')} className="text-xs text-[var(--dm-accent)] hover:underline cursor-pointer">
                        Back to Login
                      </button>
                    </form>
                  )}
                </Card>
            </div>
          </div>
        </main>
      )}

      {/* Mobile Floating Icon-Only Navigation Pill */}
      <nav
        className="md:hidden fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none"
        aria-label="Mobile landing navigation"
      >
        <div className="pointer-events-auto h-14 px-7 rounded-full bg-white/96 dark:bg-[#19122e]/95 border border-[var(--dm-border)] shadow-[0_10px_30px_-6px_rgba(139,116,235,0.28)] flex items-center gap-7">
          <a
            href="#welcome"
            title="Home"
            aria-label="Home"
            onClick={(e) => {
              e.preventDefault();
              setScreen('welcome');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <Home className="w-5 h-5 stroke-[1.8]" />
          </a>
          <a
            href="#daily-planning"
            title="Daily Planning"
            aria-label="Daily Planning"
            onClick={() => setScreen('welcome')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <CalendarIcon className="w-5 h-5 stroke-[1.8]" />
          </a>
          <button
            type="button"
            title="Log In"
            aria-label="Log In"
            onClick={() => setScreen('login')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors cursor-pointer"
          >
            <UserIcon className="w-5 h-5 stroke-[1.8]" />
          </button>
          <a
            href="#blooms-wellness"
            title="Blooms & Wellness"
            aria-label="Blooms & Wellness"
            onClick={() => setScreen('welcome')}
            className="p-2 rounded-full text-[#1f1a2e] dark:text-[var(--dm-text)] hover:text-[var(--dm-accent)] transition-colors"
          >
            <Settings className="w-5 h-5 stroke-[1.8]" />
          </a>
        </div>
      </nav>
    </div>
  );
};
