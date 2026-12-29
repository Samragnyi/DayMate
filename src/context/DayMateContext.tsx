import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  listenForegroundPush,
  OperationType,
  registerPushNotifications,
  storage,
  testConnection,
  unregisterPushNotifications,
} from '../lib/firebase';
import { deleteLocalPhoto, saveLocalPhoto } from '../lib/localPhotoStore';
import {
  AVATAR_COMPRESSED_MAX_BYTES,
  PROOF_COMPRESSED_MAX_BYTES,
  validateImageFile,
} from '../lib/photoValidation';
import {
  buildActivityReminderMessage,
  computeActivityReminderTime,
  doesReminderMatchDay,
  getOccurrenceKey,
  getZonedClock,
  isReminderMissedOrFailed,
  isWithinQuietHours,
  loadPersistedFiredKeys,
  mapActivityRepeatToReminder,
  resolveUserTimeZone,
  savePersistedFiredKeys,
} from '../lib/reminderEngine';
import { playReminderTone } from '../lib/sound';
import { addDaysToKey, compressImageFile, getTodayKey, minutesToTime, timeToMinutes } from '../lib/utils';
import { clampStr, sanitizeId, VALIDATION_LIMITS } from '../lib/validation';
import { createInitialDemoDataset } from '../lib/demoData';
import { useTheme } from '../hooks/useTheme';
import type {
  AchievementItem,
  ActivityCompletion,
  CompletionStatus,
  DailyReflection,
  FocusSession,
  GoalItem,
  HabitItem,
  MenstrualCycle,
  NotificationEntry,
  PhotoProof,
  PushToken,
  RoutineActivity,
  RoutinePlan,
  SmartReminder,
  ThemeMode,
  TodoTask,
  UserProfile,
  WellnessLog,
} from '../types/daymate';
import type { RoutineTemplate } from '../lib/templates';

interface DayMateContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  isDarkActive: boolean;
  routines: RoutinePlan[];
  activities: RoutineActivity[];
  completions: ActivityCompletion[];
  tasks: TodoTask[];
  goals: GoalItem[];
  habits: HabitItem[];
  reminders: SmartReminder[];
  proofs: PhotoProof[];
  achievements: AchievementItem[];
  wellnessLogs: WellnessLog[];
  cycles: MenstrualCycle[];
  focusSessions: FocusSession[];
  reflections: DailyReflection[];
  notifications: NotificationEntry[];
  pushTokens: PushToken[];
  pushStatusMessage: string | null;
  activeDueReminder: SmartReminder | null;
  missedReminders: SmartReminder[];
  dismissActiveDueReminder: () => void;
  isDemoMode: boolean;
  enterDemoMode: (startInOnboarding?: boolean) => void;
  exitDemoMode: () => void;
  resetDemoData: () => void;
  logout: () => Promise<void>;
  saveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  uploadProfileAvatar: (file: File) => Promise<{ photoUrl: string; storageWarning?: string }>;
  upsertRoutine: (data: Omit<RoutinePlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteRoutine: (routineId: string) => Promise<void>;
  applyRoutineTemplate: (template: RoutineTemplate) => Promise<void>;
  upsertActivity: (data: Omit<RoutineActivity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteActivity: (activityId: string) => Promise<void>;
  setActivityCompletion: (
    activity: RoutineActivity,
    dateKey: string,
    status: CompletionStatus,
    extra?: { note?: string; photoProofId?: string; rescheduledTo?: string }
  ) => Promise<void>;
  upsertTask: (data: Omit<TodoTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteTask: (taskId: string) => Promise<void>;
  upsertGoal: (data: Omit<GoalItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteGoal: (goalId: string) => Promise<void>;
  upsertHabit: (data: Omit<HabitItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  toggleHabitDate: (habit: HabitItem, dateKey: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  upsertReminder: (data: Omit<SmartReminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  snoozeReminder: (reminder: SmartReminder, minutes: number) => Promise<void>;
  completeReminder: (reminder: SmartReminder) => Promise<void>;
  rescheduleReminder: (reminder: SmartReminder, newTime: string, newDate?: string) => Promise<void>;
  dismissReminder: (reminder: SmartReminder) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;
  uploadPhotoProof: (
    file: File,
    meta: { activityId?: string; activityTitle: string; category: string; caption?: string; date: string }
  ) => Promise<{ proofId: string; storageWarning?: string }>;
  replacePhotoProof: (
    proof: PhotoProof,
    file: File,
    caption?: string
  ) => Promise<{ storageWarning?: string }>;
  updatePhotoProofCaption: (
    proofId: string,
    caption: string,
    sharedPublicly?: boolean,
    meta?: { activityId?: string; activityTitle?: string; category?: string; date?: string }
  ) => Promise<void>;
  deletePhotoProof: (proof: PhotoProof) => Promise<void>;
  saveWellnessLog: (dateKey: string, patch: Partial<WellnessLog>) => Promise<void>;
  upsertMenstrualCycle: (data: Omit<MenstrualCycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deleteMenstrualCycle: (cycleId: string) => Promise<void>;
  logFocusSession: (data: Omit<FocusSession, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  saveReflection: (dateKey: string, data: Omit<DailyReflection, 'id' | 'ownerId' | 'date' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addNotificationEntry: (title: string, body: string, type: NotificationEntry['type'], actionTaken?: string) => Promise<void>;
  sendTestNotification: () => Promise<{ ok: boolean; detail: string }>;
  enablePushNotifications: () => Promise<void>;
  disablePushNotifications: () => Promise<void>;
  exportAllUserData: () => Promise<string>;
  deleteAllUserData: () => Promise<void>;
}

const DayMateContext = createContext<DayMateContextValue | null>(null);

export function useDayMate(): DayMateContextValue {
  const ctx = useContext(DayMateContext);
  if (!ctx) throw new Error('useDayMate must be used inside DayMateProvider');
  return ctx;
}

export const DayMateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const { theme, setTheme: setLocalTheme, isDarkActive } = useTheme(profile?.theme);

  const [routines, setRoutines] = useState<RoutinePlan[]>([]);
  const [activities, setActivities] = useState<RoutineActivity[]>([]);
  const [completions, setCompletions] = useState<ActivityCompletion[]>([]);
  const [tasks, setTasks] = useState<TodoTask[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [reminders, setReminders] = useState<SmartReminder[]>([]);
  const [proofs, setProofs] = useState<PhotoProof[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>([]);
  const [cycles, setCycles] = useState<MenstrualCycle[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [pushTokens, setPushTokens] = useState<PushToken[]>([]);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeDueReminder, setActiveDueReminder] = useState<SmartReminder | null>(null);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const firedKeysRef = useRef<Set<string>>(new Set());
  const awardedMilestonesRef = useRef<Set<string>>(new Set());
  const handledUrlActionRef = useRef(false);

  const firedStorageKey = `daymate_fired_reminders_${user?.uid || 'demo'}`;

  useEffect(() => {
    firedKeysRef.current = loadPersistedFiredKeys(firedStorageKey);
  }, [firedStorageKey]);

  const applyDemoSeed = useCallback((startInOnboarding = false) => {
    const seed = createInitialDemoDataset();
    setProfile({ ...seed.profile, onboardingCompleted: !startInOnboarding });
    setRoutines(seed.routines);
    setActivities(seed.activities);
    setCompletions(seed.completions);
    setTasks(seed.tasks);
    setGoals(seed.goals);
    setHabits(seed.habits);
    setReminders(seed.reminders);
    setProofs(seed.proofs);
    setAchievements(seed.achievements);
    setWellnessLogs(seed.wellnessLogs);
    setCycles(seed.cycles);
    setFocusSessions(seed.focusSessions);
    setReflections(seed.reflections);
    setNotifications(seed.notifications);
    setPushTokens([]);
  }, []);

  const enterDemoMode = useCallback(
    (startInOnboarding = false) => {
      applyDemoSeed(startInOnboarding);
      setIsDemoMode(true);
    },
    [applyDemoSeed]
  );

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    setProfile(null);
    setRoutines([]);
    setActivities([]);
    setCompletions([]);
    setTasks([]);
    setGoals([]);
    setHabits([]);
    setReminders([]);
    setProofs([]);
    setAchievements([]);
    setWellnessLogs([]);
    setCycles([]);
    setFocusSessions([]);
    setReflections([]);
    setNotifications([]);
    setPushTokens([]);
    setActiveDueReminder(null);
  }, []);

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    applyDemoSeed(false);
  }, [isDemoMode, applyDemoSeed]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      awardedMilestonesRef.current = new Set();
      if (nextUser) {
        setIsDemoMode(false);
      } else {
        setProfile(null);
        setRoutines([]);
        setActivities([]);
        setCompletions([]);
        setTasks([]);
        setGoals([]);
        setHabits([]);
        setReminders([]);
        setProofs([]);
        setAchievements([]);
        setWellnessLogs([]);
        setCycles([]);
        setFocusSessions([]);
        setReflections([]);
        setNotifications([]);
        setPushTokens([]);
      }
    });
    return unsub;
  }, []);

  // Load or bootstrap verified user profile
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    const profilePath = `users/${uid}`;
    setProfileLoading(true);

    const unsub = onSnapshot(
      doc(db, 'users', uid),
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.theme === 'light' || data.theme === 'dark') {
            if (data.theme !== theme) setLocalTheme(data.theme);
          } else if (data.theme === 'system') {
            const resolved = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            if (resolved !== theme) setLocalTheme(resolved);
          }
          setProfileLoading(false);
        } else if (user.emailVerified) {
          const initial: UserProfile = {
            ownerId: uid,
            name: clampStr(user.displayName || user.email?.split('@')[0] || 'Friend', VALIDATION_LIMITS.NAME_MAX),
            preferredName: clampStr((user.displayName || user.email?.split('@')[0] || 'Friend').split(' ')[0], VALIDATION_LIMITS.PREFERRED_NAME_MAX),
            email: clampStr(user.email || 'user@daymate.app', 200),
            photoUrl: user.photoURL ? clampStr(user.photoURL, 1000) : '',
            theme: theme === 'dark' ? 'dark' : 'light',
            language: 'English',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            dateFormat: 'MM/DD/YYYY',
            browserNotifications: false,
            reminderSound: 'chime',
            quietHoursStart: '22:30',
            quietHoursEnd: '06:30',
            womensWellnessEnabled: false,
            cycleAvgLength: 28,
            cycleAvgPeriodLength: 5,
            cycleReminderDaysBefore: 2,
            cycleAllowNotificationDetails: false,
            privateProfile: true,
            onboardingCompleted: false,
          };
          try {
            await setDoc(doc(db, 'users', uid), {
              ...initial,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, profilePath);
          }
          setProfileLoading(false);
        } else {
          setProfile(null);
          setProfileLoading(false);
        }
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreError(err, OperationType.GET, profilePath);
      }
    );

    return unsub;
  }, [authReady, user?.uid, user?.emailVerified]);

  // Subscribe to all user collections when verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    const subscribeCol = <T extends { id: string }>(
      subName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      maxDocs = 150
    ) => {
      const colPath = `users/${uid}/${subName}`;
      const q = query(collection(db, 'users', uid, subName), where('ownerId', '==', uid), limit(maxDocs));
      return onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
          setter(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, colPath)
      );
    };

    const unsubs = [
      subscribeCol<RoutinePlan>('routines', setRoutines, 40),
      subscribeCol<RoutineActivity>('activities', setActivities, 120),
      subscribeCol<ActivityCompletion>('completions', setCompletions, 250),
      subscribeCol<TodoTask>('tasks', setTasks, 150),
      subscribeCol<GoalItem>('goals', setGoals, 100),
      subscribeCol<HabitItem>('habits', setHabits, 80),
      subscribeCol<SmartReminder>('reminders', setReminders, 120),
      subscribeCol<PhotoProof>('proofs', setProofs, 120),
      subscribeCol<AchievementItem>('achievements', setAchievements, 60),
      subscribeCol<WellnessLog>('wellness', setWellnessLogs, 90),
      subscribeCol<MenstrualCycle>('menstrual_cycles', setCycles, 60),
      subscribeCol<FocusSession>('focus_sessions', setFocusSessions, 150),
      subscribeCol<DailyReflection>('reflections', setReflections, 90),
      subscribeCol<NotificationEntry>('notifications', setNotifications, 80),
      subscribeCol<PushToken>('push_tokens', setPushTokens, 20),
    ];

    let stopFcm: () => void = () => undefined;
    listenForegroundPush((payload) => {
      const title = payload.notification?.title || 'DayMate Reminder';
      const body = payload.notification?.body || 'Scheduled check-in';
      playReminderTone(profile?.reminderSound || 'chime');
      setNotifications((prev) => [
        {
          id: `fcm_${Date.now()}`,
          ownerId: uid,
          title,
          body,
          type: 'reminder',
          read: false,
          actionTaken: 'push_received',
        },
        ...prev,
      ]);
    }).then((unsubFcm) => {
      stopFcm = unsubFcm;
    });

    return () => {
      unsubs.forEach((u) => u());
      stopFcm();
    };
  }, [authReady, user?.uid, user?.emailVerified]);

  // Smart reminder evaluation loop (timezone + DST aware, deduplicated, missed-schedule recovery, quiet hours)
  useEffect(() => {
    if (!isDemoMode && (!user || !user.emailVerified)) return;

    const recordDeliveryMetadata = async (
      rem: SmartReminder,
      patch: Partial<Pick<SmartReminder, 'lastDeliveredKey' | 'lastDeliveredAt' | 'lastDeliveryStatus' | 'lastFailureReason' | 'missedCount' | 'status' | 'snoozedUntil' | 'enabled'>>
    ) => {
      if (isDemoMode && !user) {
        setReminders((prev) => prev.map((r) => (r.id === rem.id ? { ...r, ...patch } : r)));
        return;
      }
      if (!user || !user.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'reminders', rem.id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking telemetry update
      }
    };

    const appendHistory = async (
      title: string,
      body: string,
      actionTaken: string,
      dedupeId?: string
    ) => {
      if (isDemoMode && !user) {
        const id = dedupeId || `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setNotifications((prev) => {
          if (prev.some((n) => n.id === id)) return prev;
          return [{ id, ownerId: 'demo_user', title: clampStr(title, 140), body: clampStr(body, 400), type: 'reminder', read: false, actionTaken }, ...prev];
        });
        return;
      }
      if (!user || !user.emailVerified) return;
      const id = sanitizeId(dedupeId || `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      try {
        await setDoc(doc(db, 'users', user.uid, 'notifications', id), {
          ownerId: user.uid,
          title: clampStr(title, 140),
          body: clampStr(body, 400),
          type: 'reminder',
          read: false,
          actionTaken: clampStr(actionTaken, 40),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking history entry
      }
    };

    const checkReminders = async () => {
      const now = new Date();
      setClockTick(now.getTime());

      for (const rem of reminders) {
        if (!rem.enabled || rem.status === 'completed' || rem.status === 'dismissed') continue;

        const clock = getZonedClock(now, rem.timezone || profile?.timezone);
        const occurrenceKey = getOccurrenceKey(rem, clock.dateKey);
        const localTriggerId = `${rem.id}_${occurrenceKey}`;

        // Deduplicate against both persisted client firing and server-side delivery
        if (rem.lastDeliveredKey === occurrenceKey || firedKeysRef.current.has(localTriggerId)) {
          continue;
        }

        const inQuietHours = isWithinQuietHours(clock.minutes, profile?.quietHoursStart, profile?.quietHoursEnd);

        let dueNow = false;
        let isCatchUp = false;
        let isMissed = false;

        if (rem.status === 'snoozed' && rem.snoozedUntil) {
          const snoozeTs = Date.parse(rem.snoozedUntil);
          if (!Number.isNaN(snoozeTs) && now.getTime() >= snoozeTs) {
            const delayMs = now.getTime() - snoozeTs;
            if (delayMs <= 60 * 60 * 1000) {
              dueNow = true;
              isCatchUp = delayMs > 15 * 60 * 1000;
            } else {
              isMissed = true;
            }
          }
        } else if (doesReminderMatchDay(rem, clock)) {
          const remMin = timeToMinutes(rem.time);
          if (remMin >= 0) {
            const diffMin = clock.minutes - remMin;
            if (diffMin >= 0 && diffMin < 15) {
              dueNow = true;
            } else if (diffMin >= 15 && diffMin <= 90) {
              dueNow = true;
              isCatchUp = true;
            } else if (diffMin > 90) {
              isMissed = true;
            }
          }
        }

        if (!dueNow && !isMissed) continue;

        firedKeysRef.current.add(localTriggerId);
        savePersistedFiredKeys(firedStorageKey, firedKeysRef.current);

        const isSensitiveCycle = rem.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
        const displayTitle = isSensitiveCycle ? 'DayMate Personal Check-in' : rem.title;
        const displayBody = isSensitiveCycle
          ? 'Open DayMate to view your private reminder.'
          : rem.message || `Scheduled for ${rem.time}`;

        if (isMissed) {
          await appendHistory(
            `Missed: ${displayTitle}`,
            `${displayBody} (Scheduled window passed while tab was closed)`,
            'missed',
            `ntf_${rem.id}_${occurrenceKey}`
          );
          await recordDeliveryMetadata(rem, {
            lastDeliveredKey: occurrenceKey,
            lastDeliveredAt: now.toISOString(),
            lastDeliveryStatus: 'missed',
            missedCount: (rem.missedCount || 0) + 1,
            snoozedUntil: rem.status === 'snoozed' ? '' : rem.snoozedUntil || '',
            status: rem.status === 'snoozed' ? 'scheduled' : rem.status,
          });
          continue;
        }

        // Always surface inside the In-App Reminder Center fallback
        setActiveDueReminder(rem);

        if (inQuietHours) {
          await appendHistory(
            `${displayTitle} (Quiet Hours)`,
            `${displayBody} — Delivered silently in Reminder Center`,
            'quiet_deferred',
            `ntf_${rem.id}_${occurrenceKey}`
          );
          await recordDeliveryMetadata(rem, {
            lastDeliveredKey: occurrenceKey,
            lastDeliveredAt: now.toISOString(),
            lastDeliveryStatus: 'quiet_deferred',
          });
          break;
        }

        playReminderTone(rem.sound || profile?.reminderSound || 'chime');

        let deliveryFailedReason = '';
        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          profile?.browserNotifications !== false
        ) {
          const notifTitle = isCatchUp ? `Catch-up: ${displayTitle}` : displayTitle;
          try {
            if ('serviceWorker' in navigator) {
              const reg = await navigator.serviceWorker.getRegistration();
              if (reg) {
                await reg.showNotification(notifTitle, {
                  body: displayBody,
                  icon: '/pwa-192x192.png',
                  badge: '/pwa-192x192.png',
                  tag: localTriggerId,
                  data: {
                    reminderId: rem.id,
                    sourceType: rem.sourceType || 'manual',
                    route: isSensitiveCycle ? 'womens-wellness' : 'reminders',
                  },
                });
              } else {
                new Notification(notifTitle, {
                  body: displayBody,
                  icon: '/pwa-192x192.png',
                  tag: localTriggerId,
                });
              }
            } else {
              new Notification(notifTitle, {
                body: displayBody,
                icon: '/pwa-192x192.png',
                tag: localTriggerId,
              });
            }
          } catch (err) {
            deliveryFailedReason =
              err instanceof Error ? err.message : 'Browser blocked or failed to display notification.';
          }
        }

        await appendHistory(
          isCatchUp ? `Catch-up: ${displayTitle}` : displayTitle,
          deliveryFailedReason
            ? `${displayBody} (Browser alert failed: ${deliveryFailedReason})`
            : displayBody,
          deliveryFailedReason ? 'push_failed' : 'triggered',
          `ntf_${rem.id}_${occurrenceKey}`
        );

        await recordDeliveryMetadata(rem, {
          lastDeliveredKey: occurrenceKey,
          lastDeliveredAt: now.toISOString(),
          lastDeliveryStatus: deliveryFailedReason ? 'failed' : 'sent',
          lastFailureReason: clampStr(deliveryFailedReason, VALIDATION_LIMITS.FAILURE_REASON_MAX),
        });
        break;
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 15000);
    return () => window.clearInterval(id);
  }, [
    isDemoMode,
    reminders,
    user?.uid,
    user?.emailVerified,
    firedStorageKey,
    profile?.timezone,
    profile?.quietHoursStart,
    profile?.quietHoursEnd,
    profile?.browserNotifications,
    profile?.reminderSound,
  ]);

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      setLocalTheme(mode);
      if (user && user.emailVerified) {
        updateDoc(doc(db, 'users', user.uid), {
          theme: mode,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [setLocalTheme, user]
  );

  const saveProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (isDemoMode && !user) {
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
        if (patch.theme) setLocalTheme(patch.theme);
        return;
      }
      if (!user) return;
      const path = `users/${user.uid}`;
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.name !== undefined) cleanPatch.name = clampStr(patch.name, VALIDATION_LIMITS.NAME_MAX) || 'Friend';
      if (patch.preferredName !== undefined) cleanPatch.preferredName = clampStr(patch.preferredName, VALIDATION_LIMITS.PREFERRED_NAME_MAX);
      if (patch.photoUrl !== undefined) cleanPatch.photoUrl = clampStr(patch.photoUrl, 1000);
      if (patch.primaryPurpose !== undefined) cleanPatch.primaryPurpose = clampStr(patch.primaryPurpose, 120);
      if (patch.wakeUpTime !== undefined) cleanPatch.wakeUpTime = patch.wakeUpTime;
      if (patch.bedtime !== undefined) cleanPatch.bedtime = patch.bedtime;
      if (patch.workSchedule !== undefined) cleanPatch.workSchedule = clampStr(patch.workSchedule, 120);
      if (patch.mealTimes !== undefined) cleanPatch.mealTimes = clampStr(patch.mealTimes, 160);
      if (patch.interests !== undefined) cleanPatch.interests = patch.interests.slice(0, 12);
      if (patch.theme !== undefined) {
        cleanPatch.theme = patch.theme;
        setLocalTheme(patch.theme);
      }
      if (patch.language !== undefined) cleanPatch.language = clampStr(patch.language, 32);
      if (patch.timezone !== undefined) cleanPatch.timezone = clampStr(patch.timezone, 80);
      if (patch.dateFormat !== undefined) cleanPatch.dateFormat = patch.dateFormat;
      if (patch.browserNotifications !== undefined) cleanPatch.browserNotifications = patch.browserNotifications;
      if (patch.reminderSound !== undefined) cleanPatch.reminderSound = patch.reminderSound;
      if (patch.quietHoursStart !== undefined) cleanPatch.quietHoursStart = patch.quietHoursStart;
      if (patch.quietHoursEnd !== undefined) cleanPatch.quietHoursEnd = patch.quietHoursEnd;
      if (patch.womensWellnessEnabled !== undefined) cleanPatch.womensWellnessEnabled = patch.womensWellnessEnabled;
      if (patch.cycleAvgLength !== undefined) {
        cleanPatch.cycleAvgLength = Math.max(15, Math.min(60, Math.round(patch.cycleAvgLength)));
      }
      if (patch.cycleAvgPeriodLength !== undefined) {
        cleanPatch.cycleAvgPeriodLength = Math.max(1, Math.min(15, Math.round(patch.cycleAvgPeriodLength)));
      }
      if (patch.cycleReminderDaysBefore !== undefined) {
        cleanPatch.cycleReminderDaysBefore = Math.max(0, Math.min(14, Math.round(patch.cycleReminderDaysBefore)));
      }
      if (patch.cycleAllowNotificationDetails !== undefined) {
        cleanPatch.cycleAllowNotificationDetails = patch.cycleAllowNotificationDetails;
      }
      if (patch.privateProfile !== undefined) cleanPatch.privateProfile = patch.privateProfile;
      if (patch.onboardingCompleted !== undefined) cleanPatch.onboardingCompleted = patch.onboardingCompleted;

      try {
        await updateDoc(doc(db, 'users', user.uid), cleanPatch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, isDemoMode, setLocalTheme]
  );

  const uploadProfileAvatar = useCallback(
    async (file: File) => {
      if (!user && !isDemoMode) throw new Error('Sign in required to upload a profile photo.');
      const check = validateImageFile(file, 'avatar');
      if (!check.valid) throw new Error(check.error || 'Please choose a valid image file (JPEG, PNG, or WebP).');

      const { blob, dataUrl } = await compressImageFile(file, 512, 0.85);
      if (blob.size > AVATAR_COMPRESSED_MAX_BYTES) {
        throw new Error('Compressed profile photo must be under 2 MB.');
      }
      if (isDemoMode && !user) {
        await saveProfile({ photoUrl: dataUrl.slice(0, 1000) ? dataUrl : '' });
        setProfile((prev) => (prev ? { ...prev, photoUrl: dataUrl } : prev));
        return { photoUrl: dataUrl };
      }

      const storagePath = `users/${user!.uid}/avatar/profile.jpg`;
      try {
        const storageRef = ref(storage, storagePath);
        await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
        const photoUrl = await getDownloadURL(storageRef);
        await saveProfile({ photoUrl });
        return { photoUrl };
      } catch {
        return {
          photoUrl: profile?.photoUrl || '',
          storageWarning: 'Cloud avatar upload requires deploying storage.rules in Firebase Console.',
        };
      }
    },
    [user, isDemoMode, profile?.photoUrl, saveProfile]
  );

  const upsertRoutine = useCallback(
    async (data: Omit<RoutinePlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `rtn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const item: RoutinePlan = { ...data, id, ownerId: 'demo_user' };
        setRoutines((prev) => (existingId ? prev.map((r) => (r.id === id ? item : r)) : [item, ...prev]));
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `rtn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const docPath = `users/${user.uid}/routines/${id}`;
      const payload = {
        ownerId: user.uid,
        title: clampStr(data.title, VALIDATION_LIMITS.TITLE_MAX) || 'My Routine',
        description: clampStr(data.description, VALIDATION_LIMITS.ROUTINE_DESC_MAX),
        scheduleType: data.scheduleType,
        active: Boolean(data.active),
        colorTag: clampStr(data.colorTag, VALIDATION_LIMITS.COLOR_TAG_MAX) || '#7c5dfa',
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'routines', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'routines', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode]
  );

  const deleteRoutine = useCallback(
    async (routineId: string) => {
      if (isDemoMode && !user) {
        setRoutines((prev) => prev.filter((r) => r.id !== routineId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'routines', routineId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/routines/${routineId}`);
      }
    },
    [user, isDemoMode]
  );

  const upsertActivity = useCallback(
    async (data: Omit<RoutineActivity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const linkedRemId = existingId ? sanitizeId(`rem_act_${existingId}`) : '';
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const remId = sanitizeId(`rem_act_${id}`);
        const item: RoutineActivity = {
          ...data,
          id,
          ownerId: 'demo_user',
        };
        setActivities((prev) => (existingId ? prev.map((a) => (a.id === id ? item : a)) : [...prev, item]));
        setReminders((prev) => {
          const exists = prev.find((r) => r.id === remId);
          if (data.reminderEnabled && !data.paused) {
            const nextRem: SmartReminder = {
              id: remId,
              ownerId: 'demo_user',
              title: data.title,
              message: exists?.message || buildActivityReminderMessage(data.title, data.startTime, data.reminderMinutesBefore ?? 5),
              time: computeActivityReminderTime(data.startTime, data.reminderMinutesBefore ?? 5),
              date: data.repeatFrequency === 'once' ? data.date || '' : '',
              repeat: mapActivityRepeatToReminder(data.repeatFrequency),
              weekdays: data.weekdays || [],
              timezone: resolveUserTimeZone(profile?.timezone),
              sound: exists?.sound || profile?.reminderSound || 'chime',
              enabled: true,
              snoozedUntil: '',
              status: 'scheduled',
              sourceType: 'activity',
              sourceId: id,
            };
            return exists ? prev.map((r) => (r.id === remId ? nextRem : r)) : [...prev, nextRem];
          }
          return prev.filter((r) => r.id !== remId);
        });
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const remId = linkedRemId || sanitizeId(`rem_act_${id}`);
      const docPath = `users/${user.uid}/activities/${id}`;
      const payload = {
        ownerId: user.uid,
        routineId: data.routineId ? sanitizeId(data.routineId) : '',
        title: clampStr(data.title, VALIDATION_LIMITS.TITLE_MAX) || 'Activity',
        description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
        category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Custom',
        startTime: data.startTime,
        endTime: data.endTime,
        date: data.date || '',
        repeatFrequency: data.repeatFrequency,
        weekdays: Array.isArray(data.weekdays) ? data.weekdays.slice(0, 7) : [],
        reminderEnabled: Boolean(data.reminderEnabled),
        reminderMinutesBefore: Math.max(0, Math.min(120, Math.round(data.reminderMinutesBefore ?? 0))),
        priority: data.priority,
        notes: clampStr(data.notes, VALIDATION_LIMITS.NOTES_MAX),
        requirePhotoProof: Boolean(data.requirePhotoProof),
        paused: Boolean(data.paused),
        order: Math.max(0, Math.min(5000, Math.round(data.order ?? activities.length))),
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'activities', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'activities', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // Synchronize activity-linked smart reminder automatically
        const existingLinked = reminders.find((r) => r.id === remId);
        if (payload.reminderEnabled && !payload.paused) {
          const remTime = computeActivityReminderTime(payload.startTime, payload.reminderMinutesBefore);
          const remRepeat = mapActivityRepeatToReminder(payload.repeatFrequency);
          const remMsg = clampStr(
            existingLinked?.message ||
              buildActivityReminderMessage(payload.title, payload.startTime, payload.reminderMinutesBefore),
            400
          );
          const remRef = doc(db, 'users', user.uid, 'reminders', remId);
          if (existingLinked) {
            await updateDoc(remRef, {
              title: clampStr(payload.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Reminder',
              message: remMsg,
              time: remTime,
              date: remRepeat === 'once' ? payload.date : '',
              repeat: remRepeat,
              weekdays: payload.weekdays,
              timezone: resolveUserTimeZone(profile?.timezone),
              enabled: true,
              status: 'scheduled',
              snoozedUntil: '',
              lastDeliveredKey: '',
              lastDeliveryStatus: 'pending',
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(remRef, {
              ownerId: user.uid,
              title: clampStr(payload.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Reminder',
              message: remMsg,
              time: remTime,
              date: remRepeat === 'once' ? payload.date : '',
              repeat: remRepeat,
              weekdays: payload.weekdays,
              timezone: resolveUserTimeZone(profile?.timezone),
              sound: profile?.reminderSound || 'chime',
              enabled: true,
              snoozedUntil: '',
              status: 'scheduled',
              sourceType: 'activity',
              sourceId: id,
              lastDeliveryStatus: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else if (existingLinked) {
          await deleteDoc(doc(db, 'users', user.uid, 'reminders', remId)).catch(() => undefined);
        }

        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode, activities.length, reminders, profile?.timezone, profile?.reminderSound]
  );

  const applyRoutineTemplate = useCallback(
    async (template: RoutineTemplate) => {
      const routineId = sanitizeId(`rtn_${template.id}_${Date.now().toString(36)}`);
      if (isDemoMode && !user) {
        const plan: RoutinePlan = {
          id: routineId,
          ownerId: 'demo_user',
          title: template.name,
          description: template.summary,
          scheduleType: 'daily',
          active: true,
          colorTag: '#7c5dfa',
        };
        setRoutines((prev) => [plan, ...prev]);
        const additions: RoutineActivity[] = template.activities.map((item, idx) => ({
          id: `act_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          ownerId: 'demo_user',
          routineId,
          title: item.title,
          description: item.description,
          category: item.category,
          startTime: item.startTime,
          endTime: item.endTime,
          date: '',
          repeatFrequency: item.repeatFrequency,
          weekdays: [],
          reminderEnabled: true,
          reminderMinutesBefore: 5,
          priority: item.priority,
          notes: '',
          requirePhotoProof: item.requirePhotoProof,
          paused: false,
          order: activities.length + idx,
        }));
        const linkedReminders: SmartReminder[] = additions.map((act) => ({
          id: sanitizeId(`rem_act_${act.id}`),
          ownerId: 'demo_user',
          title: act.title,
          message: buildActivityReminderMessage(act.title, act.startTime, 5),
          time: computeActivityReminderTime(act.startTime, 5),
          date: '',
          repeat: mapActivityRepeatToReminder(act.repeatFrequency),
          weekdays: [],
          timezone: resolveUserTimeZone(profile?.timezone),
          sound: profile?.reminderSound || 'chime',
          enabled: true,
          snoozedUntil: '',
          status: 'scheduled',
          sourceType: 'activity',
          sourceId: act.id,
        }));
        setActivities((prev) => [...prev, ...additions]);
        setReminders((prev) => [...prev, ...linkedReminders]);
        return;
      }
      if (!user) return;
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', user.uid, 'routines', routineId), {
        ownerId: user.uid,
        title: clampStr(template.name, VALIDATION_LIMITS.TITLE_MAX),
        description: clampStr(template.summary, VALIDATION_LIMITS.ROUTINE_DESC_MAX),
        scheduleType: 'daily',
        active: true,
        colorTag: '#7c5dfa',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      template.activities.forEach((item, idx) => {
        const id = `act_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
        const remId = sanitizeId(`rem_act_${id}`);
        batch.set(doc(db, 'users', user.uid, 'activities', id), {
          ownerId: user.uid,
          routineId,
          title: clampStr(item.title, VALIDATION_LIMITS.TITLE_MAX),
          description: clampStr(item.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
          category: item.category,
          startTime: item.startTime,
          endTime: item.endTime,
          date: '',
          repeatFrequency: item.repeatFrequency,
          weekdays: [],
          reminderEnabled: true,
          reminderMinutesBefore: 5,
          priority: item.priority,
          notes: '',
          requirePhotoProof: item.requirePhotoProof,
          paused: false,
          order: activities.length + idx,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', user.uid, 'reminders', remId), {
          ownerId: user.uid,
          title: clampStr(item.title, VALIDATION_LIMITS.GOAL_TITLE_MAX),
          message: clampStr(buildActivityReminderMessage(item.title, item.startTime, 5), 400),
          time: computeActivityReminderTime(item.startTime, 5),
          date: '',
          repeat: mapActivityRepeatToReminder(item.repeatFrequency),
          weekdays: [],
          timezone: resolveUserTimeZone(profile?.timezone),
          sound: profile?.reminderSound || 'chime',
          enabled: true,
          snoozedUntil: '',
          status: 'scheduled',
          sourceType: 'activity',
          sourceId: id,
          lastDeliveryStatus: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/activities`);
      }
    },
    [user, isDemoMode, activities.length, profile?.timezone, profile?.reminderSound]
  );

  const deleteActivity = useCallback(
    async (activityId: string) => {
      const remId = sanitizeId(`rem_act_${activityId}`);
      if (isDemoMode && !user) {
        setActivities((prev) => prev.filter((a) => a.id !== activityId));
        setReminders((prev) => prev.filter((r) => r.id !== remId && r.sourceId !== activityId));
        return;
      }
      if (!user) return;
      const docPath = `users/${user.uid}/activities/${activityId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'activities', activityId));
        await deleteDoc(doc(db, 'users', user.uid, 'reminders', remId)).catch(() => undefined);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user, isDemoMode]
  );

  const setActivityCompletion = useCallback(
    async (
      activity: RoutineActivity,
      dateKey: string,
      status: CompletionStatus,
      extra?: { note?: string; photoProofId?: string; rescheduledTo?: string }
    ) => {
      const nowIso = new Date().toISOString();
      const isCompletedStatus = status === 'completed_with_photo' || status === 'completed_without_photo';
      const completedAtVal = isCompletedStatus ? nowIso : '';

      if (isDemoMode && !user) {
        const compId = sanitizeId(`${activity.id}_${dateKey}`);
        setCompletions((prev) => {
          const exists = prev.find((c) => c.id === compId);
          if (exists) {
            return prev.map((c) =>
              c.id === compId
                ? {
                    ...c,
                    status,
                    note: extra?.note ?? c.note,
                    photoProofId: extra?.photoProofId ?? c.photoProofId,
                    rescheduledTo: extra?.rescheduledTo ?? c.rescheduledTo,
                    completedAt: isCompletedStatus ? completedAtVal : '',
                    updatedAt: nowIso,
                  }
                : c
            );
          }
          return [
            ...prev,
            {
              id: compId,
              ownerId: 'demo_user',
              activityId: activity.id,
              activityTitle: activity.title,
              category: activity.category,
              date: dateKey,
              status,
              note: extra?.note || '',
              photoProofId: extra?.photoProofId || '',
              rescheduledTo: extra?.rescheduledTo || '',
              completedAt: completedAtVal,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          ];
        });
        return;
      }
      if (!user) return;
      const compId = sanitizeId(`${activity.id}_${dateKey}`);
      const docPath = `users/${user.uid}/completions/${compId}`;
      try {
        const existingComp = completions.find((c) => c.id === compId);
        if (existingComp) {
          await updateDoc(doc(db, 'users', user.uid, 'completions', compId), {
            status,
            note: clampStr(extra?.note ?? existingComp.note, 500),
            photoProofId: extra?.photoProofId ?? existingComp.photoProofId ?? '',
            rescheduledTo: extra?.rescheduledTo ?? existingComp.rescheduledTo ?? '',
            completedAt: isCompletedStatus ? completedAtVal : '',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'completions', compId), {
            ownerId: user.uid,
            activityId: activity.id,
            activityTitle: clampStr(activity.title, VALIDATION_LIMITS.TITLE_MAX),
            category: clampStr(activity.category, VALIDATION_LIMITS.CATEGORY_MAX),
            date: dateKey,
            status,
            note: clampStr(extra?.note, 500),
            photoProofId: extra?.photoProofId || '',
            rescheduledTo: extra?.rescheduledTo || '',
            completedAt: completedAtVal,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    },
    [user, isDemoMode, completions]
  );

  const upsertTask = useCallback(
    async (data: Omit<TodoTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const parseTaskReminder = (raw?: string): { date: string; time: string } | null => {
        if (!raw) return null;
        const m = raw.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)/);
        if (!m) return null;
        return { date: m[1], time: `${m[2]}:${m[3]}` };
      };
      const remSchedule = parseTaskReminder(data.reminderAt);
      const isActiveTask = data.status !== 'completed' && data.status !== 'archived' && data.status !== 'skipped';

      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const remId = sanitizeId(`rem_tsk_${id}`);
        const item: TodoTask = { ...data, id, ownerId: 'demo_user' };
        setTasks((prev) => (existingId ? prev.map((t) => (t.id === id ? item : t)) : [item, ...prev]));
        setReminders((prev) => {
          const exists = prev.find((r) => r.id === remId);
          if (remSchedule && isActiveTask) {
            const nextRem: SmartReminder = {
              id: remId,
              ownerId: 'demo_user',
              title: data.title,
              message: exists?.message || `Task due: "${data.title}"`,
              time: remSchedule.time,
              date: remSchedule.date,
              repeat: 'once',
              weekdays: [],
              timezone: resolveUserTimeZone(profile?.timezone),
              sound: exists?.sound || profile?.reminderSound || 'chime',
              enabled: true,
              snoozedUntil: '',
              status: 'scheduled',
              sourceType: 'task',
              sourceId: id,
            };
            return exists ? prev.map((r) => (r.id === remId ? nextRem : r)) : [...prev, nextRem];
          }
          if (exists && !isActiveTask) {
            return prev.map((r) => (r.id === remId ? { ...r, status: 'completed', enabled: false } : r));
          }
          return prev.filter((r) => r.id !== remId);
        });
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const remId = sanitizeId(`rem_tsk_${id}`);
      const docPath = `users/${user.uid}/tasks/${id}`;
      const payload = {
        ownerId: user.uid,
        title: clampStr(data.title, VALIDATION_LIMITS.TASK_TITLE_MAX) || 'Task',
        description: clampStr(data.description, VALIDATION_LIMITS.TASK_DESCRIPTION_MAX),
        deadline: clampStr(data.deadline, 30),
        priority: data.priority,
        category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Personal',
        status: data.status,
        subtasks: Array.isArray(data.subtasks) ? data.subtasks.slice(0, 20) : [],
        reminderAt: clampStr(data.reminderAt, 40),
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'tasks', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'tasks', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const existingLinked = reminders.find((r) => r.id === remId);
        const remRef = doc(db, 'users', user.uid, 'reminders', remId);
        if (remSchedule && isActiveTask) {
          const remMsg = clampStr(existingLinked?.message || `Task reminder: ${payload.title}`, 400);
          if (existingLinked) {
            await updateDoc(remRef, {
              title: clampStr(payload.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Task Reminder',
              message: remMsg,
              time: remSchedule.time,
              date: remSchedule.date,
              timezone: resolveUserTimeZone(profile?.timezone),
              enabled: true,
              status: 'scheduled',
              snoozedUntil: '',
              lastDeliveredKey: '',
              lastDeliveryStatus: 'pending',
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(remRef, {
              ownerId: user.uid,
              title: clampStr(payload.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Task Reminder',
              message: remMsg,
              time: remSchedule.time,
              date: remSchedule.date,
              repeat: 'once',
              weekdays: [],
              timezone: resolveUserTimeZone(profile?.timezone),
              sound: profile?.reminderSound || 'chime',
              enabled: true,
              snoozedUntil: '',
              status: 'scheduled',
              sourceType: 'task',
              sourceId: id,
              lastDeliveryStatus: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else if (existingLinked && !isActiveTask) {
          await updateDoc(remRef, {
            status: 'completed',
            enabled: false,
            snoozedUntil: '',
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        } else if (existingLinked && !remSchedule) {
          await deleteDoc(remRef).catch(() => undefined);
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode, reminders, profile?.timezone, profile?.reminderSound]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const remId = sanitizeId(`rem_tsk_${taskId}`);
      if (isDemoMode && !user) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        setReminders((prev) => prev.filter((r) => r.id !== remId && r.sourceId !== taskId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
        await deleteDoc(doc(db, 'users', user.uid, 'reminders', remId)).catch(() => undefined);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
      }
    },
    [user, isDemoMode]
  );

  const upsertGoal = useCallback(
    async (data: Omit<GoalItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `gol_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const targetVal = Math.max(1, Number(data.targetValue) || 1);
        const currVal = Math.max(0, Number(data.currentValue) || 0);
        const item: GoalItem = {
          ...data,
          id,
          ownerId: 'demo_user',
          targetValue: targetVal,
          currentValue: currVal,
          completed: Boolean(data.completed || currVal >= targetVal),
        };
        setGoals((prev) => (existingId ? prev.map((g) => (g.id === id ? item : g)) : [item, ...prev]));
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `gol_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const docPath = `users/${user.uid}/goals/${id}`;
      const targetVal = Math.max(1, Math.min(1000000, Number(data.targetValue) || 1));
      const currVal = Math.max(0, Math.min(1000000, Number(data.currentValue) || 0));
      const payload = {
        ownerId: user.uid,
        title: clampStr(data.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Goal',
        description: clampStr(data.description, VALIDATION_LIMITS.DESCRIPTION_MAX),
        category: data.category,
        timeframe: data.timeframe,
        targetValue: targetVal,
        currentValue: currVal,
        unit: clampStr(data.unit, VALIDATION_LIMITS.UNIT_MAX) || 'units',
        deadline: clampStr(data.deadline, 30),
        reminderEnabled: Boolean(data.reminderEnabled),
        completed: Boolean(data.completed || currVal >= targetVal),
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'goals', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'goals', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (isDemoMode && !user) {
        setGoals((prev) => prev.filter((g) => g.id !== goalId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'goals', goalId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/goals/${goalId}`);
      }
    },
    [user, isDemoMode]
  );

  const upsertHabit = useCallback(
    async (data: Omit<HabitItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `hab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const item: HabitItem = { ...data, id, ownerId: 'demo_user' };
        setHabits((prev) => (existingId ? prev.map((h) => (h.id === id ? item : h)) : [item, ...prev]));
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `hab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const docPath = `users/${user.uid}/habits/${id}`;
      const payload = {
        ownerId: user.uid,
        title: clampStr(data.title, VALIDATION_LIMITS.TITLE_MAX) || 'Habit',
        category: clampStr(data.category, VALIDATION_LIMITS.CATEGORY_MAX) || 'Health',
        frequency: data.frequency,
        targetDaysPerWeek: Math.max(1, Math.min(7, Math.round(data.targetDaysPerWeek ?? 7))),
        streak: Math.max(0, Math.round(data.streak ?? 0)),
        bestStreak: Math.max(0, Math.round(data.bestStreak ?? 0)),
        completedDates: Array.isArray(data.completedDates) ? data.completedDates.slice(-366) : [],
        lastCompletedDate: data.lastCompletedDate || '',
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'habits', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'habits', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode]
  );

  const toggleHabitDate = useCallback(
    async (habit: HabitItem, dateKey: string) => {
      const dates = new Set(habit.completedDates || []);
      if (dates.has(dateKey)) {
        dates.delete(dateKey);
      } else {
        dates.add(dateKey);
      }
      const sorted = Array.from(dates).sort().slice(-366);
      let streak = 0;
      let cursor = getTodayKey();
      if (!dates.has(cursor)) {
        cursor = addDaysToKey(cursor, -1);
      }
      while (dates.has(cursor)) {
        streak += 1;
        cursor = addDaysToKey(cursor, -1);
      }
      const bestStreak = Math.max(habit.bestStreak || 0, streak);
      if (isDemoMode && !user) {
        setHabits((prev) =>
          prev.map((h) =>
            h.id === habit.id
              ? { ...h, completedDates: sorted, streak, bestStreak, lastCompletedDate: sorted[sorted.length - 1] || '' }
              : h
          )
        );
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'habits', habit.id), {
          completedDates: sorted,
          streak,
          bestStreak,
          lastCompletedDate: sorted[sorted.length - 1] || '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/habits/${habit.id}`);
      }
    },
    [user, isDemoMode]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (isDemoMode && !user) {
        setHabits((prev) => prev.filter((h) => h.id !== habitId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'habits', habitId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/habits/${habitId}`);
      }
    },
    [user, isDemoMode]
  );

  const upsertReminder = useCallback(
    async (data: Omit<SmartReminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const tz = resolveUserTimeZone(data.timezone || profile?.timezone);
      const weekdays =
        data.repeat === 'custom' && Array.isArray(data.weekdays)
          ? data.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 7)
          : [];
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `rem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const item: SmartReminder = {
          ...data,
          weekdays,
          timezone: tz,
          id,
          ownerId: 'demo_user',
        };
        setReminders((prev) => (existingId ? prev.map((r) => (r.id === id ? item : r)) : [...prev, item]));
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `rem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const docPath = `users/${user.uid}/reminders/${id}`;
      const payload = {
        ownerId: user.uid,
        title: clampStr(data.title, VALIDATION_LIMITS.GOAL_TITLE_MAX) || 'Reminder',
        message: clampStr(data.message, 400),
        time: data.time,
        date: data.date || '',
        repeat: data.repeat,
        weekdays,
        timezone: clampStr(tz, 80),
        sound: data.sound,
        enabled: Boolean(data.enabled),
        snoozedUntil: data.snoozedUntil || '',
        status: data.status,
        sourceType: data.sourceType || 'manual',
        sourceId: data.sourceId || '',
        lastDeliveredKey: clampStr(data.lastDeliveredKey, VALIDATION_LIMITS.LAST_DELIVERED_KEY_MAX),
        lastDeliveredAt: clampStr(data.lastDeliveredAt, 40),
        lastDeliveryStatus: data.lastDeliveryStatus || 'pending',
        lastFailureReason: clampStr(data.lastFailureReason, VALIDATION_LIMITS.FAILURE_REASON_MAX),
        missedCount: Math.max(0, Math.min(10000, Math.round(data.missedCount ?? 0))),
      };
      try {
        if (existingId) {
          const { ownerId: _o, sourceType: _st, sourceId: _si, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'reminders', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'reminders', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode, profile?.timezone]
  );

  const addNotificationEntry = useCallback(
    async (title: string, body: string, type: NotificationEntry['type'], actionTaken?: string) => {
      if (isDemoMode && !user) {
        const id = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setNotifications((prev) => [
          { id, ownerId: 'demo_user', title: clampStr(title, 140), body: clampStr(body, 400), type, read: false, actionTaken },
          ...prev,
        ]);
        return;
      }
      if (!user || !user.emailVerified) return;
      const id = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'notifications', id), {
          ownerId: user.uid,
          title: clampStr(title, 140),
          body: clampStr(body, 400),
          type,
          read: false,
          actionTaken: clampStr(actionTaken, 40),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking notification log
      }
    },
    [user, isDemoMode]
  );

  const snoozeReminder = useCallback(
    async (reminder: SmartReminder, minutes: number) => {
      const snoozeDate = new Date(Date.now() + minutes * 60000);
      const clock = getZonedClock(snoozeDate, reminder.timezone || profile?.timezone);
      const safeTitle =
        reminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
          ? 'DayMate Personal Check-in'
          : reminder.title;
      if (isDemoMode && !user) {
        setReminders((prev) =>
          prev.map((r) =>
            r.id === reminder.id
              ? {
                  ...r,
                  status: 'snoozed',
                  enabled: true,
                  snoozedUntil: snoozeDate.toISOString(),
                  lastDeliveryStatus: 'pending',
                  lastFailureReason: '',
                }
              : r
          )
        );
        await addNotificationEntry(safeTitle, `Snoozed for ${minutes} min (next at ${clock.hhmm})`, 'reminder', 'snoozed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'reminders', reminder.id), {
          status: 'snoozed',
          enabled: true,
          snoozedUntil: snoozeDate.toISOString(),
          lastDeliveryStatus: 'pending',
          lastFailureReason: '',
          updatedAt: serverTimestamp(),
        });
        await addNotificationEntry(safeTitle, `Snoozed for ${minutes} min (next at ${clock.hhmm})`, 'reminder', 'snoozed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${reminder.id}`);
      }
    },
    [user, isDemoMode, addNotificationEntry, profile?.timezone, profile?.cycleAllowNotificationDetails]
  );

  const completeReminder = useCallback(
    async (reminder: SmartReminder) => {
      const now = new Date();
      const clock = getZonedClock(now, reminder.timezone || profile?.timezone);
      const occurrenceKey = getOccurrenceKey(reminder, clock.dateKey);
      const maskCycle = reminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails;
      const safeTitle = maskCycle ? 'DayMate Personal Check-in' : reminder.title;
      const safeBody = maskCycle ? 'Marked done' : reminder.message || 'Marked done';

      firedKeysRef.current.add(`${reminder.id}_${occurrenceKey}`);
      savePersistedFiredKeys(firedStorageKey, firedKeysRef.current);

      if (isDemoMode && !user) {
        setReminders((prev) =>
          prev.map((r) =>
            r.id === reminder.id
              ? {
                  ...r,
                  status: reminder.repeat === 'once' ? 'completed' : 'scheduled',
                  snoozedUntil: '',
                  enabled: reminder.repeat === 'once' ? false : r.enabled,
                  lastDeliveredKey: occurrenceKey,
                  lastDeliveredAt: now.toISOString(),
                  lastDeliveryStatus: 'sent',
                  lastFailureReason: '',
                }
              : r
          )
        );
        if (reminder.sourceType === 'task' && reminder.sourceId) {
          setTasks((prev) => prev.map((t) => (t.id === reminder.sourceId ? { ...t, status: 'completed' } : t)));
        } else if (reminder.sourceType === 'activity' && reminder.sourceId) {
          const act = activities.find((a) => a.id === reminder.sourceId);
          if (act) await setActivityCompletion(act, clock.dateKey, 'completed_without_photo');
        }
        await addNotificationEntry(safeTitle, safeBody, 'reminder', 'completed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'reminders', reminder.id), {
          status: reminder.repeat === 'once' ? 'completed' : 'scheduled',
          snoozedUntil: '',
          enabled: reminder.repeat === 'once' ? false : reminder.enabled,
          lastDeliveredKey: occurrenceKey,
          lastDeliveredAt: now.toISOString(),
          lastDeliveryStatus: 'sent',
          lastFailureReason: '',
          updatedAt: serverTimestamp(),
        });
        if (reminder.sourceType === 'task' && reminder.sourceId) {
          const linkedTask = tasks.find((t) => t.id === reminder.sourceId);
          if (linkedTask && linkedTask.status !== 'completed') {
            await updateDoc(doc(db, 'users', user.uid, 'tasks', linkedTask.id), {
              status: 'completed',
              updatedAt: serverTimestamp(),
            }).catch(() => undefined);
          }
        } else if (reminder.sourceType === 'activity' && reminder.sourceId) {
          const linkedAct = activities.find((a) => a.id === reminder.sourceId);
          if (linkedAct) {
            await setActivityCompletion(linkedAct, clock.dateKey, 'completed_without_photo').catch(() => undefined);
          }
        }
        await addNotificationEntry(safeTitle, safeBody, 'reminder', 'completed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${reminder.id}`);
      }
    },
    [user, isDemoMode, addNotificationEntry, profile?.timezone, profile?.cycleAllowNotificationDetails, firedStorageKey, tasks, activities, setActivityCompletion]
  );

  const rescheduleReminder = useCallback(
    async (reminder: SmartReminder, newTime: string, newDate?: string) => {
      const nextDate = newDate !== undefined ? newDate : reminder.date || '';
      const tz = resolveUserTimeZone(reminder.timezone || profile?.timezone);
      const safeTitle =
        reminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
          ? 'DayMate Personal Check-in'
          : reminder.title;
      if (isDemoMode && !user) {
        setReminders((prev) =>
          prev.map((r) =>
            r.id === reminder.id
              ? {
                  ...r,
                  time: newTime,
                  date: nextDate,
                  snoozedUntil: '',
                  status: 'scheduled',
                  enabled: true,
                  timezone: tz,
                  lastDeliveredKey: '',
                  lastDeliveryStatus: 'pending',
                  lastFailureReason: '',
                }
              : r
          )
        );
        await addNotificationEntry(
          safeTitle,
          `Rescheduled to ${newTime}${nextDate ? ` on ${nextDate}` : ''}`,
          'reminder',
          'rescheduled'
        );
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'reminders', reminder.id), {
          time: newTime,
          date: nextDate,
          snoozedUntil: '',
          status: 'scheduled',
          enabled: true,
          timezone: clampStr(tz, 80),
          lastDeliveredKey: '',
          lastDeliveryStatus: 'pending',
          lastFailureReason: '',
          updatedAt: serverTimestamp(),
        });
        await addNotificationEntry(
          safeTitle,
          `Rescheduled to ${newTime}${nextDate ? ` on ${nextDate}` : ''}`,
          'reminder',
          'rescheduled'
        );
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${reminder.id}`);
      }
    },
    [user, isDemoMode, addNotificationEntry, profile?.timezone, profile?.cycleAllowNotificationDetails]
  );

  const dismissReminder = useCallback(
    async (reminder: SmartReminder) => {
      const now = new Date();
      const clock = getZonedClock(now, reminder.timezone || profile?.timezone);
      const occurrenceKey = getOccurrenceKey(reminder, clock.dateKey);
      const safeTitle =
        reminder.sourceType === 'cycle' && !profile?.cycleAllowNotificationDetails
          ? 'DayMate Personal Check-in'
          : reminder.title;
      firedKeysRef.current.add(`${reminder.id}_${occurrenceKey}`);
      savePersistedFiredKeys(firedStorageKey, firedKeysRef.current);

      if (isDemoMode && !user) {
        setReminders((prev) =>
          prev.map((r) =>
            r.id === reminder.id
              ? {
                  ...r,
                  status: reminder.repeat === 'once' ? 'dismissed' : 'scheduled',
                  enabled: reminder.repeat === 'once' ? false : r.enabled,
                  snoozedUntil: '',
                  lastDeliveredKey: occurrenceKey,
                  lastDeliveredAt: now.toISOString(),
                  lastDeliveryStatus: 'sent',
                  lastFailureReason: '',
                }
              : r
          )
        );
        await addNotificationEntry(safeTitle, 'Dismissed from Reminder Center', 'reminder', 'dismissed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'reminders', reminder.id), {
          status: reminder.repeat === 'once' ? 'dismissed' : 'scheduled',
          enabled: reminder.repeat === 'once' ? false : reminder.enabled,
          snoozedUntil: '',
          lastDeliveredKey: occurrenceKey,
          lastDeliveredAt: now.toISOString(),
          lastDeliveryStatus: 'sent',
          lastFailureReason: '',
          updatedAt: serverTimestamp(),
        });
        await addNotificationEntry(safeTitle, 'Dismissed from Reminder Center', 'reminder', 'dismissed');
        setActiveDueReminder((curr) => (curr?.id === reminder.id ? null : curr));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${reminder.id}`);
      }
    },
    [user, isDemoMode, addNotificationEntry, profile?.timezone, profile?.cycleAllowNotificationDetails, firedStorageKey]
  );

  const deleteReminder = useCallback(
    async (reminderId: string) => {
      if (isDemoMode && !user) {
        setReminders((prev) => prev.filter((r) => r.id !== reminderId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'reminders', reminderId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/reminders/${reminderId}`);
      }
    },
    [user, isDemoMode]
  );

  const uploadPhotoProof = useCallback(
    async (
      file: File,
      meta: { activityId?: string; activityTitle: string; category: string; caption?: string; date: string }
    ) => {
      if (!user && !isDemoMode) throw new Error('Sign in required to save a completion photo.');
      const check = validateImageFile(file, 'proof');
      if (!check.valid) throw new Error(check.error || 'Please choose a valid image file.');

      const { blob, dataUrl } = await compressImageFile(file, 1080, 0.82);
      if (blob.size > PROOF_COMPRESSED_MAX_BYTES) {
        throw new Error('Compressed photo exceeds the 5 MB Firebase Storage limit. Please choose a smaller photo.');
      }

      const proofId = `prf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();

      if (isDemoMode && !user) {
        await saveLocalPhoto(proofId, dataUrl);
        setProofs((prev) => [
          {
            id: proofId,
            ownerId: 'demo_user',
            activityId: meta.activityId || '',
            activityTitle: clampStr(meta.activityTitle, 140) || 'Activity Completion Photo',
            category: clampStr(meta.category, 50) || 'Custom',
            caption: clampStr(meta.caption, VALIDATION_LIMITS.CAPTION_MAX),
            date: meta.date,
            imageUrl: `local://${proofId}`,
            mimeType: 'image/jpeg',
            sizeBytes: blob.size,
            sharedPublicly: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ...prev,
        ]);
        return { proofId };
      }

      const storagePath = `users/${user!.uid}/proofs/${proofId}.jpg`;
      let imageUrl = '';
      let usedLocalFallback = false;
      let storageWarning: string | undefined;

      try {
        const storageRef = ref(storage, storagePath);
        await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
        imageUrl = await getDownloadURL(storageRef);
      } catch {
        await saveLocalPhoto(proofId, dataUrl);
        imageUrl = `local://${proofId}`;
        usedLocalFallback = true;
        storageWarning =
          'Saved in your browser storage. Deploy storage.rules in Firebase Console to enable cloud photo sync across devices.';
      }

      try {
        await setDoc(doc(db, 'users', user!.uid, 'proofs', proofId), {
          ownerId: user!.uid,
          activityId: meta.activityId ? sanitizeId(meta.activityId) : '',
          activityTitle: clampStr(meta.activityTitle, 140) || 'Activity Completion Photo',
          category: clampStr(meta.category, 50) || 'Custom',
          caption: clampStr(meta.caption, VALIDATION_LIMITS.CAPTION_MAX),
          date: meta.date,
          storagePath: usedLocalFallback ? '' : storagePath,
          imageUrl: clampStr(imageUrl, 2000),
          mimeType: 'image/jpeg',
          sizeBytes: blob.size,
          sharedPublicly: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user!.uid}/proofs/${proofId}`);
      }

      return { proofId, storageWarning };
    },
    [user, isDemoMode]
  );

  const replacePhotoProof = useCallback(
    async (proof: PhotoProof, file: File, caption?: string) => {
      if (!user && !isDemoMode) throw new Error('Sign in required to replace a completion photo.');
      const check = validateImageFile(file, 'proof');
      if (!check.valid) throw new Error(check.error || 'Please choose a valid image file.');

      const { blob, dataUrl } = await compressImageFile(file, 1080, 0.82);
      if (blob.size > PROOF_COMPRESSED_MAX_BYTES) {
        throw new Error('Compressed photo exceeds the 5 MB Firebase Storage limit. Please choose a smaller photo.');
      }

      const nowIso = new Date().toISOString();
      const nextCaption = caption !== undefined ? clampStr(caption, VALIDATION_LIMITS.CAPTION_MAX) : proof.caption || '';

      if (isDemoMode && !user) {
        await saveLocalPhoto(proof.id, dataUrl);
        setProofs((prev) =>
          prev.map((p) =>
            p.id === proof.id
              ? {
                  ...p,
                  imageUrl: `local://${proof.id}`,
                  mimeType: 'image/jpeg',
                  sizeBytes: blob.size,
                  caption: nextCaption,
                  updatedAt: nowIso,
                }
              : p
          )
        );
        return {};
      }

      const versionedPath = `users/${user!.uid}/proofs/${sanitizeId(proof.id)}_v${Date.now()}.jpg`;
      let imageUrl = '';
      let usedLocalFallback = false;
      let storageWarning: string | undefined;

      try {
        const storageRef = ref(storage, versionedPath);
        await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
        imageUrl = await getDownloadURL(storageRef);
      } catch {
        await saveLocalPhoto(proof.id, dataUrl);
        imageUrl = `local://${proof.id}`;
        usedLocalFallback = true;
        storageWarning =
          'Replacement saved in your browser storage. Deploy storage.rules in Firebase Console for cloud sync.';
      }

      const oldStoragePath = proof.storagePath;
      try {
        await updateDoc(doc(db, 'users', user!.uid, 'proofs', proof.id), {
          storagePath: usedLocalFallback ? '' : versionedPath,
          imageUrl: clampStr(imageUrl, 2000),
          mimeType: 'image/jpeg',
          sizeBytes: blob.size,
          caption: nextCaption,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user!.uid}/proofs/${proof.id}`);
      }

      if (!usedLocalFallback && oldStoragePath && oldStoragePath !== versionedPath) {
        deleteObject(ref(storage, oldStoragePath)).catch(() => undefined);
      }
      if (!usedLocalFallback) {
        await deleteLocalPhoto(proof.id);
      }

      return { storageWarning };
    },
    [user, isDemoMode]
  );

  const updatePhotoProofCaption = useCallback(
    async (
      proofId: string,
      caption: string,
      sharedPublicly?: boolean,
      meta?: { activityId?: string; activityTitle?: string; category?: string; date?: string }
    ) => {
      const nowIso = new Date().toISOString();
      if (isDemoMode && !user) {
        setProofs((prev) =>
          prev.map((p) =>
            p.id === proofId
              ? {
                  ...p,
                  caption: clampStr(caption, VALIDATION_LIMITS.CAPTION_MAX),
                  sharedPublicly: sharedPublicly !== undefined ? Boolean(sharedPublicly) : p.sharedPublicly,
                  activityId: meta?.activityId !== undefined ? meta.activityId : p.activityId,
                  activityTitle:
                    meta?.activityTitle !== undefined ? clampStr(meta.activityTitle, 140) || p.activityTitle : p.activityTitle,
                  category: meta?.category !== undefined ? clampStr(meta.category, 50) || p.category : p.category,
                  date: meta?.date !== undefined ? meta.date : p.date,
                  updatedAt: nowIso,
                }
              : p
          )
        );
        return;
      }
      if (!user) return;
      const patch: Record<string, unknown> = {
        caption: clampStr(caption, VALIDATION_LIMITS.CAPTION_MAX),
        updatedAt: serverTimestamp(),
      };
      if (sharedPublicly !== undefined) {
        patch.sharedPublicly = Boolean(sharedPublicly);
      }
      if (meta?.activityId !== undefined) {
        patch.activityId = meta.activityId ? sanitizeId(meta.activityId) : '';
      }
      if (meta?.activityTitle !== undefined) {
        patch.activityTitle = clampStr(meta.activityTitle, 140);
      }
      if (meta?.category !== undefined) {
        patch.category = clampStr(meta.category, 50);
      }
      if (meta?.date !== undefined) {
        patch.date = meta.date;
      }
      try {
        await updateDoc(doc(db, 'users', user.uid, 'proofs', proofId), patch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/proofs/${proofId}`);
      }
    },
    [user, isDemoMode]
  );

  const deletePhotoProof = useCallback(
    async (proof: PhotoProof) => {
      const nowIso = new Date().toISOString();
      const linkedCompletions = completions.filter((c) => c.photoProofId === proof.id);

      if (isDemoMode && !user) {
        await deleteLocalPhoto(proof.id);
        setProofs((prev) => prev.filter((p) => p.id !== proof.id));
        if (linkedCompletions.length > 0) {
          setCompletions((prev) =>
            prev.map((c) =>
              c.photoProofId === proof.id
                ? { ...c, status: 'completed_without_photo', photoProofId: '', updatedAt: nowIso }
                : c
            )
          );
        }
        return;
      }
      if (!user) return;
      if (proof.storagePath) {
        try {
          await deleteObject(ref(storage, proof.storagePath));
        } catch {
          // Proceed with Firestore record deletion
        }
      }
      await deleteLocalPhoto(proof.id);
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'proofs', proof.id));
        for (const comp of linkedCompletions) {
          await updateDoc(doc(db, 'users', user.uid, 'completions', comp.id), {
            status: 'completed_without_photo',
            photoProofId: '',
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/proofs/${proof.id}`);
      }
    },
    [user, isDemoMode, completions]
  );

  const saveWellnessLog = useCallback(
    async (dateKey: string, patch: Partial<WellnessLog>) => {
      const docId = sanitizeId(dateKey);
      const existing = wellnessLogs.find((w) => w.id === docId);

      const merged = {
        waterMl: Math.max(0, Math.min(20000, Math.round(patch.waterMl ?? existing?.waterMl ?? 0))),
        waterTargetMl: Math.max(250, Math.min(10000, Math.round(patch.waterTargetMl ?? existing?.waterTargetMl ?? 2200))),
        glassSizeMl: Math.max(50, Math.min(2000, Math.round(patch.glassSizeMl ?? existing?.glassSizeMl ?? 250))),
        plannedBedtime: patch.plannedBedtime ?? existing?.plannedBedtime ?? profile?.bedtime ?? '22:30',
        wakeUpTime: patch.wakeUpTime ?? existing?.wakeUpTime ?? profile?.wakeUpTime ?? '06:30',
        recordedSleepHours: Math.max(0, Math.min(24, Number(patch.recordedSleepHours ?? existing?.recordedSleepHours ?? 0))),
        sleepQuality: patch.sleepQuality ?? existing?.sleepQuality ?? 'unset',
        exercises: (patch.exercises ?? existing?.exercises ?? []).slice(0, 20),
        selfCare: (patch.selfCare ?? existing?.selfCare ?? []).slice(0, 20),
        medicines: (patch.medicines ?? existing?.medicines ?? []).slice(0, 20),
      };

      if (isDemoMode && !user) {
        setWellnessLogs((prev) => {
          const item: WellnessLog = { id: docId, ownerId: 'demo_user', date: dateKey, ...merged };
          return existing ? prev.map((w) => (w.id === docId ? item : w)) : [item, ...prev];
        });
        return;
      }
      if (!user) return;
      const docPath = `users/${user.uid}/wellness/${docId}`;

      try {
        const snap = await getDoc(doc(db, 'users', user.uid, 'wellness', docId));
        if (snap.exists()) {
          await updateDoc(doc(db, 'users', user.uid, 'wellness', docId), {
            ...merged,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'wellness', docId), {
            ownerId: user.uid,
            date: dateKey,
            ...merged,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    },
    [user, isDemoMode, wellnessLogs, profile?.bedtime, profile?.wakeUpTime]
  );

  const upsertMenstrualCycle = useCallback(
    async (data: Omit<MenstrualCycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (data.endDate && data.endDate < data.startDate) {
        throw new Error('Period end date cannot be earlier than start date.');
      }
      if (isDemoMode && !user) {
        const id = existingId ? sanitizeId(existingId) : `cyc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const item: MenstrualCycle = { ...data, id, ownerId: 'demo_user' };
        setCycles((prev) => (existingId ? prev.map((c) => (c.id === id ? item : c)) : [item, ...prev]));
        return id;
      }
      if (!user) throw new Error('Not signed in');
      const id = existingId ? sanitizeId(existingId) : `cyc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const docPath = `users/${user.uid}/menstrual_cycles/${id}`;
      const payload = {
        ownerId: user.uid,
        startDate: data.startDate,
        endDate: data.endDate || '',
        cycleLength: Math.max(15, Math.min(60, Math.round(data.cycleLength || 28))),
        periodLength: Math.max(1, Math.min(15, Math.round(data.periodLength || 5))),
        notes: clampStr(data.notes, 600),
        reminderDaysBefore: Math.max(0, Math.min(14, Math.round(data.reminderDaysBefore ?? 2))),
      };
      try {
        if (existingId) {
          const { ownerId: _o, ...updateFields } = payload;
          await updateDoc(doc(db, 'users', user.uid, 'menstrual_cycles', id), {
            ...updateFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'menstrual_cycles', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, docPath);
      }
    },
    [user, isDemoMode]
  );

  const deleteMenstrualCycle = useCallback(
    async (cycleId: string) => {
      if (isDemoMode && !user) {
        setCycles((prev) => prev.filter((c) => c.id !== cycleId));
        return;
      }
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'menstrual_cycles', cycleId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/menstrual_cycles/${cycleId}`);
      }
    },
    [user, isDemoMode]
  );

  const logFocusSession = useCallback(
    async (data: Omit<FocusSession, 'id' | 'ownerId' | 'createdAt'>) => {
      if (isDemoMode && !user) {
        const id = `foc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setFocusSessions((prev) => [{ ...data, id, ownerId: 'demo_user' }, ...prev]);
        return;
      }
      if (!user) return;
      const id = `foc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'focus_sessions', id), {
          ownerId: user.uid,
          category: data.category,
          durationMinutes: Math.max(1, Math.min(240, Math.round(data.durationMinutes))),
          mode: data.mode,
          label: clampStr(data.label, 120),
          date: data.date,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/focus_sessions/${id}`);
      }
    },
    [user, isDemoMode]
  );

  const saveReflection = useCallback(
    async (dateKey: string, data: Omit<DailyReflection, 'id' | 'ownerId' | 'date' | 'createdAt' | 'updatedAt'>) => {
      const docId = sanitizeId(dateKey);
      const existing = reflections.find((r) => r.id === docId);
      if (isDemoMode && !user) {
        const item: DailyReflection = { id: docId, ownerId: 'demo_user', date: dateKey, ...data };
        setReflections((prev) => (existing ? prev.map((r) => (r.id === docId ? item : r)) : [item, ...prev]));
        return;
      }
      if (!user) return;
      const docPath = `users/${user.uid}/reflections/${docId}`;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', user.uid, 'reflections', docId), {
            mood: data.mood,
            gratitude: clampStr(data.gratitude, 600),
            highlight: clampStr(data.highlight, 600),
            tomorrowFocus: clampStr(data.tomorrowFocus, 400),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'reflections', docId), {
            ownerId: user.uid,
            date: dateKey,
            mood: data.mood,
            gratitude: clampStr(data.gratitude, 600),
            highlight: clampStr(data.highlight, 600),
            tomorrowFocus: clampStr(data.tomorrowFocus, 400),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    },
    [user, isDemoMode, reflections]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (isDemoMode && !user) {
        setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)));
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'notifications', notificationId), {
          read: true,
        });
      } catch {
        // Ignore non-critical read toggle
      }
    },
    [user, isDemoMode]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    if (isDemoMode && !user) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      return;
    }
    if (!user || !user.emailVerified) return;
    try {
      const batch = writeBatch(db);
      unread.slice(0, 50).forEach((n) => {
        batch.update(doc(db, 'users', user.uid, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch {
      // Non-blocking read-all update
    }
  }, [notifications, isDemoMode, user]);

  const sendTestNotification = useCallback(async (): Promise<{ ok: boolean; detail: string }> => {
    playReminderTone(profile?.reminderSound || 'chime');
    const title = 'DayMate Test Reminder';
    const body = `Notifications are working for ${resolveUserTimeZone(profile?.timezone)}.`;

    if (typeof Notification === 'undefined') {
      await addNotificationEntry(title, `${body} (Delivered via In-App Reminder Center fallback)`, 'system', 'test');
      return {
        ok: false,
        detail: 'This browser does not expose the Web Notification API. Alert logged to your In-App Reminder Center.',
      };
    }

    if (Notification.permission !== 'granted') {
      await addNotificationEntry(title, `${body} (Browser alerts not permitted; shown in-app)`, 'system', 'test');
      return {
        ok: false,
        detail: `Permission is "${Notification.permission}". Test alert delivered in your In-App Reminder Center instead.`,
      };
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: `daymate-test-${Date.now()}`,
          });
          await addNotificationEntry(title, body, 'system', 'test');
          return { ok: true, detail: 'Test Service Worker notification dispatched.' };
        }
      }
      new Notification(title, { body, icon: '/pwa-192x192.png' });
      await addNotificationEntry(title, body, 'system', 'test');
      return { ok: true, detail: 'Test browser notification dispatched.' };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Notification blocked by OS or browser';
      await addNotificationEntry(title, `${body} (OS/Browser error: ${reason})`, 'system', 'push_failed');
      return {
        ok: false,
        detail: `${reason}. Alert safely recorded in your In-App Reminder Center.`,
      };
    }
  }, [profile?.reminderSound, profile?.timezone, addNotificationEntry]);

  // Handle Service Worker notification actions (Complete / Snooze 10m) and deep links
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleAction = async (action: string, reminderId: string) => {
      const target = reminders.find((r) => r.id === reminderId);
      if (!target) return;
      if (action === 'complete') {
        await completeReminder(target);
      } else if (action === 'snooze') {
        await snoozeReminder(target, 10);
      } else {
        setActiveDueReminder(target);
      }
    };

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'DAYMATE_NOTIFICATION_ACTION' && event.data?.reminderId) {
        handleAction(String(event.data.action || 'open'), String(event.data.reminderId));
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    if (!handledUrlActionRef.current && reminders.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const reminderId = params.get('reminderId');
      const action = params.get('action');
      if (reminderId && action) {
        handledUrlActionRef.current = true;
        handleAction(action, reminderId);
        params.delete('reminderId');
        params.delete('action');
        params.delete('route');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
        window.history.replaceState({}, '', nextUrl);
      }
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [reminders, completeReminder, snoozeReminder]);

  const missedReminders = useMemo(() => {
    const now = new Date(clockTick);
    return reminders.filter((r) => isReminderMissedOrFailed(r, now, profile?.timezone));
  }, [reminders, clockTick, profile?.timezone]);

  const enablePushNotifications = useCallback(async () => {
    if (isDemoMode && !user) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => undefined);
      }
      await saveProfile({ browserNotifications: true });
      setPushStatusMessage('Browser notifications enabled for this demo session.');
      return;
    }
    if (!user || !user.emailVerified) return;
    const res = await registerPushNotifications(user.uid);
    if (res.status === 'registered') {
      await saveProfile({ browserNotifications: true });
      setPushStatusMessage('Cloud push notifications (FCM) active for this device.');
    } else if (res.status === 'missing_vapid') {
      await saveProfile({ browserNotifications: true });
      setPushStatusMessage(res.message || 'Browser alerts active.');
    } else {
      setPushStatusMessage(res.message || 'Could not enable push alerts.');
    }
  }, [user, isDemoMode, saveProfile]);

  const disablePushNotifications = useCallback(async () => {
    await saveProfile({ browserNotifications: false });
    if (user && user.emailVerified) {
      await unregisterPushNotifications(user.uid);
    }
    setPushStatusMessage('Background push alerts paused for this device.');
  }, [user, saveProfile]);

  // Synchronize milestone achievements cleanly across completions, habits, focus, and proofs
  useEffect(() => {
    if (!isDemoMode && (!user || !user.emailVerified)) return;
    const completedTotal = completions.filter(
      (c) => c.status === 'completed_with_photo' || c.status === 'completed_without_photo'
    ).length;
    const maxStreak = habits.reduce((m, h) => Math.max(m, h.bestStreak || h.streak || 0), 0);
    const totalFocus = focusSessions
      .filter((s) => s.mode === 'focus')
      .reduce((s, f) => s + f.durationMinutes, 0);
    const waterGoalHit = wellnessLogs.some((w) => w.waterMl >= w.waterTargetMl);

    const candidates: Array<{
      code: string;
      met: boolean;
      title: string;
      description: string;
      category: AchievementItem['category'];
      metricValue: number;
    }> = [
      {
        code: 'first_step',
        met: completedTotal >= 1,
        title: 'First Routine Step',
        description: 'Completed your first daily routine block in DayMate.',
        category: 'routine',
        metricValue: completedTotal,
      },
      {
        code: 'completions_10',
        met: completedTotal >= 10,
        title: 'Steady Momentum',
        description: 'Logged 10 completed routine blocks across your personal schedule.',
        category: 'routine',
        metricValue: completedTotal,
      },
      {
        code: 'habit_streak_7',
        met: maxStreak >= 7,
        title: '7-Day Consistency',
        description: 'Maintained a 7-day habit rhythm with calm consistency.',
        category: 'streak',
        metricValue: maxStreak,
      },
      {
        code: 'focus_scholar',
        met: totalFocus >= 120,
        title: 'Deep Focus Builder',
        description: 'Completed 120+ cumulative minutes of intentional focus sprints.',
        category: 'focus',
        metricValue: totalFocus,
      },
      {
        code: 'photo_keeper',
        met: proofs.length >= 3,
        title: 'Memory Keeper',
        description: 'Saved 3 private completion photos celebrating your completed activities.',
        category: 'photo',
        metricValue: proofs.length,
      },
      {
        code: 'hydration_hero',
        met: waterGoalHit,
        title: 'Hydration Target Met',
        description: 'Reached your daily hydration target in Wellness Center.',
        category: 'wellness',
        metricValue: 1,
      },
    ];

    const existingCodes = new Set(achievements.map((a) => a.code));
    const today = getTodayKey();

    for (const c of candidates) {
      if (!c.met || existingCodes.has(c.code) || awardedMilestonesRef.current.has(c.code)) continue;
      awardedMilestonesRef.current.add(c.code);

      if (isDemoMode && !user) {
        setAchievements((prev) => [
          ...prev,
          {
            id: c.code,
            ownerId: 'demo_user',
            code: c.code,
            title: c.title,
            description: c.description,
            category: c.category,
            earnedDate: today,
            metricValue: c.metricValue,
          },
        ]);
      } else if (user && user.emailVerified) {
        setDoc(doc(db, 'users', user.uid, 'achievements', c.code), {
          ownerId: user.uid,
          code: c.code,
          title: c.title,
          description: c.description,
          category: c.category,
          earnedDate: today,
          metricValue: c.metricValue,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    }
  }, [isDemoMode, user?.uid, user?.emailVerified, completions, habits, focusSessions, proofs.length, wellnessLogs, achievements]);

  const exportAllUserData = useCallback(async () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      profile,
      routines,
      activities,
      completions,
      tasks,
      goals,
      habits,
      reminders,
      proofs: proofs.map((p) => ({ ...p })),
      achievements,
      wellnessLogs,
      cycles,
      focusSessions,
      reflections,
    };
    return JSON.stringify(bundle, null, 2);
  }, [profile, routines, activities, completions, tasks, goals, habits, reminders, proofs, achievements, wellnessLogs, cycles, focusSessions, reflections]);

  const deleteAllUserData = useCallback(async () => {
    if (isDemoMode && !user) {
      setRoutines([]);
      setActivities([]);
      setCompletions([]);
      setTasks([]);
      setGoals([]);
      setHabits([]);
      setReminders([]);
      setProofs([]);
      setAchievements([]);
      setWellnessLogs([]);
      setCycles([]);
      setFocusSessions([]);
      setReflections([]);
      setNotifications([]);
      return;
    }
    if (!user) return;
    // Remove stored photo proofs from Firebase Storage cleanly
    for (const p of proofs) {
      if (p.storagePath) {
        await deleteObject(ref(storage, p.storagePath)).catch(() => undefined);
      }
      await deleteLocalPhoto(p.id).catch(() => undefined);
    }
    await deleteObject(ref(storage, `users/${user.uid}/avatar/profile.jpg`)).catch(() => undefined);

    const subcollections = [
      'routines',
      'activities',
      'completions',
      'tasks',
      'goals',
      'habits',
      'reminders',
      'proofs',
      'achievements',
      'wellness',
      'menstrual_cycles',
      'focus_sessions',
      'reflections',
      'notifications',
      'push_tokens',
    ];
    for (const sub of subcollections) {
      const snap = await getDocs(query(collection(db, 'users', user.uid, sub), where('ownerId', '==', user.uid), limit(250)));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      if (!snap.empty) {
        await batch.commit();
      }
    }
  }, [user, isDemoMode, proofs]);

  const logout = useCallback(async () => {
    if (isDemoMode && !user) {
      exitDemoMode();
      return;
    }
    await signOut(auth);
  }, [isDemoMode, user, exitDemoMode]);

  const value = useMemo<DayMateContextValue>(
    () => ({
      authReady,
      user,
      profile,
      profileLoading,
      theme,
      setTheme,
      isDarkActive,
      routines,
      activities,
      completions,
      tasks,
      goals,
      habits,
      reminders,
      proofs,
      achievements,
      wellnessLogs,
      cycles,
      focusSessions,
      reflections,
      notifications,
      pushTokens,
      pushStatusMessage,
      activeDueReminder,
      missedReminders,
      dismissActiveDueReminder: () => setActiveDueReminder(null),
      isDemoMode,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      logout,
      saveProfile,
      uploadProfileAvatar,
      upsertRoutine,
      deleteRoutine,
      applyRoutineTemplate,
      upsertActivity,
      deleteActivity,
      setActivityCompletion,
      upsertTask,
      deleteTask,
      upsertGoal,
      deleteGoal,
      upsertHabit,
      toggleHabitDate,
      deleteHabit,
      upsertReminder,
      snoozeReminder,
      completeReminder,
      rescheduleReminder,
      dismissReminder,
      deleteReminder,
      uploadPhotoProof,
      replacePhotoProof,
      updatePhotoProofCaption,
      deletePhotoProof,
      saveWellnessLog,
      upsertMenstrualCycle,
      deleteMenstrualCycle,
      logFocusSession,
      saveReflection,
      markNotificationRead,
      markAllNotificationsRead,
      addNotificationEntry,
      sendTestNotification,
      enablePushNotifications,
      disablePushNotifications,
      exportAllUserData,
      deleteAllUserData,
    }),
    [
      authReady,
      user,
      profile,
      profileLoading,
      theme,
      setTheme,
      isDarkActive,
      routines,
      activities,
      completions,
      tasks,
      goals,
      habits,
      reminders,
      proofs,
      achievements,
      wellnessLogs,
      cycles,
      focusSessions,
      reflections,
      notifications,
      pushTokens,
      pushStatusMessage,
      activeDueReminder,
      missedReminders,
      isDemoMode,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      logout,
      saveProfile,
      uploadProfileAvatar,
      upsertRoutine,
      deleteRoutine,
      applyRoutineTemplate,
      upsertActivity,
      deleteActivity,
      setActivityCompletion,
      upsertTask,
      deleteTask,
      upsertGoal,
      deleteGoal,
      upsertHabit,
      toggleHabitDate,
      deleteHabit,
      upsertReminder,
      snoozeReminder,
      completeReminder,
      rescheduleReminder,
      dismissReminder,
      deleteReminder,
      uploadPhotoProof,
      replacePhotoProof,
      updatePhotoProofCaption,
      deletePhotoProof,
      saveWellnessLog,
      upsertMenstrualCycle,
      deleteMenstrualCycle,
      logFocusSession,
      saveReflection,
      markNotificationRead,
      markAllNotificationsRead,
      addNotificationEntry,
      sendTestNotification,
      enablePushNotifications,
      disablePushNotifications,
      exportAllUserData,
      deleteAllUserData,
    ]
  );

  return <DayMateContext.Provider value={value}>{children}</DayMateContext.Provider>;
};
