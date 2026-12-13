import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles, Users } from 'lucide-react';
import {
  CommunityInviteDraft,
  getButtonBlueStyle,
  sanitizeHttpUrl,
  sanitizeIconSrc,
} from '../utils/communityInvites';

interface CommunityInviteCardProps {
  invite: CommunityInviteDraft;
  previewInteractive?: boolean;
  onPointerDownCard?: (e: React.PointerEvent<HTMLDivElement>) => void;
  className?: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const CommunityInviteCard: React.FC<CommunityInviteCardProps> = ({
  invite,
  previewInteractive = false,
  onPointerDownCard,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const safeLink = sanitizeHttpUrl(invite.linkUrl);
  const safeIcon = sanitizeIconSrc(invite.iconUrl);
  const blueBtn = getButtonBlueStyle(invite.buttonBlueTone);
  const intensity = Math.max(0, Math.min(1, invite.effectIntensity));
  const glowStrength = Math.max(0, Math.min(1, invite.shadowGlow));

  const iconFrameClass =
    invite.iconShape === 'circle'
      ? 'rounded-full'
      : invite.iconShape === 'square'
        ? 'rounded-lg'
        : 'rounded-2xl';

  const borderCss =
    invite.borderStyle === 'double'
      ? `3px double ${hexToRgba(invite.accentColor, 0.85)}`
      : invite.borderStyle === 'neon'
        ? `1.5px solid ${hexToRgba(invite.accentColor, 0.9)}`
        : invite.borderStyle === 'glass'
          ? `1px solid rgba(255, 255, 255, 0.32)`
          : `1.5px solid ${hexToRgba(invite.accentColor, 0.55)}`;

  const outerShadow =
    invite.borderStyle === 'neon'
      ? `0 0 ${Math.round(16 + glowStrength * 28)}px ${hexToRgba(invite.accentColor, 0.25 + glowStrength * 0.42)}, 0 18px 40px -14px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,255,255,0.22)`
      : `0 ${Math.round(12 + glowStrength * 14)}px ${Math.round(28 + glowStrength * 24)}px -12px ${hexToRgba(invite.accentColor, glowStrength * 0.45)}, 0 16px 36px -14px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255,255,255,0.16)`;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!safeLink) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(safeLink);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      onPointerDown={onPointerDownCard}
      data-testid={previewInteractive ? 'invite-preview-card' : 'community-invite-card'}
      className={`relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between gap-4 select-none transition-shadow ${className}`}
      style={{
        backgroundImage: `linear-gradient(${invite.gradientAngle}deg, ${invite.bgColor1} 0%, ${invite.bgColor2} 100%)`,
        border: borderCss,
        borderRadius: `${invite.borderRadius}px`,
        backdropFilter: invite.glassBlur > 0 ? `blur(${invite.glassBlur}px)` : undefined,
        WebkitBackdropFilter: invite.glassBlur > 0 ? `blur(${invite.glassBlur}px)` : undefined,
        boxShadow: outerShadow,
      }}
    >
      {/* Visual Effects Overlay Layer */}
      {invite.visualEffect === 'aurora' && (
        <div
          aria-hidden="true"
          className="absolute -inset-6 pointer-events-none invite-fx-aurora"
          style={{
            opacity: 0.28 + intensity * 0.52,
            background: `radial-gradient(circle at 22% 24%, ${hexToRgba(invite.accentColor, 0.55)} 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(59, 130, 246, 0.48) 0%, transparent 52%)`,
          }}
        />
      )}

      {invite.visualEffect === 'neon-pulse' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none invite-fx-neon"
          style={{
            borderRadius: `${invite.borderRadius}px`,
            opacity: 0.25 + intensity * 0.65,
            boxShadow: `inset 0 0 ${Math.round(18 + intensity * 24)}px ${hexToRgba(invite.accentColor, 0.62)}`,
          }}
        />
      )}

      {invite.visualEffect === 'holo-foil' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ borderRadius: `${invite.borderRadius}px` }}
        >
          <div
            className="absolute inset-y-0 w-1/2 invite-fx-holo"
            style={{
              opacity: 0.16 + intensity * 0.38,
              background: `linear-gradient(90deg, transparent 0%, ${hexToRgba(invite.accentColor, 0.55)} 35%, rgba(255,255,255,0.65) 50%, rgba(56,189,248,0.5) 65%, transparent 100%)`,
            }}
          />
        </div>
      )}

      {invite.visualEffect === 'cyber-grid' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none invite-fx-grid"
          style={{
            opacity: 0.14 + intensity * 0.36,
            backgroundImage: `linear-gradient(${hexToRgba(invite.accentColor, 0.45)} 1px, transparent 1px), linear-gradient(90deg, ${hexToRgba(invite.accentColor, 0.45)} 1px, transparent 1px)`,
            backgroundSize: '28px 28px',
          }}
        />
      )}

      {(invite.visualEffect === 'sparkles' || invite.visualEffect === 'confetti-stars') && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ opacity: 0.32 + intensity * 0.68 }}
        >
          {[
            { top: '14%', left: '16%', size: 12, delay: '0s', color: invite.accentColor },
            { top: '20%', left: '84%', size: 14, delay: '0.6s', color: '#fde047' },
            { top: '54%', left: '90%', size: 10, delay: '1.1s', color: '#ffffff' },
            { top: '68%', left: '12%', size: 11, delay: '0.4s', color: '#60a5fa' },
            { top: '34%', left: '66%', size: 9, delay: '1.5s', color: invite.accentColor },
          ].map((star, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className="absolute invite-fx-spark"
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
              }}
            >
              <path
                d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6Z"
                fill={invite.visualEffect === 'confetti-stars' ? star.color : '#ffffff'}
              />
            </svg>
          ))}
        </div>
      )}

      {invite.visualEffect === 'fire-embers' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ opacity: 0.32 + intensity * 0.68 }}
        >
          {[
            { bottom: '12%', left: '14%', size: 7, delay: '0s' },
            { bottom: '18%', left: '38%', size: 5, delay: '0.7s' },
            { bottom: '10%', left: '64%', size: 8, delay: '1.3s' },
            { bottom: '16%', left: '84%', size: 6, delay: '0.35s' },
            { bottom: '22%', left: '50%', size: 6, delay: '1.9s' },
          ].map((ember, idx) => (
            <span
              key={idx}
              className="absolute rounded-full invite-fx-ember"
              style={{
                bottom: ember.bottom,
                left: ember.left,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                animationDelay: ember.delay,
                backgroundColor: idx % 2 === 0 ? invite.accentColor : '#fbbf24',
                boxShadow: `0 0 10px ${invite.accentColor}`,
              }}
            />
          ))}
        </div>
      )}

      {/* Card Header: Icon Image + Badge + Community Name */}
      <div className="relative z-10 flex items-start gap-3.5">
        <div
          className={`w-14 h-14 sm:w-16 sm:h-16 shrink-0 overflow-hidden flex items-center justify-center ${iconFrameClass}`}
          style={{
            backgroundColor: hexToRgba(invite.accentColor, 0.16),
            border: `2px solid ${hexToRgba(invite.accentColor, 0.72)}`,
            boxShadow: `0 6px 18px -6px ${hexToRgba(invite.accentColor, 0.55)}`,
          }}
        >
          {safeIcon ? (
            <img
              src={safeIcon}
              alt={invite.communityName || 'Icono de comunidad'}
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <Users
              className="w-7 h-7"
              style={{ color: invite.accentColor }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          {invite.badgeText.trim() && (
            <div
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border"
              style={{
                color: invite.accentColor,
                backgroundColor: hexToRgba(invite.accentColor, 0.14),
                borderColor: hexToRgba(invite.accentColor, 0.36),
              }}
            >
              <Sparkles className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{invite.badgeText}</span>
            </div>
          )}

          <h3
            className="text-base sm:text-lg font-extrabold leading-snug break-words"
            style={{ color: invite.titleColor }}
          >
            {invite.communityName.trim() || 'Nombre de la comunidad'}
          </h3>
        </div>
      </div>

      {/* Card Description */}
      <p
        className="relative z-10 text-xs sm:text-sm leading-relaxed break-words"
        style={{ color: invite.textColor }}
      >
        {invite.description.trim() || 'Agrega una descripción para invitar a todos los usuarios del servidor.'}
      </p>

      {/* Bottom Action Row: Mandatory Blue "Abrir" Button */}
      <div
        className="relative z-10 flex items-center gap-2 pt-1"
        onPointerDown={(e) => {
          if (previewInteractive) {
            e.stopPropagation();
          }
        }}
      >
        {safeLink ? (
          <a
            href={safeLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-transform hover:brightness-110 active:scale-[0.99] studio-sheen-btn"
            style={{
              backgroundImage: blueBtn.gradient,
              boxShadow: blueBtn.shadow,
              border: '1px solid rgba(147, 197, 253, 0.45)',
            }}
          >
            <span>Abrir</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-white/80 text-sm font-bold flex items-center justify-center gap-2 opacity-65 cursor-not-allowed"
            style={{
              backgroundImage: blueBtn.gradient,
              border: '1px solid rgba(147, 197, 253, 0.35)',
            }}
            title="Agrega un enlace https:// válido para habilitar el botón Abrir"
          >
            <span>Abrir</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </button>
        )}

        {safeLink && (
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-3 py-2.5 rounded-xl bg-black/35 hover:bg-black/55 border border-white/15 text-white/90 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0"
            title="Copiar enlace de la comunidad"
            aria-label="Copiar enlace de la comunidad"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};
