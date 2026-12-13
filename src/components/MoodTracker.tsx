import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import type { MoodEntry, MoodKey } from '../types';
import { SCHEMA_LIMITS } from '../types';
import {
  DAILY_FACTORS,
  formatLocalDateKey,
  MOOD_MAP,
  MOODS,
  STICKER_CATALOG,
} from '../lib/constants';
import { MoodIcon, StickerVisual } from './MoodIcon';

interface MoodTrackerProps {
  moods: MoodEntry[];
  ownerId: string;
  onSaveMood: (entry: MoodEntry, exists: boolean) => Promise<void>;
  onDeleteMood: (moodDate: string) => Promise<void>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MoodTracker: React.FC<MoodTrackerProps> = ({
  moods,
  ownerId,
  onSaveMood,
  onDeleteMood,
}) => {
  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const moodByDate = useMemo(() => {
    const map = new Map<string, MoodEntry>();
    for (const m of moods) {
      map.set(m.date, m);
    }
    return map;
  }, [moods]);

  const existingEntry = moodByDate.get(selectedDate);

  const [mood, setMood] = useState<MoodKey>(existingEntry?.mood || 'cozy');
  const [energy, setEnergy] = useState<number>(existingEntry?.energy || 3);
  const [factors, setFactors] = useState<string[]>(existingEntry?.factors || []);
  const [reflection, setReflection] = useState<string>(existingEntry?.reflection || '');
  const [stickerId, setStickerId] = useState<string>(existingEntry?.stickerId || 'mochi-cat');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (existingEntry) {
      setMood(existingEntry.mood);
      setEnergy(existingEntry.energy);
      setFactors(existingEntry.factors);
      setReflection(existingEntry.reflection);
      setStickerId(existingEntry.stickerId || 'mochi-cat');
    } else {
      setMood('cozy');
      setEnergy(3);
      setFactors([]);
      setReflection('');
      setStickerId('mochi-cat');
    }
    setSavedNotice(false);
  }, [selectedDate, existingEntry]);

  const toggleFactor = (factor: string) => {
    setFactors((prev) => {
      if (prev.includes(factor)) return prev.filter((f) => f !== factor);
      if (prev.length >= SCHEMA_LIMITS.MOOD_FACTORS_MAX) return prev;
      return [...prev, factor];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const now = Date.now();
      await onSaveMood(
        {
          date: selectedDate,
          ownerId,
          mood,
          energy,
          factors,
          reflection: reflection.trim().slice(0, SCHEMA_LIMITS.MOOD_REFLECTION_MAX),
          stickerId,
          createdAtMs: existingEntry?.createdAtMs || now,
          updatedAtMs: now,
        },
        Boolean(existingEntry),
      );
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  // Calendar math
  const year = calendarMonth.getFullYear();
  const monthIdx = calendarMonth.getMonth();
  const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const monthLabel = calendarMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Stats computation
  const stats = useMemo(() => {
    // Current streak ending today or yesterday
    let streak = 0;
    const cursor = new Date();
    if (!moodByDate.has(formatLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (moodByDate.has(formatLocalDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}-`;
    const monthEntries = moods.filter((m) => m.date.startsWith(monthPrefix));

    const counts: Record<MoodKey, number> = {
      radiant: 0,
      cozy: 0,
      dreamy: 0,
      tender: 0,
      cloudy: 0,
    };
    let energyTotal = 0;
    for (const m of moods) {
      counts[m.mood] = (counts[m.mood] || 0) + 1;
      energyTotal += m.energy;
    }

    let topMood: MoodKey | null = null;
    let topCount = 0;
    for (const m of MOODS) {
      if (counts[m.key] > topCount) {
        topCount = counts[m.key];
        topMood = m.key;
      }
    }

    const avgEnergy = moods.length > 0 ? (energyTotal / moods.length).toFixed(1) : '—';

    return {
      streak,
      monthCount: monthEntries.length,
      topMood,
      avgEnergy,
      counts,
      total: moods.length,
    };
  }, [moods, moodByDate, year, monthIdx]);

  const formattedSelectedDate = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, [selectedDate]);

  const watercolorStickers = STICKER_CATALOG.slice(0, 6);

  return (
    <div className="h-full overflow-y-auto px-5 py-6 sm:px-10 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#EAE2DA]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E2624]">
              Daily Mood Journal
            </h1>
            <p className="text-sm text-[#6B5E59] mt-1">
              Check in each day with a pastel mood stamp, gentle reflection, and synced calendar history.
            </p>
          </div>
          {selectedDate !== todayKey && (
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayKey);
                const now = new Date();
                setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="px-4 py-2 rounded-xl border border-[#E0D6CE] bg-white text-xs font-medium text-[#4A3F3B] hover:bg-[#F7F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jump to Today
            </button>
          )}
        </div>

        {/* 4-Column Tabular Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#EAE2DA] rounded-2xl p-4">
            <p className="text-xs text-[#736661]">Current streak</p>
            <p className="font-display text-2xl font-semibold text-[#2E2624] mt-1 tabular-nums">
              {stats.streak} {stats.streak === 1 ? 'day' : 'days'}
            </p>
          </div>
          <div className="bg-white border border-[#EAE2DA] rounded-2xl p-4">
            <p className="text-xs text-[#736661]">Logged this month</p>
            <p className="font-display text-2xl font-semibold text-[#2E2624] mt-1 tabular-nums">
              {stats.monthCount} / {daysInMonth}
            </p>
          </div>
          <div className="bg-white border border-[#EAE2DA] rounded-2xl p-4">
            <p className="text-xs text-[#736661]">Most frequent mood</p>
            <div className="flex items-center gap-2 mt-1">
              {stats.topMood ? (
                <>
                  <MoodIcon mood={stats.topMood} size={24} />
                  <span className="font-display text-xl font-semibold text-[#2E2624]">
                    {MOOD_MAP[stats.topMood].label}
                  </span>
                </>
              ) : (
                <span className="font-display text-xl font-semibold text-[#9E9089]">None yet</span>
              )}
            </div>
          </div>
          <div className="bg-white border border-[#EAE2DA] rounded-2xl p-4">
            <p className="text-xs text-[#736661]">Average energy</p>
            <p className="font-display text-2xl font-semibold text-[#2E2624] mt-1 tabular-nums">
              {stats.avgEnergy} / 5
            </p>
          </div>
        </div>

        {/* Two-Column Workspace: Check-In Form + Monthly Pastel Calendar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Check-In Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-[#EAE2DA] rounded-2xl p-6 sm:p-7 space-y-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#736661]">
                  {selectedDate === todayKey ? 'Today’s check-in' : 'Past check-in'}
                </p>
                <h2 className="font-display text-xl font-semibold text-[#2E2624] mt-0.5">
                  {formattedSelectedDate}
                </h2>
              </div>
              {existingEntry && (
                <button
                  type="button"
                  onClick={() => void onDeleteMood(selectedDate)}
                  aria-label="Delete mood entry"
                  className="p-2 rounded-xl text-[#8A7B75] hover:text-[#B93850] hover:bg-[#FDECEF] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* 5 Mood Choices */}
            <div>
              <label className="block text-xs font-medium text-[#5C504B] mb-2.5">
                How does today feel?
              </label>
              <div className="grid grid-cols-5 gap-2">
                {MOODS.map((m) => {
                  const active = mood === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setMood(m.key)}
                      className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463] ${
                        active ? 'scale-[1.03]' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: active ? m.bg : '#FAF7F4',
                        borderColor: active ? m.border : '#EAE2DA',
                      }}
                    >
                      <MoodIcon mood={m.key} size={36} />
                      <span
                        className="text-xs font-semibold whitespace-nowrap"
                        style={{ color: active ? m.ink : '#5C504B' }}
                      >
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#736661] mt-2">{MOOD_MAP[mood].shortNote}</p>
            </div>

            {/* Energy Level */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-[#5C504B]">Energy level</label>
                <span className="text-xs text-[#736661] tabular-nums">{energy} / 5</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergy(lvl)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors tabular-nums cursor-pointer ${
                      energy === lvl
                        ? 'bg-[#9E4463] text-white border-[#9E4463]'
                        : 'bg-[#FAF7F4] text-[#5C504B] border-[#EAE2DA] hover:bg-[#F3ECE6]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Daily Highlights / Influences */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-[#5C504B]">
                  What shaped your day?
                </label>
                <span className="text-xs text-[#7D706B] tabular-nums">
                  {factors.length}/{SCHEMA_LIMITS.MOOD_FACTORS_MAX}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {DAILY_FACTORS.map((factor) => {
                  const selected = factors.includes(factor);
                  return (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => toggleFactor(factor)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#F8E7EE] border-[#E5B8C8] text-[#83324E]'
                          : 'bg-[#FAF7F4] border-[#EAE2DA] text-[#5C504B] hover:bg-[#F3ECE6]'
                      }`}
                    >
                      {factor}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stamp a Sticker on Today's Entry */}
            <div>
              <label className="block text-xs font-medium text-[#5C504B] mb-2">
                Daily sticker stamp
              </label>
              <div className="grid grid-cols-6 gap-2">
                {watercolorStickers.map((s) => {
                  const active = stickerId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStickerId(s.id)}
                      title={s.label}
                      className={`flex items-center justify-center p-1.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FFF5F8] border-[#C97B97] scale-105'
                          : 'bg-[#FAF7F4] border-[#EAE2DA] hover:bg-white'
                      }`}
                    >
                      <StickerVisual stickerId={s.id} size={40} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Short Daily Reflection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="mood-reflection" className="text-xs font-medium text-[#5C504B]">
                  One-line reflection
                </label>
                <span className="text-xs text-[#7D706B] tabular-nums">
                  {reflection.length}/{SCHEMA_LIMITS.MOOD_REFLECTION_MAX}
                </span>
              </div>
              <textarea
                id="mood-reflection"
                value={reflection}
                maxLength={SCHEMA_LIMITS.MOOD_REFLECTION_MAX}
                onChange={(e) => setReflection(e.target.value)}
                rows={3}
                placeholder="Note a small moment you want to remember from today..."
                className="w-full rounded-xl border border-[#E5DDD5] bg-[#FCF9F6] px-4 py-3 text-sm text-[#2E2624] placeholder:text-[#A89A93] focus:outline-none focus:border-[#9E4463]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs text-[#6B5E59]">
                {savedNotice ? 'Mood entry saved.' : existingEntry ? 'Updating saved check-in' : 'Ready to log'}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E4463] text-white text-sm font-medium hover:bg-[#873853] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4" />
                    Saved
                  </>
                ) : saving ? (
                  'Saving…'
                ) : existingEntry ? (
                  'Update Check-In'
                ) : (
                  'Save Check-In'
                )}
              </button>
            </div>
          </form>

          {/* Right: Monthly Calendar & Mood Breakdown */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#EAE2DA] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-semibold text-[#2E2624]">
                  {monthLabel}
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(year, monthIdx - 1, 1))}
                    aria-label="Previous month"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#5C504B] hover:bg-[#F5EFE9] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(year, monthIdx + 1, 1))}
                    aria-label="Next month"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#5C504B] hover:bg-[#F5EFE9] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="text-[11px] font-medium text-[#8B7D77] py-1">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="aspect-square" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const dateKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(
                    dayNum,
                  ).padStart(2, '0')}`;
                  const entry = moodByDate.get(dateKey);
                  const isSelected = selectedDate === dateKey;
                  const isFuture = dateKey > todayKey;
                  const moodMeta = entry ? MOOD_MAP[entry.mood] : null;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isFuture}
                      onClick={() => setSelectedDate(dateKey)}
                      className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs tabular-nums transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isSelected
                          ? 'ring-2 ring-[#9E4463] ring-offset-1 font-semibold'
                          : 'hover:bg-[#F7F1EB]'
                      }`}
                      style={{
                        backgroundColor: moodMeta ? moodMeta.bg : undefined,
                        color: moodMeta ? moodMeta.ink : '#4A3F3B',
                      }}
                      title={
                        entry
                          ? `${dateKey}: ${MOOD_MAP[entry.mood].label}`
                          : isFuture
                          ? 'Future date'
                          : `Log mood for ${dateKey}`
                      }
                    >
                      <span>{dayNum}</span>
                      {entry && <MoodIcon mood={entry.mood} size={16} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pastel Mood Distribution */}
            <div className="bg-white border border-[#EAE2DA] rounded-2xl p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#2E2624] mb-4">
                Mood Balance
              </h3>
              <div className="space-y-3">
                {MOODS.map((m) => {
                  const count = stats.counts[m.key];
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={m.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-[#4A3F3B]">
                          <MoodIcon mood={m.key} size={18} />
                          {m.label}
                        </span>
                        <span className="text-[#736661] tabular-nums">
                          {count} · {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F5EFE9] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: m.fill }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
