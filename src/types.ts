export type PaperThemeKey =
  | 'cloud'
  | 'sakura'
  | 'matcha'
  | 'lavender'
  | 'peach'
  | 'sky'
  | 'butter';

export type FolderKey = 'daily' | 'ideas' | 'gratitude' | 'lists' | 'secret';

export type MoodKey = 'radiant' | 'cozy' | 'dreamy' | 'tender' | 'cloudy';

export type MoodTagKey = '' | MoodKey;

export type AppView = 'notes' | 'mood';

export interface PlacedSticker {
  id: string;
  stickerId: string;
  /** Percentage from left edge of note sheet (0–100) */
  x: number;
  /** Percentage from top edge of note sheet (0–100) */
  y: number;
  /** Scale multiplier (0.5–2.2) */
  scale: number;
  /** Rotation angle in degrees (-45–45) */
  rotation: number;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Note {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  paperTheme: PaperThemeKey;
  folder: FolderKey;
  moodTag: MoodTagKey;
  pinned: boolean;
  stickers: PlacedSticker[];
  checklist: ChecklistItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MoodEntry {
  date: string; // YYYY-MM-DD
  ownerId: string;
  mood: MoodKey;
  energy: number; // 1..5
  factors: string[];
  reflection: string;
  stickerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserPreferences {
  ownerId: string;
  notebookName: string;
  defaultPaper: PaperThemeKey;
  passcodeEnabled: boolean;
  passcodeHash: string;
  passcodeSalt: string;
  autoLockMinutes: number;
  lockOnLaunch: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  existsInCloud?: boolean;
}

/** Verbatim validation limits synchronized with firebase-blueprint.json and firestore.rules */
export const SCHEMA_LIMITS = {
  NOTEBOOK_NAME_MAX: 60,
  NOTE_TITLE_MAX: 160,
  NOTE_CONTENT_MAX: 20000,
  NOTE_STICKERS_MAX: 20,
  NOTE_CHECKLIST_MAX: 40,
  CHECKLIST_TEXT_MAX: 200,
  MOOD_FACTORS_MAX: 8,
  MOOD_FACTOR_LEN_MAX: 40,
  MOOD_REFLECTION_MAX: 600,
  STICKER_ID_MAX: 64,
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;
