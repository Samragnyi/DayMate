"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onUserAccountDeleted = exports.onProofWritten = exports.onFocusWritten = exports.onHabitWritten = exports.onCompletionWritten = exports.dispatchDueReminders = void 0;
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const messaging_1 = require("firebase-admin/messaging");
const storage_1 = require("firebase-admin/storage");
const firestore_2 = require("firebase-functions/v2/firestore");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const functionsV1 = __importStar(require("firebase-functions/v1"));
const app = (0, app_1.initializeApp)();
const DATABASE_ID = process.env.DAYMATE_FIRESTORE_DB || 'ai-studio-0dbb68e1-1c81-477b-8a29-6c4971db6e60';
const db = (0, firestore_1.getFirestore)(app, DATABASE_ID);
const messaging = (0, messaging_1.getMessaging)(app);
const storage = (0, storage_1.getStorage)(app);
const USER_SUBCOLLECTIONS = [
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
function toMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
    if (Number.isNaN(h) || Number.isNaN(m))
        return -1;
    return h * 60 + m;
}
function getZonedClock(date, timeZone = 'UTC') {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            weekday: 'short',
            hour12: false,
        }).formatToParts(date);
        const getPart = (type) => parts.find((p) => p.type === type)?.value || '';
        const year = getPart('year');
        const month = getPart('month');
        const day = getPart('day');
        const hour = getPart('hour') === '24' ? '00' : getPart('hour');
        const minute = getPart('minute');
        const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
        const dayOfWeek = weekdayMap[getPart('weekday')] ?? date.getUTCDay();
        const hhmm = `${hour}:${minute}`;
        return {
            dateKey: `${year}-${month}-${day}`,
            hhmm,
            dayOfWeek,
            minutes: toMinutes(hhmm),
        };
    }
    catch {
        const iso = date.toISOString();
        const hhmm = iso.slice(11, 16);
        return {
            dateKey: iso.slice(0, 10),
            hhmm,
            dayOfWeek: date.getUTCDay(),
            minutes: toMinutes(hhmm),
        };
    }
}
function isWithinQuietHours(nowMinutes, qStart, qEnd) {
    if (!qStart || !qEnd || nowMinutes < 0)
        return false;
    const start = toMinutes(qStart);
    const end = toMinutes(qEnd);
    if (start < 0 || end < 0)
        return false;
    return start <= end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
}
function sanitizeKey(raw) {
    return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}
function matchesReminderDay(rem, clock) {
    if (rem.repeat === 'daily')
        return true;
    if (rem.repeat === 'weekdays')
        return clock.dayOfWeek >= 1 && clock.dayOfWeek <= 5;
    if (rem.repeat === 'weekends')
        return clock.dayOfWeek === 0 || clock.dayOfWeek === 6;
    if (rem.repeat === 'custom') {
        const days = Array.isArray(rem.weekdays) ? rem.weekdays : [];
        return days.includes(clock.dayOfWeek);
    }
    if (rem.repeat === 'weekly') {
        if (!rem.date)
            return true;
        const targetDay = new Date(`${rem.date}T00:00:00Z`).getUTCDay();
        return targetDay === clock.dayOfWeek;
    }
    if (rem.repeat === 'once') {
        return !rem.date || rem.date === clock.dateKey;
    }
    return false;
}
async function awardAchievementIfMissing(userId, code, title, description, category, metricValue) {
    const ref = db.doc(`users/${userId}/achievements/${code}`);
    const existing = await ref.get();
    if (existing.exists)
        return;
    await ref.set({
        ownerId: userId,
        code,
        title,
        description,
        category,
        earnedDate: new Date().toISOString().slice(0, 10),
        metricValue,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
    await db.collection(`users/${userId}/notifications`).add({
        ownerId: userId,
        title: `Milestone Unlocked: ${title}`,
        body: description,
        type: 'goal',
        read: false,
        actionTaken: 'achievement',
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
}
/**
 * Scheduled Cloud Function running every 5 minutes to evaluate due reminders,
 * prevent duplicate deliveries across DST transitions, catch missed schedules,
 * respect quiet hours, and dispatch FCM Web Push + in-app notification logs.
 */
exports.dispatchDueReminders = (0, scheduler_1.onSchedule)({
    schedule: 'every 5 minutes',
    timeZone: 'UTC',
    retryCount: 1,
}, async () => {
    const now = new Date();
    const snap = await db
        .collectionGroup('reminders')
        .where('enabled', '==', true)
        .limit(400)
        .get();
    if (snap.empty)
        return;
    const userProfileCache = new Map();
    const userTokensCache = new Map();
    for (const remDoc of snap.docs) {
        const rem = remDoc.data();
        const userId = typeof rem.ownerId === 'string' ? rem.ownerId : '';
        if (!userId || (rem.status !== 'scheduled' && rem.status !== 'snoozed'))
            continue;
        if (!userProfileCache.has(userId)) {
            const profileSnap = await db.doc(`users/${userId}`).get();
            userProfileCache.set(userId, profileSnap.exists ? profileSnap.data() || null : null);
        }
        const profile = userProfileCache.get(userId);
        if (!profile)
            continue;
        const userTimeZone = typeof rem.timezone === 'string' && rem.timezone.trim()
            ? rem.timezone.trim()
            : typeof profile.timezone === 'string' && profile.timezone.trim()
                ? profile.timezone.trim()
                : 'UTC';
        const clock = getZonedClock(now, userTimeZone);
        const occurrenceKey = rem.status === 'snoozed' && typeof rem.snoozedUntil === 'string' && rem.snoozedUntil
            ? `snooze_${rem.snoozedUntil}`.slice(0, 64)
            : `${clock.dateKey}_${String(rem.time || '00:00')}`.slice(0, 64);
        // Prevent duplicate delivery on the same occurrence (including DST fall-back repeated hour)
        if (rem.lastDeliveredKey === occurrenceKey) {
            continue;
        }
        if (isWithinQuietHours(clock.minutes, profile.quietHoursStart, profile.quietHoursEnd)) {
            if (rem.lastDeliveryStatus !== 'quiet_deferred') {
                await remDoc.ref
                    .update({
                    lastDeliveryStatus: 'quiet_deferred',
                    updatedAt: firestore_1.FieldValue.serverTimestamp(),
                })
                    .catch(() => undefined);
            }
            continue;
        }
        let isDue = false;
        let isMissed = false;
        let isCatchUp = false;
        if (rem.status === 'snoozed' && typeof rem.snoozedUntil === 'string' && rem.snoozedUntil) {
            const snoozeTs = Date.parse(rem.snoozedUntil);
            if (!Number.isNaN(snoozeTs) && snoozeTs <= now.getTime()) {
                const delayMs = now.getTime() - snoozeTs;
                if (delayMs <= 60 * 60 * 1000) {
                    isDue = true;
                    isCatchUp = delayMs > 15 * 60 * 1000;
                }
                else {
                    isMissed = true;
                }
            }
        }
        else if (typeof rem.time === 'string' && matchesReminderDay(rem, clock)) {
            const remMin = toMinutes(rem.time);
            if (remMin >= 0) {
                const diffMin = clock.minutes - remMin;
                if (diffMin >= 0 && diffMin < 15) {
                    isDue = true;
                }
                else if (diffMin >= 15 && diffMin <= 90) {
                    // Handles DST spring-forward skipped wall-clock times or scheduler delay
                    isDue = true;
                    isCatchUp = true;
                }
                else if (diffMin > 90) {
                    isMissed = true;
                }
            }
        }
        if (!isDue && !isMissed)
            continue;
        const allowCycleDetails = profile.cycleAllowNotificationDetails === true;
        const isSensitiveCycle = rem.sourceType === 'cycle' && !allowCycleDetails;
        const baseTitle = isSensitiveCycle
            ? 'DayMate Personal Check-in'
            : String(rem.title || 'DayMate Reminder');
        const title = isCatchUp ? `Catch-up: ${baseTitle}`.slice(0, 140) : baseTitle.slice(0, 140);
        const body = isSensitiveCycle
            ? 'Open DayMate to view your private reminder.'
            : String(rem.message || `Scheduled for ${rem.time}`).slice(0, 400);
        const notifDocId = sanitizeKey(`ntf_${remDoc.id}_${occurrenceKey}`);
        const notifRef = db.doc(`users/${userId}/notifications/${notifDocId}`);
        if (isMissed) {
            await notifRef.set({
                ownerId: userId,
                title: `Missed: ${baseTitle}`.slice(0, 140),
                body: `${body} (Missed scheduled window)`.slice(0, 400),
                type: 'reminder',
                read: false,
                actionTaken: 'missed',
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            await remDoc.ref.update({
                lastDeliveredKey: occurrenceKey,
                lastDeliveredAt: now.toISOString(),
                lastDeliveryStatus: 'missed',
                missedCount: Number(rem.missedCount || 0) + 1,
                snoozedUntil: rem.status === 'snoozed' ? '' : rem.snoozedUntil || '',
                status: rem.status === 'snoozed' ? 'scheduled' : rem.status,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
            continue;
        }
        if (profile.browserNotifications === false) {
            // Still record in-app reminder center entry even if push notifications are disabled
            await notifRef.set({
                ownerId: userId,
                title,
                body,
                type: 'reminder',
                read: false,
                actionTaken: 'in_app_fallback',
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            await remDoc.ref.update({
                lastDeliveredKey: occurrenceKey,
                lastDeliveredAt: now.toISOString(),
                lastDeliveryStatus: 'sent',
                lastFailureReason: '',
                status: rem.repeat === 'once' ? 'completed' : 'scheduled',
                snoozedUntil: '',
                enabled: rem.repeat === 'once' ? false : true,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
            continue;
        }
        if (!userTokensCache.has(userId)) {
            const tokensSnap = await db
                .collection(`users/${userId}/push_tokens`)
                .where('enabled', '==', true)
                .limit(20)
                .get();
            const activeTokens = tokensSnap.docs
                .map((d) => ({ id: d.id, token: String(d.data().token || '') }))
                .filter((t) => t.token.length >= 20);
            userTokensCache.set(userId, activeTokens);
        }
        const tokens = userTokensCache.get(userId) || [];
        if (tokens.length === 0) {
            await notifRef.set({
                ownerId: userId,
                title,
                body,
                type: 'reminder',
                read: false,
                actionTaken: 'in_app_fallback',
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            await remDoc.ref.update({
                lastDeliveredKey: occurrenceKey,
                lastDeliveredAt: now.toISOString(),
                lastDeliveryStatus: 'sent',
                lastFailureReason: 'No active push device token; delivered to In-App Reminder Center.',
                status: rem.repeat === 'once' ? 'completed' : 'scheduled',
                snoozedUntil: '',
                enabled: rem.repeat === 'once' ? false : true,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
            continue;
        }
        try {
            const response = await messaging.sendEachForMulticast({
                tokens: tokens.map((t) => t.token),
                notification: { title, body },
                data: {
                    reminderId: remDoc.id,
                    occurrenceKey,
                    sourceType: String(rem.sourceType || 'manual'),
                    sourceId: String(rem.sourceId || ''),
                    route: isSensitiveCycle ? 'womens-wellness' : 'reminders',
                },
                webpush: {
                    fcmOptions: {
                        link: `/?route=${isSensitiveCycle ? 'womens-wellness' : 'reminders'}&reminderId=${remDoc.id}`,
                    },
                },
            });
            const invalidTokenDocIds = [];
            let firstFailureMsg = '';
            response.responses.forEach((res, idx) => {
                if (!res.success && res.error) {
                    if (!firstFailureMsg)
                        firstFailureMsg = res.error.message || res.error.code;
                    const code = res.error.code;
                    if (code === 'messaging/registration-token-not-registered' ||
                        code === 'messaging/invalid-registration-token') {
                        invalidTokenDocIds.push(tokens[idx].id);
                    }
                }
            });
            await Promise.all(invalidTokenDocIds.map((docId) => db.doc(`users/${userId}/push_tokens/${docId}`).delete()));
            const allFailed = response.successCount === 0 && response.failureCount > 0;
            await notifRef.set({
                ownerId: userId,
                title,
                body: allFailed
                    ? `${body} (Push failed: ${firstFailureMsg || 'device error'})`.slice(0, 400)
                    : body,
                type: 'reminder',
                read: false,
                actionTaken: allFailed ? 'push_failed' : 'push_sent',
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            await remDoc.ref.update({
                lastDeliveredKey: occurrenceKey,
                lastDeliveredAt: now.toISOString(),
                lastDeliveryStatus: allFailed ? 'failed' : 'sent',
                lastFailureReason: firstFailureMsg.slice(0, 240),
                status: rem.repeat === 'once' ? 'completed' : 'scheduled',
                snoozedUntil: '',
                enabled: rem.repeat === 'once' ? false : true,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
        }
        catch (err) {
            const errMsg = err instanceof Error ? err.message : 'Push dispatch error';
            await notifRef.set({
                ownerId: userId,
                title,
                body: `${body} (Push delivery failed — available in In-App Reminder Center)`.slice(0, 400),
                type: 'reminder',
                read: false,
                actionTaken: 'push_failed',
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            await remDoc.ref.update({
                lastDeliveredKey: occurrenceKey,
                lastDeliveredAt: now.toISOString(),
                lastDeliveryStatus: 'failed',
                lastFailureReason: errMsg.slice(0, 240),
                status: rem.repeat === 'once' ? 'completed' : 'scheduled',
                snoozedUntil: '',
                enabled: rem.repeat === 'once' ? false : true,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            });
        }
    }
});
/**
 * Evaluate completion milestones when routine activity completions change.
 */
exports.onCompletionWritten = (0, firestore_2.onDocumentWritten)({
    document: 'users/{userId}/completions/{completionId}',
    database: DATABASE_ID,
}, async (event) => {
    const userId = event.params.userId;
    const afterData = event.data?.after.data();
    if (!afterData)
        return;
    if (afterData.status !== 'completed_with_photo' &&
        afterData.status !== 'completed_without_photo') {
        return;
    }
    const compSnap = await db
        .collection(`users/${userId}/completions`)
        .where('status', 'in', ['completed_with_photo', 'completed_without_photo'])
        .limit(25)
        .get();
    const completedCount = compSnap.size;
    if (completedCount >= 1) {
        await awardAchievementIfMissing(userId, 'first_step', 'First Routine Step', 'Completed your first daily routine block in DayMate.', 'routine', 1);
    }
    if (completedCount >= 10) {
        await awardAchievementIfMissing(userId, 'completions_10', 'Steady Momentum', 'Logged 10 completed routine blocks across your personal schedule.', 'routine', completedCount);
    }
});
/**
 * Evaluate streak milestones when a habit is updated.
 */
exports.onHabitWritten = (0, firestore_2.onDocumentWritten)({
    document: 'users/{userId}/habits/{habitId}',
    database: DATABASE_ID,
}, async (event) => {
    const userId = event.params.userId;
    const afterData = event.data?.after.data();
    if (!afterData)
        return;
    const bestStreak = Number(afterData.bestStreak || afterData.streak || 0);
    if (bestStreak >= 7) {
        await awardAchievementIfMissing(userId, 'habit_streak_7', '7-Day Consistency', 'Maintained a 7-day habit rhythm with calm consistency.', 'streak', bestStreak);
    }
});
/**
 * Evaluate focus milestones when focus sessions are logged.
 */
exports.onFocusWritten = (0, firestore_2.onDocumentWritten)({
    document: 'users/{userId}/focus_sessions/{sessionId}',
    database: DATABASE_ID,
}, async (event) => {
    const userId = event.params.userId;
    if (!event.data?.after.exists)
        return;
    const focusSnap = await db
        .collection(`users/${userId}/focus_sessions`)
        .where('mode', '==', 'focus')
        .limit(50)
        .get();
    const totalMinutes = focusSnap.docs.reduce((sum, d) => sum + Number(d.data().durationMinutes || 0), 0);
    if (totalMinutes >= 120) {
        await awardAchievementIfMissing(userId, 'focus_scholar', 'Deep Focus Builder', 'Completed 120+ cumulative minutes of intentional focus sprints.', 'focus', totalMinutes);
    }
});
/**
 * Evaluate photo evidence milestones when photo proofs are saved.
 */
exports.onProofWritten = (0, firestore_2.onDocumentWritten)({
    document: 'users/{userId}/proofs/{proofId}',
    database: DATABASE_ID,
}, async (event) => {
    const userId = event.params.userId;
    if (!event.data?.after.exists)
        return;
    const proofsSnap = await db.collection(`users/${userId}/proofs`).limit(10).get();
    if (proofsSnap.size >= 3) {
        await awardAchievementIfMissing(userId, 'photo_keeper', 'Memory Keeper', 'Saved 3 private photo proofs celebrating your completed activities.', 'photo', proofsSnap.size);
    }
});
/**
 * Cascade cleanup when a user deletes their Firebase Authentication account.
 * Removes all Firestore user subcollections, root profile document, and private Storage files.
 */
exports.onUserAccountDeleted = functionsV1.auth.user().onDelete(async (user) => {
    const uid = user.uid;
    for (const sub of USER_SUBCOLLECTIONS) {
        const colRef = db.collection(`users/${uid}/${sub}`);
        const snap = await colRef.limit(500).get();
        if (!snap.empty) {
            const batch = db.batch();
            snap.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();
        }
    }
    await db.doc(`users/${uid}`).delete().catch(() => undefined);
    try {
        await storage.bucket().deleteFiles({ prefix: `users/${uid}/` });
    }
    catch {
        // Ignore if bucket prefix does not exist yet
    }
});
//# sourceMappingURL=index.js.map