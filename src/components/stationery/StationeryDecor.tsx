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

export const DreamyHeroBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
    {/* Soft atmospheric aura behind hero sky & bunny */}
    <div
      className="absolute -top-16 right-[6%] w-[460px] h-[460px] rounded-full blur-3xl opacity-55 dark:opacity-45"
      style={{
        background:
          'radial-gradient(circle, rgba(192,166,255,0.45) 0%, rgba(244,184,218,0.22) 48%, transparent 74%)',
      }}
    />
    <div
      className="absolute bottom-0 left-[4%] w-[420px] h-[240px] rounded-full blur-3xl opacity-45 dark:opacity-35"
      style={{
        background: 'radial-gradient(circle, rgba(183,156,252,0.42) 0%, transparent 72%)',
      }}
    />

    {/* Top subtle clouds & twinkling stars */}
    <svg
      viewBox="0 0 1440 760"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="absolute inset-0 w-full h-full"
    >
      <defs>
        <linearGradient id="dmCloudBackLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6DAFE" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#F5EEFF" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="dmCloudFrontLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#EDE2FF" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="dmCloudBackDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5D42A6" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#2B1D52" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="dmCloudFrontDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B89BFF" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#6D4EC0" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#261948" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="dmBunnyMoundDark" x1="1060" y1="450" x2="1060" y2="690" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8D8FF" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#9D7EEB" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#3B2770" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="dmBunnyMoundLight" x1="1060" y1="450" x2="1060" y2="690" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#EFE4FF" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#E2D1FE" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Corner & mid-right drifting cloud puffs */}
      <path
        d="M-30 90C12 90 38 66 48 44C68 58 98 54 114 34C130 16 146 8 175 10L-30 10Z"
        className="fill-[#e6d8fe]/60 dark:fill-[#7658c7]/35"
      />
      <path
        d="M1470 168C1420 166 1396 144 1384 126C1356 134 1330 118 1324 94C1356 64 1404 58 1470 72Z"
        className="fill-[#e6d8fe]/65 dark:fill-[#8364d6]/45"
      />
      <path
        d="M1470 390C1410 392 1356 364 1342 330C1306 336 1280 308 1288 278C1322 252 1372 260 1406 286C1432 272 1456 276 1470 292Z"
        className="fill-[#f3d9f8]/60 dark:fill-[#6f4eb8]/42"
      />

      {/* Twinkling 4-point pastel stars & tiny fairy sparkles */}
      <g className="dm-twinkle">
        <path d="M645 96L648.5 106L658 109.5L648.5 113L645 123L641.5 113L632 109.5L641.5 106Z" fill="#FDE68A" />
        <path d="M775 210L780.5 224L794 229.5L780.5 235L775 249L769.5 235L756 229.5L769.5 224Z" fill="#FDE68A" />
        <path d="M1275 88L1278.5 97L1287 100.5L1278.5 104L1275 113L1271.5 104L1263 100.5L1271.5 97Z" fill="#FDE68A" />
        <path d="M1355 304L1361 318L1375 324L1361 330L1355 344L1349 330L1335 324L1349 318Z" fill="#FDE68A" />
        <path d="M740 442L743 450L751 453L743 456L740 464L737 456L729 453L737 450Z" fill="#FDE68A" />
        <path d="M895 452L898 460L906 463L898 466L895 474L892 466L884 463L892 460Z" fill="#E9D5FF" />
      </g>

      {/* Small floating 5-petal blossoms in the sky */}
      {[
        { x: 632, y: 274, scale: 0.56, petal: '#F3C6EB', center: '#FEF08A' },
        { x: 668, y: 248, scale: 0.44, petal: '#DDD6FE', center: '#FEF08A' },
        { x: 1332, y: 212, scale: 0.52, petal: '#E9B8F7', center: '#FEF08A' },
      ].map((f, idx) => (
        <g key={`sky-fl-${idx}`} transform={`translate(${f.x}, ${f.y}) scale(${f.scale})`} opacity="0.9">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-9"
              rx="6.4"
              ry="8.6"
              fill={f.petal}
              stroke="#8B74EB"
              strokeOpacity="0.35"
              strokeWidth="1.2"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="4.6" fill={f.center} />
        </g>
      ))}

      {/* Rolling back clouds across bottom of hero */}
      <path
        d="M-40 610C30 565 115 572 175 618C235 555 340 562 405 620C475 568 575 578 640 622C710 538 835 524 915 565C975 485 1110 470 1195 520C1255 445 1375 448 1480 518V760H-40Z"
        fill="url(#dmCloudBackLight)"
        className="block dark:hidden"
      />
      <path
        d="M-40 610C30 565 115 572 175 618C235 555 340 562 405 620C475 568 575 578 640 622C710 538 835 524 915 565C975 485 1110 470 1195 520C1255 445 1375 448 1480 518V760H-40Z"
        fill="url(#dmCloudBackDark)"
        className="hidden dark:block"
      />

      {/* Fluffy glowing mound right under the jumping bunny */}
      <path
        d="M785 605C808 552 868 538 912 560C952 504 1038 492 1102 526C1162 496 1236 520 1258 578C1302 574 1344 598 1352 634H780Z"
        fill="url(#dmBunnyMoundLight)"
        className="block dark:hidden"
      />
      <path
        d="M785 605C808 552 868 538 912 560C952 504 1038 492 1102 526C1162 496 1236 520 1258 578C1302 574 1344 598 1352 634H780Z"
        fill="url(#dmBunnyMoundDark)"
        className="hidden dark:block"
      />

      {/* Front misty clouds */}
      <path
        d="M-40 665C45 620 140 632 205 676C275 636 372 642 432 686C520 636 632 645 698 690C775 625 892 618 965 654C1045 616 1150 618 1222 652C1292 608 1396 610 1480 658V760H-40Z"
        fill="url(#dmCloudFrontLight)"
        className="block dark:hidden"
      />
      <path
        d="M-40 665C45 620 140 632 205 676C275 636 372 642 432 686C520 636 632 645 698 690C775 625 892 618 965 654C1045 616 1150 618 1222 652C1292 608 1396 610 1480 658V760H-40Z"
        fill="url(#dmCloudFrontDark)"
        className="hidden dark:block"
      />

      {/* Stemmed pastel flowers rising along the bottom clouds */}
      {[
        { x: 525, y: 552, scale: 1.0, petal: '#D8B4FE', center: '#FDE68A' },
        { x: 562, y: 584, scale: 0.78, petal: '#F9A8D4', center: '#FEF08A' },
        { x: 702, y: 520, scale: 1.08, petal: '#D8B4FE', center: '#FDE68A' },
        { x: 752, y: 564, scale: 0.74, petal: '#A78BFA', center: '#FEF08A' },
        { x: 1385, y: 534, scale: 1.02, petal: '#C084FC', center: '#FDE68A' },
      ].map((f, idx) => (
        <g key={idx} transform={`translate(${f.x}, ${f.y}) scale(${f.scale})`}>
          <path d="M0 10C0 28 2 48 0 68" stroke="#6EB594" strokeOpacity="0.72" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M0 36C-11 30 -16 20 -13 13C-5 17 0 25 0 36Z" fill="#7AC7A1" fillOpacity="0.72" />
          <path d="M1 44C11 38 16 29 13 22C6 26 1 34 1 44Z" fill="#6EB594" fillOpacity="0.68" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-9"
              rx="6.2"
              ry="8.5"
              fill={f.petal}
              fillOpacity="0.94"
              stroke="#7A5DA8"
              strokeOpacity="0.35"
              strokeWidth="1.1"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="4.8" fill={f.center} />
        </g>
      ))}
    </svg>
  </div>
);

export const BunnyCloudPedestal: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 420 140"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none', className)}
  >
    <defs>
      <radialGradient id="dmPedestalGlowLight" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
        <stop offset="55%" stopColor="#F3E8FF" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dmPedestalGlowDark" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stopColor="#F9E8FF" stopOpacity="0.75" />
        <stop offset="52%" stopColor="#B89BFF" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#5D42A6" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Soft glowing puff directly beneath bunny's feet */}
    <ellipse cx="210" cy="86" rx="160" ry="44" fill="url(#dmPedestalGlowLight)" className="block dark:hidden" />
    <ellipse cx="210" cy="86" rx="160" ry="44" fill="url(#dmPedestalGlowDark)" className="hidden dark:block" />

    {/* Fluffy cloud billows */}
    <path
      d="M52 118C56 84 88 72 118 82C136 52 182 46 212 62C242 46 286 52 304 82C334 72 366 84 370 118Z"
      className="fill-white/90 dark:fill-[#d7beff]/45"
    />
    <path
      d="M24 128C32 96 68 88 94 98C120 74 166 76 190 92C216 74 264 76 288 98C318 86 364 94 396 128Z"
      className="fill-[#f3e8ff]/90 dark:fill-[#9b7be8]/55"
    />

    {/* Flanking cute pastel flowers sprouting from the bunny's cloud cushion */}
    {[
      { x: 66, y: 48, scale: 0.95, petal: '#F5C4E8', center: '#FDE68A', stemH: 52 },
      { x: 344, y: 58, scale: 0.88, petal: '#DFC7FF', center: '#FDE68A', stemH: 46 },
    ].map((f, idx) => (
      <g key={idx} transform={`translate(${f.x}, ${f.y}) scale(${f.scale})`}>
        <path
          d={`M0 8Q2 ${f.stemH * 0.55} 0 ${f.stemH}`}
          stroke="#6EB594"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M0 30C-11 24 -14 15 -10 10C-4 14 0 21 0 30Z" fill="#7AC7A1" />
        <path d="M1 36C11 31 14 23 10 17C4 21 1 28 1 36Z" fill="#6EB594" />
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-9"
            rx="6.5"
            ry="8.8"
            fill={f.petal}
            stroke="#7B5E7B"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="4.8" fill={f.center} stroke="#D9A84E" strokeOpacity="0.45" strokeWidth="1" />
      </g>
    ))}
  </svg>
);


