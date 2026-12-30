import React from 'react';
import { cn } from '../../lib/utils';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div
    className={cn(
      'dm-card rounded-3xl p-5 sm:p-6 text-[var(--dm-text)]',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'blush' | 'sage';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}) => {
  const variants: Record<string, string> = {
    primary:
      'bg-[var(--dm-accent)] hover:bg-[var(--dm-accent-hover)] text-white shadow-sm hover:-translate-y-0.5 active:translate-y-0',
    secondary:
      'bg-[var(--dm-accent-soft)] text-[var(--dm-accent)] hover:opacity-90 border border-[var(--dm-border)]',
    blush:
      'bg-[var(--dm-blush-soft)] text-[var(--dm-blush)] border border-[#f5c7dc] dark:border-[#f59bc4]/30 hover:opacity-90',
    sage:
      'bg-[var(--dm-sage-soft)] text-[var(--dm-sage)] border border-[#c3e6d3] dark:border-[#86cead]/30 hover:opacity-90',
    outline:
      'border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] text-[var(--dm-text)] hover:bg-[var(--dm-bg-subtle)]',
    ghost:
      'bg-transparent text-[var(--dm-text-muted)] hover:text-[var(--dm-text)] hover:bg-[var(--dm-bg-subtle)]',
    danger:
      'bg-[#dc4c64] hover:bg-[#c63b52] text-white',
  };

  const sizes: Record<string, string> = {
    sm: 'h-9 px-3.5 text-xs font-medium rounded-2xl',
    md: 'h-10 px-4.5 text-sm font-medium rounded-2xl',
    lg: 'h-11 px-6 text-sm font-semibold rounded-2xl',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dm-accent)]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    className={cn(
      'w-full h-10 rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] px-3.5 text-sm text-[var(--dm-text)] placeholder:text-[var(--dm-text-soft)] focus:outline-none focus:ring-2 focus:ring-[var(--dm-accent)]/35 focus:border-[var(--dm-accent)] transition-colors',
      className
    )}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...props }) => (
  <textarea
    className={cn(
      'w-full rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] px-3.5 py-2.5 text-sm text-[var(--dm-text)] placeholder:text-[var(--dm-text-soft)] focus:outline-none focus:ring-2 focus:ring-[var(--dm-accent)]/35 focus:border-[var(--dm-accent)] transition-colors',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...props }) => (
  <select
    className={cn(
      'w-full h-10 rounded-2xl border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] px-3.5 text-sm text-[var(--dm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--dm-accent)]/35 focus:border-[var(--dm-accent)] transition-colors',
      className
    )}
    {...props}
  >
    {children}
  </select>
);

export const CircularProgress: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  variant?: 'default' | 'hero';
  centerNode?: React.ReactNode;
}> = ({ percent, size = 128, strokeWidth = 10, label, variant = 'default', centerNode }) => {
  const gradId = `dmRingGrad_${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const isHero = variant === 'hero';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isHero ? '#A7E8C3' : 'var(--dm-accent)'} />
            <stop offset="100%" stopColor={isHero ? '#FBCFE8' : 'var(--dm-blush)'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isHero ? 'rgba(255, 255, 255, 0.24)' : 'var(--dm-border)'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerNode ? (
          centerNode
        ) : (
          <>
            <span
              className={cn(
                'font-display font-bold tabular-nums',
                size <= 96 ? 'text-xl' : 'text-2xl',
                isHero ? 'text-white' : 'text-[var(--dm-text)]'
              )}
            >
              {clamped}%
            </span>
            {label && (
              <span className={cn('text-[11px]', isHero ? 'text-white/85' : 'text-[var(--dm-text-muted)]')}>
                {label}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, children, maxWidthClass = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#21153a]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={cn('dm-card w-full rounded-3xl max-h-[90vh] flex flex-col overflow-hidden', maxWidthClass)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]/50">
          <h3 className="font-display text-lg font-semibold text-[var(--dm-text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-9 w-9 rounded-2xl flex items-center justify-center text-[var(--dm-text-muted)] hover:bg-[var(--dm-surface)] hover:text-[var(--dm-text)] cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
