import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  SCHEMA_LIMITS,
  type ChecklistItem,
  type FolderKey,
  type MoodEntry,
  type MoodKey,
  type MoodTagKey,
  type Note,
  type PaperThemeKey,
  type PlacedSticker,
  type UserPreferences,
} from '../types';
import { formatLocalDateKey } from './constants';

const VALID_PAPERS = new Set<PaperThemeKey>([
  'cloud',
  'sakura',
  'matcha',
  'lavender',
  'peach',
  'sky',
  'butter',
]);
const VALID_FOLDERS = new Set<FolderKey>(['daily', 'ideas', 'gratitude', 'lists', 'secret']);
const VALID_MOODS = new Set<MoodKey>(['radiant', 'cozy', 'dreamy', 'tender', 'cloudy']);

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const secs = Number((val as { seconds: number }).seconds);
    if (Number.isFinite(secs)) return secs * 1000;
  }
  return Date.now();
}

export function createSafeId(prefix = 'n'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeStickers(stickers: PlacedSticker[]): PlacedSticker[] {
  return stickers.slice(0, SCHEMA_LIMITS.NOTE_STICKERS_MAX).map((item) => ({
    id: String(item.id || createSafeId('stk')).slice(0, 64),
    stickerId: String(item.stickerId || 'mochi-cat').slice(0, SCHEMA_LIMITS.STICKER_ID_MAX),
    x: Number(clamp(Number(item.x), -10, 110).toFixed(2)),
    y: Number(clamp(Number(item.y), -10, 110).toFixed(2)),
    scale: Number(clamp(Number(item.scale), 0.5, 2.2).toFixed(2)),
    rotation: Math.round(clamp(Number(item.rotation), -45, 45)),
  }));
}

export function sanitizeChecklist(items: ChecklistItem[]): ChecklistItem[] {
  return items.slice(0, SCHEMA_LIMITS.NOTE_CHECKLIST_MAX).map((item) => ({
    id: String(item.id || createSafeId('chk')).slice(0, 64),
    text: String(item.text || '').slice(0, SCHEMA_LIMITS.CHECKLIST_TEXT_MAX),
    done: Boolean(item.done),
  }));
}

export function sanitizeFactors(factors: string[]): string[] {
  return Array.from(
    new Set(
      factors
        .map((f) => String(f).trim().slice(0, SCHEMA_LIMITS.MOOD_FACTOR_LEN_MAX))
        .filter((f) => f.length > 0),
    ),
  ).slice(0, SCHEMA_LIMITS.MOOD_FACTORS_MAX);
}

export function defaultPreferences(ownerId: string): UserPreferences {
  const now = Date.now();
  return {
    ownerId,
    notebookName: 'My MochiNote',
    defaultPaper: 'sakura',
    passcodeEnabled: false,
    passcodeHash: '',
    passcodeSalt: '',
    autoLockMinutes: 0,
    lockOnLaunch: true,
    createdAtMs: now,
    updatedAtMs: now,
    existsInCloud: false,
  };
}

export function buildWelcomeStarterNotes(ownerId: string): Note[] {
  const now = Date.now();
  return [
    {
      id: createSafeId('note'),
      ownerId,
      title: 'Welcome to MochiNote',
      content:
        'This is your quiet pastel notebook for daily thoughts, tiny joys, and checklists.\n\nTry dragging the mochi cat sticker anywhere on this page, or open the Sticker Tray above to stamp fresh watercolor stickers and washi tape onto your notes.\n\nSwitch paper tints anytime from the palette bar, log how you feel in the Mood Journal, and turn on your 4-digit Passcode Lock in Privacy Settings whenever you want extra peace of mind.',
      paperTheme: 'sakura',
      folder: 'daily',
      moodTag: 'cozy',
      pinned: true,
      stickers: [
        { id: 'stk_welcome_1', stickerId: 'mochi-cat', x: 76, y: 12, scale: 1.05, rotation: 6 },
        { id: 'stk_welcome_2', stickerId: 'washi-sakura', x: 6, y: 4, scale: 1, rotation: -4 },
      ],
      checklist: [
        { id: 'chk_1', text: 'Pick your favorite pastel paper tint', done: true },
        { id: 'chk_2', text: 'Drag a sticker or stamp a new one on this page', done: false },
        { id: 'chk_3', text: 'Log today’s mood in the Mood Journal', done: false },
      ],
      createdAtMs: now - 3600_000,
      updatedAtMs: now - 120_000,
    },
    {
      id: createSafeId('note'),
      ownerId,
      title: 'Sunday Slow Morning Tea',
      content:
        'Whisked ceremonial matcha with oat milk, opened the window to listen to the rain, and sketched a small reading list for the rest of December.\n\nThings I am grateful for today:\n- Warm wool socks fresh from the drawer\n- Unhurried sunlight through the curtains\n- A quiet evening to read two chapters',
      paperTheme: 'matcha',
      folder: 'gratitude',
      moodTag: 'dreamy',
      pinned: false,
      stickers: [
        { id: 'stk_tea_1', stickerId: 'matcha-cup', x: 75, y: 58, scale: 1, rotation: -6 },
      ],
      checklist: [],
      createdAtMs: now - 86400_000,
      updatedAtMs: now - 43200_000,
    },
  ];
}

export function buildWelcomeStarterMoods(ownerId: string): MoodEntry[] {
  const now = Date.now();
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(today.getDate() - 2);

  return [
    {
      date: formatLocalDateKey(yesterday),
      ownerId,
      mood: 'cozy',
      energy: 4,
      factors: ['Warm tea or matcha', 'Reading time', 'Slow morning'],
      reflection: 'Unplugged for an hour in the afternoon and felt noticeably calmer.',
      stickerId: 'matcha-cup',
      createdAtMs: now - 86400_000,
      updatedAtMs: now - 86400_000,
    },
    {
      date: formatLocalDateKey(twoDaysAgo),
      ownerId,
      mood: 'radiant',
      energy: 5,
      factors: ['Fresh air walk', 'Creative flow', 'Good meal'],
      reflection: 'Crisp winter air on my walk sparked three new notebook ideas.',
      stickerId: 'tulip-bouquet',
      createdAtMs: now - 172800_000,
      updatedAtMs: now - 172800_000,
    },
  ];
}

// --- Local Storage Helpers (used before Google Sign-In) ---
const LOCAL_NOTES_KEY = 'mochinote_local_notes_v1';
const LOCAL_MOODS_KEY = 'mochinote_local_moods_v1';
const LOCAL_PREFS_KEY = 'mochinote_local_prefs_v1';

export function loadLocalData(): {
  notes: Note[];
  moods: MoodEntry[];
  prefs: UserPreferences;
} {
  try {
    const rawNotes = localStorage.getItem(LOCAL_NOTES_KEY);
    const rawMoods = localStorage.getItem(LOCAL_MOODS_KEY);
    const rawPrefs = localStorage.getItem(LOCAL_PREFS_KEY);

    const notes: Note[] = rawNotes ? JSON.parse(rawNotes) : buildWelcomeStarterNotes('local');
    const moods: MoodEntry[] = rawMoods ? JSON.parse(rawMoods) : buildWelcomeStarterMoods('local');
    const prefs: UserPreferences = rawPrefs
      ? { ...defaultPreferences('local'), ...JSON.parse(rawPrefs) }
      : defaultPreferences('local');

    if (!rawNotes) {
      localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(notes));
    }
    if (!rawMoods) {
      localStorage.setItem(LOCAL_MOODS_KEY, JSON.stringify(moods));
    }
    if (!rawPrefs) {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
    }

    return { notes, moods, prefs };
  } catch {
    return {
      notes: buildWelcomeStarterNotes('local'),
      moods: buildWelcomeStarterMoods('local'),
      prefs: defaultPreferences('local'),
    };
  }
}

export function saveLocalNotes(notes: Note[]): void {
  try {
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore quota errors in restricted storage
  }
}

export function saveLocalMoods(moods: MoodEntry[]): void {
  try {
    localStorage.setItem(LOCAL_MOODS_KEY, JSON.stringify(moods));
  } catch {
    // Ignore quota errors
  }
}

export function saveLocalPrefs(prefs: UserPreferences): void {
  try {
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}

// --- Firestore Real-Time Listeners & Mutations ---

export function subscribeUserNotes(
  uid: string,
  onData: (notes: Note[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/notes`;
  const q = query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: Note[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          ownerId: String(d.ownerId || uid),
          title: String(d.title || ''),
          content: String(d.content || ''),
          paperTheme: VALID_PAPERS.has(d.paperTheme) ? d.paperTheme : 'cloud',
          folder: VALID_FOLDERS.has(d.folder) ? d.folder : 'daily',
          moodTag: d.moodTag === '' || VALID_MOODS.has(d.moodTag) ? (d.moodTag as MoodTagKey) : '',
          pinned: Boolean(d.pinned),
          stickers: Array.isArray(d.stickers) ? sanitizeStickers(d.stickers) : [],
          checklist: Array.isArray(d.checklist) ? sanitizeChecklist(d.checklist) : [],
          createdAtMs: timestampToMs(d.createdAt),
          updatedAtMs: timestampToMs(d.updatedAt),
        };
      });
      parsed.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAtMs - a.updatedAtMs;
      });
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeUserMoods(
  uid: string,
  onData: (moods: MoodEntry[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/moods`;
  const q = query(collection(db, 'users', uid, 'moods'), where('ownerId', '==', uid), limit(120));

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: MoodEntry[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          date: String(d.date || snap.id),
          ownerId: String(d.ownerId || uid),
          mood: VALID_MOODS.has(d.mood) ? d.mood : 'cozy',
          energy: clamp(Math.round(Number(d.energy || 3)), 1, 5),
          factors: Array.isArray(d.factors) ? sanitizeFactors(d.factors) : [],
          reflection: String(d.reflection || ''),
          stickerId: String(d.stickerId || ''),
          createdAtMs: timestampToMs(d.createdAt),
          updatedAtMs: timestampToMs(d.updatedAt),
        };
      });
      parsed.sort((a, b) => b.date.localeCompare(a.date));
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeUserPreferences(
  uid: string,
  onData: (prefs: UserPreferences) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(defaultPreferences(uid));
        return;
      }
      const d = snap.data();
      onData({
        ownerId: String(d.ownerId || uid),
        notebookName: String(d.notebookName || 'My MochiNote'),
        defaultPaper: VALID_PAPERS.has(d.defaultPaper) ? d.defaultPaper : 'sakura',
        passcodeEnabled: Boolean(d.passcodeEnabled),
        passcodeHash: String(d.passcodeHash || ''),
        passcodeSalt: String(d.passcodeSalt || ''),
        autoLockMinutes: clamp(Math.round(Number(d.autoLockMinutes || 0)), 0, 60),
        lockOnLaunch: d.lockOnLaunch !== false,
        createdAtMs: timestampToMs(d.createdAt),
        updatedAtMs: timestampToMs(d.updatedAt),
        existsInCloud: true,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createNoteInCloud(uid: string, note: Note): Promise<void> {
  const safeId = SCHEMA_LIMITS.ID_PATTERN.test(note.id) ? note.id : createSafeId('note');
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', safeId), {
      ownerId: uid,
      title: note.title.slice(0, SCHEMA_LIMITS.NOTE_TITLE_MAX),
      content: note.content.slice(0, SCHEMA_LIMITS.NOTE_CONTENT_MAX),
      paperTheme: VALID_PAPERS.has(note.paperTheme) ? note.paperTheme : 'cloud',
      folder: VALID_FOLDERS.has(note.folder) ? note.folder : 'daily',
      moodTag: note.moodTag === '' || VALID_MOODS.has(note.moodTag) ? note.moodTag : '',
      pinned: Boolean(note.pinned),
      stickers: sanitizeStickers(note.stickers),
      checklist: sanitizeChecklist(note.checklist),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNoteInCloud(uid: string, note: Note): Promise<void> {
  const path = `users/${uid}/notes/${note.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', note.id), {
      title: note.title.slice(0, SCHEMA_LIMITS.NOTE_TITLE_MAX),
      content: note.content.slice(0, SCHEMA_LIMITS.NOTE_CONTENT_MAX),
      paperTheme: VALID_PAPERS.has(note.paperTheme) ? note.paperTheme : 'cloud',
      folder: VALID_FOLDERS.has(note.folder) ? note.folder : 'daily',
      moodTag: note.moodTag === '' || VALID_MOODS.has(note.moodTag) ? note.moodTag : '',
      pinned: Boolean(note.pinned),
      stickers: sanitizeStickers(note.stickers),
      checklist: sanitizeChecklist(note.checklist),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNoteInCloud(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMoodInCloud(
  uid: string,
  entry: MoodEntry,
  existsInCloud: boolean,
): Promise<void> {
  if (!SCHEMA_LIMITS.DATE_PATTERN.test(entry.date)) {
    throw new Error('Invalid date format for mood entry.');
  }
  const path = `users/${uid}/moods/${entry.date}`;
  const ref = doc(db, 'users', uid, 'moods', entry.date);
  const commonFields = {
    mood: VALID_MOODS.has(entry.mood) ? entry.mood : 'cozy',
    energy: clamp(Math.round(entry.energy), 1, 5),
    factors: sanitizeFactors(entry.factors),
    reflection: entry.reflection.slice(0, SCHEMA_LIMITS.MOOD_REFLECTION_MAX),
    stickerId: entry.stickerId.slice(0, SCHEMA_LIMITS.STICKER_ID_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsInCloud) {
      await updateDoc(ref, commonFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: entry.date,
        ...commonFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteMoodInCloud(uid: string, moodDate: string): Promise<void> {
  const path = `users/${uid}/moods/${moodDate}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'moods', moodDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePreferencesInCloud(
  uid: string,
  prefs: UserPreferences,
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');
  const safeName =
    prefs.notebookName.trim().slice(0, SCHEMA_LIMITS.NOTEBOOK_NAME_MAX) || 'My MochiNote';
  const safePaper = VALID_PAPERS.has(prefs.defaultPaper) ? prefs.defaultPaper : 'sakura';
  const safePasscodeEnabled =
    Boolean(prefs.passcodeEnabled) &&
    prefs.passcodeHash.length === 64 &&
    prefs.passcodeSalt.length >= 16;

  const mutableFields = {
    notebookName: safeName,
    defaultPaper: safePaper,
    passcodeEnabled: safePasscodeEnabled,
    passcodeHash: safePasscodeEnabled ? prefs.passcodeHash.slice(0, 128) : '',
    passcodeSalt: safePasscodeEnabled ? prefs.passcodeSalt.slice(0, 64) : '',
    autoLockMinutes: clamp(Math.round(prefs.autoLockMinutes), 0, 60),
    lockOnLaunch: Boolean(prefs.lockOnLaunch),
    updatedAt: serverTimestamp(),
  };

  try {
    if (prefs.existsInCloud) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      prefs.existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}
