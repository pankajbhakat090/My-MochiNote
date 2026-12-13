import React, { useState } from 'react';
import type { MoodKey } from '../types';
import { MOOD_MAP, STICKER_MAP } from '../lib/constants';

interface MoodIconProps {
  mood: MoodKey;
  size?: number;
  className?: string;
}

/** Hand-drawn pastel mood face characters (never raw generic emojis) */
export const MoodIcon: React.FC<MoodIconProps> = ({ mood, size = 36, className = '' }) => {
  const meta = MOOD_MAP[mood];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="20" fill={meta.fill} stroke="#594742" strokeWidth="1.8" />
      {/* Rosy cheeks */}
      <ellipse cx="13.5" cy="27" rx="3.2" ry="1.9" fill="#F29EB0" opacity="0.55" />
      <ellipse cx="34.5" cy="27" rx="3.2" ry="1.9" fill="#F29EB0" opacity="0.55" />

      {mood === 'radiant' && (
        <>
          <path d="M14.5 21.5C15.5 19 18.5 19 19.5 21.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M28.5 21.5C29.5 19 32.5 19 33.5 21.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M18.5 27.5C20 32 28 32 29.5 27.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" fill="#FFFFFF" fillOpacity="0.65" />
          <path d="M24 6.5V3.5M38 10L40.5 7.5M10 10L7.5 7.5" stroke="#D19A24" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {mood === 'cozy' && (
        <>
          <path d="M14.5 22C15.8 23.6 18.2 23.6 19.5 22" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M28.5 22C29.8 23.6 32.2 23.6 33.5 22" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 28.5C21.8 30.6 26.2 30.6 28 28.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {mood === 'dreamy' && (
        <>
          <circle cx="17" cy="21.5" r="2" fill="#4D3B36" />
          <circle cx="31" cy="21.5" r="2" fill="#4D3B36" />
          <circle cx="17.7" cy="20.7" r="0.7" fill="#FFFFFF" />
          <circle cx="31.7" cy="20.7" r="0.7" fill="#FFFFFF" />
          <path d="M21 28.5C22.4 29.8 25.6 29.8 27 28.5" stroke="#4D3B36" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M36 12L37.2 14.4L39.6 15.6L37.2 16.8L36 19.2L34.8 16.8L32.4 15.6L34.8 14.4L36 12Z" fill="#FFF7D1" stroke="#6E55A3" strokeWidth="1.1" />
        </>
      )}

      {mood === 'tender' && (
        <>
          <circle cx="17" cy="22" r="1.9" fill="#4D3B36" />
          <circle cx="31" cy="22" r="1.9" fill="#4D3B36" />
          <path d="M15 18.5L19 19.6" stroke="#4D3B36" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M33 18.5L29 19.6" stroke="#4D3B36" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M21.5 29.5C22.8 28.5 25.2 28.5 26.5 29.5" stroke="#4D3B36" strokeWidth="1.9" strokeLinecap="round" />
        </>
      )}

      {mood === 'cloudy' && (
        <>
          <path d="M14.5 22.5H19.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M28.5 22.5H33.5" stroke="#4D3B36" strokeWidth="2" strokeLinecap="round" />
          <path d="M19.5 30.5C21.5 28 26.5 28 28.5 30.5" stroke="#4D3B36" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M34 15.5C34 14 35.8 12.2 35.8 12.2C35.8 12.2 37.6 14 37.6 15.5C37.6 16.5 36.8 17.3 35.8 17.3C34.8 17.3 34 16.5 34 15.5Z" fill="#B9DDF5" stroke="#594742" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
};

interface StickerVisualProps {
  stickerId: string;
  size?: number;
  className?: string;
}

const VectorStickerSvg: React.FC<{ stickerId: string; size: number }> = ({ stickerId, size }) => {
  switch (stickerId) {
    case 'washi-sakura':
      return (
        <svg width={size * 1.45} height={size * 0.56} viewBox="0 0 120 44" fill="none">
          <path
            d="M6 6L114 4L118 12L114 22L118 32L113 40L5 39L2 29L6 18L2 10L6 6Z"
            fill="#FAD6E0"
            fillOpacity="0.88"
            stroke="#DFACB9"
            strokeWidth="1.2"
          />
          <circle cx="26" cy="22" r="5" fill="#FFF7FA" />
          <circle cx="26" cy="22" r="2" fill="#F29EB5" />
          <circle cx="60" cy="21" r="5.5" fill="#FFF7FA" />
          <circle cx="60" cy="21" r="2" fill="#F29EB5" />
          <circle cx="94" cy="22" r="5" fill="#FFF7FA" />
          <circle cx="94" cy="22" r="2" fill="#F29EB5" />
        </svg>
      );
    case 'washi-check':
      return (
        <svg width={size * 1.45} height={size * 0.56} viewBox="0 0 120 44" fill="none">
          <path
            d="M5 7L115 6L117 17L113 27L117 38L6 39L3 28L7 17L5 7Z"
            fill="#D8EEDB"
            fillOpacity="0.92"
            stroke="#AED4B4"
            strokeWidth="1.2"
          />
          <path d="M22 6V39M42 6V39M62 6V39M82 6V39M102 6V39" stroke="#B7DDBF" strokeWidth="6" opacity="0.65" />
          <path d="M5 17H115M5 29H115" stroke="#B7DDBF" strokeWidth="5" opacity="0.55" />
        </svg>
      );
    case 'star-confetti':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path d="M36 12L41 25L54 29L41 34L36 47L31 34L18 29L31 25L36 12Z" fill="#FCE588" stroke="#6E5438" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M57 42L60 49L67 52L60 55L57 62L54 55L47 52L54 49L57 42Z" fill="#FAD2DF" stroke="#6E5438" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="24" cy="54" r="5" fill="#C9E3F8" stroke="#6E5438" strokeWidth="1.5" />
          <circle cx="58" cy="22" r="3.5" fill="#D5C7F2" stroke="#6E5438" strokeWidth="1.4" />
        </svg>
      );
    case 'clover-sprout':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path d="M40 66C40 52 40 44 40 36" stroke="#5E7B58" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="31" cy="29" r="11" fill="#BCE3C2" stroke="#594742" strokeWidth="1.8" />
          <circle cx="49" cy="29" r="11" fill="#CBEBD0" stroke="#594742" strokeWidth="1.8" />
          <circle cx="40" cy="20" r="11" fill="#D6F1DA" stroke="#594742" strokeWidth="1.8" />
          <circle cx="40" cy="31" r="4" fill="#9ED1A6" />
        </svg>
      );
    case 'peach-heart':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path
            d="M40 64C40 64 15 49 15 30.5C15 21.5 22 15 30 15C34.8 15 38.4 17.5 40 21C41.6 17.5 45.2 15 50 15C58 15 65 21.5 65 30.5C65 49 40 64 40 64Z"
            fill="#FBC8B5"
            stroke="#6B483D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M24 27C25 23 28.5 21 32 21.5" stroke="#FFF6F2" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'daisy-bloom':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <ellipse
              key={angle}
              cx="40"
              cy="20"
              rx="7.5"
              ry="13"
              fill="#FFFDF6"
              stroke="#6B5648"
              strokeWidth="1.7"
              transform={`rotate(${angle} 40 40)`}
            />
          ))}
          <circle cx="40" cy="40" r="11" fill="#FBE082" stroke="#6B5648" strokeWidth="1.8" />
          <circle cx="37" cy="39" r="1.4" fill="#594742" />
          <circle cx="43" cy="39" r="1.4" fill="#594742" />
          <path d="M38 43C39.2 44.4 40.8 44.4 42 43" stroke="#594742" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'ribbon-bow':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path d="M36 42L21 63L30 61L39 46Z" fill="#F7C4D4" stroke="#6B4852" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M44 42L59 63L50 61L41 46Z" fill="#F7C4D4" stroke="#6B4852" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M40 38C30 24 14 26 15 39C16 49 30 47 40 41Z" fill="#FAD6E2" stroke="#6B4852" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M40 38C50 24 66 26 65 39C64 49 50 47 40 41Z" fill="#FAD6E2" stroke="#6B4852" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="40" cy="39.5" r="6" fill="#F3B0C5" stroke="#6B4852" strokeWidth="1.8" />
        </svg>
      );
    case 'crescent-charm':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path
            d="M49 16C34 17 24 29 25 44C26 57 38 66 52 63C40 60 35 49 37 37C39 27 44 21 49 16Z"
            fill="#DCD0F8"
            stroke="#594978"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M55 28L57.5 33L62.5 35.5L57.5 38L55 43L52.5 38L47.5 35.5L52.5 33L55 28Z" fill="#FCE588" stroke="#6E5438" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'postage-stamp':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <rect x="14" y="16" width="52" height="48" rx="6" fill="#FFFDF9" stroke="#C5B6A8" strokeWidth="2" strokeDasharray="4 3" />
          <rect x="21" y="23" width="38" height="34" rx="3" fill="#E3F0FB" stroke="#6B839B" strokeWidth="1.4" />
          <path d="M21 31L40 43L59 31" stroke="#6B839B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="42" r="4.5" fill="#F7BACB" stroke="#7A4C59" strokeWidth="1.3" />
        </svg>
      );
    case 'teacup-steam':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path d="M32 23C30 19 34 17 32 13M44 22C42 18 46 16 44 12" stroke="#B59F95" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 32H56V46C56 56 48 62 37 62C26 62 18 56 18 46V32Z" fill="#FBE0E6" stroke="#6B4D54" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M56 36H62C65.5 36 67 39 67 42.5C67 46.5 64.5 49 61 49H56" stroke="#6B4D54" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="37" cy="63.5" rx="23" ry="3.5" fill="#F2DCE1" stroke="#6B4D54" strokeWidth="1.4" />
        </svg>
      );
    case 'rainbow-arc':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <path d="M14 55C14 35 25 23 40 23C55 23 66 35 66 55" stroke="#F6B8C9" strokeWidth="7" strokeLinecap="round" />
          <path d="M21 55C21 40 29 30 40 30C51 30 59 40 59 55" stroke="#FCE39C" strokeWidth="7" strokeLinecap="round" />
          <path d="M28 55C28 44 33 37 40 37C47 37 52 44 52 55" stroke="#BCE4C6" strokeWidth="7" strokeLinecap="round" />
          <path d="M34 55C34 48 36.8 44 40 44C43.2 44 46 48 46 55" stroke="#BBDDF8" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
          <rect x="22" y="25" width="36" height="40" rx="10" fill="#F9CED9" stroke="#6B4B54" strokeWidth="1.9" />
          <rect x="24" y="17" width="32" height="10" rx="4" fill="#FCE5A2" stroke="#6B4B54" strokeWidth="1.8" />
          <rect x="28" y="37" width="24" height="16" rx="4" fill="#FFFDF9" stroke="#C9A8B0" strokeWidth="1.4" />
          <circle cx="40" cy="45" r="4" fill="#E88AA3" />
        </svg>
      );
  }
};

export const StickerVisual: React.FC<StickerVisualProps> = ({
  stickerId,
  size = 76,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const item = STICKER_MAP[stickerId];

  if (item?.imageSrc && !imgFailed) {
    return (
      <img
        src={item.imageSrc}
        alt={item.label}
        width={size}
        height={size}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`object-contain select-none pointer-events-none sticker-blend ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div className={`inline-flex items-center justify-center select-none pointer-events-none ${className}`}>
      <VectorStickerSvg stickerId={stickerId} size={size} />
    </div>
  );
};
