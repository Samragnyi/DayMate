import React from 'react';

interface DayMateLogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export const DayMateLogo: React.FC<DayMateLogoProps> = ({
  size = 34,
  showText = true,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="daymateEmblem" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8A3FC" />
            <stop offset="55%" stopColor="#8B74EB" />
            <stop offset="100%" stopColor="#755CE0" />
          </linearGradient>
          <linearGradient id="daymateLeaf" x1="36" y1="10" x2="52" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B7EBD0" />
            <stop offset="100%" stopColor="#6EB594" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="20" fill="url(#daymateEmblem)" />
        <rect x="5" y="5" width="54" height="54" rx="17" stroke="white" strokeOpacity="0.28" strokeWidth="1.2" />
        <circle cx="32" cy="34" r="16.5" stroke="white" strokeOpacity="0.95" strokeWidth="3" />
        <path
          d="M32 23V34L39 38"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39 12C44 12 49 16 50 21C45 22 40 18 39 12Z"
          fill="url(#daymateLeaf)"
        />
        <circle cx="48" cy="14" r="4" fill="#F8BBD6" />
        <circle cx="32" cy="34" r="2.2" fill="white" />
      </svg>
      {showText && (
        <span className="font-display text-lg font-bold tracking-tight text-[var(--dm-text)] whitespace-nowrap">
          DayMate
        </span>
      )}
    </div>
  );
};

export const BotanicalCornerAccent: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 140"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none opacity-65 dark:opacity-25 ${className}`}
  >
    <path
      d="M165 12C130 22 108 54 104 92C136 86 162 56 165 12Z"
      fill="currentColor"
      className="text-purple-200 dark:text-violet-700"
    />
    <path
      d="M126 52C95 54 72 78 66 112C98 110 122 86 126 52Z"
      fill="currentColor"
      className="text-emerald-100 dark:text-emerald-800/70"
    />
    <circle cx="144" cy="96" r="14" className="fill-pink-100 dark:fill-fuchsia-900/50" />
  </svg>
);
