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

const HeroBlossom: React.FC<{
  petal?: string;
  center?: string;
  stemHeight?: number;
  className?: string;
}> = ({ petal = '#DFC7FF', center = '#FDE68A', stemHeight = 46, className = '' }) => (
  <svg
    viewBox="0 0 60 100"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none', className)}
  >
    <path
      d={`M30 34 Q 32 ${34 + stemHeight * 0.55} 30 ${34 + stemHeight}`}
      stroke="#6EB594"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d={`M30 ${34 + stemHeight * 0.42} C 16 ${34 + stemHeight * 0.28}, 11 ${34 + stemHeight * 0.1}, 17 ${34 + stemHeight * 0.04} C 25 ${34 + stemHeight * 0.1}, 30 ${34 + stemHeight * 0.24}, 30 ${34 + stemHeight * 0.42} Z`}
      fill="#7AC7A1"
    />
    <path
      d={`M31 ${34 + stemHeight * 0.58} C 45 ${34 + stemHeight * 0.46}, 49 ${34 + stemHeight * 0.3}, 43 ${34 + stemHeight * 0.22} C 36 ${34 + stemHeight * 0.28}, 31 ${34 + stemHeight * 0.42}, 31 ${34 + stemHeight * 0.58} Z`}
      fill="#6EB594"
    />
    <g transform="translate(30, 26)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="0"
          cy="-11"
          rx="7.6"
          ry="10.4"
          fill={petal}
          stroke="#7B5E7B"
          strokeOpacity="0.4"
          strokeWidth="1.3"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="5.6" fill={center} stroke="#D9A84E" strokeOpacity="0.45" strokeWidth="1.1" />
    </g>
  </svg>
);

const HeroTinyFlower: React.FC<{
  petal?: string;
  center?: string;
  className?: string;
}> = ({ petal = '#EAB8F5', center = '#FEF08A', className = '' }) => (
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
    {[0, 72, 144, 216, 288].map((deg) => (
      <ellipse
        key={deg}
        cx="20"
        cy="10"
        rx="5.4"
        ry="7.6"
        fill={petal}
        stroke="#7A5DA8"
        strokeOpacity="0.35"
        strokeWidth="1.1"
        transform={`rotate(${deg} 20 20)`}
      />
    ))}
    <circle cx="20" cy="20" r="4.4" fill={center} />
  </svg>
);

const HeroFourStar: React.FC<{ color?: string; className?: string }> = ({ color = '#FDE68A', className = '' }) => (
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
    <path
      d="M18 3C20.2 12 24 15.8 33 18C24 20.2 20.2 24 18 33C15.8 24 12 20.2 3 18C12 15.8 15.8 12 18 3Z"
      fill={color}
    />
  </svg>
);

export const DreamyHeroBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
    {/* Soft ambient glows behind bunny, sky, and raised cloud horizon */}
    <div
      className="absolute -top-20 right-[6%] w-[520px] h-[520px] rounded-full blur-3xl opacity-55 dark:opacity-50"
      style={{
        background:
          'radial-gradient(circle, rgba(192,166,255,0.48) 0%, rgba(244,184,218,0.22) 48%, transparent 74%)',
      }}
    />
    <div
      className="absolute bottom-[16%] left-[10%] w-[640px] h-[280px] rounded-full blur-3xl opacity-50 dark:opacity-45"
      style={{
        background:
          'radial-gradient(ellipse, rgba(183,156,252,0.5) 0%, rgba(235,190,255,0.24) 50%, transparent 74%)',
      }}
    />
    <div
      className="absolute bottom-[18%] right-[4%] w-[580px] h-[300px] rounded-full blur-3xl opacity-55 dark:opacity-58"
      style={{
        background:
          'radial-gradient(ellipse, rgba(224,192,255,0.62) 0%, rgba(167,139,250,0.34) 52%, transparent 76%)',
      }}
    />

    {/* Non-stretched drifting corner clouds */}
    <svg
      viewBox="0 0 220 90"
      fill="none"
      className="absolute top-0 left-0 w-44 sm:w-56 h-auto opacity-85"
    >
      <path
        d="M-10 68C26 68 50 48 60 28C78 40 108 38 122 18C136 4 156 -4 186 -4H-10Z"
        className="fill-[#e6d8fe]/70 dark:fill-[#7658c7]/45"
      />
    </svg>
    <svg
      viewBox="0 0 240 110"
      fill="none"
      className="hidden sm:block absolute top-3 right-0 w-48 lg:w-60 h-auto opacity-90"
    >
      <path
        d="M250 96C198 94 170 76 156 58C130 66 104 52 98 30C126 6 178 2 250 18Z"
        className="fill-[#e6d8fe]/75 dark:fill-[#8364d6]/55"
      />
    </svg>
    <svg
      viewBox="0 0 220 130"
      fill="none"
      className="hidden md:block absolute top-[22%] right-0 w-40 lg:w-52 h-auto opacity-85"
    >
      <path
        d="M230 118C174 120 124 94 110 64C76 70 52 46 60 20C92 -2 142 6 174 30C196 18 218 22 230 36Z"
        className="fill-[#f3d9f8]/70 dark:fill-[#7551c2]/48"
      />
    </svg>

    {/* Full-width continuous rolling cloud sea — lifted so the bunny stands squarely on top of the glowing clouds */}
    <svg
      viewBox="0 0 1440 460"
      preserveAspectRatio="none"
      fill="none"
      className="absolute inset-x-0 bottom-0 w-full h-[380px] sm:h-[420px] lg:h-[475px]"
    >
      <defs>
        {/* Light pastel cloud gradients */}
        <linearGradient id="dmSeaBackLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E4D4FE" stopOpacity="0.85" />
          <stop offset="52%" stopColor="#EFE5FF" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#F8F3FF" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="dmSeaMidLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
          <stop offset="45%" stopColor="#F3EBFF" stopOpacity="0.97" />
          <stop offset="100%" stopColor="#E7D8FE" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="dmSeaFrontLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.99" />
          <stop offset="55%" stopColor="#F4ECFF" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#EBDDFE" stopOpacity="1" />
        </linearGradient>

        {/* Lavender Night glowing cloud gradients (matches bunny cushion) */}
        <linearGradient id="dmSeaBackDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8460D4" stopOpacity="0.62" />
          <stop offset="46%" stopColor="#583B9E" stopOpacity="0.76" />
          <stop offset="100%" stopColor="#261948" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="dmSeaMidDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DEC7FF" stopOpacity="0.64" />
          <stop offset="30%" stopColor="#A181EC" stopOpacity="0.66" />
          <stop offset="70%" stopColor="#5E3FA8" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#2A1C50" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="dmSeaFrontDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2E6FF" stopOpacity="0.7" />
          <stop offset="26%" stopColor="#BC9FFF" stopOpacity="0.64" />
          <stop offset="65%" stopColor="#6E4EC2" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#231643" stopOpacity="0.99" />
        </linearGradient>
      </defs>

      {/* Back rolling lavender cloud layer (gentle dip on left behind links, fuller ridge behind bunny) */}
      <path
        d="M0 156C54 128 128 130 182 158C236 122 326 124 388 162C448 118 548 120 612 158C676 92 778 86 848 120C918 46 1044 30 1138 66C1214 34 1302 48 1356 88C1394 74 1422 76 1440 92V460H0Z"
        fill="url(#dmSeaBackLight)"
        className="block dark:hidden"
      />
      <path
        d="M0 156C54 128 128 130 182 158C236 122 326 124 388 162C448 118 548 120 612 158C676 92 778 86 848 120C918 46 1044 30 1138 66C1214 34 1302 48 1356 88C1394 74 1422 76 1440 92V460H0Z"
        fill="url(#dmSeaBackDark)"
        className="hidden dark:block"
      />

      {/* Mid pillowy glowing cloud wave — rises right under the bunny's feet */}
      <path
        d="M0 198C64 162 156 164 218 198C278 156 382 154 448 196C516 150 622 150 690 188C764 124 880 104 972 132C1052 82 1172 84 1238 130C1302 96 1388 102 1440 142V460H0Z"
        fill="url(#dmSeaMidLight)"
        className="block dark:hidden"
      />
      <path
        d="M0 198C64 162 156 164 218 198C278 156 382 154 448 196C516 150 622 150 690 188C764 124 880 104 972 132C1052 82 1172 84 1238 130C1302 96 1388 102 1440 142V460H0Z"
        fill="url(#dmSeaMidDark)"
        className="hidden dark:block"
      />

      {/* Front luminous cloud cushion billowing seamlessly from left edge through the bunny mound to right edge */}
      <path
        d="M0 236C72 192 178 194 248 232C318 186 432 186 504 228C578 182 694 180 768 218C848 148 982 138 1072 178C1152 140 1262 144 1332 184C1378 164 1416 166 1440 184V460H0Z"
        fill="url(#dmSeaFrontLight)"
        className="block dark:hidden"
      />
      <path
        d="M0 236C72 192 178 194 248 232C318 186 432 186 504 228C578 182 694 180 768 218C848 148 982 138 1072 178C1152 140 1262 144 1332 184C1378 164 1416 166 1440 184V460H0Z"
        fill="url(#dmSeaFrontDark)"
        className="hidden dark:block"
      />
    </svg>

    {/* Non-stretched garden of flowers sprouting clearly ABOVE the bottom cards across the raised cloud land */}
    <HeroBlossom
      petal="#DFC7FF"
      stemHeight={52}
      className="hidden sm:block absolute left-[1.5%] bottom-[245px] lg:bottom-[262px] w-11 h-auto dm-float-slow"
    />
    <HeroBlossom
      petal="#F8C8E6"
      stemHeight={40}
      className="hidden md:block absolute left-[7%] bottom-[236px] lg:bottom-[252px] w-9 h-auto"
    />
    <HeroBlossom
      petal="#D8B4FE"
      stemHeight={54}
      className="hidden lg:block absolute left-[38%] bottom-[248px] w-12 h-auto dm-float-slow"
    />
    <HeroBlossom
      petal="#F5C4E8"
      stemHeight={42}
      className="hidden lg:block absolute left-[43.5%] bottom-[238px] w-9 h-auto"
    />
    <HeroBlossom
      petal="#C4B5FD"
      stemHeight={50}
      className="hidden md:block absolute left-[50.5%] bottom-[242px] lg:bottom-[264px] w-11 h-auto"
    />
    <HeroBlossom
      petal="#F9C6E0"
      stemHeight={54}
      className="hidden lg:block absolute right-[6.5%] bottom-[268px] w-11 h-auto dm-float-slow"
    />
    <HeroBlossom
      petal="#A78BFA"
      stemHeight={40}
      className="hidden sm:block absolute right-[1.5%] bottom-[248px] lg:bottom-[264px] w-9 h-auto"
    />

    {/* Floating sky blossoms positioned strictly in clear zones (never over headline text) */}
    <HeroTinyFlower
      petal="#F3C6EB"
      className="hidden sm:block absolute left-[45%] top-[30%] w-6 h-6 opacity-85 dm-float"
    />
    <HeroTinyFlower
      petal="#DDD6FE"
      className="hidden md:block absolute left-[50%] top-[20%] w-5 h-5 opacity-80 dm-float-slow"
    />
    <HeroTinyFlower
      petal="#F5C4E8"
      className="hidden md:block absolute right-[4.5%] top-[26%] w-6 h-6 opacity-85 dm-float"
    />
    <HeroTinyFlower
      petal="#C4B5FD"
      className="absolute left-[21%] bottom-[266px] lg:bottom-[288px] w-6 h-6 opacity-90 dm-float"
    />
    <HeroTinyFlower
      petal="#F8D2EC"
      className="hidden sm:block absolute left-[32%] bottom-[256px] lg:bottom-[274px] w-5 h-5 opacity-85 dm-float-slow"
    />
    <HeroTinyFlower
      petal="#EAB8F5"
      className="hidden sm:block absolute right-[13%] bottom-[254px] lg:bottom-[276px] w-6 h-6 opacity-90 dm-float-slow"
    />

    {/* Fluttering butterfly gliding over the left-center cloud meadow */}
    <PastelButterfly className="hidden md:block absolute left-[34%] bottom-[296px] lg:bottom-[322px] w-9 h-8 opacity-95" />

    {/* Twinkling stars & sparkle clusters in safe sky & cloud gaps */}
    <HeroFourStar className="hidden sm:block absolute left-[46%] top-[10%] w-6 h-6 dm-twinkle" />
    <HeroFourStar className="hidden md:block absolute left-[52%] top-[36%] w-4 h-4 dm-twinkle" color="#E9D5FF" />
    <HeroFourStar className="hidden md:block absolute right-[4%] top-[13%] w-5 h-5 dm-twinkle" />
    <HeroFourStar className="hidden sm:block absolute left-[16%] bottom-[274px] lg:bottom-[296px] w-5 h-5 dm-twinkle" />
    <HeroFourStar className="hidden lg:block absolute left-[41%] bottom-[312px] w-4 h-4 dm-twinkle" />
    <SparkleCluster className="hidden sm:block absolute left-[3.5%] bottom-[284px] lg:bottom-[312px] w-9 h-9 opacity-90" />
    <SparkleCluster className="hidden lg:block absolute left-[47%] bottom-[284px] w-9 h-9 opacity-85" />
    <SparkleCluster className="hidden md:block absolute right-[2%] bottom-[310px] w-10 h-10 opacity-90" />
  </div>
);

export const BunnyCloudPedestal: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 420 140"
    fill="none"
    aria-hidden="true"
    className={cn('pointer-events-none select-none overflow-visible', className)}
  >
    <defs>
      <radialGradient id="dmPedestalGlowLight" cx="50%" cy="56%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="52%" stopColor="#F3E8FF" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dmPedestalGlowDark" cx="50%" cy="56%" r="50%">
        <stop offset="0%" stopColor="#F5E6FF" stopOpacity="0.65" />
        <stop offset="48%" stopColor="#C4A5FF" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#7C59C8" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Soft feathered glow halo where bunny bounces — NO flat bottom edge */}
    <ellipse cx="210" cy="84" rx="172" ry="48" fill="url(#dmPedestalGlowLight)" className="block dark:hidden" />
    <ellipse cx="210" cy="84" rx="172" ry="48" fill="url(#dmPedestalGlowDark)" className="hidden dark:block" />

    {/* Flanking cute pastel flowers sprouting seamlessly from the cloud sea */}
    {[
      { x: 64, y: 40, scale: 0.96, petal: '#F5C4E8', center: '#FDE68A', stemH: 58 },
      { x: 350, y: 50, scale: 0.9, petal: '#DFC7FF', center: '#FDE68A', stemH: 52 },
    ].map((f, idx) => (
      <g key={idx} transform={`translate(${f.x}, ${f.y}) scale(${f.scale})`}>
        <path
          d={`M0 8Q2 ${f.stemH * 0.55} 0 ${f.stemH}`}
          stroke="#6EB594"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path d="M0 30C-11 24 -14 15 -10 10C-4 14 0 21 0 30Z" fill="#7AC7A1" />
        <path d="M1 36C11 31 14 23 10 17C4 21 1 28 1 36Z" fill="#6EB594" />
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-9"
            rx="6.6"
            ry="9"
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



