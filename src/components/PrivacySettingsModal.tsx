import React, { useState } from 'react';
import { Cloud, Lock, LogIn, LogOut, ShieldCheck, X } from 'lucide-react';
import type { PaperThemeKey, UserPreferences } from '../types';
import { SCHEMA_LIMITS } from '../types';
import { PAPER_THEMES } from '../lib/constants';
import { generatePasscodeSalt, hashPasscode, verifyPasscode } from '../lib/passcode';

interface PrivacySettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  userEmail: string | null;
  userName: string | null;
  onClose: () => void;
  onSavePrefs: (updated: UserPreferences) => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLockNow: () => void;
}

export const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  open,
  prefs,
  userEmail,
  userName,
  onClose,
  onSavePrefs,
  onSignIn,
  onSignOut,
  onLockNow,
}) => {
  const [notebookName, setNotebookName] = useState(prefs.notebookName);
  const [defaultPaper, setDefaultPaper] = useState<PaperThemeKey>(prefs.defaultPaper);
  const [autoLockMinutes, setAutoLockMinutes] = useState<number>(prefs.autoLockMinutes);
  const [lockOnLaunch, setLockOnLaunch] = useState<boolean>(prefs.lockOnLaunch);

  // Passcode setup / change / remove state
  const [pinMode, setPinMode] = useState<'idle' | 'setup' | 'disable'>('idle');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage('');
    try {
      await onSavePrefs({
        ...prefs,
        notebookName:
          notebookName.trim().slice(0, SCHEMA_LIMITS.NOTEBOOK_NAME_MAX) || 'My MochiNote',
        defaultPaper,
        autoLockMinutes,
        lockOnLaunch,
        updatedAtMs: Date.now(),
      });
      setStatusMessage('Notebook preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setStatusMessage('');

    if (prefs.passcodeEnabled) {
      const ok = await verifyPasscode(currentPin, prefs.passcodeSalt, prefs.passcodeHash);
      if (!ok) {
        setPinError('Current passcode is incorrect.');
        return;
      }
    }

    if (!/^\d{4}$/.test(newPin)) {
      setPinError('Passcode must be exactly 4 digits.');
      return;
    }

    if (newPin !== confirmPin) {
      setPinError('Passcodes do not match.');
      return;
    }

    setSaving(true);
    try {
      const salt = generatePasscodeSalt();
      const hash = await hashPasscode(newPin, salt);
      await onSavePrefs({
        ...prefs,
        notebookName:
          notebookName.trim().slice(0, SCHEMA_LIMITS.NOTEBOOK_NAME_MAX) || 'My MochiNote',
        defaultPaper,
        passcodeEnabled: true,
        passcodeHash: hash,
        passcodeSalt: salt,
        autoLockMinutes,
        lockOnLaunch,
        updatedAtMs: Date.now(),
      });
      setPinMode('idle');
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setStatusMessage(
        userEmail
          ? '4-digit passcode enabled and synced across your devices.'
          : '4-digit passcode enabled on this device.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDisablePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const ok = await verifyPasscode(currentPin, prefs.passcodeSalt, prefs.passcodeHash);
    if (!ok) {
      setPinError('Current passcode is incorrect.');
      return;
    }

    setSaving(true);
    try {
      await onSavePrefs({
        ...prefs,
        passcodeEnabled: false,
        passcodeHash: '',
        passcodeSalt: '',
        updatedAtMs: Date.now(),
      });
      setPinMode('idle');
      setCurrentPin('');
      setStatusMessage('Passcode lock turned off.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy and sync settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#E7DFD7] rounded-3xl p-6 sm:p-7 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFE7DF]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2E2624]">
              Privacy & Cloud Sync
            </h2>
            <p className="text-xs text-[#736661] mt-1">
              Manage cross-device syncing, your pastel paper default, and your 4-digit passcode lock.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl text-[#6B5E59] hover:bg-[#F5EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Sync Account Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EEF6FC] text-[#2A5C87] flex items-center justify-center shrink-0">
                <Cloud className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#2E2624] truncate">
                  {userEmail ? userName || 'Google Account' : 'Not signed in'}
                </p>
                <p className="text-xs text-[#736661] truncate">
                  {userEmail
                    ? `${userEmail} · Real-time sync active`
                    : 'Sign in with Google to sync notes, stickers, moods & lock across devices'}
                </p>
              </div>
            </div>

            {userEmail ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2D8D0] text-xs font-medium text-[#544743] hover:bg-[#F7F1EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E4463] text-white text-xs font-medium hover:bg-[#873853] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            )}
          </div>
        </section>

        <hr className="border-[#EFE7DF]" />

        {/* Passcode Lock Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF0F3] text-[#9E4463] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#2E2624]">Passcode Lock</h3>
                <p className="text-xs text-[#736661]">
                  {prefs.passcodeEnabled
                    ? 'Active · Hashed with SHA-256 and synced'
                    : 'Protect your journal with a 4-digit numeric passcode'}
                </p>
              </div>
            </div>

            {prefs.passcodeEnabled && pinMode === 'idle' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLockNow();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8E7EE] text-[#8A3554] text-xs font-semibold hover:bg-[#F3D8E3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock Now
              </button>
            )}
          </div>

          {pinMode === 'idle' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPinMode('setup');
                  setPinError('');
                }}
                className="px-4 py-2 rounded-xl bg-[#2E2624] text-white text-xs font-medium hover:bg-[#443936] transition-colors whitespace-nowrap cursor-pointer"
              >
                {prefs.passcodeEnabled ? 'Change 4-Digit Passcode' : 'Enable 4-Digit Passcode'}
              </button>
              {prefs.passcodeEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setPinMode('disable');
                    setPinError('');
                  }}
                  className="px-4 py-2 rounded-xl border border-[#E5D6D9] text-[#A2364E] text-xs font-medium hover:bg-[#FFF0F3] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Turn Off Passcode
                </button>
              )}
            </div>
          )}

          {pinMode === 'setup' && (
            <form
              onSubmit={handleSetPasscode}
              className="p-4 rounded-2xl bg-[#FAF7F4] border border-[#EAE2DA] space-y-3"
            >
              {prefs.passcodeEnabled && (
                <div>
                  <label className="block text-xs font-medium text-[#544743] mb-1">
                    Current 4-digit passcode
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full rounded-xl bg-white border border-[#E0D6CE] px-3.5 py-2 text-sm tracking-[0.4em] tabular-nums focus:outline-none focus:border-[#9E4463]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#544743] mb-1">
                    New passcode
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full rounded-xl bg-white border border-[#E0D6CE] px-3.5 py-2 text-sm tracking-[0.4em] tabular-nums focus:outline-none focus:border-[#9E4463]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#544743] mb-1">
                    Confirm passcode
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full rounded-xl bg-white border border-[#E0D6CE] px-3.5 py-2 text-sm tracking-[0.4em] tabular-nums focus:outline-none focus:border-[#9E4463]"
                  />
                </div>
              </div>

              {pinError && <p className="text-xs font-medium text-[#B93850]">{pinError}</p>}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#9E4463] text-white text-xs font-medium hover:bg-[#873853] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Save Passcode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinMode('idle');
                    setPinError('');
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B5E59] hover:bg-[#EFE8E1] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {pinMode === 'disable' && (
            <form
              onSubmit={handleDisablePasscode}
              className="p-4 rounded-2xl bg-[#FAF7F4] border border-[#EAE2DA] space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[#544743] mb-1">
                  Enter current 4-digit passcode to turn off lock
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full rounded-xl bg-white border border-[#E0D6CE] px-3.5 py-2 text-sm tracking-[0.4em] tabular-nums focus:outline-none focus:border-[#9E4463]"
                />
              </div>
              {pinError && <p className="text-xs font-medium text-[#B93850]">{pinError}</p>}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#B93850] text-white text-xs font-medium hover:bg-[#9D2B40] cursor-pointer whitespace-nowrap"
                >
                  Confirm Turn Off
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinMode('idle');
                    setPinError('');
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B5E59] hover:bg-[#EFE8E1] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        <hr className="border-[#EFE7DF]" />

        {/* Notebook Preferences Form */}
        <form onSubmit={handleSaveGeneral} className="space-y-4">
          <div>
            <label htmlFor="notebook-name" className="block text-xs font-medium text-[#544743] mb-1.5">
              Notebook title
            </label>
            <input
              id="notebook-name"
              type="text"
              value={notebookName}
              maxLength={SCHEMA_LIMITS.NOTEBOOK_NAME_MAX}
              onChange={(e) => setNotebookName(e.target.value)}
              className="w-full rounded-xl border border-[#E0D6CE] bg-[#FCF9F6] px-3.5 py-2.5 text-sm text-[#2E2624] focus:outline-none focus:border-[#9E4463]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#544743] mb-2">
              Default paper tint for new pages
            </label>
            <div className="flex flex-wrap gap-2">
              {PAPER_THEMES.map((theme) => {
                const active = defaultPaper === theme.key;
                return (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => setDefaultPaper(theme.key)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'border-[#9E4463] text-[#2E2624]' : 'border-[#EAE2DA] text-[#5C504B]'
                    }`}
                    style={{ backgroundColor: theme.bg }}
                  >
                    <span
                      className="w-3 h-3 rounded-full border"
                      style={{ backgroundColor: theme.swatch, borderColor: theme.border }}
                    />
                    {theme.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="auto-lock" className="block text-xs font-medium text-[#544743] mb-1.5">
                Auto-lock after inactivity
              </label>
              <select
                id="auto-lock"
                value={autoLockMinutes}
                onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E0D6CE] bg-[#FCF9F6] px-3.5 py-2.5 text-sm text-[#2E2624] focus:outline-none focus:border-[#9E4463]"
              >
                <option value={0}>Manual lock only</option>
                <option value={5}>After 5 minutes</option>
                <option value={15}>After 15 minutes</option>
                <option value={30}>After 30 minutes</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 py-2.5 cursor-pointer text-sm text-[#3A302D]">
                <input
                  type="checkbox"
                  checked={lockOnLaunch}
                  onChange={(e) => setLockOnLaunch(e.target.checked)}
                  className="w-4 h-4 accent-[#9E4463] rounded"
                />
                Lock immediately on launch
              </label>
            </div>
          </div>

          {statusMessage && (
            <p className="text-xs font-medium text-[#2F6842]">{statusMessage}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-[#5C504B] hover:bg-[#F5EFE9] cursor-pointer whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#9E4463] text-white text-xs font-semibold hover:bg-[#873853] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Saving…' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
