import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Move, Trash2, X, ZoomIn } from 'lucide-react';
import { formatCommunityFeedError } from '../utils/communityFeedApi';
import {
  PROFILE_BIO_MAX_LENGTH,
  PROFILE_DISPLAY_NAME_MAX_LENGTH,
  PROFILE_USERNAME_MAX_LENGTH,
  ProfileAuthUser,
  PublicProfile,
  checkUsernameAvailability,
  compressImageElementToAvatar,
  loadImageFile,
  normalizeUsernameInput,
  saveUserPublicProfile,
  validateUsername,
} from '../utils/userProfileApi';
import { CreatorAvatar } from './CreatorAvatar';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: ProfileAuthUser;
  profile: PublicProfile | null;
  onSaved: (profile: PublicProfile) => void;
}

interface PickedAvatar {
  img: HTMLImageElement;
  objectUrl: string;
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'same' | 'invalid' | 'taken';

const PREVIEW_CANVAS_SIZE = 224;

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  profile,
  onSaved,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [picked, setPicked] = useState<PickedAvatar | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [usernameHint, setUsernameHint] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rulesUrl, setRulesUrl] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const pickedUrlRef = useRef<string | null>(null);

  const revokePicked = () => {
    if (pickedUrlRef.current) {
      URL.revokeObjectURL(pickedUrlRef.current);
      pickedUrlRef.current = null;
    }
  };

  // Sync form fields whenever modal opens
  useEffect(() => {
    if (!isOpen) {
      revokePicked();
      setPicked(null);
      return;
    }
    revokePicked();
    setPicked(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setDisplayName((profile?.displayName ?? user.displayName ?? '').slice(0, PROFILE_DISPLAY_NAME_MAX_LENGTH));
    setUsername(profile?.username ?? '');
    setBio((profile?.bio ?? '').slice(0, PROFILE_BIO_MAX_LENGTH));
    setAvatarUrl(profile?.avatarUrl ?? (user.photoURL?.startsWith('https://') ? user.photoURL : ''));
    setUsernameStatus(profile?.username ? 'same' : 'idle');
    setUsernameHint('');
    setErrorMsg('');
    setRulesUrl(undefined);
    setSaving(false);
  }, [isOpen, profile, user.displayName, user.photoURL]);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      revokePicked();
    };
  }, []);

  // Draw live circular crop preview matching compressImageElementToAvatar exactly
  useEffect(() => {
    if (!picked) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { img } = picked;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return;

    const safeZoom = Math.max(1, Math.min(2.5, zoom));
    const minSide = Math.min(natW, natH);
    const cropSide = minSide / safeZoom;
    const maxShiftX = Math.max(0, (natW - cropSide) / 2);
    const maxShiftY = Math.max(0, (natH - cropSide) / 2);
    const sx = (natW - cropSide) / 2 + Math.max(-1, Math.min(1, offsetX)) * maxShiftX;
    const sy = (natH - cropSide) / 2 + Math.max(-1, Math.min(1, offsetY)) * maxShiftY;

    ctx.clearRect(0, 0, PREVIEW_CANVAS_SIZE, PREVIEW_CANVAS_SIZE);
    ctx.fillStyle = '#18181e';
    ctx.fillRect(0, 0, PREVIEW_CANVAS_SIZE, PREVIEW_CANVAS_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, PREVIEW_CANVAS_SIZE, PREVIEW_CANVAS_SIZE);
  }, [picked, zoom, offsetX, offsetY]);

  // Debounced live @username availability check
  useEffect(() => {
    if (!isOpen) return;
    const normalized = normalizeUsernameInput(username);
    if (!normalized) {
      setUsernameStatus('idle');
      setUsernameHint('');
      return;
    }
    const local = validateUsername(normalized);
    if (!local.valid) {
      setUsernameStatus('invalid');
      setUsernameHint(local.reason || 'Nombre de usuario inválido.');
      return;
    }
    if (profile?.username && local.normalized === profile.username) {
      setUsernameStatus('same');
      setUsernameHint('Tu usuario actual');
      return;
    }

    let cancelled = false;
    setUsernameStatus('checking');
    setUsernameHint('Comprobando...');
    const timer = window.setTimeout(() => {
      checkUsernameAvailability(local.normalized, user.uid).then((res) => {
        if (cancelled) return;
        if (!res.valid) {
          setUsernameStatus('invalid');
          setUsernameHint(res.reason || 'Nombre de usuario inválido.');
        } else if (res.available) {
          setUsernameStatus('available');
          setUsernameHint('Disponible');
        } else {
          setUsernameStatus('taken');
          setUsernameHint(res.reason || 'Este @usuario ya está en uso.');
        }
      });
    }, 380);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, username, profile?.username, user.uid]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setRulesUrl(undefined);
    try {
      const loaded = await loadImageFile(file);
      revokePicked();
      pickedUrlRef.current = loaded.objectUrl;
      setPicked(loaded);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    }
  };

  const handleRemovePhoto = () => {
    revokePicked();
    setPicked(null);
    setAvatarUrl('');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!picked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !picked) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const rect = e.currentTarget.getBoundingClientRect();
    const span = Math.max(48, rect.width * 0.55);
    setOffsetX(Math.max(-1, Math.min(1, drag.origX - dx / span)));
    setOffsetY(Math.max(-1, Math.min(1, drag.origY - dy / span)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const cleanName = displayName.trim();
    if (!cleanName) {
      setErrorMsg('Escribe tu nombre visible.');
      return;
    }

    const checked = validateUsername(username);
    if (!checked.valid) {
      setErrorMsg(checked.reason || 'Nombre de usuario inválido.');
      return;
    }

    if (usernameStatus === 'taken') {
      setErrorMsg('Ese @usuario ya está ocupado. Elige otro distinto.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setRulesUrl(undefined);

    try {
      let nextAvatar = avatarUrl;
      if (picked) {
        nextAvatar = compressImageElementToAvatar(picked.img, zoom, offsetX, offsetY);
      }

      const saved = await saveUserPublicProfile(user, {
        displayName: cleanName,
        username: checked.normalized,
        bio,
        avatarUrl: nextAvatar,
      });

      revokePicked();
      setPicked(null);
      onSaved(saved);
      onClose();
    } catch (err) {
      const formatted = formatCommunityFeedError(err);
      setErrorMsg(formatted.message);
      setRulesUrl(formatted.rulesConsoleUrl ?? formatted.upgradeUrl);
    } finally {
      setSaving(false);
    }
  };

  const canSubmit =
    !saving &&
    displayName.trim().length > 0 &&
    usernameStatus !== 'invalid' &&
    usernameStatus !== 'taken' &&
    usernameStatus !== 'checking' &&
    normalizeUsernameInput(username).length >= 3;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4 tiktok-feed-surface"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#111115] border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] tiktok-sheet-up"
      >
        {/* Top subtle accent hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40 shrink-0" />

        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 id="edit-profile-title" className="text-base font-bold tiktok-keep-white tracking-tight">
            Editar perfil
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center tiktok-keep-muted hover:text-white transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-950/50 border border-red-500/35 text-red-200 text-xs rounded-xl space-y-1.5 leading-relaxed">
              <p>{errorMsg}</p>
              {rulesUrl && (
                <a
                  href={rulesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block underline font-semibold text-white"
                >
                  Abrir en Firebase Console
                </a>
              )}
            </div>
          )}

          {/* Circular avatar picker & cropper */}
          <div className="flex flex-col items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            <div className="relative">
              {picked ? (
                <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[#93c5fd] bg-[#18181e] shadow-lg">
                  <canvas
                    ref={previewCanvasRef}
                    width={PREVIEW_CANVAS_SIZE}
                    height={PREVIEW_CANVAS_SIZE}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
                    aria-label="Ajusta el encuadre de tu foto de perfil"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
                  aria-label="Cambiar foto de perfil"
                >
                  <CreatorAvatar
                    name={displayName || user.displayName || 'J'}
                    photo={avatarUrl}
                    sizeClass="w-28 h-28"
                    textClass="text-3xl"
                    ringClass="border-2 border-[#93c5fd]/80"
                  />
                  <span className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-6 h-6 tiktok-keep-white" />
                  </span>
                </button>
              )}
            </div>

            {picked && (
              <div className="w-full max-w-[240px] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] tiktok-keep-muted">
                  <span className="inline-flex items-center gap-1">
                    <Move className="w-3 h-3 jd-keep-sky" />
                    Arrastra para mover
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <ZoomIn className="w-3 h-3 jd-keep-sky" />
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom de la foto de perfil"
                  className="w-full accent-[#f0489e] cursor-pointer"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-xl bg-[#93c5fd]/15 hover:bg-[#93c5fd]/25 border border-[#93c5fd]/40 jd-keep-sky text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Elegir de galería
              </button>
              {(picked || avatarUrl) && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRemovePhoto}
                  className="h-9 px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 tiktok-keep-muted hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar foto
                </button>
              )}
            </div>
          </div>

          {/* Display name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="profile-name-input" className="text-xs font-medium tiktok-keep-muted">
                Nombre
              </label>
              <span className="text-xs tiktok-keep-muted tabular-nums">
                {displayName.length}/{PROFILE_DISPLAY_NAME_MAX_LENGTH}
              </span>
            </div>
            <input
              id="profile-name-input"
              type="text"
              required
              disabled={saving}
              maxLength={PROFILE_DISPLAY_NAME_MAX_LENGTH}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Tu nombre visible"
              className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/75 disabled:opacity-60"
            />
          </div>

          {/* @username */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="profile-username-input" className="text-xs font-medium tiktok-keep-muted">
                Nombre de usuario
              </label>
              <span className="text-xs tiktok-keep-muted tabular-nums">
                {username.length}/{PROFILE_USERNAME_MAX_LENGTH}
              </span>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-semibold jd-keep-sky select-none">@</span>
              <input
                id="profile-username-input"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={saving}
                maxLength={PROFILE_USERNAME_MAX_LENGTH}
                value={username}
                onChange={(e) => setUsername(normalizeUsernameInput(e.target.value))}
                placeholder="tu_usuario"
                className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl pl-8 pr-9 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/75 disabled:opacity-60"
              />
              {usernameStatus === 'checking' && (
                <span className="absolute right-3 w-4 h-4 rounded-full border-2 border-[#93c5fd]/25 border-t-[#f0489e] animate-spin" />
              )}
              {(usernameStatus === 'available' || usernameStatus === 'same') && (
                <Check className="absolute right-3 w-4 h-4 jd-keep-sky" />
              )}
            </div>
            {usernameHint && (
              <p
                className={`mt-1.5 text-xs ${
                  usernameStatus === 'invalid' || usernameStatus === 'taken'
                    ? 'text-red-400'
                    : usernameStatus === 'available'
                      ? 'jd-keep-sky'
                      : 'tiktok-keep-muted'
                }`}
              >
                {usernameHint}
              </p>
            )}
          </div>

          {/* Bio */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="profile-bio-input" className="text-xs font-medium tiktok-keep-muted">
                Biografía (opcional)
              </label>
              <span className="text-xs tiktok-keep-muted tabular-nums">
                {bio.length}/{PROFILE_BIO_MAX_LENGTH}
              </span>
            </div>
            <textarea
              id="profile-bio-input"
              rows={3}
              disabled={saving}
              maxLength={PROFILE_BIO_MAX_LENGTH}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Cuéntale a la comunidad qué animas o dibujas"
              className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/75 resize-none disabled:opacity-60"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-12 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 tiktok-keep-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-[1.5] h-12 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 active:scale-[0.99] tiktok-keep-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {saving ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin" />
              ) : (
                'Guardar cambios'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
