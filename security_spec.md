# DayMate Security Specification

## 1. Data Invariants
1. Every document across `users/{userId}` and all subcollections (`routines`, `activities`, `completions`, `tasks`, `goals`, `habits`, `reminders`, `proofs`, `achievements`, `wellness`, `menstrual_cycles`, `focus_sessions`, `reflections`, `notifications`, `push_tokens`) strictly belongs to `userId` (`ownerId == userId == request.auth.uid`).
2. Users cannot read, list, create, update, or delete any document under another user's `userId`.
3. Every write operation requires `request.auth != null && request.auth.token.email_verified == true`.
4. All document IDs (`userId`, `routineId`, `activityId`, `completionId`, `taskId`, `goalId`, `habitId`, `reminderId`, `proofId`, `achievementId`, `dateKey`, `cycleId`, `sessionId`, `notificationId`, `tokenId`) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. Creation timestamps (`createdAt`) and update timestamps (`updatedAt`) must equal `request.time`. `createdAt` and `ownerId` are immutable on update.
6. Menstrual cycle records (`menstrual_cycles`), photo proofs (`proofs`), push tokens (`push_tokens`), and user profile PII (`email`) are strictly private to the verified owner; no public read or list rules exist anywhere in Firestore or Storage.
7. Shadow fields (unrecognized keys) are blocked on create via `keys().hasOnly(...)` and on update via `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Cross-User Profile Read**: User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User A creates `/users/userA/activities/act1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
3. **Shadow / Ghost Field Injection**: User A creates `/users/userA/tasks/t1` with `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: User A with `email_verified: false` attempts to write `/users/userA` -> `PERMISSION_DENIED`.
5. **Path Variable Poisoning**: User A writes to `/users/userA/tasks/bad..id$%` or 200-char ID -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: User A creates `/users/userA/goals/g1` with client-supplied `createdAt: Timestamp(2020-01-01)` -> `PERMISSION_DENIED`.
7. **Immutable Owner Mutation**: User A updates `/users/userA/activities/act1` attempting to change `ownerId` -> `PERMISSION_DENIED`.
8. **Immutable CreatedAt Mutation**: User A updates `/users/userA/tasks/t1` attempting to change `createdAt` -> `PERMISSION_DENIED`.
9. **Oversized String Exhaustion (Denial of Wallet)**: User A writes a 50,000-char `title` into `/users/userA/tasks/t1` -> `PERMISSION_DENIED`.
10. **Cross-User Menstrual Cycle Leak**: User B attempts `list(/users/userA/menstrual_cycles)` or unverified user attempts `get(/users/userA/menstrual_cycles/c1)` -> `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: User A writes 500 elements into `habits/h1.completedDates` -> `PERMISSION_DENIED`.
12. **Terminal State / Invalid Enum Injection**: User A sets `tasks/t1.status = "hacked_status"` or injects a spoofed `routines` / `achievements` / `push_tokens` record -> `PERMISSION_DENIED`.
