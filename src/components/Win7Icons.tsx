import React, { useId } from 'react';

interface Win7IconProps {
  className?: string;
}

/** Iconic 4-color Windows 7 waving flag orb glyph */
export const Win7OrbFlagIcon: React.FC<Win7IconProps> = ({ className = 'w-4 h-4' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-r`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff8a5b" />
          <stop offset="50%" stopColor="#f25022" />
          <stop offset="100%" stopColor="#b8250a" />
        </linearGradient>
        <linearGradient id={`${uid}-g`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b8f244" />
          <stop offset="55%" stopColor="#7fba00" />
          <stop offset="100%" stopColor="#467800" />
        </linearGradient>
        <linearGradient id={`${uid}-b`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6be0ff" />
          <stop offset="55%" stopColor="#00a4ef" />
          <stop offset="100%" stopColor="#0060a8" />
        </linearGradient>
        <linearGradient id={`${uid}-y`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe875" />
          <stop offset="55%" stopColor="#ffb900" />
          <stop offset="100%" stopColor="#c47800" />
        </linearGradient>
      </defs>
      <path d="M3.5 5.6 C6.5 4.3 9.2 4.6 11.4 6 L10.7 11.4 C8.4 10.2 6 10.1 3 11.3 Z" fill={`url(#${uid}-r)`} />
      <path d="M12.7 6.5 C15.2 7.8 17.7 7.8 20.6 6.4 L19.9 11.9 C17.2 13 14.8 12.9 12 11.8 Z" fill={`url(#${uid}-g)`} />
      <path d="M2.8 12.6 C5.8 11.5 8.2 11.7 10.5 12.8 L9.8 18.2 C7.6 17.1 5.2 17 2.2 18.1 Z" fill={`url(#${uid}-b)`} />
      <path d="M11.8 13.2 C14.5 14.3 17 14.4 19.7 13.2 L19 18.7 C16.3 19.8 13.9 19.6 11.1 18.4 Z" fill={`url(#${uid}-y)`} />
    </svg>
  );
};

/** Yellow 3D Windows 7 Explorer Folder */
export const Win7FolderIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-back`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde068" />
          <stop offset="100%" stopColor="#d9920c" />
        </linearGradient>
        <linearGradient id={`${uid}-front`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff4a8" />
          <stop offset="48%" stopColor="#ffd24c" />
          <stop offset="100%" stopColor="#e09412" />
        </linearGradient>
      </defs>
      <path d="M5 6.5 L12.5 5.2 L15.2 7.8 L25.5 6.5 L26 24.5 L5 26 Z" fill={`url(#${uid}-back)`} stroke="#9e6404" strokeWidth="1" />
      <path d="M8.5 9.2 L23.5 7.8 L23.5 22.5 L8.5 24 Z" fill="#ffffff" opacity="0.92" />
      <path d="M6.5 11.8 L27.5 9.6 L26 25.5 L5 26.8 Z" fill={`url(#${uid}-front)`} stroke="#b67507" strokeWidth="1" />
      <path d="M7.5 12.6 L26.5 10.6" stroke="#ffffff" strokeWidth="1.2" opacity="0.82" />
    </svg>
  );
};

/** Windows 7 Pictures/Video Filmstrip Folder */
export const Win7MediaFolderIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.32)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-f`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff29d" />
          <stop offset="55%" stopColor="#f5c036" />
          <stop offset="100%" stopColor="#cf820c" />
        </linearGradient>
        <linearGradient id={`${uid}-pic`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#58d5ff" />
          <stop offset="55%" stopColor="#1e80d6" />
          <stop offset="100%" stopColor="#1fb872" />
        </linearGradient>
      </defs>
      <path d="M4.5 5.5 L11 4.5 L13.8 7 L22 5.8 L22 25 L4.5 26.5 Z" fill={`url(#${uid}-f)`} stroke="#925b05" strokeWidth="1" />
      <rect x="11" y="7.5" width="15.5" height="18.5" rx="1.6" fill="#182230" stroke="#9ecbf2" strokeWidth="1" />
      <rect x="14" y="10" width="9.5" height="13.5" rx="0.8" fill={`url(#${uid}-pic)`} />
      <circle cx="17" cy="14" r="1.8" fill="#ffe66d" />
      <path d="M14 21 L17.5 17 L20.2 19.5 L23.5 16.5 L23.5 23.5 L14 23.5 Z" fill="#0d6e4e" />
      <path d="M12.2 9.5v2M12.2 14v2M12.2 18.5v2M12.2 23v1.8M25.2 9.5v2M25.2 14v2M25.2 18.5v2M25.2 23v1.8" stroke="#dbeafe" strokeWidth="1.1" />
    </svg>
  );
};

/** Windows Media Player Glossy Orange Orb + Cyan Aero Frame */
export const Win7MediaPlayerIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-box`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9ee7ff" />
          <stop offset="50%" stopColor="#2c92df" />
          <stop offset="100%" stopColor="#0f4e94" />
        </linearGradient>
        <radialGradient id={`${uid}-orb`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffd799" />
          <stop offset="45%" stopColor="#ff7b1c" />
          <stop offset="100%" stopColor="#c43c00" />
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="24" height="24" rx="4.5" fill={`url(#${uid}-box)`} stroke="#ffffff" strokeWidth="1.1" />
      <circle cx="16" cy="16" r="9.5" fill={`url(#${uid}-orb)`} stroke="#ffffff" strokeWidth="1.2" />
      <ellipse cx="16" cy="11.2" rx="6" ry="2.6" fill="#ffffff" opacity="0.45" />
      <polygon points="13.5,11.6 21.2,16 13.5,20.4" fill="#ffffff" />
    </svg>
  );
};

/** Tilted Widescreen Aero LCD Monitor */
export const Win7MonitorIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-scr`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7ee2ff" />
          <stop offset="48%" stopColor="#1e6ce0" />
          <stop offset="100%" stopColor="#07286b" />
        </linearGradient>
        <linearGradient id={`${uid}-bezel`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fbff" />
          <stop offset="100%" stopColor="#9ab0c9" />
        </linearGradient>
      </defs>
      <path d="M12 24 L20 24 L22 27.5 L10 27.5 Z" fill="#b7c8db" stroke="#5c7591" strokeWidth="1" />
      <rect x="14.2" y="21" width="3.6" height="3.5" fill="#8ea4be" />
      <rect x="3.5" y="5.5" width="25" height="16.5" rx="2.2" fill={`url(#${uid}-bezel)`} stroke="#4b6482" strokeWidth="1.1" />
      <rect x="5.4" y="7.4" width="21.2" height="12.7" rx="1" fill={`url(#${uid}-scr)`} />
      <path d="M5.4 7.4 L20 7.4 L11 20.1 L5.4 20.1 Z" fill="#ffffff" opacity="0.22" />
    </svg>
  );
};

/** Spiral Notepad with Cyan Translucent Cover */
export const Win7NotepadIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cov`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9ceeff" />
          <stop offset="55%" stopColor="#3fa7d6" />
          <stop offset="100%" stopColor="#1b6599" />
        </linearGradient>
      </defs>
      <rect x="7" y="5.5" width="18" height="22" rx="1.8" fill="#f8fbff" stroke="#5c7591" strokeWidth="1.1" />
      <path d="M7 7.5 L22.5 5.8 L25 22.5 L6 24.5 Z" fill={`url(#${uid}-cov)`} opacity="0.9" stroke="#225f8f" strokeWidth="0.9" />
      <path d="M9 5 V8M12.5 5 V8M16 5 V8M19.5 5 V8M23 5 V8" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10.5 14 H20.5M10.5 17.5 H18.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
};

/** Translucent Glass Recycle Bin with Crumpled Paper */
export const Win7RecycleBinIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="48%" stopColor="#c4dff6" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#7ba4cc" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <path d="M8.5 8 L23.5 8 L21.2 27.2 Q16 28.5 10.8 27.2 Z" fill={`url(#${uid}-glass)`} stroke="#476687" strokeWidth="1.1" />
      <polygon points="11,9.5 15,7 19,9.5 17,14 12,13.5" fill="#ffffff" stroke="#b6cde3" strokeWidth="0.7" />
      <polygon points="16,10.5 21,9 21.5,14.5 16.5,16" fill="#eef6ff" stroke="#a3bedb" strokeWidth="0.7" />
      <ellipse cx="16" cy="8" rx="7.6" ry="2.2" fill="#e6f3ff" stroke="#476687" strokeWidth="1" />
      <path d="M12.5 11.5 L13 25M16 12 L16 25.5M19.5 11.5 L19 25" stroke="#ffffff" strokeWidth="0.9" opacity="0.6" />
    </svg>
  );
};

/** Green Security Check Shield */
export const Win7GreenShieldIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.32)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-s`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a7f76c" />
          <stop offset="50%" stopColor="#2ab048" />
          <stop offset="100%" stopColor="#0f6c28" />
        </linearGradient>
      </defs>
      <path d="M16 3.5 L26.5 7.5 V15.5 C26.5 22 21.8 26.5 16 28.5 C10.2 26.5 5.5 22 5.5 15.5 V7.5 Z" fill={`url(#${uid}-s)`} stroke="#e2e8f0" strokeWidth="1.4" />
      <path d="M11 16.2 L14.5 19.6 L21.5 12" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/** 4-Quadrant Windows Security UAC Shield */
export const Win7UacShieldIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.32)]`} aria-hidden="true">
      <defs>
        <clipPath id={`${uid}-clip`}>
          <path d="M16 3.8 L26 7.6 V15.4 C26 21.6 21.5 26 16 28 C10.5 26 6 21.6 6 15.4 V7.6 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="4" y="3" width="12" height="12.5" fill="#e53935" />
        <rect x="16" y="3" width="12" height="12.5" fill="#43a047" />
        <rect x="4" y="15.5" width="12" height="14" fill="#1e88e5" />
        <rect x="16" y="15.5" width="12" height="14" fill="#fdd835" />
        <ellipse cx="16" cy="9" rx="10" ry="5" fill="#ffffff" opacity="0.28" />
      </g>
      <path d="M16 3.8 L26 7.6 V15.4 C26 21.6 21.5 26 16 28 C10.5 26 6 21.6 6 15.4 V7.6 Z" fill="none" stroke="#f8fafc" strokeWidth="1.4" />
    </svg>
  );
};

/** Deep Blue Glossy Information (i) Orb */
export const Win7InfoOrbIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-b`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#65b7ff" />
          <stop offset="48%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#122c75" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="12.5" fill={`url(#${uid}-b)`} stroke="#ffffff" strokeWidth="1.6" />
      <ellipse cx="16" cy="9.2" rx="7.5" ry="3.2" fill="#ffffff" opacity="0.34" />
      <circle cx="16" cy="10.2" r="1.8" fill="#ffffff" />
      <rect x="14.4" y="13.8" width="3.2" height="9.2" rx="1.2" fill="#ffffff" />
    </svg>
  );
};

/** Translucent Aqua/Green Windows 7 People Duo */
export const Win7UsersIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-blu`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#bde8ff" />
          <stop offset="100%" stopColor="#2575c7" />
        </linearGradient>
        <linearGradient id={`${uid}-grn`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d1f9b6" />
          <stop offset="100%" stopColor="#1f9c4b" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="9.5" r="3.8" fill={`url(#${uid}-blu)`} stroke="#ffffff" strokeWidth="0.9" />
      <path d="M5.5 22.5 C5.5 17 8.4 14.5 12 14.5 C15.6 14.5 18.5 17 18.5 22.5 Z" fill={`url(#${uid}-blu)`} stroke="#ffffff" strokeWidth="0.9" />
      <circle cx="20.2" cy="11.5" r="4.2" fill={`url(#${uid}-grn)`} stroke="#ffffff" strokeWidth="1" />
      <path d="M12.5 26 C12.5 19.5 15.8 16.5 20.2 16.5 C24.6 16.5 27.8 19.5 27.8 26 Z" fill={`url(#${uid}-grn)`} stroke="#ffffff" strokeWidth="1" />
    </svg>
  );
};

/** Internet Explorer Blue Globe + Golden Ring */
export const Win7GlobeIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.32)]`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-g`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#72e0ff" />
          <stop offset="52%" stopColor="#1a74d4" />
          <stop offset="100%" stopColor="#0a3272" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff08a" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="10.5" fill={`url(#${uid}-g)`} stroke="#bde8ff" strokeWidth="1" />
      <path d="M10 11 C13 10 15 12 14.5 14.5 C14 16 11 16.5 11.5 19.5 C12 22 15 23 16 25" fill="#46c97a" opacity="0.88" />
      <path d="M18.5 9.5 C21.5 10.5 23.5 13 22.5 16.5 C21.5 19 19 19.5 20.5 22.5" fill="#46c97a" opacity="0.85" />
      <ellipse cx="16" cy="16" rx="13.5" ry="5.2" transform="rotate(-24 16 16)" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="2.1" />
    </svg>
  );
};

/** Silver Metallic 3D Speaker Cone */
export const Win7SpeakerIcon: React.FC<Win7IconProps> = ({ className = 'w-4 h-4' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-m`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#b8c9dc" />
          <stop offset="100%" stopColor="#5e7691" />
        </linearGradient>
      </defs>
      <path d="M4 9.5 H8 L13.5 5 V19 L8 14.5 H4 Z" fill={`url(#${uid}-m)`} stroke="#47607c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M16.2 8.8 C17.8 10.5 17.8 13.5 16.2 15.2" fill="none" stroke="#93c5fd" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18.6 6.8 C21 9.6 21 14.4 18.6 17.2" fill="none" stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

/** Windows 7 Control Panel / Clock & Gear */
export const Win7GadgetClockIcon: React.FC<Win7IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#b5c9de" />
          <stop offset="100%" stopColor="#55708f" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="12" fill={`url(#${uid}-rim)`} stroke="#365375" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="9" fill="#ffffff" stroke="#85a4c4" strokeWidth="1" />
      <path d="M16 10 V16 L20 18.5" fill="none" stroke="#18385c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="1.4" fill="#d9462f" />
    </svg>
  );
};

/** Classic Windows 7 Explorer Blue Aqua Back Arrow */
export const Win7AeroNavArrowIcon: React.FC<Win7IconProps & { direction?: 'left' | 'right' }> = ({
  className = 'w-5 h-5',
  direction = 'left',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 28 28"
      className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`}
      style={direction === 'right' ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-nav`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8bd4ff" />
          <stop offset="48%" stopColor="#2682db" />
          <stop offset="52%" stopColor="#1260b8" />
          <stop offset="100%" stopColor="#3ba3f2" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="12" fill={`url(#${uid}-nav)`} stroke="#144985" strokeWidth="1.4" />
      <ellipse cx="14" cy="7.5" rx="7.5" ry="3.2" fill="#ffffff" opacity="0.45" />
      <path d="M19 14 H9.5 M13.5 9.5 L8.8 14 L13.5 18.5" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};
