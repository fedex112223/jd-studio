import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  LogIn,
  LogOut,
  Move,
  ShieldCheck,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { formatCommunityFeedError } from '../utils/communityFeedApi';
import {
  PROFILE_BIO_MAX_LENGTH,
  PROFILE_DISPLAY_NAME_MAX_LENGTH,
  PROFILE_USERNAME_MAX_LENGTH,
  PublicProfile,
  checkUsernameAvailability,
  compressImageElementToAvatar,
  ensureUserPublicProfile,
  loadImageFile,
  normalizeUsernameInput,
  saveUserPublicProfile,
  validateUsername,
} from '../utils/userProfileApi';
import { CreatorAvatar } from './CreatorAvatar';

interface AccountProfileSettingsPanelProps {
  user: FirebaseUser | null;
  profile: PublicProfile | null;
  profileLoading?: boolean;
  onConnectAccount: () => void;
  onSignOut: () => Promise<void> | void;
  onSaved?: (profile: PublicProfile) => void;
}

interface PickedAvatar {
  img: HTMLImageElement;
  objectUrl: string;
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'same' | 'invalid' | 'taken';

const PREVIEW_CANVAS_SIZE = 208;

export const AccountProfileSettingsPanel: React.FC<AccountProfileSettingsPanelProps> = ({
  user,
  profile,
  profileLoading = false,
  onConnectAccount,
  onSignOut,
  onSaved,
}) => {
  const [resolvedProfile, setResolvedProfile] = useState<PublicProfile | null>(profile);
  const [initializing, setInitializing] = useState(false);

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
  const [signingOut, setSigningOut] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rulesUrl, setRulesUrl] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pickedUrlRef = useRef<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const hydratedUidRef = useRef<string>('');
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const revokePicked = () => {
    if (pickedUrlRef.current) {
      URL.revokeObjectURL(pickedUrlRef.current);
      pickedUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokePicked();
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // Ensure the verified user has a public_profiles/{uid} record ready on first visit
  useEffect(() => {
    if (profile) {
      setResolvedProfile(profile);
      return;
    }
    if (!user || !user.emailVerified) {
      setResolvedProfile(null);
      return;
    }
    let active = true;
    setInitializing(true);
    ensureUserPublicProfile({
      uid: user.uid,
      displayName: user.displayName,
      photoURL: user.photoURL,
      emailVerified: user.emailVerified,
    })
      .then((ensured) => {
        if (active && ensured) {
          setResolvedProfile(ensured);
        }
      })
      .catch((err) => {
        if (!active) return;
        const formatted = formatCommunityFeedError(err);
        setErrorMsg(formatted.message);
        setRulesUrl(formatted.rulesConsoleUrl ?? formatted.upgradeUrl);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [profile, user]);

  // Populate form fields whenever account or profile record finishes loading / updates externally
  useEffect(() => {
    if (!user || !user.emailVerified) {
      hydratedUidRef.current = '';
      return;
    }
    const syncKey = `${user.uid}:${resolvedProfile?.updatedAtMs ?? 'none'}`;
    if (hydratedUidRef.current === syncKey) return;
    hydratedUidRef.current = syncKey;

    revokePicked();
    setPicked(null);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setDisplayName(
      (resolvedProfile?.displayName ?? user.displayName ?? '').slice(0, PROFILE_DISPLAY_NAME_MAX_LENGTH)
    );
    setUsername(resolvedProfile?.username ?? '');
    setBio((resolvedProfile?.bio ?? '').slice(0, PROFILE_BIO_MAX_LENGTH));
    setAvatarUrl(
      resolvedProfile?.avatarUrl ?? (user.photoURL?.startsWith('https://') ? user.photoURL : '')
    );
    setUsernameStatus(resolvedProfile?.username ? 'same' : 'idle');
    setUsernameHint(resolvedProfile?.username ? 'Tu usuario actual' : '');
  }, [user, resolvedProfile]);

  // Draw live circular crop preview matching compressImageElementToAvatar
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
    if (!user || !user.emailVerified) return;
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
    if (resolvedProfile?.username && local.normalized === resolvedProfile.username) {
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
    }, 360);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, resolvedProfile?.username, user]);

  if (!user || !user.emailVerified) {
    return (
      <div className="tiktok-feed-surface bg-[#111115] border border-white/12 rounded-2xl p-5 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#1a1a22] border border-[#93c5fd]/40 flex items-center justify-center">
          <LogIn className="w-5 h-5 jd-keep-sky" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold tiktok-keep-white">Inicia sesión con tu cuenta</h4>
          <p className="text-xs tiktok-keep-muted leading-relaxed">
            Verifica e inicia sesión para personalizar tu foto de perfil y nombre visibles en el Feed
            y en los proyectos remotos.
          </p>
        </div>
        <button
          type="button"
          onClick={onConnectAccount}
          className="h-10 px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-xs font-semibold inline-flex items-center gap-2 transition"
        >
          <LogIn className="w-4 h-4" />
          Conectar cuenta
        </button>
      </div>
    );
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setRulesUrl(undefined);
    setSavedNotice(false);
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
    setSavedNotice(false);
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
    if (saving || signingOut) return;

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
    setSavedNotice(false);

    try {
      let nextAvatar = avatarUrl;
      if (picked) {
        nextAvatar = compressImageElementToAvatar(picked.img, zoom, offsetX, offsetY);
      }

      const saved = await saveUserPublicProfile(
        {
          uid: user.uid,
          displayName: user.displayName,
          photoURL: user.photoURL,
          emailVerified: user.emailVerified,
        },
        {
          displayName: cleanName,
          username: checked.normalized,
          bio,
          avatarUrl: nextAvatar,
        }
      );

      revokePicked();
      setPicked(null);
      setResolvedProfile(saved);
      setAvatarUrl(saved.avatarUrl);
      hydratedUidRef.current = `${user.uid}:${saved.updatedAtMs}`;
      setSavedNotice(true);
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = window.setTimeout(() => {
        savedTimerRef.current = null;
        setSavedNotice(false);
      }, 3600);
      onSaved?.(saved);
    } catch (err) {
      const formatted = formatCommunityFeedError(err);
      setErrorMsg(formatted.message);
      setRulesUrl(formatted.rulesConsoleUrl ?? formatted.upgradeUrl);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOutClick = async () => {
    if (signingOut || saving) return;
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const isBusy = saving || signingOut || initializing || profileLoading;
  const canSubmit =
    !isBusy &&
    displayName.trim().length > 0 &&
    usernameStatus !== 'invalid' &&
    usernameStatus !== 'taken' &&
    usernameStatus !== 'checking' &&
    normalizeUsernameInput(username).length >= 3;

  return (
    <div className="tiktok-feed-surface bg-[#111115] border border-white/12 rounded-2xl overflow-hidden">
      <div className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40" />

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold tiktok-keep-white">Personalizar perfil</h4>
          <p className="text-xs tiktok-keep-muted leading-relaxed">
            Tu foto y nombre se muestran igual en el Feed y al colaborar en proyectos remotos.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-950/50 border border-red-500/35 text-red-200 text-xs rounded-xl space-y-1 leading-relaxed">
            <p>{errorMsg}</p>
            {rulesUrl && (
              <a
                href={rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block underline font-semibold tiktok-keep-white"
              >
                Abrir en Firebase Console
              </a>
            )}
          </div>
        )}

        {savedNotice && (
          <div className="p-3 bg-emerald-950/45 border border-emerald-500/35 text-emerald-200 text-xs rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>Perfil guardado y sincronizado con el Feed y proyectos remotos.</span>
          </div>
        )}

        {/* Circular avatar picker & drag/zoom cropper */}
        <div className="flex flex-col items-center gap-3 py-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          {picked ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#93c5fd] bg-[#18181e] shadow-lg">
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
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
              aria-label="Cambiar foto de perfil"
            >
              <CreatorAvatar
                name={displayName || user.displayName || user.email || 'J'}
                photo={avatarUrl}
                sizeClass="w-24 h-24"
                textClass="text-2xl"
                ringClass="border-2 border-[#93c5fd]/80"
              />
              <span className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Camera className="w-5 h-5 tiktok-keep-white" />
              </span>
            </button>
          )}

          {picked && (
            <div className="w-full max-w-[230px] space-y-1">
              <div className="flex items-center justify-between text-[11px] tiktok-keep-muted">
                <span className="inline-flex items-center gap-1">
                  <Move className="w-3 h-3 jd-keep-sky" />
                  Arrastra para centrar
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
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 rounded-xl bg-[#93c5fd]/15 hover:bg-[#93c5fd]/25 border border-[#93c5fd]/40 jd-keep-sky text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Elegir foto
            </button>
            {(picked || avatarUrl) && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleRemovePhoto}
                className="h-9 px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 tiktok-keep-muted hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Quitar
              </button>
            )}
          </div>
        </div>

        {/* Display name */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="settings-profile-name" className="text-xs font-medium tiktok-keep-muted">
              Nombre
            </label>
            <span className="text-[11px] tiktok-keep-muted tabular-nums">
              {displayName.length}/{PROFILE_DISPLAY_NAME_MAX_LENGTH}
            </span>
          </div>
          <input
            id="settings-profile-name"
            type="text"
            required
            disabled={isBusy}
            maxLength={PROFILE_DISPLAY_NAME_MAX_LENGTH}
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setSavedNotice(false);
            }}
            placeholder="Tu nombre visible"
            className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/75 disabled:opacity-60"
          />
        </div>

        {/* @username */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="settings-profile-username"
              className="text-xs font-medium tiktok-keep-muted"
            >
              Nombre de usuario
            </label>
            <span className="text-[11px] tiktok-keep-muted tabular-nums">
              {username.length}/{PROFILE_USERNAME_MAX_LENGTH}
            </span>
          </div>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-sm font-semibold jd-keep-sky select-none">@</span>
            <input
              id="settings-profile-username"
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={isBusy}
              maxLength={PROFILE_USERNAME_MAX_LENGTH}
              value={username}
              onChange={(e) => {
                setUsername(normalizeUsernameInput(e.target.value));
                setSavedNotice(false);
              }}
              placeholder={initializing ? 'Preparando usuario...' : 'tu_usuario'}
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
              className={`mt-1 text-xs ${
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
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="settings-profile-bio" className="text-xs font-medium tiktok-keep-muted">
              Biografía (opcional)
            </label>
            <span className="text-[11px] tiktok-keep-muted tabular-nums">
              {bio.length}/{PROFILE_BIO_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="settings-profile-bio"
            rows={2}
            disabled={isBusy}
            maxLength={PROFILE_BIO_MAX_LENGTH}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              setSavedNotice(false);
            }}
            placeholder="Cuéntale a la comunidad qué animas o dibujas"
            className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#93c5fd]/75 resize-none disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full h-11 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 active:scale-[0.99] tiktok-keep-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          {saving ? (
            <span className="w-4 h-4 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin" />
          ) : (
            'Guardar perfil'
          )}
        </button>

        {/* Verified account email & sign out */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] tiktok-keep-muted leading-none">Cuenta verificada</p>
              <p className="text-xs tiktok-keep-white truncate mt-0.5">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={signingOut || saving}
            onClick={() => void handleSignOutClick()}
            className="h-9 px-3 rounded-xl bg-white/8 hover:bg-red-500/20 border border-white/12 hover:border-red-400/40 tiktok-keep-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{signingOut ? 'Saliendo...' : 'Cerrar sesión'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
