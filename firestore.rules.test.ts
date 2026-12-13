/**
 * Phase 0 Dirty Dozen Security Test Matrix for MochiNote firestore.rules.
 * Designed for execution against the Firebase Rules Unit Testing Emulator
 * (`@firebase/rules-unit-testing`) whenever running local emulator suites.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Cross-user note read denied',
    operation: 'get',
    path: 'users/userA/notes/note_1',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email note creation denied',
    operation: 'create',
    path: 'users/userA/notes/note_1',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', title: 'Hi' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Owner spoofing on note create denied',
    operation: 'create',
    path: 'users/userA/notes/note_2',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection denied',
    operation: 'create',
    path: 'users/userA/notes/note_3',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Ghost', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Immutable createdAt tampering denied',
    operation: 'update',
    path: 'users/userA/notes/note_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-forged updatedAt timestamp denied',
    operation: 'update',
    path: 'users/userA/notes/note_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized note content (>20000 chars) denied',
    operation: 'create',
    path: 'users/userA/notes/note_4',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', content: 'x'.repeat(20001) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Sticker array overflow (>20 stickers) denied',
    operation: 'create',
    path: 'users/userA/notes/note_5',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', stickers: Array.from({ length: 21 }, (_, i) => ({ id: `s${i}` })) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid document ID poisoning denied',
    operation: 'create',
    path: 'users/userA/notes/bad$id*poison',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Mood date mismatch against path key denied',
    operation: 'create',
    path: 'users/userA/moods/2026-12-13',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', date: '2026-01-01', mood: 'cozy', energy: 3 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Passcode enabled with empty hash denied',
    operation: 'create',
    path: 'users/userA/settings/preferences',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      ownerId: 'userA',
      passcodeEnabled: true,
      passcodeHash: '',
      passcodeSalt: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Settings collection enumeration denied',
    operation: 'list',
    path: 'users/userA/settings',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
