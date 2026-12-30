import React from 'react';
import { cn } from '../../lib/utils';

export const WashiTape: React.FC<{
  tone?: 'lavender' | 'blush' | 'sage' | 'cream';
  className?: string;
}> = ({ tone = 'lavender', className }) => {
  const tones: Record<string, string> = {
    lavender: 'bg-[#d8c8fb]/75 dark:bg-[#7d68d6]/45 border-[#c3aee9]/50 dark:border-[#a792ff]/30',
    blush: 'bg-[#fbcde0]/80 dark:bg-[#c86796]/45 border-[#f4acc9]/50 dark:border-[#f59bc4]/30',
    sage: 'bg-[#cbead7]/80 dark:bg-[#4e9975]/45 border-[#aad9bc]/50 dark:border-[#86cead]/30',
    cream: 'bg-[#fae8bc]/80 dark:bg-[#b59348]/45 border-[#edd398]/50 dark:border-[#f7d488]/30',
  };

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none select-none h-4 w-20 rounded-[2px] border-x border-dashed dm-washi-strip shadow-xs',
        tones[tone],
        className
      )}
    />
  );
};

export const PressedLavenderSprig: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 140"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none', className)}
  >
    <path d="M58 130C58 96 60 64 62 22" stroke="#6EB594" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M58 98C45 92 38 80 39 68C48 73 55 83 58 98Z" fill="#9BD3B5" opacity="0.75" />
    <path d="M60 104C74 96 82 85 83 72C72 78 65 89 60 104Z" fill="#82C4A2" opacity="0.75" />
    {[
      { cx: 55, cy: 26, r: 5.5, fill: '#9E8AF5' },
      { cx: 66, cy: 32, r: 5, fill: '#B7A6FA' },
      { cx: 54, cy: 39, r: 5.8, fill: '#8B74EB' },
      { cx: 67, cy: 46, r: 5.4, fill: '#A894F7' },
      { cx: 53, cy: 54, r: 6, fill: '#9E8AF5' },
      { cx: 66, cy: 61, r: 5.2, fill: '#C2B3FC' },
      { cx: 60, cy: 17, r: 4.5, fill: '#C2B3FC' },
    ].map((p, idx) => (
      <ellipse key={idx} cx={p.cx} cy={p.cy} rx={p.r} ry={p.r * 0.72} fill={p.fill} opacity="0.88" />
    ))}
    <circle cx="88" cy="36" r="2.2" fill="#F08DB8" opacity="0.7" />
    <circle cx="34" cy="48" r="1.8" fill="#B7A6FA" opacity="0.75" />
  </svg>
);

export const PastelButterfly: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 56"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none dm-flutter', className)}
  >
    <path
      d="M31 26C25 14 11 8 8 18C6 25 15 31 27 29"
      fill="#CAB8FD"
      fillOpacity="0.85"
      stroke="#8B74EB"
      strokeWidth="1.4"
    />
    <path
      d="M33 26C39 14 53 8 56 18C58 25 49 31 37 29"
      fill="#F9C6DC"
      fillOpacity="0.85"
      stroke="#D972A2"
      strokeWidth="1.4"
    />
    <path
      d="M29 30C20 31 13 38 17 44C21 49 29 43 31 34"
      fill="#DDD1FE"
      fillOpacity="0.85"
      stroke="#8B74EB"
      strokeWidth="1.3"
    />
    <path
      d="M35 30C44 31 51 38 47 44C43 49 35 43 33 34"
      fill="#FCE0EC"
      fillOpacity="0.85"
      stroke="#D972A2"
      strokeWidth="1.3"
    />
    <rect x="30" y="21" width="4" height="17" rx="2" fill="#6F5BA8" />
    <path d="M31 21C29 15 26 13 24 13M33 21C35 15 38 13 40 13" stroke="#6F5BA8" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const SatinBow: React.FC<{ className?: string; tone?: 'blush' | 'lavender' }> = ({
  className = '',
  tone = 'blush',
}) => {
  const fill = tone === 'blush' ? '#F6B8D4' : '#C8B8FA';
  const stroke = tone === 'blush' ? '#DB76A6' : '#856EE8';
  return (
    <svg viewBox="0 0 64 40" fill="none" aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
      <path d="M29 20C21 9 7 8 7 18C7 27 20 26 29 21Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
      <path d="M35 20C43 9 57 8 57 18C57 27 44 26 35 21Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
      <path d="M29 22L21 36L28 33L31 23" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M35 22L43 36L36 33L33 23" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="32" cy="20" r="4.5" fill={fill} stroke={stroke} strokeWidth="1.6" />
    </svg>
  );
};

export const SparkleCluster: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
    <path
      d="M28 10L31 21L42 24L31 27L28 38L25 27L14 24L25 21L28 10Z"
      fill="#CBB9FE"
      className="dm-twinkle"
    />
    <path
      d="M49 34L51 40L57 42L51 44L49 50L47 44L41 42L47 40L49 34Z"
      fill="#F7B7D4"
      className="dm-twinkle"
    />
    <circle cx="16" cy="44" r="2.5" fill="#9EDAC0" />
  </svg>
);

export const DreamyCloudMoon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 220 120" fill="none" aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
    <defs>
      <linearGradient id="dmMoonGrad" x1="130" y1="14" x2="184" y2="70" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF2B2" />
        <stop offset="100%" stopColor="#F4C76E" />
      </linearGradient>
    </defs>
    {/* Soft twinkling stars */}
    <path d="M36 24L38 30L44 32L38 34L36 40L34 34L28 32L34 30Z" fill="#FCE7A2" className="dm-twinkle" />
    <path d="M98 18L99.5 22L104 23.5L99.5 25L98 29L96.5 25L92 23.5L96.5 22Z" fill="#E3D7FE" className="dm-twinkle" />
    <circle cx="64" cy="42" r="2" fill="#F9C6DC" />
    <circle cx="196" cy="30" r="2.2" fill="#FCE7A2" />

    {/* Crescent moon */}
    <path
      d="M164 18C150 21 141 34 144 48C147 61 160 69 173 66C163 72 149 70 141 61C133 52 133 38 141 28C148 20 156 17 164 18Z"
      fill="url(#dmMoonGrad)"
    />

    {/* Fluffy pastel clouds */}
    <g className="dm-float-slow">
      <path
        d="M36 92H116C125 92 132 85 132 76C132 68 126 62 118 61C115 49 104 42 92 44C84 37 70 39 64 49C55 49 48 56 47 64C39 65 32 71 32 80C32 87 34 92 36 92Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />
      <path
        d="M116 102H186C193 102 199 97 199 90C199 84 194 79 188 78C185 69 176 64 167 66C160 61 149 63 145 71C137 71 131 77 130 83C122 84 116 89 116 96C116 99 116 102 116 102Z"
        fill="#E9DDFF"
        fillOpacity="0.26"
      />
    </g>
  </svg>
);

export const StickyNote: React.FC<{
  title?: string;
  children: React.ReactNode;
  tone?: 'cream' | 'blush' | 'lavender' | 'sage';
  className?: string;
}> = ({ title, children, tone = 'cream', className }) => {
  const toneClass: Record<string, string> = {
    cream: 'dm-cream-tint',
    blush: 'dm-blush-tint',
    lavender: 'dm-lavender-tint',
    sage: 'dm-sage-tint',
  };
  return (
    <div className={cn('relative rounded-2xl p-4 shadow-sm', toneClass[tone], className)}>
      <WashiTape
        tone={tone === 'cream' ? 'blush' : tone}
        className="absolute -top-2 left-1/2 -translate-x-1/2 rotate-[-1.5deg]"
      />
      {title && <p className="font-hand text-xl font-bold text-[var(--dm-text)] mb-1">{title}</p>}
      <div className="text-xs sm:text-sm text-[var(--dm-text-muted)] leading-relaxed">{children}</div>
    </div>
  );
};
