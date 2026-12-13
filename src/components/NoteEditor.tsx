import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Maximize2,
  Minimize2,
  Pin,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { FolderKey, MoodTagKey, Note, PaperThemeKey, PlacedSticker } from '../types';
import { SCHEMA_LIMITS } from '../types';
import {
  FOLDER_MAP,
  FOLDERS,
  formatFriendlyDateTime,
  MOOD_MAP,
  MOODS,
  PAPER_THEME_MAP,
  PAPER_THEMES,
  STICKER_CATALOG,
} from '../lib/constants';
import { createSafeId } from '../lib/store';
import { MoodIcon, StickerVisual } from './MoodIcon';

interface NoteEditorProps {
  note: Note;
  saveState: 'saved' | 'saving' | 'local';
  onChange: (updated: Note, immediate?: boolean) => void;
  onDelete: (noteId: string) => void;
  onBackMobile?: () => void;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  saveState,
  onChange,
  onDelete,
  onBackMobile,
}) => {
  const [stickerTrayOpen, setStickerTrayOpen] = useState(false);
  const [stickerFilter, setStickerFilter] = useState<'all' | 'watercolor' | 'stationery'>('all');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const paper = PAPER_THEME_MAP[note.paperTheme] || PAPER_THEME_MAP.cloud;
  const folderMeta = FOLDER_MAP[note.folder] || FOLDER_MAP.daily;

  useEffect(() => {
    setSelectedStickerId(null);
    setConfirmDelete(false);
  }, [note.id]);

  const handleFieldChange = <K extends keyof Note>(
    key: K,
    value: Note[K],
    immediate = false,
  ) => {
    onChange(
      {
        ...note,
        [key]: value,
        updatedAtMs: Date.now(),
      },
      immediate,
    );
  };

  const handleAddSticker = (catalogStickerId: string) => {
    if (note.stickers.length >= SCHEMA_LIMITS.NOTE_STICKERS_MAX) return;
    const offsetIndex = note.stickers.length % 5;
    const newSticker: PlacedSticker = {
      id: createSafeId('stk'),
      stickerId: catalogStickerId,
      x: Math.min(82, 62 + offsetIndex * 5),
      y: Math.min(78, 12 + offsetIndex * 11),
      scale: 1,
      rotation: offsetIndex % 2 === 0 ? -5 : 6,
    };
    const nextStickers = [...note.stickers, newSticker];
    handleFieldChange('stickers', nextStickers, true);
    setSelectedStickerId(newSticker.id);
  };

  const updatePlacedSticker = (
    placedId: string,
    patch: Partial<PlacedSticker>,
    immediate = true,
  ) => {
    const next = note.stickers.map((s) => (s.id === placedId ? { ...s, ...patch } : s));
    handleFieldChange('stickers', next, immediate);
  };

  const removePlacedSticker = (placedId: string) => {
    const next = note.stickers.filter((s) => s.id !== placedId);
    handleFieldChange('stickers', next, true);
    if (selectedStickerId === placedId) {
      setSelectedStickerId(null);
    }
  };

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: PlacedSticker,
  ) => {
    e.stopPropagation();
    setSelectedStickerId(sticker.id);
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    draggingRef.current = {
      id: sticker.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
      moved: false,
    };
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    const container = canvasRef.current;
    if (!drag || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
    if (Math.abs(e.clientX - drag.startClientX) > 2 || Math.abs(e.clientY - drag.startClientY) > 2) {
      drag.moved = true;
    }

    const nextX = Math.max(-4, Math.min(92, drag.origX + dxPct));
    const nextY = Math.max(-4, Math.min(92, drag.origY + dyPct));

    // Update local React state only while dragging (no Firestore writes during pointer move)
    const next = note.stickers.map((s) =>
      s.id === drag.id
        ? { ...s, x: Number(nextX.toFixed(2)), y: Number(nextY.toFixed(2)) }
        : s,
    );
    onChange({ ...note, stickers: next, updatedAtMs: Date.now() }, false);
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag) return;
    if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    }
    const wasMoved = drag.moved;
    draggingRef.current = null;
    if (wasMoved) {
      onChange({ ...note, updatedAtMs: Date.now() }, true);
    }
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChecklistText.trim().slice(0, SCHEMA_LIMITS.CHECKLIST_TEXT_MAX);
    if (!trimmed || note.checklist.length >= SCHEMA_LIMITS.NOTE_CHECKLIST_MAX) return;
    const next = [
      ...note.checklist,
      { id: createSafeId('chk'), text: trimmed, done: false },
    ];
    handleFieldChange('checklist', next, true);
    setNewChecklistText('');
  };

  const handleToggleChecklist = (id: string) => {
    const next = note.checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item,
    );
    handleFieldChange('checklist', next, true);
  };

  const handleRemoveChecklist = (id: string) => {
    const next = note.checklist.filter((item) => item.id !== id);
    handleFieldChange('checklist', next, true);
  };

  const visibleCatalog =
    stickerFilter === 'all'
      ? STICKER_CATALOG
      : STICKER_CATALOG.filter((s) => s.category === stickerFilter);

  const selectedSticker = note.stickers.find((s) => s.id === selectedStickerId) || null;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#EAE2DA] bg-[#FCF9F6]">
        <div className="flex items-center gap-3 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="lg:hidden min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#5C504B] hover:bg-[#F2EAE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ← Notes
            </button>
          )}

          {/* Pastel paper swatches */}
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Paper tint">
            {PAPER_THEMES.map((theme) => {
              const active = note.paperTheme === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => handleFieldChange('paperTheme', theme.key as PaperThemeKey, true)}
                  title={theme.label}
                  aria-label={`${theme.label} paper`}
                  aria-checked={active}
                  role="radio"
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463] ${
                    active ? 'scale-110 ring-2 ring-[#9E4463]/70 ring-offset-1' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: theme.swatch, borderColor: theme.border }}
                />
              );
            })}
          </div>

          <span className="hidden sm:inline text-[#D5C9BF]" aria-hidden="true">
            |
          </span>

          {/* Folder selector */}
          <select
            aria-label="Notebook shelf"
            value={note.folder}
            onChange={(e) => handleFieldChange('folder', e.target.value as FolderKey, true)}
            className="text-xs font-medium text-[#544743] bg-transparent hover:bg-[#F2EAE2] rounded-lg px-2.5 py-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
          >
            {FOLDERS.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>

          {/* Optional note mood stamp */}
          <select
            aria-label="Note mood stamp"
            value={note.moodTag}
            onChange={(e) => handleFieldChange('moodTag', e.target.value as MoodTagKey, true)}
            className="text-xs font-medium text-[#544743] bg-transparent hover:bg-[#F2EAE2] rounded-lg px-2.5 py-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
          >
            <option value="">No mood stamp</option>
            {MOODS.map((m) => (
              <option key={m.key} value={m.key}>
                Feeling {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStickerTrayOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463] ${
              stickerTrayOpen
                ? 'bg-[#9E4463] text-white'
                : 'bg-[#F8E7EE] text-[#8A3554] hover:bg-[#F4DAE4]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Stickers ({note.stickers.length}/{SCHEMA_LIMITS.NOTE_STICKERS_MAX})
          </button>

          <button
            type="button"
            onClick={() => handleFieldChange('pinned', !note.pinned, true)}
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            title={note.pinned ? 'Unpin note' : 'Pin note'}
            className={`min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463] ${
              note.pinned
                ? 'bg-[#FCE5A2]/60 text-[#7A590D]'
                : 'text-[#6B5E59] hover:bg-[#F2EAE2]'
            }`}
          >
            <Pin className="w-4 h-4" />
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDelete(note.id)}
                className="px-3 py-1.5 rounded-lg bg-[#C23B55] text-white text-xs font-medium hover:bg-[#A52E45] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6B5E59] hover:bg-[#F2EAE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete note"
              title="Delete note"
              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl text-[#6B5E59] hover:text-[#B93850] hover:bg-[#FDECEF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Editor + Collapsible Sticker Drawer */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div
          className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-8"
          onClick={() => setSelectedStickerId(null)}
        >
          {/* Pastel Stationery Sheet */}
          <div
            ref={canvasRef}
            className="relative max-w-3xl mx-auto min-h-[600px] rounded-2xl border paper-dot-grid p-6 sm:p-10 transition-colors duration-200 overflow-hidden"
            style={{
              backgroundColor: paper.bg,
              borderColor: paper.border,
            }}
          >
            {/* Quiet unboxed stationery metadata strip */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-4 mb-6 border-b border-black/[0.06] text-xs text-[#736661]">
              <div className="flex flex-wrap items-center gap-2">
                <span>{folderMeta.label}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Updated {formatFriendlyDateTime(note.updatedAtMs)}</span>
                {note.moodTag && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: MOOD_MAP[note.moodTag].ink }}>
                      <MoodIcon mood={note.moodTag} size={18} />
                      Feeling {MOOD_MAP[note.moodTag].label}
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs text-[#7D706B]">
                {saveState === 'saving'
                  ? 'Syncing…'
                  : saveState === 'saved'
                  ? 'Synced across devices'
                  : 'Saved on this device'}
              </span>
            </div>

            {/* Editable Title */}
            <input
              type="text"
              value={note.title}
              maxLength={SCHEMA_LIMITS.NOTE_TITLE_MAX}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="Untitled page..."
              className="relative z-10 w-full bg-transparent font-display text-2xl sm:text-3xl font-semibold text-[#2E2624] placeholder:text-[#B4A69E] focus:outline-none mb-5"
            />

            {/* Editable Body */}
            <textarea
              value={note.content}
              maxLength={SCHEMA_LIMITS.NOTE_CONTENT_MAX}
              onChange={(e) => handleFieldChange('content', e.target.value)}
              placeholder="Write your thoughts, tiny joys, or plans for the day..."
              rows={11}
              className="relative z-10 w-full bg-transparent text-[15px] leading-[1.8] text-[#3A302D] placeholder:text-[#B4A69E] resize-none focus:outline-none min-h-[260px]"
            />

            {/* Lightweight Checklist Section */}
            <div className="relative z-10 mt-6 pt-5 border-t border-black/[0.06]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-[#6B5E59] tracking-wide">
                  Checklist
                </h3>
                {note.checklist.length > 0 && (
                  <span className="text-xs text-[#7D706B] tabular-nums">
                    {note.checklist.filter((i) => i.done).length} of {note.checklist.length} done
                  </span>
                )}
              </div>

              {note.checklist.length > 0 && (
                <ul className="space-y-1.5 mb-3">
                  {note.checklist.map((item) => (
                    <li
                      key={item.id}
                      className="group flex items-center gap-2.5 py-1 text-sm text-[#3A302D]"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(item.id)}
                        aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                        className="text-[#9E4463] hover:opacity-80 cursor-pointer shrink-0"
                      >
                        {item.done ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-[#9B8C85]" />
                        )}
                      </button>
                      <span
                        className={`flex-1 break-words ${
                          item.done ? 'line-through text-[#9A8D87]' : ''
                        }`}
                      >
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklist(item.id)}
                        aria-label="Remove checklist item"
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[#8E7F78] hover:text-[#B93850] transition-opacity cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {note.checklist.length < SCHEMA_LIMITS.NOTE_CHECKLIST_MAX && (
                <form onSubmit={handleAddChecklistItem} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newChecklistText}
                    maxLength={SCHEMA_LIMITS.CHECKLIST_TEXT_MAX}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    placeholder="Add a little task..."
                    className="flex-1 bg-white/60 border border-black/[0.08] rounded-xl px-3.5 py-2 text-sm text-[#2E2624] placeholder:text-[#9E9089] focus:outline-none focus:border-[#9E4463]/50"
                  />
                  <button
                    type="submit"
                    disabled={!newChecklistText.trim()}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/80 border border-black/[0.08] text-xs font-medium text-[#4A3F3B] hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </form>
              )}
            </div>

            {/* Draggable Placed Stickers Layer */}
            {note.stickers.map((sticker) => {
              const isSelected = selectedStickerId === sticker.id;
              return (
                <div
                  key={sticker.id}
                  onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
                  onPointerMove={handleStickerPointerMove}
                  onPointerUp={handleStickerPointerUp}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStickerId(sticker.id);
                  }}
                  style={{
                    left: `${sticker.x}%`,
                    top: `${sticker.y}%`,
                    transform: `rotate(${sticker.rotation}deg) scale(${sticker.scale})`,
                    touchAction: 'none',
                  }}
                  className={`absolute z-20 cursor-grab active:cursor-grabbing select-none rounded-2xl p-1 transition-shadow ${
                    isSelected
                      ? 'ring-2 ring-[#9E4463] ring-dashed bg-white/35'
                      : 'hover:ring-1 hover:ring-[#9E4463]/40'
                  }`}
                  title="Drag to move · Click for rotate/resize"
                >
                  <StickerVisual stickerId={sticker.stickerId} size={86} />
                </div>
              );
            })}
          </div>

          {/* Selected Sticker Micro-Controls Bar */}
          {selectedSticker && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl mx-auto mt-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border border-[#E7DFD7] rounded-xl text-xs text-[#544743]"
            >
              <span className="font-medium">
                Sticker selected — drag directly on the page to reposition
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updatePlacedSticker(selectedSticker.id, {
                      rotation: Math.max(-45, selectedSticker.rotation - 10),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5EFE9] cursor-pointer whitespace-nowrap"
                  title="Rotate left"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Tilt L
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePlacedSticker(selectedSticker.id, {
                      rotation: Math.min(45, selectedSticker.rotation + 10),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5EFE9] cursor-pointer whitespace-nowrap"
                  title="Rotate right"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Tilt R
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePlacedSticker(selectedSticker.id, {
                      scale: Math.max(0.6, Number((selectedSticker.scale - 0.15).toFixed(2))),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5EFE9] cursor-pointer whitespace-nowrap"
                  title="Smaller"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePlacedSticker(selectedSticker.id, {
                      scale: Math.min(1.8, Number((selectedSticker.scale + 0.15).toFixed(2))),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5EFE9] cursor-pointer whitespace-nowrap"
                  title="Larger"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removePlacedSticker(selectedSticker.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#B93850] hover:bg-[#FDECEF] cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Peel Off
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Slide-Out Stationery Sticker Drawer */}
        {stickerTrayOpen && (
          <aside className="w-72 shrink-0 border-l border-[#EAE2DA] bg-[#FCF9F6] flex flex-col min-h-0">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#EAE2DA]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#2E2624]">
                  Sticker Tray
                </h2>
                <p className="text-xs text-[#736661]">Tap a sticker to stamp onto this page</p>
              </div>
              <button
                type="button"
                onClick={() => setStickerTrayOpen(false)}
                aria-label="Close sticker tray"
                className="p-1.5 rounded-lg text-[#6B5E59] hover:bg-[#F2EAE2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 pt-3 pb-2">
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2ECE6] rounded-xl">
                {(
                  [
                    ['all', 'All'],
                    ['watercolor', 'Painted'],
                    ['stationery', 'Stamps'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStickerFilter(key)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stickerFilter === key
                        ? 'bg-white text-[#2E2624] shadow-xs'
                        : 'text-[#6B5E59] hover:text-[#2E2624]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-6 pt-2">
              {note.stickers.length >= SCHEMA_LIMITS.NOTE_STICKERS_MAX && (
                <p className="text-xs text-[#9E4463] mb-3">
                  This page reached the {SCHEMA_LIMITS.NOTE_STICKERS_MAX}-sticker limit. Peel one off to add more.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {visibleCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={note.stickers.length >= SCHEMA_LIMITS.NOTE_STICKERS_MAX}
                    onClick={() => handleAddSticker(item.id)}
                    className="group flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-white border border-[#EAE2DA] hover:border-[#D9A7B8] hover:bg-[#FFF9FB] disabled:opacity-45 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
                  >
                    <div className="h-16 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <StickerVisual stickerId={item.id} size={60} />
                    </div>
                    <span className="text-xs font-medium text-[#544743] truncate max-w-full">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
