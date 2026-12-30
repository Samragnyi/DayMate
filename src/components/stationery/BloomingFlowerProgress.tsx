import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface BloomingFlowerProgressProps {
  percent: number;
  size?: number;
  label?: string;
  className?: string;
}

export const BloomingFlowerProgress: React.FC<BloomingFlowerProgressProps> = ({
  percent,
  size = 112,
  label,
  className,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const petalsVisible = clamped === 0 ? 1 : clamped < 35 ? 2 : clamped < 65 ? 4 : clamped < 90 ? 5 : 6;
  const fullBloom = clamped >= 100;

  const petalAngles = [0, 60, 120, 180, 240, 300];
  const petalColors = ['#BFAEFD', '#F7B8D6', '#CAB9FD', '#F9C7DF', '#B8A5FC', '#F7B8D6'];

  return (
    <div className={cn('inline-flex flex-col items-center justify-center gap-1.5', className)}>
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
          {/* Stem & sage leaves */}
          <path d="M60 108V66" stroke="#6EB594" strokeWidth="4" strokeLinecap="round" />
          <motion.path
            d="M60 94C44 92 34 80 35 68C47 70 57 80 60 94Z"
            fill="#8ED1AE"
            initial={false}
            animate={{ scale: clamped > 0 ? 1 : 0.72, opacity: clamped > 0 ? 1 : 0.55 }}
            style={{ transformOrigin: '60px 94px' }}
            transition={{ duration: 0.35 }}
          />
          <motion.path
            d="M60 88C76 86 86 74 85 62C73 64 63 74 60 88Z"
            fill="#76BF9A"
            initial={false}
            animate={{ scale: clamped >= 25 ? 1 : 0.65, opacity: clamped >= 25 ? 1 : 0.4 }}
            style={{ transformOrigin: '60px 88px' }}
            transition={{ duration: 0.35 }}
          />

          {/* Blooming petals */}
          <g transform="translate(60, 48)">
            {petalAngles.map((angle, idx) => {
              const active = idx < petalsVisible;
              const openScale = fullBloom ? 1.04 : active ? 0.94 : 0.25;
              return (
                <motion.g
                  key={angle}
                  initial={false}
                  animate={{
                    scale: openScale,
                    opacity: active ? 0.95 : 0.14,
                    rotate: angle,
                  }}
                  transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                >
                  <ellipse
                    cx="0"
                    cy="-17"
                    rx="11"
                    ry="17"
                    fill={petalColors[idx]}
                    stroke="#8B74EB"
                    strokeOpacity="0.32"
                    strokeWidth="1.2"
                  />
                </motion.g>
              );
            })}
            {/* Flower heart */}
            <circle cx="0" cy="0" r="10.5" fill="#FBE192" stroke="#D9A84E" strokeWidth="1.4" />
            <circle cx="-3" cy="-2" r="1.4" fill="#A67628" />
            <circle cx="3" cy="-2" r="1.4" fill="#A67628" />
            <path d="M-2.5 2C-1 4 1 4 2.5 2" stroke="#A67628" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </g>

          {/* Bloom sparkles at >= 75% */}
          {clamped >= 75 && (
            <g className="dm-twinkle">
              <path d="M24 26L25.5 31L30 32.5L25.5 34L24 39L22.5 34L18 32.5L22.5 31Z" fill="#C2B0FC" />
              <path d="M96 24L97.5 29L102 30.5L97.5 32L96 37L94.5 32L90 30.5L94.5 29Z" fill="#F6A6CA" />
            </g>
          )}
        </svg>
      </div>
      <div className="text-center">
        <span className="font-display text-sm font-bold tabular-nums text-[var(--dm-text)]">{clamped}%</span>
        {label && <p className="text-[11px] text-[var(--dm-text-muted)]">{label}</p>}
      </div>
    </div>
  );
};
