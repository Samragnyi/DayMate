import { formatTime12, minutesToTime, timeToMinutes } from './utils';
import type { ReminderRepeat, RepeatFrequency, SmartReminder } from '../types/daymate';

export interface ZonedClock {
  dateKey: string;
  hhmm: string;
  dayOfWeek: number;
  minutes: number;
  timeZone: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function resolveUserTimeZone(preferred?: string): string {
  const browserTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC';
  const candidate = (preferred || '').trim() || browserTz;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return browserTz;
  }
}

/**
 * Computes dateKey (YYYY-MM-DD), wall-clock HH:MM, dayOfWeek (0-6), and minutes since midnight
 * in the target IANA timezone, automatically tracking Daylight Saving Time shifts.
 */
export function getZonedClock(date: Date, timeZone?: string): ZonedClock {
  const tz = resolveUserTimeZone(timeZone);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hour12: false,
    }).formatToParts(date);

    const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const year = getPart('year');
    const month = getPart('month');
    const day = getPart('day');
    const rawHour = getPart('hour');
    const hour = rawHour === '24' ? '00' : rawHour;
    const minute = getPart('minute');
    const hhmm = `${hour}:${minute}`;
    return {
      dateKey: `${year}-${month}-${day}`,
      hhmm,
      dayOfWeek: WEEKDAY_MAP[getPart('weekday')] ?? date.getDay(),
      minutes: timeToMinutes(hhmm),
      timeZone: tz,
    };
  } catch {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hhmm = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    return {
      dateKey: `${yyyy}-${mm}-${dd}`,
      hhmm,
      dayOfWeek: date.getDay(),
      minutes: timeToMinutes(hhmm),
      timeZone: tz,
    };
  }
}

export function isWithinQuietHours(nowMinutes: number, qStart?: string, qEnd?: string): boolean {
  if (!qStart || !qEnd || nowMinutes < 0) return false;
  const start = timeToMinutes(qStart);
  const end = timeToMinutes(qEnd);
  if (start < 0 || end < 0) return false;
  return start <= end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
}

export function doesReminderMatchDay(
  rem: Pick<SmartReminder, 'repeat' | 'date' | 'weekdays'>,
  clock: { dateKey: string; dayOfWeek: number }
): boolean {
  if (rem.repeat === 'daily') return true;
  if (rem.repeat === 'weekdays') return clock.dayOfWeek >= 1 && clock.dayOfWeek <= 5;
  if (rem.repeat === 'weekends') return clock.dayOfWeek === 0 || clock.dayOfWeek === 6;
  if (rem.repeat === 'custom') {
    return Array.isArray(rem.weekdays) && rem.weekdays.includes(clock.dayOfWeek);
  }
  if (rem.repeat === 'weekly') {
    if (!rem.date) return true;
    const targetDay = new Date(`${rem.date}T00:00:00Z`).getUTCDay();
    return targetDay === clock.dayOfWeek;
  }
  if (rem.repeat === 'once') {
    return !rem.date || rem.date === clock.dateKey;
  }
  return false;
}

export function getOccurrenceKey(rem: Pick<SmartReminder, 'status' | 'snoozedUntil' | 'time'>, dateKey: string): string {
  if (rem.status === 'snoozed' && rem.snoozedUntil) {
    return `snooze_${rem.snoozedUntil}`.slice(0, 64);
  }
  return `${dateKey}_${rem.time}`.slice(0, 64);
}

export function computeActivityReminderTime(startTime: string, minutesBefore = 0): string {
  const startMin = timeToMinutes(startTime);
  if (startMin < 0) return '08:00';
  const offset = Math.max(0, Math.min(120, Math.round(minutesBefore)));
  return minutesToTime((startMin - offset + 1440) % 1440);
}

export function mapActivityRepeatToReminder(repeatFrequency: RepeatFrequency): ReminderRepeat {
  if (repeatFrequency === 'once') return 'once';
  if (repeatFrequency === 'weekdays') return 'weekdays';
  if (repeatFrequency === 'weekends') return 'weekends';
  if (repeatFrequency === 'weekly') return 'weekly';
  if (repeatFrequency === 'custom') return 'custom';
  return 'daily';
}

export function buildActivityReminderMessage(title: string, startTime: string, minutesBefore = 0): string {
  if (minutesBefore > 0) {
    return `"${title}" starts in ${minutesBefore} min at ${formatTime12(startTime)}.`;
  }
  return `Time for "${title}" (${formatTime12(startTime)}).`;
}

export function isReminderMissedOrFailed(
  rem: SmartReminder,
  now: Date,
  fallbackTimeZone?: string
): boolean {
  if (rem.lastDeliveryStatus === 'missed' || rem.lastDeliveryStatus === 'failed') {
    return true;
  }
  if (!rem.enabled || rem.status === 'completed' || rem.status === 'dismissed') {
    return false;
  }

  const clock = getZonedClock(now, rem.timezone || fallbackTimeZone);
  const occurrenceKey = getOccurrenceKey(rem, clock.dateKey);
  if (rem.lastDeliveredKey === occurrenceKey) {
    return false;
  }

  if (rem.status === 'snoozed' && rem.snoozedUntil) {
    const snoozeTs = Date.parse(rem.snoozedUntil);
    return !Number.isNaN(snoozeTs) && now.getTime() - snoozeTs > 15 * 60 * 1000;
  }

  if (doesReminderMatchDay(rem, clock)) {
    const remMin = timeToMinutes(rem.time);
    return remMin >= 0 && clock.minutes - remMin > 15;
  }

  return false;
}

export function loadPersistedFiredKeys(storageKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function savePersistedFiredKeys(storageKey: string, keys: Set<string>): void {
  try {
    const trimmed = Array.from(keys).slice(-200);
    localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}
