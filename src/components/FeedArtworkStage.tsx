import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film, Heart, Palette, Pause, Play, RefreshCw } from 'lucide-react';
import { Project } from '../types/animation';
import {
  CommunityPost,
  collectProjectBitmapUrls,
  getCachedCommunityProject,
  loadCommunityPostProject,
} from '../utils/communityFeedApi';
import { hydrateBitmaps, renderCompositeCanvas } from '../utils/canvasRenderer';
import { evaluateCameraAtFrame } from '../utils/audioSync';
import { computeTimelineTiming, findFrameIndexAtTime } from '../utils/speedTiming';
import { preloadCustomDynamicBgImage } from '../utils/dynamicBackgrounds';

interface HeartBurst {
  id: number;
  x: number;
  y: number;
  rotation: number;
}

interface FeedArtworkStageProps {
  post: CommunityPost;
  isActive: boolean;
  shouldPreload: boolean;
  isPaused: boolean;
  isMuted: boolean;
  onTogglePause: () => void;
  onDoubleTapLike: () => void;
  onHasAudioChange?: (postId: string, hasAudio: boolean) => void;
}

export const FeedArtworkStage: React.FC<FeedArtworkStageProps> = ({
  post,
  isActive,
  shouldPreload,
  isPaused,
  isMuted,
  onTogglePause,
  onDoubleTapLike,
  onHasAudioChange,
}) => {
  const [project, setProject] = useState<Project | null>(() => getCachedCommunityProject(post.id));
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);
  const [thumbFailed, setThumbFailed] = useState<boolean>(false);
  const [bitmapTick, setBitmapTick] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [bursts, setBursts] = useState<HeartBurst[]>([]);
  const [retryToken, setRetryToken] = useState<number>(0);
  const [playPulse, setPlayPulse] = useState<'play' | 'pause' | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const elapsedSecRef = useRef<number>(0);
  const lastRafTsRef = useRef<number>(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const singleTapTimerRef = useRef<number | null>(null);
  const playPulseTimerRef = useRef<number | null>(null);
  const burstIdRef = useRef<number>(0);
  const lastProgressUpdateRef = useRef<number>(0);

  // Sync cached project when post changes
  useEffect(() => {
    const cached = getCachedCommunityProject(post.id);
    setProject(cached);
    setCanvasReady(false);
    setLoadError(null);
    setThumbFailed(false);
    elapsedSecRef.current = 0;
    setProgress(0);
  }, [post.id]);

  // Load chunked project on demand when active or adjacent
  useEffect(() => {
    if (!isActive && !shouldPreload) return;
    if (project && project.id === post.id) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    loadCommunityPostProject(post)
      .then((loaded) => {
        if (cancelled) return;
        setProject(loaded);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setLoadError('No se pudo cargar la obra completa.');
      });
    return () => {
      cancelled = true;
    };
  }, [isActive, shouldPreload, post, project, retryToken]);

  // Hydrate embedded bitmaps & custom dynamic background images
  useEffect(() => {
    if (!project) return;
    let alive = true;
    const urls = collectProjectBitmapUrls(project);
    if (urls.length > 0) {
      hydrateBitmaps(urls, () => {
        if (alive) setBitmapTick((t) => t + 1);
      });
    }
    const bgUrl = project.dynamicBackground?.customMeta?.imageDataUrl;
    if (bgUrl) {
      void preloadCustomDynamicBgImage(bgUrl, () => {
        if (alive) setBitmapTick((t) => t + 1);
      });
    }
    return () => {
      alive = false;
    };
  }, [project]);

  const audioDataUrl = project?.audio?.dataUrl || '';
  const hasAudio = Boolean(audioDataUrl);

  useEffect(() => {
    onHasAudioChange?.(post.id, hasAudio);
  }, [post.id, hasAudio, onHasAudioChange]);

  const isAnimated = useMemo(() => {
    if (project) {
      return (project.frames?.length || 0) > 1 || Boolean(project.dynamicBackground?.enabled);
    }
    return post.type === 'animation' && post.frameCount > 1;
  }, [project, post.type, post.frameCount]);

  const timing = useMemo(() => {
    if (!project || !project.frames?.length) return null;
    return computeTimelineTiming(
      project.frames,
      project.fps || post.fps || 12,
      project.playbackSpeedMultiplier ?? 1
    );
  }, [project, post.fps]);

  const drawAtTime = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !project || !project.frames?.length) return;
      const w = Math.max(64, Math.round(project.width || post.width || 800));
      const h = Math.max(64, Math.round(project.height || post.height || 600));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const total = timing?.totalDurationSec || 1;
      const wrapped = total > 0 ? ((timeSec % total) + total) % total : 0;
      const frameIndex =
        timing && project.frames.length > 1
          ? Math.max(0, Math.min(project.frames.length - 1, findFrameIndexAtTime(timing, wrapped)))
          : 0;
      const cameraTransform = project.cameraEnabled
        ? evaluateCameraAtFrame(project, frameIndex)
        : undefined;

      try {
        ctx.clearRect(0, 0, w, h);
        renderCompositeCanvas(ctx, w, h, {
          paperColor: project.paperColor,
          paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
          layers: project.layers || [],
          frames: project.frames,
          currentFrameIndex: frameIndex,
          onionSkin: false,
          showGrid: false,
          compositorNodes: project.compositorNodes,
          multiplaneCamera: project.multiplaneCamera,
          cameraTransform,
          dynamicBackground: project.dynamicBackground,
          liveTimeSec: wrapped,
          liveFast: true,
        });
        setCanvasReady(true);
      } catch {
        // Keep thumbnail visible if composite draw throws
      }
    },
    [project, post.width, post.height, timing]
  );

  // Draw immediately when project loads, bitmaps decode, or slide resets
  useEffect(() => {
    if (!project) return;
    if (!isActive) {
      elapsedSecRef.current = 0;
      setProgress(0);
    }
    drawAtTime(elapsedSecRef.current);
  }, [project, bitmapTick, isActive, drawAtTime]);

  // Playback loop for active animated posts
  useEffect(() => {
    if (!isActive || isPaused || !project || !isAnimated) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastRafTsRef.current = 0;
      return;
    }

    const total = timing?.totalDurationSec && timing.totalDurationSec > 0 ? timing.totalDurationSec : 1;
    let alive = true;

    const tick = (ts: number) => {
      if (!alive) return;
      if (lastRafTsRef.current === 0) {
        lastRafTsRef.current = ts;
      }
      const dt = Math.min(0.1, Math.max(0, (ts - lastRafTsRef.current) / 1000));
      lastRafTsRef.current = ts;
      elapsedSecRef.current = (elapsedSecRef.current + dt) % total;
      drawAtTime(elapsedSecRef.current);

      if ((project.frames?.length || 0) > 1 && ts - lastProgressUpdateRef.current >= 60) {
        lastProgressUpdateRef.current = ts;
        setProgress(total > 0 ? elapsedSecRef.current / total : 0);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      alive = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastRafTsRef.current = 0;
    };
  }, [isActive, isPaused, project, isAnimated, timing, drawAtTime]);

  // Synchronize optional embedded audio track
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !hasAudio) return;
    audio.muted = isMuted;
    const vol = project?.audio?.volume;
    audio.volume = typeof vol === 'number' && Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.85;

    if (isActive && !isPaused && !isMuted) {
      const offset = Math.max(0, Number(project?.audio?.offsetSeconds) || 0);
      if (Math.abs(audio.currentTime - (offset + elapsedSecRef.current)) > 0.35) {
        try {
          audio.currentTime = offset + elapsedSecRef.current;
        } catch {
          // Ignore seek errors before metadata loads
        }
      }
      void audio.play().catch(() => {
        // Browser autoplay policy may block until user interacts
      });
    } else {
      audio.pause();
      if (!isActive) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore
        }
      }
    }
  }, [isActive, isPaused, isMuted, hasAudio, project?.audio?.offsetSeconds, project?.audio?.volume]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current !== null) window.clearTimeout(singleTapTimerRef.current);
      if (playPulseTimerRef.current !== null) window.clearTimeout(playPulseTimerRef.current);
    };
  }, []);

  const triggerPlayPulse = (kind: 'play' | 'pause') => {
    setPlayPulse(kind);
    if (playPulseTimerRef.current !== null) window.clearTimeout(playPulseTimerRef.current);
    playPulseTimerRef.current = window.setTimeout(() => setPlayPulse(null), 500);
  };

  const spawnHeartBurst = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const x = rect ? clientX - rect.left : 160;
    const y = rect ? clientY - rect.top : 240;
    const id = ++burstIdRef.current;
    const rotation = (Math.random() - 0.5) * 32;
    setBursts((prev) => [...prev.slice(-4), { id, x, y, rotation }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 700);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const dx = e.clientX - lastTapRef.current.x;
    const dy = e.clientY - lastTapRef.current.y;
    const isDouble = now - lastTapRef.current.time < 280 && dx * dx + dy * dy < 3600;
    lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };

    if (isDouble) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      spawnHeartBurst(e.clientX, e.clientY);
      onDoubleTapLike();
      return;
    }

    if (!isAnimated) return;
    if (singleTapTimerRef.current !== null) {
      window.clearTimeout(singleTapTimerRef.current);
    }
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      triggerPlayPulse(isPaused ? 'play' : 'pause');
      onTogglePause();
    }, 220);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!timing || timing.totalDurationSec <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    elapsedSecRef.current = ratio * timing.totalDurationSec;
    setProgress(ratio);
    drawAtTime(elapsedSecRef.current);
    if (audioRef.current && hasAudio) {
      const offset = Math.max(0, Number(project?.audio?.offsetSeconds) || 0);
      try {
        audioRef.current.currentTime = offset + elapsedSecRef.current;
      } catch {
        // Ignore
      }
    }
  };

  const showScrubber = isAnimated && (project?.frames?.length ?? post.frameCount) > 1;

  return (
    <div
      ref={stageRef}
      onClick={handleStageClick}
      className="relative w-full h-full bg-[#09090c] overflow-hidden select-none cursor-pointer flex items-center justify-center"
    >
      {/* Subtle blurred ambient backdrop so any aspect ratio feels edge-to-edge */}
      {post.thumbnailUrl && !thumbFailed ? (
        <img
          src={post.thumbnailUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-35 pointer-events-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#17171f] via-[#0c0c10] to-[#050507] pointer-events-none"
        />
      )}

      {/* Immediate crisp thumbnail preview until canvas finishes drawing */}
      {post.thumbnailUrl && !thumbFailed ? (
        <img
          src={post.thumbnailUrl}
          alt={post.title}
          referrerPolicy="no-referrer"
          onError={() => setThumbFailed(true)}
          className={`relative z-[1] w-full h-full object-contain pointer-events-none transition-opacity duration-200 ${
            canvasReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : !canvasReady ? (
        <div className="relative z-[1] flex flex-col items-center justify-center gap-3 px-6 text-center pointer-events-none">
          <div className="w-16 h-16 rounded-2xl bg-white/8 border border-white/12 flex items-center justify-center tiktok-keep-muted">
            {post.type === 'drawing' ? <Palette className="w-7 h-7" /> : <Film className="w-7 h-7" />}
          </div>
          <p className="text-sm font-semibold tiktok-keep-white max-w-[220px] truncate">{post.title}</p>
        </div>
      ) : null}

      {/* Full live composite canvas */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 z-[2] w-full h-full object-contain pointer-events-none transition-opacity duration-150 ${
          canvasReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Hidden audio element when animation includes an audio track */}
      {hasAudio && (
        <audio
          ref={audioRef}
          src={audioDataUrl}
          loop
          playsInline
          preload="metadata"
        />
      )}

      {/* Measured contrast scrims */}
      <div className="absolute inset-x-0 top-0 h-28 z-[3] bg-gradient-to-b from-black/70 via-black/25 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-56 z-[3] bg-gradient-to-t from-black/88 via-black/42 to-transparent pointer-events-none" />

      {/* Subtle loading bar while downloading full chunks for an animation */}
      {loading && isActive && !canvasReady && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5] w-11 h-11 rounded-2xl bg-black/55 backdrop-blur-md flex items-center justify-center pointer-events-none">
          <span className="w-5 h-5 rounded-full border-2 border-[#93c5fd]/30 border-t-[#f0489e] animate-spin" />
        </div>
      )}

      {/* Retry pill-free action if full payload failed to load */}
      {loadError && isActive && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[6] bg-black/80 backdrop-blur-md border border-white/15 rounded-xl px-4 py-3 text-center space-y-2 max-w-[260px]"
        >
          <p className="text-xs tiktok-keep-white">{loadError}</p>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reintentar
          </button>
        </div>
      )}

      {/* Paused overlay icon (for animated posts only) */}
      {isAnimated && isActive && isPaused && !loadError && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5] w-16 h-16 rounded-2xl bg-black/55 border border-[#93c5fd]/35 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <Play className="w-8 h-8 jd-keep-sky fill-[#93c5fd] translate-x-0.5" />
        </div>
      )}

      {/* Transient tap feedback pulse */}
      {playPulse === 'play' && !isPaused && isAnimated && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5] w-16 h-16 rounded-full bg-black/45 flex items-center justify-center pointer-events-none opacity-0 transition-opacity duration-300">
          <Pause className="w-7 h-7 tiktok-keep-white fill-white" />
        </div>
      )}

      {/* Double-tap heart bursts */}
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={
            {
              left: burst.x,
              top: burst.y,
              '--burst-rot': `${burst.rotation}deg`,
            } as React.CSSProperties
          }
          className="absolute z-[7] pointer-events-none tiktok-heart-burst"
        >
          <Heart className="w-24 h-24 jd-keep-magenta fill-[#f0489e] drop-shadow-[0_6px_22px_rgba(240,72,158,0.55)]" />
        </div>
      ))}

      {/* Slim interactive playback progress bar for animations */}
      {showScrubber && (
        <div
          role="slider"
          aria-label="Progreso de la animación"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          tabIndex={0}
          onClick={handleScrub}
          className="absolute inset-x-0 bottom-[56px] lg:bottom-0 z-[15] h-4 flex items-end cursor-pointer group"
        >
          <div className="w-full h-[2.5px] group-hover:h-1 bg-white/20 transition-all">
            <div
              className="h-full bg-gradient-to-r from-[#93c5fd] to-[#f0489e]"
              style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
