import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types/daymate';
import { cn } from '../lib/utils';

interface ThemeSwitcherProps {
  theme: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  compact?: boolean;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ theme, onChange, compact = false }) => {
  const options: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
    { value: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
    { value: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
  ];

  if (compact) {
    const nextMap: Record<ThemeMode, ThemeMode> = {
      light: 'dark',
      dark: 'system',
      system: 'light',
    };
    const current = options.find((o) => o.value === theme) || options[0];
    return (
      <button
        type="button"
        onClick={() => onChange(nextMap[theme])}
        title={`Theme: ${current.label} (click to switch)`}
        aria-label={`Switch theme (currently ${current.label})`}
        className="h-9 px-3 rounded-xl border border-[var(--dm-border-strong)] bg-[var(--dm-surface)] text-[var(--dm-text)] hover:bg-[var(--dm-bg-subtle)] inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        {current.icon}
        <span className="hidden sm:inline">{current.label}</span>
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--dm-border)] bg-[var(--dm-bg-subtle)]"
      role="group"
      aria-label="Theme mode selector"
    >
      {options.map((opt) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all',
              active
                ? 'bg-[var(--dm-surface)] text-[var(--dm-text)] shadow-xs'
                : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text)]'
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
