// Validation limits synchronized directly with firebase-blueprint.json & firestore.rules

export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  TIME_PATTERN: /^([01]\d|2[0-3]):[0-5]\d$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  NAME_MAX: 100,
  PREFERRED_NAME_MAX: 80,
  TITLE_MAX: 120,
  TASK_TITLE_MAX: 160,
  GOAL_TITLE_MAX: 140,
  DESCRIPTION_MAX: 600,
  TASK_DESCRIPTION_MAX: 1000,
  NOTES_MAX: 1000,
  CAPTION_MAX: 400,
  UNIT_MAX: 30,
  CATEGORY_MAX: 50,
  ROUTINE_DESC_MAX: 400,
  COLOR_TAG_MAX: 30,
  PUSH_TOKEN_MAX: 512,
  USER_AGENT_MAX: 200,
  LAST_DELIVERED_KEY_MAX: 64,
  FAILURE_REASON_MAX: 240,
} as const;

export function clampStr(val: string | undefined | null, maxLen: number): string {
  if (!val) return '';
  return val.trim().slice(0, maxLen);
}

export function isValidTime(val: string): boolean {
  return VALIDATION_LIMITS.TIME_PATTERN.test(val);
}

export function isValidDate(val: string): boolean {
  return VALIDATION_LIMITS.DATE_PATTERN.test(val);
}

export function isValidEmail(val: string): boolean {
  return VALIDATION_LIMITS.EMAIL_PATTERN.test(val.trim());
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password should include at least one letter and one number.';
  }
  return null;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}
