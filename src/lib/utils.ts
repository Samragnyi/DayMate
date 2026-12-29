import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { DateFormatOption, RoutineActivity } from '../types/daymate';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

export function addDaysToKey(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return getTodayKey(dt);
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12(hhmm: string): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h}:${String(mRaw).padStart(2, '0')} ${period}`;
}

export function formatDateReadable(dateKey: string, format: DateFormatOption = 'MM/DD/YYYY'): string {
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  if (format === 'DD/MM/YYYY') return `${d}/${m}/${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${m}/${d}/${y}`;
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function isActivityScheduledOnDate(activity: RoutineActivity, dateKey: string): boolean {
  if (activity.paused) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = dt.getDay(); // 0 = Sun ... 6 = Sat

  switch (activity.repeatFrequency) {
    case 'once':
      return activity.date === dateKey;
    case 'daily':
      return true;
    case 'weekdays':
      return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'weekends':
      return dayOfWeek === 0 || dayOfWeek === 6;
    case 'weekly':
      if (activity.weekdays && activity.weekdays.length > 0) {
        return activity.weekdays.includes(dayOfWeek);
      }
      if (activity.date) {
        const [ay, am, ad] = activity.date.split('-').map(Number);
        const adt = new Date(ay, (am || 1) - 1, ad || 1);
        return adt.getDay() === dayOfWeek;
      }
      return true;
    case 'custom':
      return Array.isArray(activity.weekdays) ? activity.weekdays.includes(dayOfWeek) : false;
    default:
      return false;
  }
}

export function findOverlappingActivities(
  candidate: { id?: string; startTime: string; endTime: string; repeatFrequency: string; date?: string; weekdays?: number[] },
  existing: RoutineActivity[]
): RoutineActivity[] {
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = timeToMinutes(candidate.endTime);
  if (cEnd <= cStart) return [];

  return existing.filter((act) => {
    if (act.id === candidate.id || act.paused) return false;
    const aStart = timeToMinutes(act.startTime);
    const aEnd = timeToMinutes(act.endTime);
    if (aEnd <= aStart) return false;
    const overlapsTime = cStart < aEnd && cEnd > aStart;
    if (!overlapsTime) return false;
    if (candidate.repeatFrequency === 'once' && act.repeatFrequency === 'once') {
      return candidate.date === act.date;
    }
    return true;
  });
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function compressImageFile(file: File, maxDimension = 1080, quality = 0.8): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format. Please pick a JPEG, PNG, or WebP photo.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Image compression failed.'));
              return;
            }
            resolve({ blob, dataUrl, width, height });
          },
          'image/jpeg',
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function getCategoryAccent(category: string): string {
  const key = (category || '').toLowerCase();
  if (key.includes('wake') || key.includes('morning routine')) return '#f59e0b';
  if (key.includes('exercise') || key.includes('walk') || key.includes('fitness')) return '#10b981';
  if (key.includes('study') || key.includes('education') || key.includes('reading')) return '#6366f1';
  if (key.includes('work') || key.includes('career')) return '#3b82f6';
  if (key.includes('breakfast') || key.includes('lunch') || key.includes('dinner')) return '#f97316';
  if (key.includes('skincare') || key.includes('personal') || key.includes('shower')) return '#ec4899';
  if (key.includes('family') || key.includes('household')) return '#14b8a6';
  if (key.includes('sleep') || key.includes('relax')) return '#8b5cf6';
  return '#7c5dfa';
}

