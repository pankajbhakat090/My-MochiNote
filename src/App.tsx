import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookOpen,
  Cloud,
  CloudOff,
  Heart,
  Lock,
  LogIn,
  Pin,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  auth,
  signInWithGoogle,
  signOutGoogle,
  verifyGoogleIdentity,
} from './lib/firebase';
import {
  buildWelcomeStarterMoods,
  buildWelcomeStarterNotes,
  createNoteInCloud,
  createSafeId,
  defaultPreferences,
  deleteMoodInCloud,
  deleteNoteInCloud,
  loadLocalData,
  saveLocalMoods,
  saveLocalNotes,
  saveLocalPrefs,
  saveMoodInCloud,
  savePreferencesInCloud,
  subscribeUserMoods,
  subscribeUserNotes,
  subscribeUserPreferences,
  updateNoteInCloud,
} from './lib/store';
import {
  FOLDER_MAP,
  FOLDERS,
  formatFriendlyDate,
  formatLocalDateKey,
  MOOD_MAP,
  PAPER_THEME_MAP,
} from './lib/constants';
import type { AppView, FolderKey, MoodEntry, Note, UserPreferences } from './types';
import { MoodIcon, StickerVisual } from './components/MoodIcon';
import { NoteEditor } from './components/NoteEditor';
import { MoodTracker } from './components/MoodTracker';
import { PasscodeOverlay } from './components/PasscodeOverlay';
import { PrivacySettingsModal } from './components/PrivacySettingsModal';

type FolderFilter = 'all' | 'pinned' | FolderKey;

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncError, setSyncError] = useState<Error | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [notes, setNotes] = useState<Note[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(() => defaultPreferences('local'));
  const [cloudLoaded, setCloudLoaded] = useState(false);

  const [view, setView] = useState<AppView>('notes');
  const [folderFilter, setFolderFilter] = useState<FolderFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'local'>('local');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const sessionUnlockedUidRef = useRef<string | null>(null);
  const pendingSaveTimerRef = useRef<number | null>(null);
  const pendingNoteRef = useRef<Note | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Surface Firestore errors cleanly to ErrorBoundary
  if (syncError) {
    throw syncError;
  }

  // 1. Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudLoaded(false);
      }
    });
    return unsub;
  }, []);

  // 2. Load local or subscribe to Firestore live sync
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady) return;

    if (!uid) {
      const local = loadLocalData();
      setNotes(local.notes);
      setMoods(local.moods);
      setPrefs(local.prefs);
      setSaveState('local');
      setActiveNoteId((prev) =>
        prev && local.notes.some((n) => n.id === prev) ? prev : local.notes[0]?.id ?? null,
      );
      if (
        local.prefs.passcodeEnabled &&
        local.prefs.lockOnLaunch &&
        sessionUnlockedUidRef.current !== 'local'
      ) {
        setIsLocked(true);
      }
      return;
    }

    setCloudLoaded(false);
    setSaveState('saved');

    let gotNotes = false;
    let gotMoods = false;
    let gotPrefs = false;
    const markLoaded = () => {
      if (gotNotes && gotMoods && gotPrefs) {
        setCloudLoaded(true);
      }
    };

    const unsubNotes = subscribeUserNotes(
      uid,
      (cloudNotes) => {
        gotNotes = true;
        setNotes(cloudNotes);
        setActiveNoteId((prev) => {
          if (prev && cloudNotes.some((n) => n.id === prev)) return prev;
          return cloudNotes[0]?.id ?? null;
        });
        markLoaded();
      },
      (err) => setSyncError(err),
    );

    const unsubMoods = subscribeUserMoods(
      uid,
      (cloudMoods) => {
        gotMoods = true;
        setMoods(cloudMoods);
        markLoaded();
      },
      (err) => setSyncError(err),
    );

    const unsubPrefs = subscribeUserPreferences(
      uid,
      (cloudPrefs) => {
        gotPrefs = true;
        setPrefs(cloudPrefs);
        if (
          cloudPrefs.passcodeEnabled &&
          cloudPrefs.lockOnLaunch &&
          sessionUnlockedUidRef.current !== uid
        ) {
          setIsLocked(true);
        }
        markLoaded();
      },
      (err) => setSyncError(err),
    );

    return () => {
      unsubNotes();
      unsubMoods();
      unsubPrefs();
    };
  }, [authReady, uid]);

  // 3. Inactivity auto-lock watcher
  useEffect(() => {
    if (!prefs.passcodeEnabled || prefs.autoLockMinutes <= 0 || isLocked) return;

    const touch = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', touch, { passive: true });
    window.addEventListener('keydown', touch, { passive: true });

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= prefs.autoLockMinutes * 60_000) {
        setIsLocked(true);
      }
    }, 15_000);

    return () => {
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.clearInterval(interval);
    };
  }, [prefs.passcodeEnabled, prefs.autoLockMinutes, isLocked]);

  // Flush debounced note save helper
  const flushPendingNoteSave = useCallback(async () => {
    if (pendingSaveTimerRef.current !== null) {
      window.clearTimeout(pendingSaveTimerRef.current);
      pendingSaveTimerRef.current = null;
    }
    const pending = pendingNoteRef.current;
    pendingNoteRef.current = null;
    if (pending && uid) {
      setSaveState('saving');
      try {
        await updateNoteInCloud(uid, pending);
        setSaveState('saved');
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  }, [uid]);

  useEffect(() => {
    return () => {
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
      }
    };
  }, []);

  // --- Note Actions ---
  const handleCreateNote = async () => {
    await flushPendingNoteSave();
    const now = Date.now();
    const targetFolder: FolderKey =
      folderFilter !== 'all' && folderFilter !== 'pinned' ? folderFilter : 'daily';

    const newNote: Note = {
      id: createSafeId('note'),
      ownerId: uid || 'local',
      title: '',
      content: '',
      paperTheme: prefs.defaultPaper || 'sakura',
      folder: targetFolder,
      moodTag: '',
      pinned: false,
      stickers: [],
      checklist: [],
      createdAtMs: now,
      updatedAtMs: now,
    };

    setView('notes');
    setActiveNoteId(newNote.id);
    setMobileShowEditor(true);

    if (uid) {
      setNotes((prev) => [newNote, ...prev]);
      setSaveState('saving');
      try {
        await createNoteInCloud(uid, newNote);
        setSaveState('saved');
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      setNotes((prev) => {
        const next = [newNote, ...prev];
        saveLocalNotes(next);
        return next;
      });
    }
  };

  const handleUpdateNote = (updated: Note, immediate = false) => {
    setNotes((prev) => {
      const next = prev.map((n) => (n.id === updated.id ? updated : n));
      if (!uid) {
        saveLocalNotes(next);
      }
      return next;
    });

    if (!uid) {
      setSaveState('local');
      return;
    }

    pendingNoteRef.current = updated;
    if (pendingSaveTimerRef.current !== null) {
      window.clearTimeout(pendingSaveTimerRef.current);
      pendingSaveTimerRef.current = null;
    }

    if (immediate) {
      void flushPendingNoteSave();
    } else {
      setSaveState('saving');
      pendingSaveTimerRef.current = window.setTimeout(() => {
        void flushPendingNoteSave();
      }, 1200);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (pendingNoteRef.current?.id === noteId) {
      pendingNoteRef.current = null;
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
        pendingSaveTimerRef.current = null;
      }
    }

    const remaining = notes.filter((n) => n.id !== noteId);
    setNotes(remaining);
    if (activeNoteId === noteId) {
      setActiveNoteId(remaining[0]?.id ?? null);
      setMobileShowEditor(false);
    }

    if (uid) {
      try {
        await deleteNoteInCloud(uid, noteId);
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      saveLocalNotes(remaining);
    }
  };

  // Explicit user-initiated starter/local import into an empty cloud notebook
  const handleImportLocalToCloud = async () => {
    if (!uid) return;
    setSaveState('saving');
    try {
      const local = loadLocalData();
      const notesToUpload = local.notes.length > 0 ? local.notes : buildWelcomeStarterNotes(uid);
      const moodsToUpload = local.moods.length > 0 ? local.moods : buildWelcomeStarterMoods(uid);

      for (const n of notesToUpload.slice(0, 10)) {
        await createNoteInCloud(uid, { ...n, ownerId: uid });
      }
      for (const m of moodsToUpload.slice(0, 10)) {
        const exists = moods.some((existing) => existing.date === m.date);
        await saveMoodInCloud(uid, { ...m, ownerId: uid }, exists);
      }
      setSaveState('saved');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  // --- Mood Actions ---
  const handleSaveMood = async (entry: MoodEntry, exists: boolean) => {
    if (uid) {
      try {
        await saveMoodInCloud(uid, { ...entry, ownerId: uid }, exists);
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      setMoods((prev) => {
        const filtered = prev.filter((m) => m.date !== entry.date);
        const next = [entry, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
        saveLocalMoods(next);
        return next;
      });
    }
  };

  const handleDeleteMood = async (moodDate: string) => {
    if (uid) {
      try {
        await deleteMoodInCloud(uid, moodDate);
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      setMoods((prev) => {
        const next = prev.filter((m) => m.date !== moodDate);
        saveLocalMoods(next);
        return next;
      });
    }
  };

  // --- Preferences & Passcode Actions ---
  const handleSavePrefs = async (updated: UserPreferences) => {
    if (uid) {
      sessionUnlockedUidRef.current = uid;
      try {
        await savePreferencesInCloud(uid, { ...updated, ownerId: uid });
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } else {
      sessionUnlockedUidRef.current = 'local';
      setPrefs(updated);
      saveLocalPrefs(updated);
    }
  };

  const handleResetPasscodeWithGoogle = async () => {
    if (uid) {
      await verifyGoogleIdentity();
      await savePreferencesInCloud(uid, {
        ...prefs,
        passcodeEnabled: false,
        passcodeHash: '',
        passcodeSalt: '',
        updatedAtMs: Date.now(),
      });
      sessionUnlockedUidRef.current = uid;
      setIsLocked(false);
    } else {
      const next = {
        ...prefs,
        passcodeEnabled: false,
        passcodeHash: '',
        passcodeSalt: '',
        updatedAtMs: Date.now(),
      };
      setPrefs(next);
      saveLocalPrefs(next);
      sessionUnlockedUidRef.current = 'local';
      setIsLocked(false);
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Could not open Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await flushPendingNoteSave();
    sessionUnlockedUidRef.current = null;
    setIsLocked(false);
    setSettingsOpen(false);
    await signOutGoogle();
  };

  // --- Filtering & Derived State ---
  const todayKey = formatLocalDateKey(new Date());
  const todayMood = useMemo(() => moods.find((m) => m.date === todayKey) || null, [moods, todayKey]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (folderFilter === 'pinned' && !n.pinned) return false;
      if (folderFilter !== 'all' && folderFilter !== 'pinned' && n.folder !== folderFilter) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.checklist.some((c) => c.text.toLowerCase().includes(q))
      );
    });
  }, [notes, folderFilter, searchQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) || filteredNotes[0] || null,
    [notes, activeNoteId, filteredNotes],
  );

  const folderCounts = useMemo(() => {
    const counts: Record<FolderFilter, number> = {
      all: notes.length,
      pinned: notes.filter((n) => n.pinned).length,
      daily: 0,
      ideas: 0,
      gratitude: 0,
      lists: 0,
      secret: 0,
    };
    for (const n of notes) {
      counts[n.folder] = (counts[n.folder] || 0) + 1;
    }
    return counts;
  }, [notes]);

  return (
    <div className="h-screen w-full flex flex-col lg:flex-row bg-[#FBF8F4] text-[#2E2624] overflow-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 xl:w-68 shrink-0 flex-col border-r border-[#EAE2DA] bg-[#F5EFEA]">
        {/* Brand Wordmark */}
        <div className="px-5 pt-6 pb-4">
          <button
            type="button"
            onClick={() => setView('notes')}
            className="text-left group cursor-pointer focus-visible:outline-none"
          >
            <span className="font-display text-xl font-semibold tracking-tight text-[#2E2624] whitespace-nowrap block truncate max-w-[210px]">
              {prefs.notebookName || 'MochiNote'}
            </span>
          </button>
          <p className="text-xs text-[#736661] mt-1">
            {user ? 'Synced across your devices' : 'Local preview · Sign in to sync'}
          </p>
        </div>

        {/* Today's Mood Quick Entry */}
        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={() => setView('mood')}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-white border border-[#E7DFD7] hover:border-[#D9A7B8] transition-colors text-left cursor-pointer"
          >
            {todayMood ? (
              <MoodIcon mood={todayMood.mood} size={34} className="shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#FFF0F3] text-[#9E4463] flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#2E2624] truncate">
                {todayMood ? `Today: ${MOOD_MAP[todayMood.mood].label}` : 'Log today’s mood'}
              </p>
              <p className="text-[11px] text-[#736661] truncate">
                {todayMood
                  ? `Energy ${todayMood.energy}/5 · Tap to edit`
                  : 'Quick daily check-in'}
              </p>
            </div>
          </button>
        </div>

        {/* Primary Destinations */}
        <nav className="px-3 space-y-1" aria-label="Workspace navigation">
          <button
            type="button"
            onClick={() => setView('notes')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              view === 'notes'
                ? 'bg-white text-[#2E2624] border border-[#E7DFD7]'
                : 'text-[#5C504B] hover:bg-[#EDE5DD]'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
              <BookOpen className="w-4 h-4 text-[#9E4463]" />
              Notebook
            </span>
            <span className="text-xs text-[#7D706B] tabular-nums">{notes.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setView('mood')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              view === 'mood'
                ? 'bg-white text-[#2E2624] border border-[#E7DFD7]'
                : 'text-[#5C504B] hover:bg-[#EDE5DD]'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
              <Heart className="w-4 h-4 text-[#9E4463]" />
              Mood Journal
            </span>
            <span className="text-xs text-[#7D706B] tabular-nums">{moods.length}</span>
          </button>
        </nav>

        {/* Notebook Shelves */}
        <div className="px-3 mt-6 flex-1 overflow-y-auto">
          <p className="px-3 text-xs font-medium text-[#84756E] mb-2">Shelves</p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setView('notes');
                setFolderFilter('all');
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                view === 'notes' && folderFilter === 'all'
                  ? 'bg-[#EAE0D7] text-[#2E2624]'
                  : 'text-[#5C504B] hover:bg-[#EDE5DD]'
              }`}
            >
              <span>All Pages</span>
              <span className="text-[#7D706B] tabular-nums">{folderCounts.all}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setView('notes');
                setFolderFilter('pinned');
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                view === 'notes' && folderFilter === 'pinned'
                  ? 'bg-[#EAE0D7] text-[#2E2624]'
                  : 'text-[#5C504B] hover:bg-[#EDE5DD]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Pin className="w-3.5 h-3.5 text-[#8A7368]" />
                Pinned
              </span>
              <span className="text-[#7D706B] tabular-nums">{folderCounts.pinned}</span>
            </button>

            {FOLDERS.map((folder) => {
              const active = view === 'notes' && folderFilter === folder.key;
              return (
                <button
                  key={folder.key}
                  type="button"
                  onClick={() => {
                    setView('notes');
                    setFolderFilter(folder.key);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#EAE0D7] text-[#2E2624]' : 'text-[#5C504B] hover:bg-[#EDE5DD]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/10"
                      style={{ backgroundColor: folder.tint }}
                    />
                    <span className="truncate">{folder.label}</span>
                  </span>
                  <span className="text-[#7D706B] tabular-nums">{folderCounts[folder.key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Bottom Controls: Passcode Lock + Cloud Account */}
        <div className="p-3.5 border-t border-[#E6DDD4] space-y-2">
          {authNotice && <p className="text-[11px] text-[#B93850] px-1">{authNotice}</p>}

          <div className="flex items-center gap-2">
            {prefs.passcodeEnabled ? (
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E2D8D0] text-xs font-medium text-[#4A3F3B] hover:bg-[#FFF0F3] hover:border-[#E5B8C8] hover:text-[#8A3554] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock Now
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E2D8D0] text-xs font-medium text-[#4A3F3B] hover:bg-[#FAF6F2] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Set Passcode
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Privacy and sync settings"
              title="Privacy & Sync Settings"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white border border-[#E2D8D0] text-[#5C504B] hover:bg-[#FAF6F2] transition-colors shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#EDE5DD] transition-colors text-left cursor-pointer"
            >
              <Cloud className="w-4 h-4 text-[#2F6842] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#2E2624] truncate">
                  {user.displayName || 'Signed in'}
                </p>
                <p className="text-[11px] text-[#736661] truncate">{user.email}</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleSignIn()}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#9E4463] text-white text-xs font-semibold hover:bg-[#873853] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authBusy ? 'Opening Google…' : 'Sign in to Sync Devices'}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Top Header (<= 56px to respect 15% mobile sticky cap with bottom nav) */}
      <header className="lg:hidden flex items-center justify-between gap-4 px-4 h-13 border-b border-[#EAE2DA] bg-[#FCF9F6] shrink-0">
        <span className="font-display text-lg font-semibold text-[#2E2624] truncate">
          {prefs.notebookName || 'MochiNote'}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {prefs.passcodeEnabled && (
            <button
              type="button"
              onClick={() => setIsLocked(true)}
              aria-label="Lock notebook"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#5C504B] hover:bg-[#F2EAE2]"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Privacy and sync settings"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#5C504B] hover:bg-[#F2EAE2]"
          >
            {user ? <Cloud className="w-4 h-4 text-[#2F6842]" /> : <CloudOff className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 min-h-0 flex overflow-hidden pb-16 lg:pb-0">
        {view === 'mood' ? (
          <div className="flex-1 min-w-0 h-full">
            <MoodTracker
              moods={moods}
              ownerId={uid || 'local'}
              onSaveMood={handleSaveMood}
              onDeleteMood={handleDeleteMood}
            />
          </div>
        ) : (
          <div className="flex-1 min-w-0 h-full flex overflow-hidden">
            {/* Note List Pane */}
            <section
              aria-label="Notes list"
              className={`${
                mobileShowEditor ? 'hidden lg:flex' : 'flex'
              } w-full lg:w-80 xl:w-84 shrink-0 flex-col border-r border-[#EAE2DA] bg-[#FCF9F6] min-h-0`}
            >
              <div className="p-4 border-b border-[#EAE2DA] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="font-display text-lg font-semibold text-[#2E2624] truncate">
                    {folderFilter === 'all'
                      ? 'All Pages'
                      : folderFilter === 'pinned'
                      ? 'Pinned'
                      : FOLDER_MAP[folderFilter].label}
                  </h1>
                  <button
                    type="button"
                    onClick={() => void handleCreateNote()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#9E4463] text-white text-xs font-semibold hover:bg-[#873853] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Page
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#9B8C85] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search pages..."
                    className="w-full rounded-xl bg-white border border-[#E6DDD4] pl-9 pr-3 py-2 text-xs text-[#2E2624] placeholder:text-[#A4968F] focus:outline-none focus:border-[#9E4463]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#F0E8E0]">
                {uid && !cloudLoaded ? (
                  <div className="p-4 space-y-3">
                    {[1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="h-24 rounded-2xl bg-[#F3ECE6] animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredNotes.length === 0 ? (
                  <div className="p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <StickerVisual stickerId="dreamy-cloud" size={72} />
                    </div>
                    <div>
                      <p className="font-display text-base font-semibold text-[#2E2624]">
                        {searchQuery
                          ? 'No matching pages'
                          : notes.length === 0
                          ? 'Your cloud notebook is fresh'
                          : 'No pages in this shelf'}
                      </p>
                      <p className="text-xs text-[#736661] mt-1 leading-relaxed">
                        {searchQuery
                          ? 'Try a different keyword or clear the search box.'
                          : 'Create a pastel page or bring in your starter notes.'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCreateNote()}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#9E4463] text-white text-xs font-semibold hover:bg-[#873853] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Write First Page
                      </button>
                      {uid && notes.length === 0 && (
                        <button
                          type="button"
                          onClick={() => void handleImportLocalToCloud()}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#E2D8D0] text-xs font-medium text-[#4A3F3B] hover:bg-[#F5EFE9] transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Import Local / Starter Pages
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  filteredNotes.map((item) => {
                    const isSelected = activeNote?.id === item.id;
                    const theme = PAPER_THEME_MAP[item.paperTheme] || PAPER_THEME_MAP.cloud;
                    const firstSticker = item.stickers[0];
                    const previewText =
                      item.content.trim() ||
                      item.checklist.map((c) => c.text).join(' · ') ||
                      'Blank pastel page...';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (activeNote?.id !== item.id) {
                            void flushPendingNoteSave();
                          }
                          setActiveNoteId(item.id);
                          setMobileShowEditor(true);
                        }}
                        className="w-full text-left px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9E4463]"
                        style={{
                          backgroundColor: isSelected ? theme.bg : 'transparent',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {item.pinned && (
                                <Pin className="w-3 h-3 text-[#9E4463] shrink-0" />
                              )}
                              <h2 className="text-sm font-semibold text-[#2E2624] truncate">
                                {item.title.trim() || 'Untitled page'}
                              </h2>
                            </div>
                            <p className="text-xs text-[#6B5E59] line-clamp-2 mt-1 leading-relaxed">
                              {previewText}
                            </p>
                            {/* Clean unboxed metadata row */}
                            <div className="flex items-center flex-wrap gap-1.5 mt-2 text-[11px] text-[#7D706B]">
                              <span className="tabular-nums">
                                {formatFriendlyDate(item.updatedAtMs)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{FOLDER_MAP[item.folder].label}</span>
                              {item.stickers.length > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {item.stickers.length}{' '}
                                    {item.stickers.length === 1 ? 'sticker' : 'stickers'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Subtle right thumbnail: mood icon or first sticker */}
                          <div className="shrink-0 flex flex-col items-end gap-1.5">
                            <span
                              className="w-3.5 h-3.5 rounded-full border"
                              style={{
                                backgroundColor: theme.swatch,
                                borderColor: theme.border,
                              }}
                              title={theme.label}
                            />
                            {firstSticker ? (
                              <StickerVisual stickerId={firstSticker.stickerId} size={34} />
                            ) : item.moodTag ? (
                              <MoodIcon mood={item.moodTag} size={26} />
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Active Note Editor Canvas */}
            <section
              aria-label="Note editor"
              className={`${
                mobileShowEditor ? 'flex' : 'hidden lg:flex'
              } flex-1 min-w-0 flex-col bg-[#FBF8F4] min-h-0`}
            >
              {activeNote ? (
                <NoteEditor
                  note={activeNote}
                  saveState={saveState}
                  onChange={handleUpdateNote}
                  onDelete={(id) => void handleDeleteNote(id)}
                  onBackMobile={() => setMobileShowEditor(false)}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center">
                  <div className="max-w-sm space-y-4">
                    <div className="flex justify-center">
                      <StickerVisual stickerId="tulip-bouquet" size={92} />
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#2E2624]">
                      Open a fresh pastel page
                    </h2>
                    <p className="text-sm text-[#6B5E59] leading-relaxed">
                      Pick any pastel paper tint, decorate with watercolor stickers, and keep your notes synced everywhere.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCreateNote()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E4463] text-white text-sm font-medium hover:bg-[#873853] transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Create New Page
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Compact 56px thumb-zone bar) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#FCF9F6]/95 backdrop-blur-md border-t border-[#EAE2DA] grid grid-cols-3 items-center"
      >
        <button
          type="button"
          onClick={() => {
            setView('notes');
            setMobileShowEditor(false);
          }}
          className={`flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium ${
            view === 'notes' ? 'text-[#9E4463]' : 'text-[#6B5E59]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>Notes</span>
        </button>

        <button
          type="button"
          onClick={() => setView('mood')}
          className={`flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium ${
            view === 'mood' ? 'text-[#9E4463]' : 'text-[#6B5E59]'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Mood</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex flex-col items-center justify-center h-full gap-0.5 text-[11px] font-medium text-[#6B5E59]"
        >
          <Settings className="w-5 h-5" />
          <span>Privacy</span>
        </button>
      </nav>

      {/* Privacy & Sync Settings Modal */}
      <PrivacySettingsModal
        key={`${settingsOpen}-${prefs.updatedAtMs}`}
        open={settingsOpen}
        prefs={prefs}
        userEmail={user?.email ?? null}
        userName={user?.displayName ?? null}
        onClose={() => setSettingsOpen(false)}
        onSavePrefs={handleSavePrefs}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onLockNow={() => setIsLocked(true)}
      />

      {/* Full-Screen Passcode Lock Overlay */}
      {isLocked && prefs.passcodeEnabled && (
        <PasscodeOverlay
          notebookName={prefs.notebookName}
          passcodeHash={prefs.passcodeHash}
          passcodeSalt={prefs.passcodeSalt}
          isSignedIn={Boolean(user)}
          onUnlock={() => {
            sessionUnlockedUidRef.current = uid || 'local';
            lastActivityRef.current = Date.now();
            setIsLocked(false);
          }}
          onResetWithGoogle={handleResetPasscodeWithGoogle}
        />
      )}
    </div>
  );
}
