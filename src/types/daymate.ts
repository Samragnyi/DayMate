export type ThemeMode = 'light' | 'dark' | 'system';
export type DateFormatOption = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
export type ReminderSound = 'chime' | 'bell' | 'soft' | 'none';
export type RepeatFrequency = 'once' | 'daily' | 'weekdays' | 'weekends' | 'weekly' | 'custom';
export type PriorityLevel = 'low' | 'medium' | 'high';
export type TaskPriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type CompletionStatus =
  | 'completed_with_photo'
  | 'completed_without_photo'
  | 'pending'
  | 'missed'
  | 'skipped'
  | 'rescheduled';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue' | 'skipped' | 'archived';
export type GoalCategory =
  | 'Health'
  | 'Fitness'
  | 'Education'
  | 'Career'
  | 'Personal development'
  | 'Finance'
  | 'Lifestyle'
  | 'Other';
export type GoalTimeframe = 'daily' | 'weekly' | 'monthly' | 'long_term' | 'custom';
export type MoodType = 'peaceful' | 'energized' | 'focused' | 'tired' | 'stressed' | 'grateful';

export const ACTIVITY_CATEGORIES = [
  'Wake-up',
  'Morning routine',
  'Exercise',
  'Morning walk',
  'Evening walk',
  'Shower',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Study',
  'Work',
  'Household chores',
  'Personal care',
  'Skincare',
  'Family time',
  'Relaxation',
  'Reading',
  'Sleep',
  'Custom',
] as const;

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Health',
  'Fitness',
  'Education',
  'Career',
  'Personal development',
  'Finance',
  'Lifestyle',
  'Other',
];

export interface UserProfile {
  ownerId: string;
  name: string;
  preferredName?: string;
  email: string;
  photoUrl?: string;
  primaryPurpose?: string;
  wakeUpTime?: string;
  bedtime?: string;
  workSchedule?: string;
  mealTimes?: string;
  interests?: string[];
  theme: ThemeMode;
  language?: string;
  timezone?: string;
  dateFormat?: DateFormatOption;
  browserNotifications?: boolean;
  reminderSound?: ReminderSound;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  womensWellnessEnabled?: boolean;
  cycleAvgLength?: number;
  cycleAvgPeriodLength?: number;
  cycleReminderDaysBefore?: number;
  cycleAllowNotificationDetails?: boolean;
  privateProfile?: boolean;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoutinePlan {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  scheduleType: 'daily' | 'weekdays' | 'weekends' | 'custom';
  active: boolean;
  colorTag?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoutineActivity {
  id: string;
  ownerId: string;
  routineId?: string;
  title: string;
  description?: string;
  category: string;
  startTime: string;
  endTime: string;
  date?: string;
  repeatFrequency: RepeatFrequency;
  weekdays?: number[];
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
  priority: PriorityLevel;
  notes?: string;
  requirePhotoProof?: boolean;
  paused: boolean;
  order?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityCompletion {
  id: string;
  ownerId: string;
  activityId: string;
  activityTitle: string;
  category: string;
  date: string;
  status: CompletionStatus;
  note?: string;
  photoProofId?: string;
  rescheduledTo?: string;
  completedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TodoTask {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  deadline?: string;
  priority: TaskPriorityLevel;
  category: string;
  status: TaskStatus;
  subtasks?: SubtaskItem[];
  reminderAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GoalItem {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  category: GoalCategory;
  timeframe: GoalTimeframe;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline?: string;
  reminderEnabled?: boolean;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitItem {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  frequency: 'daily' | 'weekly';
  targetDaysPerWeek?: number;
  streak: number;
  bestStreak: number;
  completedDates?: string[];
  lastCompletedDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReminderRepeat = 'once' | 'daily' | 'weekdays' | 'weekends' | 'weekly' | 'custom';
export type ReminderDeliveryStatus = 'pending' | 'sent' | 'missed' | 'failed' | 'quiet_deferred';

export interface SmartReminder {
  id: string;
  ownerId: string;
  title: string;
  message?: string;
  time: string;
  date?: string;
  repeat: ReminderRepeat;
  weekdays?: number[];
  timezone?: string;
  sound: ReminderSound;
  enabled: boolean;
  snoozedUntil?: string;
  status: 'scheduled' | 'snoozed' | 'completed' | 'dismissed';
  sourceType?: 'manual' | 'activity' | 'task' | 'water' | 'sleep' | 'medicine' | 'cycle';
  sourceId?: string;
  lastDeliveredKey?: string;
  lastDeliveredAt?: string;
  lastDeliveryStatus?: ReminderDeliveryStatus;
  lastFailureReason?: string;
  missedCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PhotoProof {
  id: string;
  ownerId: string;
  activityId?: string;
  activityTitle: string;
  category: string;
  caption?: string;
  date: string;
  storagePath?: string;
  imageUrl?: string;
  mimeType?: string;
  sizeBytes?: number;
  sharedPublicly: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExerciseEntry {
  id: string;
  type: string;
  durationMinutes: number;
  notes?: string;
  loggedAt: string;
}

export interface SelfCareEntry {
  id: string;
  title: string;
  category: string;
  completed: boolean;
}

export interface MedicineEntry {
  id: string;
  name: string;
  scheduleNote: string;
  reminderTime: string;
  status: 'pending' | 'taken' | 'skipped';
  notes?: string;
}

export interface WellnessLog {
  id: string;
  ownerId: string;
  date: string;
  waterMl: number;
  waterTargetMl: number;
  glassSizeMl: number;
  plannedBedtime?: string;
  wakeUpTime?: string;
  recordedSleepHours?: number;
  sleepQuality?: 'rested' | 'okay' | 'tired' | 'unset';
  exercises?: ExerciseEntry[];
  selfCare?: SelfCareEntry[];
  medicines?: MedicineEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MenstrualCycle {
  id: string;
  ownerId: string;
  startDate: string;
  endDate?: string;
  cycleLength: number;
  periodLength: number;
  notes?: string;
  reminderDaysBefore?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FocusSession {
  id: string;
  ownerId: string;
  category: 'study' | 'work' | 'reading' | 'creative';
  durationMinutes: number;
  mode: 'focus' | 'short_break' | 'long_break';
  label?: string;
  date: string;
  createdAt?: unknown;
}

export interface DailyReflection {
  id: string;
  ownerId: string;
  date: string;
  mood: MoodType;
  gratitude?: string;
  highlight?: string;
  tomorrowFocus?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationEntry {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  type: 'reminder' | 'goal' | 'wellness' | 'system';
  read: boolean;
  actionTaken?: string;
  createdAt?: unknown;
}

export type AchievementCategory = 'routine' | 'streak' | 'wellness' | 'focus' | 'photo';

export interface AchievementItem {
  id: string;
  ownerId: string;
  code: string;
  title: string;
  description?: string;
  category: AchievementCategory;
  earnedDate: string;
  metricValue?: number;
  createdAt?: unknown;
}

export interface PushToken {
  id: string;
  ownerId: string;
  token: string;
  platform: 'web' | 'pwa' | 'android' | 'ios';
  userAgent?: string;
  enabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppRoute =
  | 'dashboard'
  | 'routine'
  | 'calendar'
  | 'goals'
  | 'tasks'
  | 'reminders'
  | 'wellness'
  | 'womens-wellness'
  | 'achievements'
  | 'analytics'
  | 'focus'
  | 'assistant'
  | 'profile'
  | 'settings';
