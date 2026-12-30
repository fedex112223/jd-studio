import React from 'react';
import { GuideItemKind } from '../data/guideCatalog';

interface GuideVisualPreviewProps {
  id: string;
  kind: GuideItemKind;
  name: string;
  large?: boolean;
}

export const GuideVisualPreview: React.FC<GuideVisualPreviewProps> = ({
  id,
  kind,
  name,
  large = false,
}) => {
  const renderDiagram = () => {
    switch (id) {
      case 'rotate-3d-2d':
        return (
          <g>
            <ellipse cx="120" cy="60" rx="46" ry="18" fill="none" stroke="#737373" strokeWidth="1.5" strokeDasharray="4 3" />
            <ellipse cx="120" cy="60" rx="18" ry="44" fill="none" stroke="#a3a3a3" strokeWidth="1.5" strokeDasharray="4 3" />
            <polygon points="88,36 154,28 144,86 78,94" fill="rgba(212,212,216,0.18)" stroke="#e5e5e5" strokeWidth="2.5" />
            <polygon points="88,36 154,28 160,34 94,42" fill="#a3a3a3" opacity="0.5" />
            <circle cx="120" cy="60" r="3.5" fill="#f5f5f5" />
          </g>
        );
      // ================== DIBUJO Y FORMAS ==================
      case 'pencil':
        return (
          <g>
            <path
              d="M28 84 C64 26, 114 96, 162 42 C180 24, 198 38, 212 64"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M28 84 C64 26, 114 96, 162 42 C180 24, 198 38, 212 64"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="212" cy="64" r="5" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
          </g>
        );
      case 'eraser':
        return (
          <g>
            <path
              d="M36 74 Q88 30 144 68 T206 54"
              fill="none"
              stroke="#64748b"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <rect x="92" y="34" width="52" height="46" rx="8" fill="#0f172a" stroke="#f472b6" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M104 42 L134 72 L144 62 L114 32 Z" fill="#f472b6" opacity="0.85" />
          </g>
        );
      case 'fill':
      case 'auto-fill':
      case 'lasso-fill':
        return (
          <g>
            <path
              d="M52 84 C44 46, 86 24, 134 32 C182 40, 194 78, 152 90 C110 100, 62 96, 52 84 Z"
              fill={id === 'lasso-fill' ? 'rgba(56,189,248,0.35)' : 'rgba(59,130,246,0.45)'}
              stroke="#60a5fa"
              strokeWidth="2.5"
              strokeDasharray={id === 'lasso-fill' ? '5 4' : undefined}
            />
            {id === 'auto-fill' && (
              <>
                <rect x="166" y="24" width="44" height="28" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
                <circle cx="188" cy="38" r="7" fill="#3b82f6" />
                <rect x="166" y="64" width="44" height="28" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
                <circle cx="188" cy="78" r="7" fill="#3b82f6" />
              </>
            )}
            <circle cx="118" cy="60" r="6" fill="#f8fafc" />
          </g>
        );
      case 'line':
      case 'polyline':
        return (
          <g>
            <polyline
              points={id === 'line' ? '44,86 196,34' : '36,84 86,34 142,76 202,28'}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="44" cy="86" r="4.5" fill="#f8fafc" />
            {id === 'polyline' && (
              <>
                <circle cx="86" cy="34" r="4.5" fill="#f8fafc" />
                <circle cx="142" cy="76" r="4.5" fill="#f8fafc" />
              </>
            )}
            <circle cx={id === 'line' ? 196 : 202} cy={id === 'line' ? 34 : 28} r="4.5" fill="#f8fafc" />
          </g>
        );
      case 'rect':
      case 'circle':
      case 'star':
      case 'polygon':
        return (
          <g>
            {id === 'rect' && (
              <rect x="66" y="26" width="108" height="68" rx="4" fill="rgba(59,130,246,0.22)" stroke="#60a5fa" strokeWidth="3" />
            )}
            {id === 'circle' && (
              <ellipse cx="120" cy="60" rx="52" ry="34" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="3" />
            )}
            {id === 'star' && (
              <polygon
                points="120,18 132,44 160,46 138,65 145,93 120,78 95,93 102,65 80,46 108,44"
                fill="rgba(251,191,36,0.25)"
                stroke="#fbbf24"
                strokeWidth="2.5"
              />
            )}
            {id === 'polygon' && (
              <polygon
                points="120,20 158,38 158,80 120,98 82,80 82,38"
                fill="rgba(99,102,241,0.25)"
                stroke="#818cf8"
                strokeWidth="2.8"
              />
            )}
          </g>
        );
      case 'bezier':
      case 'magic-vector-clean':
        return (
          <g>
            <path d="M40 88 C74 18, 166 102, 200 32" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
            <line x1="40" y1="88" x2="74" y2="26" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="200" y1="32" x2="166" y2="94" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="74" cy="26" r="4" fill="#fbbf24" />
            <circle cx="166" cy="94" r="4" fill="#fbbf24" />
            <rect x="35" y="83" width="10" height="10" rx="2" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="195" y="27" width="10" height="10" rx="2" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.5" />
          </g>
        );
      case 'symmetry':
        return (
          <g>
            <line x1="120" y1="12" x2="120" y2="108" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M116 32 C84 32, 62 56, 86 84 C98 96, 114 86, 116 74" fill="none" stroke="#f8fafc" strokeWidth="3" />
            <path d="M124 32 C156 32, 178 56, 154 84 C142 96, 126 86, 124 74" fill="none" stroke="#60a5fa" strokeWidth="3" />
          </g>
        );
      case 'perspective-grid':
        return (
          <g stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="1.2">
            <line x1="120" y1="48" x2="18" y2="108" />
            <line x1="120" y1="48" x2="72" y2="108" />
            <line x1="120" y1="48" x2="168" y2="108" />
            <line x1="120" y1="48" x2="222" y2="108" />
            <line x1="120" y1="48" x2="22" y2="16" />
            <line x1="120" y1="48" x2="218" y2="16" />
            <line x1="14" y1="48" x2="226" y2="48" stroke="#f59e0b" strokeDasharray="4 3" />
            <circle cx="120" cy="48" r="4.5" fill="#fbbf24" stroke="none" />
          </g>
        );
      case 'ruler':
        return (
          <g transform="rotate(-14 120 60)">
            <rect x="28" y="45" width="184" height="28" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
            {Array.from({ length: 13 }).map((_, i) => (
              <line
                key={i}
                x1={42 + i * 13}
                y1="45"
                x2={42 + i * 13}
                y2={i % 2 === 0 ? '58' : '53'}
                stroke="#93c5fd"
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      case 'pixel':
        return (
          <g>
            {[
              [84, 30, '#38bdf8'], [100, 30, '#38bdf8'], [116, 30, '#38bdf8'], [132, 30, '#38bdf8'],
              [68, 46, '#38bdf8'], [84, 46, '#f8fafc'], [100, 46, '#38bdf8'], [116, 46, '#f8fafc'], [132, 46, '#38bdf8'], [148, 46, '#38bdf8'],
              [68, 62, '#0284c7'], [84, 62, '#0284c7'], [100, 62, '#38bdf8'], [116, 62, '#38bdf8'], [132, 62, '#0284c7'], [148, 62, '#0284c7'],
              [84, 78, '#0284c7'], [132, 78, '#0284c7'],
            ].map(([x, y, c], idx) => (
              <rect key={idx} x={Number(x)} y={Number(y)} width="15" height="15" fill={String(c)} rx="1" />
            ))}
          </g>
        );
      case 'scatter':
        return (
          <g>
            <circle cx="52" cy="70" r="4" fill="#fbbf24" />
            <circle cx="78" cy="44" r="6" fill="#38bdf8" />
            <circle cx="106" cy="76" r="3" fill="#f472b6" />
            <circle cx="128" cy="36" r="5" fill="#fbbf24" />
            <circle cx="152" cy="64" r="7" fill="#34d399" />
            <circle cx="184" cy="44" r="4" fill="#f8fafc" />
            <circle cx="192" cy="82" r="5" fill="#38bdf8" />
            <path d="M98 28 L101 34 L107 37 L101 40 L98 46 L95 40 L89 37 L95 34 Z" fill="#fef08a" />
          </g>
        );
      case 'text':
      case 'speech-sfx-stamp':
        return (
          <g>
            {id === 'speech-sfx-stamp' ? (
              <g>
                <polygon
                  points="44,36 74,26 98,38 134,20 156,36 196,26 184,58 202,84 160,82 130,98 96,80 56,92 64,62"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="3"
                />
                <text x="122" y="67" textAnchor="middle" fill="#0f172a" fontWeight="900" fontSize="22" fontFamily="sans-serif">
                  BOOM!
                </text>
              </g>
            ) : (
              <g>
                <path
                  d="M52 28 H188 A12 12 0 0 1 200 40 V70 A12 12 0 0 1 188 82 H106 L82 98 L88 82 H52 A12 12 0 0 1 40 70 V40 A12 12 0 0 1 52 28 Z"
                  fill="#f8fafc"
                />
                <line x1="66" y1="49" x2="174" y2="49" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
                <line x1="66" y1="64" x2="140" y2="64" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      case 'speedlines':
        return (
          <g stroke="#e2e8f0" strokeLinecap="round">
            <line x1="18" y1="18" x2="92" y2="52" strokeWidth="3" />
            <line x1="14" y1="60" x2="86" y2="60" strokeWidth="2.5" />
            <line x1="22" y1="102" x2="92" y2="68" strokeWidth="3" />
            <line x1="222" y1="18" x2="148" y2="52" strokeWidth="3" />
            <line x1="226" y1="60" x2="154" y2="60" strokeWidth="2.5" />
            <line x1="218" y1="102" x2="148" y2="68" strokeWidth="3" />
            <line x1="120" y1="10" x2="120" y2="38" strokeWidth="2.5" />
            <line x1="120" y1="110" x2="120" y2="82" strokeWidth="2.5" />
            <circle cx="120" cy="60" r="14" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );
      case 'cel-shade':
        return (
          <g>
            <circle cx="120" cy="60" r="36" fill="#60a5fa" />
            <path d="M120 24 A36 36 0 0 1 120 96 C138 82, 138 38, 120 24 Z" fill="#1d4ed8" />
            <ellipse cx="102" cy="44" rx="8" ry="5" fill="#eff6ff" transform="rotate(-24 102 44)" />
          </g>
        );

      // ================== DEFORMACIÓN Y RIGGING ==================
      case 'move-object':
      case 'transform':
        return (
          <g>
            <rect x="76" y="30" width="88" height="60" rx="6" fill="rgba(59,130,246,0.18)" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 3" />
            <circle cx="76" cy="30" r="4.5" fill="#f8fafc" />
            <circle cx="164" cy="30" r="4.5" fill="#f8fafc" />
            <circle cx="76" cy="90" r="4.5" fill="#f8fafc" />
            <circle cx="164" cy="90" r="4.5" fill="#f8fafc" />
            <line x1="120" y1="30" x2="120" y2="16" stroke="#fbbf24" strokeWidth="2" />
            <circle cx="120" cy="14" r="4.5" fill="#fbbf24" />
            <path d="M108 60 H132 M120 48 V72" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'mesh-warp':
        return (
          <g fill="none" stroke="#38bdf8" strokeWidth="1.6">
            <path d="M54 28 Q120 14 186 34" />
            <path d="M50 60 Q120 42 190 62" />
            <path d="M58 92 Q120 74 182 90" />
            <path d="M54 28 Q46 60 58 92" />
            <path d="M120 21 Q126 52 120 83" />
            <path d="M186 34 Q194 62 182 90" />
            {[
              [54, 28], [120, 21], [186, 34],
              [50, 60], [122, 52], [190, 62],
              [58, 92], [120, 83], [182, 90],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="3.5" fill="#fbbf24" stroke="none" />
            ))}
          </g>
        );
      case 'liquify':
      case 'smudge':
        return (
          <g>
            <path
              d="M44 74 C76 74, 84 32, 120 34 C156 36, 152 82, 194 56"
              fill="none"
              stroke="#34d399"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M52 54 C84 54, 98 28, 128 46 C158 64, 166 78, 198 62"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        );
      case 'bone-puppet':
      case 'live-rig-capture':
      case 'body-motion':
      case 'ref-3d':
        return (
          <g>
            <circle cx="120" cy="24" r="10" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
            <line x1="120" y1="34" x2="120" y2="66" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
            <line x1="120" y1="42" x2="88" y2="56" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="120" y1="42" x2="152" y2="34" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="120" y1="66" x2="96" y2="96" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="120" y1="66" x2="148" y2="92" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            {[
              [120, 38], [120, 66], [88, 56], [152, 34], [96, 96], [148, 92],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="4" fill="#fbbf24" />
            ))}
          </g>
        );
      case 'motion-path':
      case 'arc-tracker':
      case 'trajectory-tracer':
        return (
          <g>
            <path d="M36 86 C68 20, 146 20, 202 74" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 5" />
            <circle cx="36" cy="86" r="8" fill="#475569" />
            <circle cx="112" cy="35" r="9" fill="#38bdf8" opacity="0.65" />
            <circle cx="202" cy="74" r="10" fill="#fbbf24" />
          </g>
        );
      case 'squash-stretch':
        return (
          <g>
            <ellipse cx="64" cy="80" rx="26" ry="12" fill="#38bdf8" opacity="0.55" />
            <circle cx="120" cy="56" r="18" fill="#60a5fa" opacity="0.8" />
            <ellipse cx="176" cy="54" rx="12" ry="28" fill="#fbbf24" />
          </g>
        );
      case 'motion-smear':
        return (
          <g>
            <path d="M34 52 C88 26, 146 28, 192 50 C156 76, 98 84, 34 70 Z" fill="url(#smearGrad)" />
            <defs>
              <linearGradient id="smearGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#f8fafc" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <circle cx="184" cy="54" r="14" fill="#f8fafc" />
          </g>
        );
      case 'flip-rotate-layer':
        return (
          <g>
            <line x1="120" y1="18" x2="120" y2="102" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 4" />
            <polygon points="96,34 52,60 96,86" fill="#38bdf8" opacity="0.85" />
            <polygon points="144,34 188,60 144,86" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="4 3" />
          </g>
        );

      // ================== ANIMACIÓN Y TIEMPO ==================
      case 'camera':
      case 'camera-shake-fx':
        return (
          <g>
            <rect
              x="52"
              y="26"
              width="136"
              height="68"
              rx="6"
              fill="none"
              stroke={id === 'camera-shake-fx' ? '#f59e0b' : '#38bdf8'}
              strokeWidth="2.5"
            />
            {id === 'camera-shake-fx' && (
              <rect x="60" y="32" width="136" height="68" rx="6" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />
            )}
            <path d="M62 42 V36 H68 M178 42 V36 H172 M62 78 V84 H68 M178 78 V84 H172" fill="none" stroke="#f8fafc" strokeWidth="2" />
            <circle cx="120" cy="60" r="10" fill="none" stroke="#38bdf8" strokeWidth="2" />
          </g>
        );
      case 'inbetween':
      case 'frame-shift':
      case 'frame-onion-custom':
      case 'loop-seam-helper':
        return (
          <g>
            <circle cx="72" cy="60" r="20" fill="none" stroke="#22d3ee" strokeWidth="2.5" opacity="0.6" />
            <circle cx="120" cy="60" r="20" fill="rgba(248,250,252,0.14)" stroke="#f8fafc" strokeWidth="3" />
            <circle cx="168" cy="60" r="20" fill="none" stroke="#f472b6" strokeWidth="2.5" opacity="0.6" />
            {id === 'loop-seam-helper' && (
              <path d="M168 32 C145 10, 95 10, 72 32" fill="none" stroke="#34d399" strokeWidth="2" strokeDasharray="4 3" />
            )}
          </g>
        );
      case 'dope-sheet':
      case 'batch-frame-edit':
        return (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={32 + i * 36}
                y="34"
                width="30"
                height="52"
                rx="5"
                fill={i === 1 || i === 2 || i === 3 ? 'rgba(59,130,246,0.28)' : '#1e293b'}
                stroke={i === 1 || i === 2 || i === 3 ? '#60a5fa' : '#475569'}
                strokeWidth="1.8"
              />
            ))}
          </g>
        );
      case 'keyframe-easing':
        return (
          <g>
            <line x1="44" y1="92" x2="196" y2="92" stroke="#334155" strokeWidth="1.5" />
            <line x1="44" y1="24" x2="44" y2="92" stroke="#334155" strokeWidth="1.5" />
            <path d="M44 92 C108 92, 132 26, 196 26" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
            <circle cx="44" cy="92" r="4.5" fill="#fbbf24" />
            <circle cx="196" cy="26" r="4.5" fill="#fbbf24" />
          </g>
        );
      case 'frame-pace-timer':
        return (
          <g>
            {[46, 82, 118, 154, 190].map((x, i) => (
              <rect
                key={x}
                x={x - 6}
                y={i % 2 === 0 ? 28 : 46}
                width="12"
                height={i % 2 === 0 ? 64 : 46}
                rx="4"
                fill={i % 2 === 0 ? '#38bdf8' : '#334155'}
              />
            ))}
          </g>
        );
      case 'split-wipe-compare':
        return (
          <g>
            <rect x="44" y="24" width="76" height="72" fill="#1e293b" />
            <rect x="120" y="24" width="76" height="72" fill="#1d4ed8" opacity="0.45" />
            <circle cx="120" cy="60" r="22" fill="#94a3b8" opacity="0.35" />
            <line x1="120" y1="16" x2="120" y2="104" stroke="#f8fafc" strokeWidth="2.5" />
            <circle cx="120" cy="60" r="7" fill="#38bdf8" stroke="#f8fafc" strokeWidth="2" />
          </g>
        );

      // ================== SELECCIÓN, LIENZO Y CAPAS ==================
      case 'hand':
        return (
          <g>
            <rect x="52" y="26" width="136" height="68" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <path d="M120 38 V82 M98 60 H142" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="120,32 115,40 125,40" fill="#38bdf8" />
            <polygon points="120,88 115,80 125,80" fill="#38bdf8" />
            <polygon points="92,60 100,55 100,65" fill="#38bdf8" />
            <polygon points="148,60 140,55 140,65" fill="#38bdf8" />
          </g>
        );
      case 'lasso':
      case 'marquee':
      case 'wand':
      case 'smart-cutout-rect':
      case 'crop':
        return (
          <g>
            <rect x="64" y="28" width="112" height="64" rx={id === 'lasso' ? 24 : 4} fill="rgba(56,189,248,0.14)" stroke="#f8fafc" strokeWidth="2.2" strokeDasharray="6 4" />
            {id === 'wand' && (
              <path d="M150 42 L154 50 L162 54 L154 58 L150 66 L146 58 L138 54 L146 50 Z" fill="#fbbf24" />
            )}
          </g>
        );
      case 'clone':
      case 'layer-merge-flatten':
        return (
          <g>
            <polygon points="120,22 184,42 120,62 56,42" fill="#38bdf8" opacity="0.85" />
            <polygon points="120,44 184,64 120,84 56,64" fill="#6366f1" opacity="0.65" />
            <polygon points="120,66 184,86 120,106 56,86" fill="#334155" opacity="0.8" />
          </g>
        );

      // ================== COLOR Y ACABADOS ==================
      case 'eyedropper':
      case 'color-adjust':
      case 'color-harmony-wheel':
      case 'palette-recolor':
        return (
          <g>
            <circle cx="76" cy="60" r="18" fill="#38bdf8" />
            <circle cx="120" cy="60" r="18" fill="#f472b6" />
            <circle cx="164" cy="60" r="18" fill="#fbbf24" />
          </g>
        );
      case 'gradient':
      case 'background-sky-gen':
        return (
          <g>
            <defs>
              <linearGradient id="skyGuideGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="55%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            <rect x="40" y="22" width="160" height="76" rx="8" fill="url(#skyGuideGrad)" />
            <circle cx="152" cy="48" r="12" fill="#fef08a" opacity="0.9" />
          </g>
        );
      case 'smart-light':
        return (
          <g>
            <defs>
              <radialGradient id="bulbGrad" cx="50%" cy="40%" r="55%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="120" cy="54" r="46" fill="url(#bulbGrad)" />
            <circle cx="120" cy="48" r="12" fill="#fef9c3" />
          </g>
        );
      case 'effects':
        return (
          <g>
            <circle cx="120" cy="60" r="30" fill="none" stroke="#38bdf8" strokeWidth="3" />
            <circle cx="120" cy="60" r="42" fill="none" stroke="#818cf8" strokeWidth="1.8" strokeDasharray="5 4" />
            <path d="M120 20 L124 30 L134 34 L124 38 L120 48 L116 38 L106 34 L116 30 Z" fill="#fbbf24" />
          </g>
        );
      case 'chroma-key':
      case 'pixel-clean-defringe':
        return (
          <g>
            <rect x="44" y="26" width="76" height="68" rx="4" fill="#22c55e" opacity="0.7" />
            <rect x="120" y="26" width="76" height="68" rx="4" fill="#1e293b" />
            <circle cx="120" cy="60" r="22" fill="#f8fafc" />
          </g>
        );
      case 'auto-rim-outline':
        return (
          <g>
            <circle cx="120" cy="60" r="28" fill="#1e293b" stroke="#38bdf8" strokeWidth="7" />
            <circle cx="120" cy="60" r="24" fill="#475569" />
          </g>
        );
      case 'auto-shadow-drop':
        return (
          <g>
            <ellipse cx="120" cy="86" rx="46" ry="12" fill="#020617" stroke="#334155" strokeWidth="1" />
            <circle cx="120" cy="52" r="24" fill="#60a5fa" />
          </g>
        );
      case 'halftone-shader':
      case 'halftone':
        return (
          <g fill="#38bdf8">
            {[0, 1, 2, 3, 4, 5].map((col) =>
              [0, 1, 2].map((row) => (
                <circle
                  key={`${col}-${row}`}
                  cx={58 + col * 24}
                  cy={32 + row * 28}
                  r={Math.max(2, 9 - col * 1.1)}
                  opacity={0.9 - col * 0.1}
                />
              ))
            )}
          </g>
        );

      // ================== EFECTOS: AURAS Y LUCES ==================
      case 'electricAura':
        return (
          <g>
            <circle cx="120" cy="60" r="22" fill="#0ea5e9" opacity="0.25" />
            <polyline points="68,88 86,58 74,48 98,24" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinejoin="round" />
            <polyline points="172,88 152,60 166,46 142,22" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="120" cy="60" r="14" fill="#f8fafc" />
          </g>
        );
      case 'fireAura':
      case 'kaiokenAura':
      case 'roseFlameAura':
      case 'ultraInstinctAura': {
        const outer =
          id === 'kaiokenAura'
            ? '#ef4444'
            : id === 'roseFlameAura'
            ? '#e879f9'
            : id === 'ultraInstinctAura'
            ? '#93c5fd'
            : '#f97316';
        const inner =
          id === 'kaiokenAura'
            ? '#a855f7'
            : id === 'roseFlameAura'
            ? '#f5d0fe'
            : id === 'ultraInstinctAura'
            ? '#f8fafc'
            : '#fde047';
        return (
          <g>
            <path
              d="M120 14 C144 36, 166 56, 152 86 C142 102, 98 102, 88 86 C74 56, 96 36, 120 14 Z"
              fill={outer}
              opacity="0.82"
            />
            <path
              d="M120 34 C134 50, 144 64, 136 84 C130 92, 110 92, 104 84 C96 64, 106 50, 120 34 Z"
              fill={inner}
              opacity="0.92"
            />
          </g>
        );
      }
      case 'outerGlow':
      case 'bloom':
      case 'neonEdgeTrace':
        return (
          <g>
            <circle cx="120" cy="60" r="38" fill="#38bdf8" opacity="0.22" />
            <circle cx="120" cy="60" r="26" fill="#38bdf8" opacity="0.4" />
            <circle cx="120" cy="60" r="18" fill="none" stroke="#e0f2fe" strokeWidth="3.5" />
          </g>
        );
      case 'innerGlow':
        return (
          <g>
            <circle cx="120" cy="60" r="32" fill="#1e293b" stroke="#38bdf8" strokeWidth="8" strokeOpacity="0.65" />
            <circle cx="120" cy="60" r="18" fill="#0f172a" />
          </g>
        );
      case 'dropShadow':
        return (
          <g>
            <rect x="86" y="38" width="76" height="52" rx="10" fill="#020617" opacity="0.85" />
            <rect x="74" y="28" width="76" height="52" rx="10" fill="#38bdf8" />
          </g>
        );
      case 'perspectiveShadow':
        return (
          <g>
            <polygon points="88,88 136,88 168,36 108,36" fill="#020617" opacity="0.65" />
            <rect x="86" y="30" width="52" height="58" rx="10" fill="#38bdf8" />
          </g>
        );
      case 'outline':
        return (
          <g>
            <circle cx="120" cy="60" r="30" fill="#f8fafc" />
            <circle cx="120" cy="60" r="22" fill="#3b82f6" />
          </g>
        );
      case 'bevelEmboss':
        return (
          <g>
            <rect x="70" y="28" width="100" height="64" rx="12" fill="#334155" stroke="#cbd5e1" strokeWidth="3" />
            <rect x="74" y="32" width="92" height="56" rx="9" fill="none" stroke="#0f172a" strokeWidth="3" />
          </g>
        );
      case 'starSparkle':
        return (
          <g fill="#fef08a">
            <path d="M84 32 L88 44 L100 48 L88 52 L84 64 L80 52 L68 48 L80 44 Z" />
            <path d="M148 42 L154 58 L170 64 L154 70 L148 86 L142 70 L126 64 L142 58 Z" fill="#38bdf8" />
          </g>
        );
      case 'godRays':
        return (
          <g opacity="0.75">
            <polygon points="120,10 62,108 92,108" fill="#fde047" opacity="0.45" />
            <polygon points="120,10 108,108 138,108" fill="#fef08a" opacity="0.65" />
            <polygon points="120,10 152,108 184,108" fill="#fde047" opacity="0.4" />
          </g>
        );

      // ================== EFECTOS: DISTORSIÓN, GLITCH Y CINE ==================
      case 'motionBlur':
        return (
          <g>
            <circle cx="88" cy="60" r="20" fill="#38bdf8" opacity="0.22" />
            <circle cx="110" cy="60" r="20" fill="#38bdf8" opacity="0.45" />
            <circle cx="136" cy="60" r="20" fill="#38bdf8" opacity="0.85" />
          </g>
        );
      case 'radialSpeed':
        return (
          <g stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round">
            <line x1="120" y1="60" x2="46" y2="26" />
            <line x1="120" y1="60" x2="194" y2="26" />
            <line x1="120" y1="60" x2="46" y2="94" />
            <line x1="120" y1="60" x2="194" y2="94" />
            <circle cx="120" cy="60" r="14" fill="#f8fafc" stroke="none" />
          </g>
        );
      case 'glitchScan':
      case 'glitchRgbBlocks':
        return (
          <g>
            <rect x="64" y="28" width="94" height="16" fill="#22d3ee" opacity="0.85" />
            <rect x="82" y="48" width="96" height="16" fill="#f43f5e" opacity="0.85" />
            <rect x="58" y="68" width="104" height="16" fill="#a855f7" opacity="0.85" />
          </g>
        );
      case 'crtRetro':
        return (
          <g>
            <rect x="52" y="24" width="136" height="72" rx="10" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
            {[36, 46, 56, 66, 76, 86].map((y) => (
              <line key={y} x1="60" y1={y} x2="180" y2={y} stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />
            ))}
          </g>
        );
      case 'chromatic':
      case 'prismRefraction':
        return (
          <g style={{ mixBlendMode: 'screen' }}>
            <circle cx="106" cy="60" r="24" fill="#ef4444" opacity="0.7" />
            <circle cx="120" cy="54" r="24" fill="#22c55e" opacity="0.7" />
            <circle cx="134" cy="60" r="24" fill="#3b82f6" opacity="0.7" />
          </g>
        );
      case 'mirrorEcho':
        return (
          <g>
            <circle cx="78" cy="60" r="20" fill="#6366f1" opacity="0.3" />
            <circle cx="106" cy="60" r="20" fill="#6366f1" opacity="0.55" />
            <circle cx="136" cy="60" r="20" fill="#38bdf8" opacity="0.95" />
          </g>
        );
      case 'vortexSwirl':
      case 'kaleidoMirror':
        return (
          <g fill="none" stroke="#a78bfa" strokeWidth="2.5">
            <circle cx="120" cy="60" r="36" strokeDasharray="16 8" />
            <circle cx="120" cy="60" r="24" stroke="#38bdf8" strokeDasharray="12 6" />
            <circle cx="120" cy="60" r="10" stroke="#fbbf24" />
          </g>
        );
      case 'waveDistort':
      case 'heatWave': {
        const strokeColor = id === 'heatWave' ? '#fb923c' : '#38bdf8';
        return (
          <g fill="none" stroke={strokeColor} strokeWidth="3" strokeLinecap="round">
            <path d="M38 42 Q64 26 90 42 T142 42 T194 42" />
            <path d="M38 62 Q64 46 90 62 T142 62 T194 62" opacity="0.8" />
            <path d="M38 82 Q64 66 90 82 T142 82 T194 82" opacity="0.55" />
          </g>
        );
      }
      case 'gradientOverlay':
      case 'duotone':
        return (
          <g>
            <defs>
              <linearGradient id={`duo-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={id === 'duotone' ? '#312e81' : '#38bdf8'} />
                <stop offset="100%" stopColor={id === 'duotone' ? '#f43f5e' : '#a855f7'} />
              </linearGradient>
            </defs>
            <rect x="48" y="24" width="144" height="72" rx="10" fill={`url(#duo-${id})`} />
          </g>
        );
      case 'posterize':
      case 'watercolorEdge':
        return (
          <g>
            <rect x="48" y="26" width="48" height="68" fill="#1e3a8a" />
            <rect x="96" y="26" width="48" height="68" fill="#2563eb" />
            <rect x="144" y="26" width="48" height="68" fill="#93c5fd" />
          </g>
        );
      case 'sketchContour':
        return (
          <g fill="none" stroke="#e2e8f0" strokeWidth="2.2">
            <circle cx="120" cy="60" r="28" strokeDasharray="8 3" />
            <circle cx="122" cy="59" r="27" stroke="#64748b" strokeWidth="1.2" />
          </g>
        );
      case 'frostedGlass':
      case 'blur':
        return (
          <g>
            <circle cx="120" cy="60" r="32" fill="#bae6fd" opacity="0.22" />
            <circle cx="120" cy="60" r="20" fill="#bae6fd" opacity="0.32" />
            <rect x="70" y="24" width="100" height="72" rx="10" fill="rgba(255,255,255,0.06)" stroke="#94a3b8" strokeOpacity="0.4" />
          </g>
        );
      case 'pixelate':
        return (
          <g>
            {[0, 1, 2, 3].map((c) =>
              [0, 1, 2].map((r) => (
                <rect
                  key={`${c}-${r}`}
                  x={72 + c * 24}
                  y={26 + r * 22}
                  width="22"
                  height="20"
                  fill={(c + r) % 2 === 0 ? '#38bdf8' : '#1d4ed8'}
                  opacity="0.85"
                />
              ))
            )}
          </g>
        );
      case 'vignetteDramatic':
      case 'filmGrainCinema':
      case 'sepiaVintage':
        return (
          <g>
            <rect
              x="44"
              y="22"
              width="152"
              height="76"
              rx="8"
              fill={id === 'sepiaVintage' ? '#78350f' : '#1e293b'}
              stroke="#020617"
              strokeWidth="12"
            />
            <circle cx="120" cy="60" r="18" fill={id === 'sepiaVintage' ? '#fde68a' : '#94a3b8'} opacity="0.55" />
          </g>
        );
      case 'thermalVision':
        return (
          <g>
            <defs>
              <linearGradient id="thermGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="50%" stopColor="#db2777" />
                <stop offset="100%" stopColor="#facc15" />
              </linearGradient>
            </defs>
            <circle cx="120" cy="60" r="34" fill="url(#thermGrad)" />
          </g>
        );
      case 'negativeInvert':
        return (
          <g>
            <rect x="52" y="24" width="68" height="72" fill="#f8fafc" />
            <rect x="120" y="24" width="68" height="72" fill="#020617" />
            <circle cx="120" cy="60" r="20" fill="#22d3ee" />
          </g>
        );
      case 'rainStreaks':
        return (
          <g stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round">
            <line x1="68" y1="22" x2="50" y2="56" />
            <line x1="108" y1="26" x2="90" y2="62" />
            <line x1="146" y1="18" x2="124" y2="64" />
            <line x1="182" y1="30" x2="162" y2="70" />
            <line x1="88" y1="64" x2="72" y2="96" />
            <line x1="158" y1="66" x2="140" y2="100" />
          </g>
        );
      case 'snowfallSoft':
        return (
          <g fill="#f8fafc">
            <circle cx="62" cy="36" r="4" opacity="0.85" />
            <circle cx="96" cy="70" r="6" opacity="0.65" />
            <circle cx="128" cy="30" r="5" opacity="0.9" />
            <circle cx="158" cy="80" r="4.5" opacity="0.8" />
            <circle cx="186" cy="46" r="5.5" opacity="0.7" />
            <circle cx="120" cy="58" r="3" opacity="0.95" />
          </g>
        );
      case 'goldFoil':
        return (
          <g>
            <defs>
              <linearGradient id="goldGuide" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#92400e" />
                <stop offset="45%" stopColor="#fef08a" />
                <stop offset="70%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#fef9c3" />
              </linearGradient>
            </defs>
            <polygon points="120,20 158,60 120,100 82,60" fill="url(#goldGuide)" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="120" cy="60" r="24" fill={kind === 'effect' ? '#6366f1' : '#38bdf8'} opacity="0.55" />
            <circle cx="120" cy="60" r="10" fill="#f8fafc" />
          </g>
        );
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-neutral-950 border border-neutral-800/90 flex items-center justify-center ${
        large ? 'h-48' : 'h-28'
      }`}
    >
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(163, 163, 163, 0.35) 1px, transparent 0)',
          backgroundSize: '14px 14px',
        }}
      />
      <svg
        viewBox="0 0 240 120"
        className="relative z-10 w-full h-full"
        role="img"
        aria-label={`Diagrama visual de ${name}`}
      >
        {renderDiagram()}
      </svg>
    </div>
  );
};
