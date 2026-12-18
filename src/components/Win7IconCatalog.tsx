import React, { useId } from 'react';
import {
  Win7FolderIcon,
  Win7GadgetClockIcon,
  Win7GlobeIcon,
  Win7GreenShieldIcon,
  Win7InfoOrbIcon,
  Win7MediaFolderIcon,
  Win7MediaPlayerIcon,
  Win7MonitorIcon,
  Win7NotepadIcon,
  Win7OrbFlagIcon,
  Win7RecycleBinIcon,
  Win7SpeakerIcon,
  Win7UacShieldIcon,
  Win7UsersIcon,
} from './Win7Icons';

export interface Win7CatalogIconProps {
  className?: string;
  size?: number | string;
  style?: React.CSSProperties;
  'aria-hidden'?: boolean | 'true' | 'false';
}

const wrapBase =
  (Comp: React.FC<{ className?: string }>): React.FC<Win7CatalogIconProps> =>
  ({ className = 'w-4 h-4', size, style, ...rest }) => (
    <span
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      style={{
        ...(size ? { width: size, height: size } : {}),
        ...style,
      }}
      aria-hidden={rest['aria-hidden'] ?? true}
    >
      <Comp className="w-full h-full" />
    </span>
  );

export const Win7CatalogOrbFlag = wrapBase(Win7OrbFlagIcon);
export const Win7CatalogFolder = wrapBase(Win7FolderIcon);
export const Win7CatalogMediaFolder = wrapBase(Win7MediaFolderIcon);
export const Win7CatalogMediaPlayer = wrapBase(Win7MediaPlayerIcon);
export const Win7CatalogMonitor = wrapBase(Win7MonitorIcon);
export const Win7CatalogNotepad = wrapBase(Win7NotepadIcon);
export const Win7CatalogTrash = wrapBase(Win7RecycleBinIcon);
export const Win7CatalogGreenShield = wrapBase(Win7GreenShieldIcon);
export const Win7CatalogUacShield = wrapBase(Win7UacShieldIcon);
export const Win7CatalogInfoOrb = wrapBase(Win7InfoOrbIcon);
export const Win7CatalogUsers = wrapBase(Win7UsersIcon);
export const Win7CatalogGlobe = wrapBase(Win7GlobeIcon);
export const Win7CatalogSpeaker = wrapBase(Win7SpeakerIcon);
export const Win7CatalogClock = wrapBase(Win7GadgetClockIcon);

function svgProps(props: Win7CatalogIconProps, defaultSize = 'w-4 h-4') {
  const { className = defaultSize, size, style } = props;
  return {
    className: `${className} shrink-0 drop-shadow-[0_1px_1.5px_rgba(6,24,52,0.34)]`,
    ...(size ? { width: size, height: size } : {}),
    style,
    'aria-hidden': true as const,
  };
}

/** Open 3D Windows 7 Folder */
export const Win7FolderOpenIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-bk`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde068" />
          <stop offset="100%" stopColor="#cc8208" />
        </linearGradient>
        <linearGradient id={`${uid}-fr`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff7bc" />
          <stop offset="50%" stopColor="#ffd34f" />
          <stop offset="100%" stopColor="#df9210" />
        </linearGradient>
      </defs>
      <path d="M4 7 L11.5 5.5 L14 8 H25 V24.5 H4 Z" fill={`url(#${uid}-bk)`} stroke="#925b05" strokeWidth="1" />
      <path d="M7.5 10 H22 V21 H7.5 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.7" />
      <path d="M4 25 L8.2 13.2 H28.8 L24.8 25 Z" fill={`url(#${uid}-fr)`} stroke="#a66905" strokeWidth="1" strokeLinejoin="round" />
      <path d="M8.8 14.3 H27.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.85" />
    </svg>
  );
};

/** New Folder with Glossy Green Plus Badge */
export const Win7FolderPlusIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-g`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#a7f76c" />
          <stop offset="55%" stopColor="#26a945" />
          <stop offset="100%" stopColor="#126e28" />
        </linearGradient>
      </defs>
      <path d="M4 7.5 L11.5 6.2 L14 8.6 L24.5 7.5 V24.5 H4 Z" fill="#f7c844" stroke="#9e6404" strokeWidth="1" />
      <path d="M5.5 12.2 L26.2 10 L24.5 25 H4 Z" fill="#ffe172" stroke="#b67507" strokeWidth="1" />
      <circle cx="23.2" cy="22.8" r="6.5" fill={`url(#${uid}-g)`} stroke="#ffffff" strokeWidth="1.3" />
      <path d="M23.2 19.6 V26 M20 22.8 H26.4" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
};

/** Folder with Golden UAC Lock Padlock */
export const Win7FolderLockIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-lk`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff099" />
          <stop offset="50%" stopColor="#f2b224" />
          <stop offset="100%" stopColor="#a86407" />
        </linearGradient>
      </defs>
      <path d="M4 7.5 L11.5 6.2 L14 8.6 L24.5 7.5 V24.5 H4 Z" fill="#f5c23b" stroke="#925b05" strokeWidth="1" />
      <path d="M5.5 12.2 L25.5 10.2 L24 25 H4 Z" fill="#ffe172" stroke="#b67507" strokeWidth="1" />
      <path d="M19 18 V15.4 A3.5 3.5 0 0 1 26 15.4 V18" fill="none" stroke="#475569" strokeWidth="2.1" />
      <rect x="17" y="17.8" width="11" height="9" rx="1.8" fill={`url(#${uid}-lk)`} stroke="#784605" strokeWidth="1" />
      <circle cx="22.5" cy="22.2" r="1.2" fill="#522c03" />
    </svg>
  );
};

/** Folder Import / Export Arrow */
export const Win7FolderTransferIcon: React.FC<Win7CatalogIconProps & { dir?: 'in' | 'out' }> = ({
  dir = 'in',
  ...props
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-ar`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8ce0ff" />
          <stop offset="50%" stopColor="#1b84e6" />
          <stop offset="100%" stopColor="#0b4d96" />
        </linearGradient>
      </defs>
      <path d="M4 7.5 L11 6.2 L13.5 8.5 L24 7.5 V24.5 H4 Z" fill="#f5c23b" stroke="#925b05" strokeWidth="1" />
      <path d="M5.5 12 L25.5 10 L24 25 H4 Z" fill="#ffe274" stroke="#b67507" strokeWidth="1" />
      <path
        d={
          dir === 'in'
            ? 'M16 20.5 H24.5 L21.5 17.2 L23.5 15.2 L29.5 21.8 L23.5 28.2 L21.5 26.2 L24.5 23 H16 Z'
            : 'M29 20.5 H20.5 L23.5 17.2 L21.5 15.2 L15.5 21.8 L21.5 28.2 L23.5 26.2 L20.5 23 H29 Z'
        }
        fill={`url(#${uid}-ar)`}
        stroke="#ffffff"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** Classic Windows 7 Control Panel Silver Gear */
export const Win7GearIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-m`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#c4d6e8" />
          <stop offset="100%" stopColor="#5b7592" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#8ce0ff" />
          <stop offset="55%" stopColor="#2682db" />
          <stop offset="100%" stopColor="#0f4182" />
        </radialGradient>
      </defs>
      <path
        d="M14 3.5 H18 L18.8 6.8 C20 7.2 21.1 7.8 22 8.6 L25 7.1 L27.6 10.7 L25.2 13 C25.5 14 25.7 15 25.7 16 C25.7 17 25.5 18 25.2 19 L27.6 21.3 L25 24.9 L22 23.4 C21.1 24.2 20 24.8 18.8 25.2 L18 28.5 H14 L13.2 25.2 C12 24.8 10.9 24.2 10 23.4 L7 24.9 L4.4 21.3 L6.8 19 C6.5 18 6.3 17 6.3 16 C6.3 15 6.5 14 6.8 13 L4.4 10.7 L7 7.1 L10 8.6 C10.9 7.8 12 7.2 13.2 6.8 Z"
        fill={`url(#${uid}-m)`}
        stroke="#3b5776"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="5.2" fill={`url(#${uid}-core)`} stroke="#ffffff" strokeWidth="1.1" />
      <circle cx="14.5" cy="14.5" r="1.4" fill="#ffffff" opacity="0.65" />
    </svg>
  );
};

/** Windows 7 Personalization / Artist Palette */
export const Win7PaletteIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-wd`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff7e2" />
          <stop offset="55%" stopColor="#e5c790" />
          <stop offset="100%" stopColor="#a87c3e" />
        </linearGradient>
      </defs>
      <path
        d="M16 4.5 C9 4.5 4 9.5 4 15.8 C4 21.5 8.5 25.8 14.2 25.8 C16.5 25.8 17.8 24.4 17.8 22.8 C17.8 21.6 17 20.6 17 19.6 C17 18.2 18.2 17.2 19.8 17.2 H22.8 C25.8 17.2 28 15 28 12.2 C28 7.8 22.6 4.5 16 4.5 Z"
        fill={`url(#${uid}-wd)`}
        stroke="#6d4c21"
        strokeWidth="1.1"
      />
      <circle cx="10.2" cy="12" r="2.1" fill="#ef4444" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="15.4" cy="9.2" r="2.1" fill="#facc15" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="21" cy="11" r="2.1" fill="#22c55e" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="9.6" cy="17.5" r="2.1" fill="#2563eb" stroke="#ffffff" strokeWidth="0.6" />
      <circle cx="13.5" cy="21.5" r="1.7" fill="#a855f7" stroke="#ffffff" strokeWidth="0.6" />
    </svg>
  );
};

/** Glossy Windows 7 Paint Brush / Art Pencil */
export const Win7BrushIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-hdl`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#90dbff" />
          <stop offset="50%" stopColor="#2680db" />
          <stop offset="100%" stopColor="#0f4488" />
        </linearGradient>
      </defs>
      <path d="M25.5 4.2 C27.2 5.9 27.2 7.8 25.5 9.5 L15.5 19.5 L11.5 15.5 L21.5 5.5 C22.8 4.2 24.3 3.7 25.5 4.2 Z" fill={`url(#${uid}-hdl)`} stroke="#0d356b" strokeWidth="1" />
      <path d="M11.5 15.5 L15.5 19.5 L13.2 21.8 L9.2 17.8 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.9" />
      <path d="M9.2 17.8 C6.4 18.8 5.2 21.8 4.2 26.8 C9 26 12 24.5 13.2 21.8 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1" />
      <path d="M15 13 L23 5.4" stroke="#ffffff" strokeWidth="1.2" opacity="0.65" strokeLinecap="round" />
    </svg>
  );
};

/** Classic Windows 7 Yellow Pencil */
export const Win7PencilIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-p`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff085" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path d="M22.2 4.8 L27.2 9.8 L11.2 25.8 L6.2 20.8 Z" fill={`url(#${uid}-p)`} stroke="#78350f" strokeWidth="1" />
      <path d="M20.5 6.5 L25.5 11.5 L27.2 9.8 C28.2 8.8 28.2 7.2 27.2 6.2 L25.8 4.8 C24.8 3.8 23.2 3.8 22.2 4.8 Z" fill="#fb7185" stroke="#881337" strokeWidth="0.9" />
      <path d="M6.2 20.8 L11.2 25.8 L4.5 27.5 Z" fill="#fde68a" stroke="#78350f" strokeWidth="1" strokeLinejoin="round" />
      <path d="M4.5 27.5 L6.8 26.9 L5.1 25.2 Z" fill="#1e293b" />
    </svg>
  );
};

/** Fountain / Vector Pen Nib */
export const Win7PenToolIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M16 4 L25 17 L19.5 25.5 H12.5 L7 17 Z" fill="#e2e8f0" stroke="#334155" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M16 4 V16" stroke="#1e3a8a" strokeWidth="1.4" />
    <circle cx="16" cy="17.2" r="2.2" fill="#2563eb" />
    <rect x="10.5" y="25.2" width="11" height="3.2" rx="1" fill="#eab308" stroke="#713f12" strokeWidth="0.9" />
  </svg>
);

/** Windows Paint Pink/Blue Rubber Eraser */
export const Win7EraserIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M17.5 6.5 L26.5 14.5 L14.5 26.5 L5.5 18.5 Z" fill="#fda4af" stroke="#881337" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M11.5 12.5 L20.5 20.5 L14.5 26.5 L5.5 18.5 Z" fill="#bae6fd" stroke="#1e3a8a" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M17 8.5 L24 14.8" stroke="#ffffff" strokeWidth="1.3" opacity="0.7" strokeLinecap="round" />
  </svg>
);

/** Windows Paint Tilted Blue Paint Bucket */
export const Win7PaintBucketIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-bk`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <path d="M12.5 5.5 L23.5 16.5 L14.5 25.5 C12.8 27.2 10 27.2 8.2 25.5 L4.5 21.8 C2.8 20 2.8 17.2 4.5 15.5 Z" fill={`url(#${uid}-bk)`} stroke="#334155" strokeWidth="1.1" />
      <path d="M22.5 15.5 C26.5 16.5 28 20 27.5 24 C27 26.5 24.5 27 23.5 25 C22.5 23 23.2 19 20.5 17.5 Z" fill="#0ea5e9" stroke="#0369a1" strokeWidth="1" />
      <path d="M13 6 C14.5 3.5 19 4 19 7" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

/** Glossy Paint Roller */
export const Win7PaintRollerIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="4.5" y="5" width="18" height="8" rx="2.5" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.1" />
    <rect x="6" y="6.2" width="15" height="2.4" rx="1" fill="#e0f2fe" opacity="0.7" />
    <path d="M22.5 9 H25.5 V15.5 L15.5 17.5 V20.5" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="13" y="20" width="5" height="8" rx="1.6" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
  </svg>
);

/** Glass Eyedropper / Pipette */
export const Win7PipetteIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M21 4.5 C23 2.5 26 2.5 27.5 4 C29 5.5 29 8.5 27 10.5 L23 14.5 L17 8.5 Z" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1" />
    <path d="M17.5 9 L22.5 14 L11 25.5 L6.5 26.5 L7.5 22 Z" fill="#e0f2fe" stroke="#334155" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M13 18.5 L16 20.5 L10.5 26 L7 25 Z" fill="#38bdf8" opacity="0.75" />
  </svg>
);

/** Windows 7 Snipping Tool Metallic Scissors */
export const Win7ScissorsIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M10.5 12.5 L26 6 L15.5 16 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="1.1" />
    <path d="M10.5 19.5 L26 26 L15.5 16 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.1" />
    <circle cx="8" cy="10" r="4.2" fill="#e0f2fe" stroke="#dc2626" strokeWidth="2.2" />
    <circle cx="8" cy="22" r="4.2" fill="#e0f2fe" stroke="#dc2626" strokeWidth="2.2" />
    <circle cx="15.5" cy="16" r="1.4" fill="#64748b" />
  </svg>
);

/** Windows 7 Classic Blue 3.5" Floppy Save Disk */
export const Win7SaveIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-d`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="55%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <path d="M5 4 H24 L28 8 V27 H5 Z" fill={`url(#${uid}-d)`} stroke="#0f296b" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="9" y="4" width="13" height="9" rx="0.8" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
      <rect x="16.5" y="5.5" width="3.5" height="6" fill="#475569" />
      <rect x="8" y="16" width="16" height="10" rx="1" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.8" />
      <path d="M10.5 19.5 H21.5 M10.5 22.8 H18.5" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
};

/** Dual Sheet Copy / Clipboard Paste */
export const Win7CopyIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="5" y="4.5" width="14" height="18" rx="1.6" fill="#e2e8f0" stroke="#475569" strokeWidth="1.1" />
    <rect x="12" y="9" width="15" height="18.5" rx="1.6" fill="#ffffff" stroke="#1e40af" strokeWidth="1.1" />
    <path d="M15 14 H24 M15 18 H24 M15 22 H21" stroke="#3b82f6" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const Win7ClipboardIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="6" y="6" width="20" height="22" rx="2.2" fill="#d97706" stroke="#78350f" strokeWidth="1.1" />
    <rect x="8.5" y="9.5" width="15" height="16" rx="1" fill="#ffffff" />
    <rect x="11.5" y="3.5" width="9" height="4.5" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
    <path d="M11 14 H21 M11 18 H21 M11 22 H17" stroke="#0284c7" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Windows 7 Aero Magnifying Search Glass */
export const Win7SearchIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <radialGradient id={`${uid}-lens`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#bae6fd" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.88" />
        </radialGradient>
      </defs>
      <path d="M19 19 L27.5 27.5" stroke="#1e3a8a" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M19 19 L27.5 27.5" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
      <circle cx="13" cy="13" r="8.8" fill={`url(#${uid}-lens)`} stroke="#1d4ed8" strokeWidth="2" />
      <ellipse cx="10.8" cy="10" rx="4.2" ry="2.2" transform="rotate(-25 10.8 10)" fill="#ffffff" opacity="0.78" />
    </svg>
  );
};

export const Win7ZoomIcon: React.FC<Win7CatalogIconProps & { kind: 'in' | 'out' }> = ({ kind, ...props }) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M19.5 19.5 L27.5 27.5" stroke="#1e3a8a" strokeWidth="4" strokeLinecap="round" />
    <circle cx="13" cy="13" r="8.8" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
    <path d={kind === 'in' ? 'M9.5 13 H16.5 M13 9.5 V16.5' : 'M9.5 13 H16.5'} stroke="#0f3e82" strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

/** Classic Windows 7 Sample Picture Mountain/Sun Icon */
export const Win7SampleImageIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <rect x="4" y="5" width="24" height="22" rx="2" fill="#ffffff" stroke="#475569" strokeWidth="1.2" />
      <rect x="6.5" y="7.5" width="19" height="17" rx="0.8" fill={`url(#${uid}-sky)`} />
      <circle cx="11.5" cy="12" r="2.5" fill="#fde047" />
      <path d="M6.5 22 L12.5 15.5 L16.8 19.8 L20.8 16 L25.5 22 V24.5 H6.5 Z" fill="#16a34a" />
    </svg>
  );
};

export const Win7ImagePlusIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="4" y="5" width="22" height="20" rx="2" fill="#ffffff" stroke="#475569" strokeWidth="1.2" />
    <rect x="6.2" y="7.2" width="17.6" height="15.6" rx="0.8" fill="#38bdf8" />
    <path d="M6.2 21 L12 15.5 L16.2 19.2 L20 15.5 L23.8 21 V22.8 H6.2 Z" fill="#16a34a" />
    <circle cx="24" cy="23.5" r="5.8" fill="#22c55e" stroke="#ffffff" strokeWidth="1.3" />
    <path d="M24 20.8 V26.2 M21.3 23.5 H26.7" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Windows 7 Camera */
export const Win7CameraIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M4 10.5 H9.5 L12 7 H20 L22.5 10.5 H28 V25 H4 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" strokeLinejoin="round" />
    <circle cx="16" cy="17.5" r="5.6" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
    <circle cx="16" cy="17.5" r="3" fill="#2563eb" />
    <circle cx="14.8" cy="16.2" r="1" fill="#ffffff" />
  </svg>
);

/** Windows 7 Stacked Glass Layers */
export const Win7LayersIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <polygon points="16,20 27,25 16,29.5 5,25" fill="#1d4ed8" stroke="#ffffff" strokeWidth="0.9" />
    <polygon points="16,13.5 27,18.5 16,23 5,18.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.9" />
    <polygon points="16,6.5 27,11.5 16,16 5,11.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" />
  </svg>
);

/** Glossy Blue/Green Aero Download / Upload Arrows */
export const Win7CloudTransferIcon: React.FC<Win7CatalogIconProps & { kind: 'download' | 'upload' | 'cloud' | 'uploadCloud' }> = ({
  kind,
  ...props
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-cl`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <linearGradient id={`${uid}-gr`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#93f56e" />
          <stop offset="55%" stopColor="#22a542" />
          <stop offset="100%" stopColor="#0e6825" />
        </linearGradient>
      </defs>
      {(kind === 'cloud' || kind === 'uploadCloud') && (
        <path
          d="M8.5 22.5 H23.8 C26.6 22.5 28.5 20.5 28.5 17.8 C28.5 15.2 26.5 13.4 24 13.2 C23.2 8.8 19.6 6 15.5 6 C11.4 6 8.2 9 7.8 13 C5.1 13.5 3.5 15.6 3.5 18 C3.5 20.8 5.6 22.5 8.5 22.5 Z"
          fill={`url(#${uid}-cl)`}
          stroke="#1d6cb5"
          strokeWidth="1.2"
        />
      )}
      {kind === 'uploadCloud' && (
        <path d="M16 12.5 L21.5 18 H18 V25 H14 V18 H10.5 Z" fill={`url(#${uid}-gr)`} stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />
      )}
      {(kind === 'download' || kind === 'upload') && (
        <>
          <rect x="5" y="23.5" width="22" height="4.2" rx="1.2" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          <path
            d={
              kind === 'download'
                ? 'M16 22 L9 14.5 H13.2 V5.5 H18.8 V14.5 H23 Z'
                : 'M16 5.5 L23 13 H18.8 V22 H13.2 V13 H9 Z'
            }
            fill={kind === 'download' ? `url(#${uid}-gr)` : '#2684dc'}
            stroke="#ffffff"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};

/** Glossy Windows 7 Star / Heart / Crown / Award / Gift */
export const Win7StarIcon: React.FC<Win7CatalogIconProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" {...svgProps(props)}>
      <defs>
        <linearGradient id={`${uid}-st`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff7a8" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      <polygon
        points="16,3.2 19.8,11.2 28.5,12.4 22.2,18.5 23.7,27.2 16,23.1 8.3,27.2 9.8,18.5 3.5,12.4 12.2,11.2"
        fill={`url(#${uid}-st)`}
        stroke="#854d0e"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon points="16,5.5 18.6,11.4 24.5,12.4 16,15.5 11.2,12.4 13.4,11.4" fill="#ffffff" opacity="0.42" />
    </svg>
  );
};

export const Win7HeartIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path
      d="M16 27.5 C16 27.5 4.5 20.2 4.5 11.8 C4.5 7.5 7.8 4.8 11.6 4.8 C13.8 4.8 15.3 6 16 7.4 C16.7 6 18.2 4.8 20.4 4.8 C24.2 4.8 27.5 7.5 27.5 11.8 C27.5 20.2 16 27.5 16 27.5 Z"
      fill="#ef4444"
      stroke="#7f1d1d"
      strokeWidth="1.2"
    />
    <ellipse cx="11" cy="10.2" rx="3" ry="1.6" transform="rotate(-25 11 10.2)" fill="#ffffff" opacity="0.58" />
  </svg>
);

export const Win7CrownIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M4 23.5 L6.5 9.5 L12.5 15.5 L16 6.5 L19.5 15.5 L25.5 9.5 L28 23.5 Z" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="4.5" y="23.5" width="23" height="3.5" rx="1" fill="#eab308" stroke="#854d0e" strokeWidth="1" />
    <circle cx="16" cy="18.5" r="2" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.7" />
  </svg>
);

export const Win7AwardIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M11 18 L8.5 29 L13.5 26.2 L16 29 L16 18 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="0.9" />
    <path d="M21 18 L23.5 29 L18.5 26.2 L16 29 L16 18 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.9" />
    <circle cx="16" cy="12" r="8.2" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
    <circle cx="16" cy="12" r="5" fill="#fef08a" />
  </svg>
);

export const Win7GiftIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="5" y="13" width="22" height="14.5" rx="1.6" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.1" />
    <rect x="4" y="9.5" width="24" height="4.8" rx="1.2" fill="#f87171" stroke="#7f1d1d" strokeWidth="1.1" />
    <rect x="14.2" y="9.5" width="3.6" height="18" fill="#fde047" />
    <path d="M16 9.5 C12 5 8 6.5 10.5 9.5 Z M16 9.5 C20 5 24 6.5 21.5 9.5 Z" fill="#fef08a" stroke="#a16207" strokeWidth="1" />
  </svg>
);

/** Windows 7 Yellow Warning Triangle / Red Error Orb / Green Check Orb */
export const Win7WarningTriangleIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M16 4 L29 27 H3 Z" fill="#facc15" stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="14.7" y="11.5" width="2.6" height="8.5" rx="1.2" fill="#1e293b" />
    <circle cx="16" cy="23.2" r="1.5" fill="#1e293b" />
  </svg>
);

export const Win7ErrorOrbIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="12.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
    <ellipse cx="16" cy="9.5" rx="7.2" ry="3" fill="#ffffff" opacity="0.34" />
    <rect x="14.7" y="9" width="2.6" height="9" rx="1.2" fill="#ffffff" />
    <circle cx="16" cy="21.5" r="1.6" fill="#ffffff" />
  </svg>
);

export const Win7CheckOrbIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="12.5" fill="#16a34a" stroke="#ffffff" strokeWidth="1.5" />
    <ellipse cx="16" cy="9.5" rx="7.2" ry="3" fill="#ffffff" opacity="0.34" />
    <path d="M10.5 16.5 L14.2 20.2 L21.8 11.8" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Classic Windows 7 Gold Key / Padlock / Unlock / Shield / Red ShieldAlert */
export const Win7LockIcon: React.FC<Win7CatalogIconProps & { unlocked?: boolean }> = ({ unlocked = false, ...props }) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path
      d={unlocked ? 'M10 14 V10 A6 6 0 0 1 22 8.5' : 'M10 14 V10.5 A6 6 0 0 1 22 10.5 V14'}
      fill="none"
      stroke="#475569"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <rect x="6.5" y="13.5" width="19" height="14" rx="2.4" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
    <rect x="8.2" y="15" width="15.6" height="4" rx="1" fill="#fef08a" opacity="0.45" />
    <circle cx="16" cy="19.8" r="1.8" fill="#451a03" />
    <path d="M16 21.2 V24" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const Win7KeyIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="10.5" cy="11.5" r="6.2" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
    <circle cx="9.5" cy="10.5" r="2" fill="#ffffff" stroke="#854d0e" strokeWidth="0.9" />
    <path d="M15 15.5 L27 27.5 L27.5 23.5 L24 23.5 L24 20 L20.5 20 L17 16.5" fill="#eab308" stroke="#854d0e" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

export const Win7RedShieldIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M16 3.5 L26.5 7.5 V15.5 C26.5 22 21.8 26.5 16 28.5 C10.2 26.5 5.5 22 5.5 15.5 V7.5 Z" fill="#dc2626" stroke="#f8fafc" strokeWidth="1.4" />
    <path d="M11.5 11.5 L20.5 20.5 M20.5 11.5 L11.5 20.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/** Windows Live Mail Envelope / Refresh / Power / Login / Logout */
export const Win7MailIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="4" y="7" width="24" height="18" rx="2" fill="#ffffff" stroke="#1e40af" strokeWidth="1.2" />
    <path d="M4.5 7.8 L16 17 L27.5 7.8" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M4.5 24.2 L12 16.5 M27.5 24.2 L20 16.5" stroke="#60a5fa" strokeWidth="1.1" />
  </svg>
);

export const Win7PowerIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="12" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M16 8.5 V15.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M11.4 11.4 A6.5 6.5 0 1 0 20.6 11.4" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const Win7AuthArrowIcon: React.FC<Win7CatalogIconProps & { kind: 'in' | 'out' | 'external' | 'share' | 'send' }> = ({
  kind,
  ...props
}) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="4" y="5" width="14" height="22" rx="2" fill="#e0f2fe" stroke="#1d4ed8" strokeWidth="1.2" />
    <path
      d={
        kind === 'out'
          ? 'M14 16 H27.5 M22.5 11.2 L27.8 16 L22.5 20.8'
          : kind === 'in'
          ? 'M28 16 H14.5 M19.5 11.2 L14.2 16 L19.5 20.8'
          : 'M12 20 L26.5 6.5 M18 6 H27 V15'
      }
      fill="none"
      stroke={kind === 'out' ? '#dc2626' : '#16a34a'}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Windows Media / Timeline Playback + Undo / Redo / Refresh */
export const Win7PauseOrbIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="12" fill="#2563eb" stroke="#ffffff" strokeWidth="1.5" />
    <ellipse cx="16" cy="9.5" rx="7" ry="2.8" fill="#ffffff" opacity="0.38" />
    <rect x="11.5" y="10.5" width="3.2" height="11" rx="1" fill="#ffffff" />
    <rect x="17.3" y="10.5" width="3.2" height="11" rx="1" fill="#ffffff" />
  </svg>
);

export const Win7HistoryArrowIcon: React.FC<Win7CatalogIconProps & { kind: 'undo' | 'redo' | 'refresh' | 'repeat' }> = ({
  kind,
  ...props
}) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="12" fill="#e0f2fe" stroke="#2563eb" strokeWidth="1.3" />
    <ellipse cx="16" cy="9.5" rx="7" ry="2.5" fill="#ffffff" opacity="0.7" />
    {kind === 'undo' && (
      <path d="M12 11.5 L7.5 15.5 L12 19.5 M8 15.5 H19.5 A4.5 4.5 0 0 1 19.5 23 H15" fill="none" stroke="#0f4488" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    )}
    {kind === 'redo' && (
      <path d="M20 11.5 L24.5 15.5 L20 19.5 M24 15.5 H12.5 A4.5 4.5 0 0 0 12.5 23 H17" fill="none" stroke="#0f4488" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    )}
    {kind === 'refresh' && (
      <path d="M22.5 13.5 A7 7 0 1 0 21.5 20.5 M22.5 8.5 V13.8 H17.2" fill="none" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    )}
    {kind === 'repeat' && (
      <path d="M8 13 H22 L19 10 M24 19 H10 L13 22" fill="none" stroke="#0284c7" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

/** Windows 7 Aero Glass Music CD / Disc / Muted Speaker */
export const Win7MusicDiscIcon: React.FC<Win7CatalogIconProps & { withNote?: boolean }> = ({ withNote = false, ...props }) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="16" r="11.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
    <path d="M16 4.5 A11.5 11.5 0 0 1 27.5 16 H16 Z" fill="#93c5fd" opacity="0.65" />
    <path d="M16 27.5 A11.5 11.5 0 0 1 4.5 16 H16 Z" fill="#f9a8d4" opacity="0.48" />
    <circle cx="16" cy="16" r="3.4" fill="#ffffff" stroke="#64748b" strokeWidth="1" />
    {withNote && (
      <path d="M22 10 V20.5 A2.5 2.5 0 1 1 20 18.2 V12.5 L26.5 10.5 V18.8 A2.5 2.5 0 1 1 24.5 16.5" fill="#2563eb" stroke="#ffffff" strokeWidth="0.7" />
    )}
  </svg>
);

export const Win7SpeakerMuteIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path d="M5 12 H10 L17 6.5 V25.5 L10 20 H5 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
    <circle cx="23.5" cy="21.5" r="5.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M21.2 19.2 L25.8 23.8 M25.8 19.2 L21.2 23.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Hardware Icons: Smartphone, HardDrive, Keyboard, Gamepad, TV */
export const Win7DeviceIcon: React.FC<Win7CatalogIconProps & { kind: 'phone' | 'drive' | 'keyboard' | 'gamepad' | 'tv' }> = ({
  kind,
  ...props
}) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    {kind === 'phone' && (
      <>
        <rect x="8.5" y="3.5" width="15" height="25" rx="2.8" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="10.5" y="6.5" width="11" height="17" rx="1" fill="#38bdf8" />
        <circle cx="16" cy="26" r="1.1" fill="#ffffff" />
      </>
    )}
    {kind === 'drive' && (
      <>
        <path d="M6 10 L10 6 H22 L26 10 V24 H6 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="6" y="18.5" width="20" height="6.5" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
        <circle cx="22" cy="21.8" r="1.4" fill="#22c55e" />
      </>
    )}
    {kind === 'keyboard' && (
      <>
        <rect x="3.5" y="8" width="25" height="16" rx="2.2" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
        <path d="M6.5 12 H10 M12.5 12 H16 M18.5 12 H25.5 M6.5 16 H12 M14.5 16 H20 M22 16 H25.5 M9 20 H23" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
    {kind === 'gamepad' && (
      <>
        <path d="M7.5 10.5 H24.5 C27 10.5 28.5 13 28 17.5 L27 23 C26.6 25 24 25.5 22.5 24 L19.5 20.5 H12.5 L9.5 24 C8 25.5 5.4 25 5 23 L4 17.5 C3.5 13 5 10.5 7.5 10.5 Z" fill="#f1f5f9" stroke="#334155" strokeWidth="1.2" />
        <path d="M9.5 13.5 V18.5 M7 16 H12" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
        <circle cx="22.5" cy="14.5" r="1.4" fill="#ef4444" />
        <circle cx="20" cy="17" r="1.4" fill="#22c55e" />
      </>
    )}
    {kind === 'tv' && (
      <>
        <path d="M11 5 L16 9 L21 5" fill="none" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="4" y="9" width="24" height="17" rx="2.4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        <rect x="6.5" y="11.5" width="19" height="12" rx="1" fill="#1d4ed8" />
      </>
    )}
  </svg>
);

/** Windows 7 Home House / Single User / Sliders / Wrench */
export const Win7HomeHouseIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <polygon points="16,4 28,15 24.5,15 24.5,27 7.5,27 7.5,15 4,15" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round" />
    <polygon points="16,4 28,15 4,15" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.1" strokeLinejoin="round" />
    <rect x="13" y="18.5" width="6" height="8.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
  </svg>
);

export const Win7SingleUserIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <circle cx="16" cy="10.5" r="5" fill="#93c5fd" stroke="#1e40af" strokeWidth="1.2" />
    <path d="M6.5 26.5 C6.5 20.2 10.5 17 16 17 C21.5 17 25.5 20.2 25.5 26.5 Z" fill="#38bdf8" stroke="#1e40af" strokeWidth="1.2" />
  </svg>
);

export const Win7SlidersIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <rect x="4" y="4" width="24" height="24" rx="4" fill="#e0f2fe" stroke="#2563eb" strokeWidth="1.2" />
    <path d="M8.5 11 H23.5 M8.5 16 H23.5 M8.5 21 H23.5" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12.5" cy="11" r="2.3" fill="#2563eb" stroke="#ffffff" strokeWidth="0.9" />
    <circle cx="19.5" cy="16" r="2.3" fill="#16a34a" stroke="#ffffff" strokeWidth="0.9" />
    <circle cx="14" cy="21" r="2.3" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.9" />
  </svg>
);

export const Win7WrenchIcon: React.FC<Win7CatalogIconProps> = (props) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    <path
      d="M21.5 5 C18.2 5 15.8 7.8 16.4 11 L6.2 21.2 C5 22.4 5 24.4 6.2 25.6 C7.4 26.8 9.4 26.8 10.6 25.6 L20.8 15.4 C24 16 26.8 13.6 26.8 10.3 C26.8 9.4 26.6 8.6 26.2 7.8 L22.5 11.5 L19.8 8.8 L23.5 5.1 C22.9 5 22.2 5 21.5 5 Z"
      fill="#cbd5e1"
      stroke="#334155"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

/** Windows 7 Weather & Light Icons: Sun, Moon, CloudSun, CloudRain, Snowflake, Flame, Lightbulb, Zap, Sparkles, Wand */
export const Win7WeatherIcon: React.FC<
  Win7CatalogIconProps & { kind: 'sun' | 'moon' | 'cloudSun' | 'rain' | 'snow' | 'drop' | 'flame' | 'bulb' | 'zap' | 'sparkles' | 'wand' }
> = ({ kind, ...props }) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    {kind === 'sun' && (
      <>
        <circle cx="16" cy="16" r="6.8" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
        <path d="M16 3.5 V6.5 M16 25.5 V28.5 M3.5 16 H6.5 M25.5 16 H28.5 M7.2 7.2 L9.4 9.4 M22.6 22.6 L24.8 24.8 M24.8 7.2 L22.6 9.4 M9.4 22.6 L7.2 24.8" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
    {kind === 'moon' && (
      <path d="M20.5 5.5 A10.5 10.5 0 1 0 26.5 21.5 A8.5 8.5 0 0 1 20.5 5.5 Z" fill="#fef08a" stroke="#a16207" strokeWidth="1.2" />
    )}
    {kind === 'cloudSun' && (
      <>
        <circle cx="12" cy="11.5" r="5" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        <path d="M9 24.5 H24 C26.5 24.5 28 22.8 28 20.5 C28 18.2 26.4 16.5 24.2 16.2 C23.4 12.8 20.4 10.5 17 10.5 C13.5 10.5 10.8 13 10.4 16.2 C8 16.6 6.5 18.4 6.5 20.5 C6.5 22.8 7.8 24.5 9 24.5 Z" fill="#ffffff" stroke="#3b82f6" strokeWidth="1.1" />
      </>
    )}
    {kind === 'rain' && (
      <>
        <path d="M8 19.5 H24 C26.5 19.5 28 17.8 28 15.5 C28 13.4 26.4 11.8 24.2 11.5 C23.4 8 20.4 5.8 17 5.8 C13.5 5.8 10.8 8.2 10.4 11.5 C8 11.8 6.5 13.6 6.5 15.6 C6.5 17.8 7.6 19.5 8 19.5 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.1" />
        <path d="M11 22.5 L9.5 27 M16.5 22.5 L15 27 M22 22.5 L20.5 27" stroke="#2563eb" strokeWidth="2.1" strokeLinecap="round" />
      </>
    )}
    {kind === 'snow' && (
      <path d="M16 4 V28 M6 10 L26 22 M26 10 L6 22 M13 6 L16 9 L19 6 M13 26 L16 23 L19 26" fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    )}
    {kind === 'drop' && (
      <path d="M16 4.5 C16 4.5 25 14.5 25 20.2 A9 9 0 0 1 7 20.2 C7 14.5 16 4.5 16 4.5 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.2" />
    )}
    {kind === 'flame' && (
      <path d="M16 3.5 C19.5 9 25 12.5 25 19.2 A9 9 0 0 1 7 19.2 C7 14.5 10.5 11.5 12 10 C12.5 12.5 14 13.5 14 13.5 C13.5 10 14.5 6.5 16 3.5 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.2" />
    )}
    {kind === 'bulb' && (
      <>
        <path d="M16 4.5 A8.5 8.5 0 0 0 10.8 19.8 C11.5 20.5 12 21.5 12 22.8 H20 C20 21.5 20.5 20.5 21.2 19.8 A8.5 8.5 0 0 0 16 4.5 Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.2" />
        <rect x="12.5" y="23.2" width="7" height="4.2" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
      </>
    )}
    {kind === 'zap' && (
      <polygon points="18,3.5 7,17.5 15,17.5 13.5,28.5 25,14 17,14" fill="#facc15" stroke="#a16207" strokeWidth="1.2" strokeLinejoin="round" />
    )}
    {kind === 'sparkles' && (
      <>
        <path d="M15 4 L17.6 12.4 L26 15 L17.6 17.6 L15 26 L12.4 17.6 L4 15 L12.4 12.4 Z" fill="#facc15" stroke="#b45309" strokeWidth="1" strokeLinejoin="round" />
        <path d="M24 4 L25.2 7.8 L29 9 L25.2 10.2 L24 14 L22.8 10.2 L19 9 L22.8 7.8 Z" fill="#38bdf8" />
      </>
    )}
    {kind === 'wand' && (
      <>
        <path d="M5.5 26.5 L20.5 11.5" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
        <path d="M19 10 L23 6 L26 9 L22 13 Z" fill="#ffffff" stroke="#334155" strokeWidth="1" />
        <path d="M24 4 L25 7 L28 8 L25 9 L24 12 L23 9 L20 8 L23 7 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
      </>
    )}
  </svg>
);

/** Windows 7 Eye / Pin / Link / Chat / Rig / Nodes / Package / Gauge / Timer / Compass / Ruler / Bookmark */
export const Win7UtilityIcon: React.FC<
  Win7CatalogIconProps & {
    kind:
      | 'eye'
      | 'eyeOff'
      | 'pin'
      | 'pinOff'
      | 'link'
      | 'unlink'
      | 'chat'
      | 'rig'
      | 'nodes'
      | 'package'
      | 'gauge'
      | 'timer'
      | 'compass'
      | 'ruler'
      | 'bookmark';
  }
> = ({ kind, ...props }) => (
  <svg viewBox="0 0 32 32" {...svgProps(props)}>
    {(kind === 'eye' || kind === 'eyeOff') && (
      <>
        <path d="M3.5 16 C6.8 10 11.2 7.5 16 7.5 C20.8 7.5 25.2 10 28.5 16 C25.2 22 20.8 24.5 16 24.5 C11.2 24.5 6.8 22 3.5 16 Z" fill="#ffffff" stroke="#2563eb" strokeWidth="1.3" />
        <circle cx="16" cy="16" r="4.6" fill="#38bdf8" stroke="#1e40af" strokeWidth="1" />
        <circle cx="16" cy="16" r="2" fill="#0f172a" />
        {kind === 'eyeOff' && <path d="M6 26 L26 6" stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round" />}
      </>
    )}
    {(kind === 'pin' || kind === 'pinOff') && (
      <>
        <path d="M12 6 H20 L18.5 14 L22 17.5 V19.5 H10 V17.5 L13.5 14 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.1" />
        <path d="M16 19.5 V28" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
        {kind === 'pinOff' && <path d="M6 26 L26 6" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />}
      </>
    )}
    {(kind === 'link' || kind === 'unlink') && (
      <>
        <rect x="4" y="11" width="12" height="10" rx="5" fill="none" stroke="#2563eb" strokeWidth="3" />
        <rect x="16" y="11" width="12" height="10" rx="5" fill="none" stroke="#0284c7" strokeWidth="3" />
        {kind === 'unlink' && <path d="M7 25 L25 7" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />}
      </>
    )}
    {kind === 'chat' && (
      <>
        <path d="M4.5 6.5 H27.5 V21.5 H14 L8.5 26.5 V21.5 H4.5 Z" fill="#bae6fd" stroke="#1d4ed8" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M9.5 12 H22.5 M9.5 16 H18" stroke="#0f3e82" strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
    {kind === 'rig' && (
      <>
        <circle cx="16" cy="6.8" r="3.2" fill="#38bdf8" stroke="#1e3a8a" strokeWidth="1.1" />
        <path d="M16 10 V19 M8 13.5 L16 12 L24 13.5 M16 19 L10.5 27.5 M16 19 L21.5 27.5" fill="none" stroke="#1e3a8a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
    {kind === 'nodes' && (
      <>
        <path d="M8 9 L23 11 M8 9 L15 23 M23 11 L15 23" stroke="#1e40af" strokeWidth="2" />
        <circle cx="8" cy="9" r="3.6" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="23" cy="11" r="3.6" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
        <circle cx="15" cy="23" r="3.6" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.2" />
      </>
    )}
    {kind === 'package' && (
      <>
        <polygon points="16,4 27,9.5 27,22.5 16,28 5,22.5 5,9.5" fill="#eab308" stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M5 9.5 L16 15 L27 9.5 M16 15 V28" fill="none" stroke="#78350f" strokeWidth="1.2" />
      </>
    )}
    {kind === 'gauge' && (
      <>
        <circle cx="16" cy="16" r="11.5" fill="#f8fafc" stroke="#334155" strokeWidth="1.4" />
        <path d="M8.5 20.5 A9 9 0 0 1 23.5 20.5" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M16 16 L21.5 11.5" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="2" fill="#1e293b" />
      </>
    )}
    {kind === 'timer' && (
      <>
        <rect x="13" y="3.5" width="6" height="2.6" rx="1" fill="#475569" />
        <circle cx="16" cy="17" r="10.5" fill="#ffffff" stroke="#1e40af" strokeWidth="1.4" />
        <path d="M16 10.5 V17 L20.5 19.5" fill="none" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
    {kind === 'compass' && (
      <>
        <circle cx="16" cy="16" r="11.5" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
        <polygon points="20,10 17.5,17.5 12,22 14.5,14.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.9" />
      </>
    )}
    {kind === 'ruler' && (
      <>
        <path d="M5 21 L21 5 L27 11 L11 27 Z" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M10 16 L12.5 18.5 M13.5 12.5 L16 15 M17 9 L19.5 11.5" stroke="#78350f" strokeWidth="1.4" strokeLinecap="round" />
      </>
    )}
    {kind === 'bookmark' && (
      <path d="M8.5 5 H23.5 V27.5 L16 22 L8.5 27.5 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.2" strokeLinejoin="round" />
    )}
  </svg>
);

/** 3D Windows 7 Aero Frosted Crystal Plaque framing any real Lucide icon SVG inside */
export const Win7AeroPlaqueIcon: React.FC<
  Win7CatalogIconProps & {
    RenderInner: React.ComponentType<any>;
  }
> = ({ RenderInner, className = 'w-4 h-4', size, style }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 rounded-[5px] overflow-hidden align-middle ${className}`}
      style={{
        ...(size ? { width: size, height: size } : {}),
        background:
          'linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(217,237,255,0.9) 48%, rgba(173,212,248,0.92) 52%, rgba(226,243,255,0.95) 100%)',
        border: '1px solid rgba(38, 86, 145, 0.72)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.98), inset 0 0 0 1px rgba(255,255,255,0.5), 0 1px 2px rgba(6,24,54,0.28)',
        ...style,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="w-full h-full pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-gloss`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <path d="M1 1 H23 V10 C17 12.5 7 12.5 1 10 Z" fill={`url(#${uid}-gloss)`} />
      </svg>
      <RenderInner
        className="relative z-10 w-[72%] h-[72%] text-[#0b3975] drop-shadow-[0_0.6px_0_rgba(255,255,255,0.9)]"
        strokeWidth={2.15}
      />
    </span>
  );
};

/** 3D Beveled Glossy Stroke Wrapper for tiny glyph primitives (X, Plus, Minus, Chevrons, Check, Grips) */
export const Win7BeveledGlyph: React.FC<
  Win7CatalogIconProps & {
    RenderInner: React.ComponentType<any>;
  }
> = ({ RenderInner, className = 'w-4 h-4', size, style }) => (
  <RenderInner
    className={`${className} shrink-0 drop-shadow-[0_1px_0.8px_rgba(10,32,68,0.38)]`}
    size={size}
    strokeWidth={2.4}
    style={style}
  />
);
