/**
 * Security Rule Verification Suite for DayMate
 * Verifies the "Dirty Dozen" adversarial payloads and new backend collections
 * (routines, achievements, push_tokens) against Firestore rules logic.
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is configured.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_TEST_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-User Profile Read',
    collectionPath: 'users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'User B attempts to read User A profile document containing email PII.',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Create',
    collectionPath: 'users/userA/activities/act1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Authenticated user attempts to create an activity with mismatched ownerId.',
  },
  {
    id: 3,
    name: 'Shadow Field Injection',
    collectionPath: 'users/userA/tasks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Payload includes unauthorized ghost field such as role or isAdmin.',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'User with email_verified=false attempts to write profile.',
  },
  {
    id: 5,
    name: 'Path Variable Poisoning',
    collectionPath: 'users/userA/tasks/invalid$id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Document ID violates ^[a-zA-Z0-9_\\-]+$ or exceeds 128 characters.',
  },
  {
    id: 6,
    name: 'Timestamp Forgery',
    collectionPath: 'users/userA/goals/g1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Client supplies forged createdAt instead of serverTimestamp().',
  },
  {
    id: 7,
    name: 'Immutable Owner Mutation',
    collectionPath: 'users/userA/routines/r1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Update attempts to mutate ownerId after creation.',
  },
  {
    id: 8,
    name: 'Immutable CreatedAt Mutation',
    collectionPath: 'users/userA/tasks/t1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Update attempts to alter createdAt timestamp.',
  },
  {
    id: 9,
    name: 'Oversized String Exhaustion',
    collectionPath: 'users/userA/tasks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Title string exceeds 160-character schema limit.',
  },
  {
    id: 10,
    name: 'Cross-User & Unverified Menstrual Cycle Leak',
    collectionPath: 'users/userA/menstrual_cycles',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'User B or unverified account attempts to list sensitive menstrual cycle records of User A.',
  },
  {
    id: 11,
    name: 'Unbounded Array Injection',
    collectionPath: 'users/userA/habits/h1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Update supplies completedDates array exceeding 366 entries.',
  },
  {
    id: 12,
    name: 'Invalid Enum / Immutable Achievement Tampering',
    collectionPath: 'users/userA/achievements/ach1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Client attempts to mutate an earned achievement badge or inject invalid category enum.',
  },
  {
    id: 13,
    name: 'Cross-User Push Token Hijack',
    collectionPath: 'users/userA/push_tokens/tok1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'User B attempts to read or overwrite User A FCM registration tokens.',
  },
];
