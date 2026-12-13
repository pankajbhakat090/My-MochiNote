import React, { useCallback, useEffect, useState } from 'react';
import { Delete, KeyRound, Lock } from 'lucide-react';
import { verifyPasscode } from '../lib/passcode';
import { StickerVisual } from './MoodIcon';

interface PasscodeOverlayProps {
  notebookName: string;
  passcodeHash: string;
  passcodeSalt: string;
  isSignedIn: boolean;
  onUnlock: () => void;
  onResetWithGoogle: () => Promise<void>;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const PasscodeOverlay: React.FC<PasscodeOverlayProps> = ({
  notebookName,
  passcodeHash,
  passcodeSalt,
  isSignedIn,
  onUnlock,
  onResetWithGoogle,
}) => {
  const [digits, setDigits] = useState<string>('');
  const [errorText, setErrorText] = useState<string>('');
  const [shaking, setShaking] = useState(false);
  const [recovering, setRecovering] = useState(false);

  const checkPin = useCallback(
    async (candidate: string) => {
      const ok = await verifyPasscode(candidate, passcodeSalt, passcodeHash);
      if (ok) {
        setDigits('');
        setErrorText('');
        onUnlock();
      } else {
        setShaking(true);
        setErrorText('Incorrect passcode. Please try again.');
        setTimeout(() => {
          setShaking(false);
          setDigits('');
        }, 420);
      }
    },
    [onUnlock, passcodeHash, passcodeSalt],
  );

  const pushDigit = useCallback(
    (d: string) => {
      setErrorText('');
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + d;
        if (next.length === 4) {
          void checkPin(next);
        }
        return next;
      });
    },
    [checkPin],
  );

  const popDigit = useCallback(() => {
    setErrorText('');
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        popDigit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushDigit, popDigit]);

  const handleRecovery = async () => {
    setRecovering(true);
    setErrorText('');
    try {
      await onResetWithGoogle();
    } catch {
      setErrorText('Google verification was cancelled or failed.');
    } finally {
      setRecovering(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#FBF8F4] paper-dot-grid flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Unlock notebook"
    >
      <div className="w-full max-w-sm bg-white border border-[#EAE2DA] rounded-3xl p-8 text-center">
        <div className="flex justify-center mb-3">
          <StickerVisual stickerId="bunny-letter" size={76} />
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C3D5A] mb-1">
          <Lock className="w-3.5 h-3.5" />
          Private Notebook Locked
        </div>

        <h1 className="font-display text-2xl font-semibold text-[#2E2624]">
          {notebookName || 'MochiNote'}
        </h1>
        <p className="text-xs text-[#736661] mt-1 mb-6">
          Enter your 4-digit passcode to open your pages
        </p>

        {/* 4 Passcode Dots */}
        <div
          className={`flex items-center justify-center gap-4 mb-3 ${shaking ? 'animate-shake' : ''}`}
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  filled
                    ? 'bg-[#9E4463] border-[#9E4463] scale-110'
                    : 'bg-[#FAF7F4] border-[#D5C9BF]'
                }`}
              />
            );
          })}
        </div>

        <div className="h-5 mb-4">
          {errorText && <p className="text-xs font-medium text-[#B93850]">{errorText}</p>}
        </div>

        {/* Pastel Tactile Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pushDigit(digit)}
              className="h-14 rounded-2xl bg-[#FAF7F4] border border-[#EAE2DA] text-lg font-semibold text-[#2E2624] tabular-nums hover:bg-[#FFF0F4] hover:border-[#E5B8C8] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="h-14 rounded-2xl bg-[#FAF7F4] border border-[#EAE2DA] text-lg font-semibold text-[#2E2624] tabular-nums hover:bg-[#FFF0F4] hover:border-[#E5B8C8] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
          >
            0
          </button>
          <button
            type="button"
            onClick={popDigit}
            aria-label="Delete digit"
            className="h-14 rounded-2xl bg-[#FAF7F4] border border-[#EAE2DA] flex items-center justify-center text-[#5C504B] hover:bg-[#F2EAE2] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E4463]"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Recovery option */}
        <div className="mt-6 pt-5 border-t border-[#EFE7DF]">
          <button
            type="button"
            disabled={recovering}
            onClick={() => void handleRecovery()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#736661] hover:text-[#9E4463] transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {recovering
              ? 'Verifying identity…'
              : isSignedIn
              ? 'Forgot passcode? Verify with Google to reset'
              : 'Forgot passcode? Reset local lock'}
          </button>
        </div>
      </div>
    </div>
  );
};
