import type { FolderKey, MoodKey, PaperThemeKey } from '../types';

export interface PaperThemeMeta {
  key: PaperThemeKey;
  label: string;
  bg: string;
  surface: string;
  border: string;
  swatch: string;
  accentText: string;
}

export const PAPER_THEMES: PaperThemeMeta[] = [
  {
    key: 'cloud',
    label: 'Milk Paper',
    bg: '#FFFFFF',
    surface: '#FAF7F3',
    border: '#E7DFD7',
    swatch: '#F7F3EE',
    accentText: '#5C504B',
  },
  {
    key: 'sakura',
    label: 'Sakura Blush',
    bg: '#FFF2F5',
    surface: '#FCE6EC',
    border: '#F3CFD9',
    swatch: '#FAD4DF',
    accentText: '#913E59',
  },
  {
    key: 'matcha',
    label: 'Matcha Mist',
    bg: '#F2FAF3',
    surface: '#E5F4E7',
    border: '#C9E4CE',
    swatch: '#CBE7D0',
    accentText: '#2F6842',
  },
  {
    key: 'lavender',
    label: 'Lavender Milk',
    bg: '#F6F2FD',
    surface: '#ECE4FA',
    border: '#DAD0F4',
    swatch: '#DCD1F6',
    accentText: '#58418E',
  },
  {
    key: 'peach',
    label: 'Peach Cream',
    bg: '#FFF5ED',
    surface: '#FDE9DA',
    border: '#F4D5BC',
    swatch: '#FAD6BA',
    accentText: '#96502A',
  },
  {
    key: 'sky',
    label: 'Sky Soda',
    bg: '#F0F7FD',
    surface: '#E2F0FA',
    border: '#C9DFF2',
    swatch: '#C9E3F8',
    accentText: '#2A5C87',
  },
  {
    key: 'butter',
    label: 'Butter Lemon',
    bg: '#FEFCEB',
    surface: '#FCF6D4',
    border: '#EFE2AC',
    swatch: '#F7E9AE',
    accentText: '#7D6014',
  },
];

export const PAPER_THEME_MAP: Record<PaperThemeKey, PaperThemeMeta> = Object.fromEntries(
  PAPER_THEMES.map((theme) => [theme.key, theme]),
) as Record<PaperThemeKey, PaperThemeMeta>;

export interface FolderMeta {
  key: FolderKey;
  label: string;
  tint: string;
}

export const FOLDERS: FolderMeta[] = [
  { key: 'daily', label: 'Daily Pages', tint: '#FAD4DF' },
  { key: 'gratitude', label: 'Gratitude', tint: '#CBE7D0' },
  { key: 'ideas', label: 'Daydreams', tint: '#DCD1F6' },
  { key: 'lists', label: 'To-Do Lists', tint: '#C9E3F8' },
  { key: 'secret', label: 'Private Vault', tint: '#FAD6BA' },
];

export const FOLDER_MAP: Record<FolderKey, FolderMeta> = Object.fromEntries(
  FOLDERS.map((folder) => [folder.key, folder]),
) as Record<FolderKey, FolderMeta>;

export interface MoodMeta {
  key: MoodKey;
  label: string;
  shortNote: string;
  bg: string;
  border: string;
  ink: string;
  fill: string;
}

export const MOODS: MoodMeta[] = [
  {
    key: 'radiant',
    label: 'Radiant',
    shortNote: 'Bright, uplifted & energized',
    bg: '#FEF7D6',
    border: '#EEDB8B',
    ink: '#7C5A0D',
    fill: '#F7D774',
  },
  {
    key: 'cozy',
    label: 'Cozy',
    shortNote: 'Calm, grounded & content',
    bg: '#E8F6EB',
    border: '#BDE0C5',
    ink: '#26613A',
    fill: '#A8DEB4',
  },
  {
    key: 'dreamy',
    label: 'Dreamy',
    shortNote: 'Reflective, soft & creative',
    bg: '#F1EBFC',
    border: '#D5C7F2',
    ink: '#533B8A',
    fill: '#CBB8F4',
  },
  {
    key: 'tender',
    label: 'Tender',
    shortNote: 'Quiet, sensitive & needing care',
    bg: '#E8F3FC',
    border: '#BEDAF2',
    ink: '#255680',
    fill: '#AED3F2',
  },
  {
    key: 'cloudy',
    label: 'Cloudy',
    shortNote: 'Tired, heavy or overwhelmed',
    bg: '#FDECEF',
    border: '#F2C6CF',
    ink: '#8C374F',
    fill: '#F5BCC8',
  },
];

export const MOOD_MAP: Record<MoodKey, MoodMeta> = Object.fromEntries(
  MOODS.map((mood) => [mood.key, mood]),
) as Record<MoodKey, MoodMeta>;

export const DAILY_FACTORS: string[] = [
  'Restful sleep',
  'Warm tea or matcha',
  'Fresh air walk',
  'Reading time',
  'Creative flow',
  'Time with loved ones',
  'Cozy rain',
  'Slow morning',
  'Good meal',
  'Focused work',
  'Needed rest',
  'Music & calm',
];

export interface StickerCatalogItem {
  id: string;
  label: string;
  category: 'watercolor' | 'stationery';
  imageSrc?: string;
}

export const STICKER_CATALOG: StickerCatalogItem[] = [
  {
    id: 'mochi-cat',
    label: 'Mochi Cat',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_mochi_cat_1797160527212.jpg',
  },
  {
    id: 'matcha-cup',
    label: 'Matcha Latte',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_matcha_cup_1797160524903.jpg',
  },
  {
    id: 'strawberry-cake',
    label: 'Shortcake',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_strawberry_cake_1797160525221.jpg',
  },
  {
    id: 'bunny-letter',
    label: 'Bunny Letter',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_bunny_letter_1797160526027.jpg',
  },
  {
    id: 'dreamy-cloud',
    label: 'Moon Cloud',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_dreamy_cloud_1797160525839.jpg',
  },
  {
    id: 'tulip-bouquet',
    label: 'Tulip Bouquet',
    category: 'watercolor',
    imageSrc: '/src/assets/images/sticker_tulip_bouquet_1797160527000.jpg',
  },
  // 12 bespoke inline SVG stationery stamps & washi stickers
  { id: 'washi-sakura', label: 'Sakura Washi', category: 'stationery' },
  { id: 'washi-check', label: 'Matcha Gingham', category: 'stationery' },
  { id: 'star-confetti', label: 'Butter Stars', category: 'stationery' },
  { id: 'clover-sprout', label: 'Lucky Clover', category: 'stationery' },
  { id: 'peach-heart', label: 'Peach Heart', category: 'stationery' },
  { id: 'daisy-bloom', label: 'Butter Daisy', category: 'stationery' },
  { id: 'ribbon-bow', label: 'Blush Ribbon', category: 'stationery' },
  { id: 'crescent-charm', label: 'Lilac Moon', category: 'stationery' },
  { id: 'postage-stamp', label: 'Air Mail', category: 'stationery' },
  { id: 'teacup-steam', label: 'Rose Teacup', category: 'stationery' },
  { id: 'rainbow-arc', label: 'Pastel Rainbow', category: 'stationery' },
  { id: 'berry-jam', label: 'Berry Jar', category: 'stationery' },
];

export const STICKER_MAP: Record<string, StickerCatalogItem> = Object.fromEntries(
  STICKER_CATALOG.map((item) => [item.id, item]),
);

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatFriendlyDate(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatFriendlyDateTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
