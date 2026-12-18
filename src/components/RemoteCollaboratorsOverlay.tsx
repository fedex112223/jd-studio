import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RemotePeerState } from '../utils/vaultCollabApi';
import { CreatorAvatar } from './CreatorAvatar';

interface RemoteCollaboratorsOverlayProps {
  peers: RemotePeerState[];
  currentFrameIndex: number;
  showFrameHint?: boolean;
  onSelectPeer?: (peer: RemotePeerState) => void;
}

const MAX_VISIBLE_DEFAULT = 3;

export const RemoteCollaboratorsOverlay: React.FC<RemoteCollaboratorsOverlayProps> = ({
  peers,
  currentFrameIndex,
  showFrameHint = false,
  onSelectPeer,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!peers || peers.length === 0) return null;

  const hasOverflow = peers.length > MAX_VISIBLE_DEFAULT;
  const visiblePeers = expanded || !hasOverflow ? peers : peers.slice(0, MAX_VISIBLE_DEFAULT);
  const hiddenCount = peers.length - visiblePeers.length;

  return (
    <div
      className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-[30] pointer-events-none tiktok-feed-surface !bg-transparent flex flex-col items-end gap-2"
      aria-label="Usuarios conectados al proyecto remoto"
    >
      <div className="flex flex-wrap justify-end items-start gap-2.5 max-w-[260px] sm:max-w-[340px]">
        {visiblePeers.map((peer) => {
          const onOtherFrame = showFrameHint && peer.frameIndex !== currentFrameIndex;
          const titleLabel = peer.username
            ? `${peer.displayName} (@${peer.username})${onOtherFrame ? ` — ir al fotograma ${peer.frameIndex + 1}` : ''}`
            : `${peer.displayName}${onOtherFrame ? ` — ir al fotograma ${peer.frameIndex + 1}` : ''}`;

          return (
            <button
              key={peer.sessionId}
              type="button"
              onClick={() => onSelectPeer?.(peer)}
              onPointerDown={(e) => e.stopPropagation()}
              title={titleLabel}
              className="group pointer-events-auto flex flex-col items-center gap-1 focus:outline-none cursor-pointer"
            >
              {/* Framed square tile holding circular profile photo + green online dot */}
              <div
                className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-2xl bg-[#101015]/92 backdrop-blur-md border shadow-[0_8px_24px_rgba(0,0,0,0.52)] flex items-center justify-center transition-all duration-150 ${
                  peer.isDrawing
                    ? 'border-[#f0489e]/85 ring-2 ring-[#93c5fd]/45 scale-[1.03]'
                    : 'border-white/18 group-hover:border-[#93c5fd]/70'
                }`}
              >
                <div className="relative">
                  <CreatorAvatar
                    name={peer.displayName}
                    photo={peer.avatarUrl}
                    sizeClass="w-11 h-11 sm:w-12 sm:h-12"
                    textClass="text-sm"
                    ringClass={peer.isDrawing ? 'border-2 border-[#93c5fd]' : 'border border-white/25'}
                  />
                  <span
                    aria-label="Conectado"
                    className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-[#101015]"
                  />
                </div>
              </div>

              {/* User name centered directly below the box */}
              <span className="max-w-[76px] sm:max-w-[84px] text-[11px] font-semibold tiktok-keep-white truncate leading-tight text-center [text-shadow:0_1px_4px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,0.95)]">
                {peer.displayName}
              </span>

              {peer.isDrawing ? (
                <span className="text-[10px] font-medium jd-keep-sky leading-none [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                  Dibujando...
                </span>
              ) : onOtherFrame ? (
                <span className="text-[10px] font-medium tiktok-keep-muted leading-none [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                  F{peer.frameIndex + 1}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {hasOverflow && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto h-7 px-2.5 rounded-xl bg-[#101015]/90 hover:bg-[#1a1a22] border border-white/15 hover:border-[#93c5fd]/60 tiktok-keep-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-md transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 jd-keep-sky" />
              <span>Ocultar</span>
            </>
          ) : (
            <>
              <span>+{hiddenCount} más</span>
              <ChevronDown className="w-3.5 h-3.5 jd-keep-sky" />
            </>
          )}
        </button>
      )}
    </div>
  );
};

interface RemoteCollaboratorCursorsProps {
  peers: RemotePeerState[];
  currentFrameIndex: number;
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  flipX: boolean;
  rotation: number;
}

export const RemoteCollaboratorCursors: React.FC<RemoteCollaboratorCursorsProps> = ({
  peers,
  currentFrameIndex,
  canvasWidth,
  canvasHeight,
  zoom,
  flipX,
  rotation,
}) => {
  if (!peers || peers.length === 0 || canvasWidth <= 0 || canvasHeight <= 0) return null;

  const activeCursors = peers.filter(
    (p) =>
      p.isDrawing &&
      p.liveStroke &&
      p.liveStroke.frameIndex === currentFrameIndex &&
      p.liveStroke.cursor !== null
  );
  if (activeCursors.length === 0) return null;

  const invScale = Math.max(0.25, Math.min(2.5, 1 / Math.max(0.2, zoom)));
  const counterTransform = `scaleX(${flipX ? -1 : 1}) rotate(${-rotation}deg) scale(${invScale})`;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible z-[15] tiktok-feed-surface !bg-transparent">
      {activeCursors.map((peer) => {
        const cursor = peer.liveStroke!.cursor!;
        const leftPct = (cursor.x / canvasWidth) * 100;
        const topPct = (cursor.y / canvasHeight) * 100;
        return (
          <div
            key={peer.sessionId}
            className="absolute"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: `translate(-50%, -50%) ${counterTransform}`,
              transformOrigin: 'center center',
            }}
          >
            <div className="relative flex items-center">
              <span
                className="w-3 h-3 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.85)] shrink-0"
                style={{ backgroundColor: peer.accentColor }}
              />
              <span
                className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#101015]/92 border text-[10px] font-semibold tiktok-keep-white whitespace-nowrap shadow-md leading-none"
                style={{ borderColor: peer.accentColor }}
              >
                {peer.displayName}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
