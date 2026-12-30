import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Film, Plus, ArrowLeftRight, Trash2, Play, X, Check, Pencil,
  ExternalLink, Sparkles, Users, Layers, Settings, Upload, CopyPlus, Palette, RotateCcw,
  FolderLock, Lock, Search, KeyRound, ShieldCheck, HardDrive, Smartphone, FolderOutput, RefreshCw,
  Folder, FolderPlus, FolderInput, FolderOpen, ArrowLeft, ChevronRight, Edit3,
  Cloud, LogIn, LogOut, UploadCloud, Crown, User, BookOpen, LayoutGrid, ChevronsDownUp, ChevronsUpDown
} from 'lucide-react';
import { CANVAS_PRESETS, PAPER_COLORS } from '../data/presets';
import {
  CanvasPreset,
  PrivateProjectPublicSummary,
  Project,
  ProjectFolder,
  ProjectMode,
  UnlockedPrivateSession,
} from '../types/animation';
import { renderProjectThumbnail } from '../utils/canvasRenderer';
import { HowToGuideSection } from './HowToGuideSection';
import { HomeSectionBox } from './HomeSectionBox';
import { GUIDE_CATALOG_ITEMS } from '../data/guideCatalog';
import {
  HomeOrganizerState,
  HomeOrganizerTab,
  HomeSectionId,
  areAllHomeSectionsExpanded,
  isHomeSectionExpanded,
  isHomeSectionVisibleForTab,
  loadHomeOrganizerState,
  saveHomeOrganizerState,
  setAllHomeSections,
  toggleHomeSection,
} from '../utils/homeSectionOrganizer';
import { PWAInstallButton } from './PWAInstallButton';
import { usePwaAutoFullscreen } from '../hooks/usePWAInstall';
import {
  CreatePrivateVaultModal,
  EditPrivateVaultModal,
  UnlockPrivateVaultModal,
} from './PrivateVaultModals';
import { EditableNumericBadge } from './EditableNumericBadge';
import { LegalInfoFullscreenModal } from './LegalInfoFullscreenModal';
import {
  isVaultOwnedByCurrentUser,
  LEGACY_VAULT_NEEDS_MIGRATION,
  searchPrivateVaults,
  syncLocalVaultToCloud,
  unlockPrivateVaultPrivileged,
} from '../utils/privateVaultApi';
import {
  formatFirebaseAuthError,
  signInWithGoogle,
  signOutFirebase,
  useFirebaseAuthState,
} from '../utils/firebaseClient';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';
import { TikTokFeedModal } from './TikTokFeedModal';
import { CreatorAvatar } from './CreatorAvatar';
import { AccountProfileSettingsPanel } from './AccountProfileSettingsPanel';
import { useMyPublicProfile } from '../utils/userProfileApi';
import {
  DeviceStorageDiagnostics,
  exportProjectToDeviceDocuments,
  getDeviceStorageDiagnostics,
  loadMaterialsFromDevice,
  saveMaterialsToDevice,
  syncPrivateVaultsFromDevice,
} from '../utils/deviceStorage';
import { rememberOwnedVaultId } from '../utils/privateVaultCrypto';
import { parseAndImportJdFile } from '../utils/jdImporter';
import {
  apiUrl,
  getApiBaseUrl,
  isNativeAppRuntime,
  setApiBaseUrl,
} from '../utils/apiBase';
import {
  DEFAULT_UI_GLASS_BLUR,
  DEFAULT_UI_GLASS_COLOR,
  UI_GLASS_COLOR_PRESETS,
  UI_GLASS_MODES,
  getGlassModePreviewStyle,
  getHomeBackdropOrbs,
  isFlatUiGlassMode,
  isUnlockableThemeId,
  UnlockableThemeId,
  useUiGlassBlur,
  useUiGlassColor,
  useUiGlassMode,
} from '../utils/uiGlassTheme';
import { useUnlockedFonts, useUnlockedThemes } from '../utils/themeTokens';
import { JdArtworkMaterialsCarousel } from './JdArtworkMaterialsCarousel';
import {
  CommunityInviteRecord,
  DEFAULT_COMMUNITY_INVITE_DRAFT,
} from '../utils/communityInvites';
import { subscribePublishedCommunityInvites } from '../utils/communityInvitesApi';
import { CommunityInviteCard } from './CommunityInviteCard';
import { RedeemThemeTokenBox } from './RedeemThemeTokenBox';
import { UnlockedFontsShowcase } from './UnlockedFontsShowcase';
import { CustomThemeBackgroundLayer } from './CustomThemeBackgroundLayer';
import { CustomThemeImageControl } from './CustomThemeImageControl';
import { LiquidGlassAquaticPreview } from './LiquidGlassAquaticPreview';
import { useScreenAdapter } from '../hooks/useScreenAdapter';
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
  Win7UacShieldIcon,
  Win7UsersIcon,
} from './Win7Icons';

const DISCORD_INVITE_URL = 'https://discord.gg/4XWZmVvm3';

const FOLDER_COLOR_PRESETS = [
  { id: 'neutral', label: 'Grafito', hex: '#a3a3a3' },
  { id: 'sky', label: 'Cielo', hex: '#38bdf8' },
  { id: 'emerald', label: 'Esmeralda', hex: '#34d399' },
  { id: 'amber', label: 'Ámbar', hex: '#fbbf24' },
  { id: 'violet', label: 'Violeta', hex: '#a78bfa' },
  { id: 'rose', label: 'Rosa', hex: '#fb7185' },
];

interface HomeViewProps {
  projects: Project[];
  folders: ProjectFolder[];
  onOpenProject: (projectId: string) => void;
  onCreateProject: (config: {
    name: string;
    mode: ProjectMode;
    width: number;
    height: number;
    dpi: number;
    fps: number;
    paperColor: string;
    initialFrames: number;
    folderId?: string | null;
  }) => void;
  onDeleteProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onImportProject: (project: Project) => void;
  onSaveProjectCopy?: (project: Project) => void;
  onCreateFolder: (name: string, color: string) => ProjectFolder;
  onUpdateFolder: (folderId: string, updates: { name: string; color: string }) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveProjectToFolder: (projectId: string, folderId: string | null) => void;
  onOpenPrivateSession: (session: UnlockedPrivateSession) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  projects,
  folders,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onDuplicateProject,
  onImportProject,
  onSaveProjectCopy,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  onMoveProjectToFolder,
  onOpenPrivateSession,
}) => {
  const screen = useScreenAdapter();
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [glassMenuOpen, setGlassMenuOpen] = useState(false);
  const { autoFullscreen, setAutoFullscreen, enterFullscreenNow, exitFullscreenNow } =
    usePwaAutoFullscreen();
  const [legalFullscreenOpen, setLegalFullscreenOpen] = useState(false);
  const [importError, setImportError] = useState('');
  const importFileInputRef = useRef<HTMLInputElement>(null);
  const [glassMode, setGlassMode] = useUiGlassMode();
  const [glassColor, setGlassColor] = useUiGlassColor();
  const [glassBlur, setGlassBlur] = useUiGlassBlur();
  const [tiktokFeedOpen, setTikTokFeedOpen] = useState(false);
  const [homeOrganizer, setHomeOrganizer] = useState<HomeOrganizerState>(() =>
    loadHomeOrganizerState()
  );

  useEffect(() => {
    saveHomeOrganizerState(homeOrganizer);
  }, [homeOrganizer]);

  const allHomeSectionsExpanded = areAllHomeSectionsExpanded(homeOrganizer.openSections);

  const handleSelectHomeTab = (tab: HomeOrganizerTab) => {
    setHomeOrganizer((prev) => ({ ...prev, activeTab: tab }));
  };

  const handleToggleHomeBox = (sectionId: HomeSectionId) => {
    setHomeOrganizer((prev) => toggleHomeSection(prev, sectionId));
  };

  const handleOpenGuideFromHero = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setHomeOrganizer((prev) => ({
      ...prev,
      activeTab: prev.activeTab === 'all' ? 'all' : 'guide',
      openSections: {
        ...prev.openSections,
        guide: true,
      },
    }));
    window.requestAnimationFrame(() => {
      const target = document.getElementById('home-section-guide');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Private encrypted project folders & creator/unlocked themes state
  const { user: firebaseUser } = useFirebaseAuthState();
  const { profile: myPublicProfile, loading: myProfileLoading } = useMyPublicProfile(firebaseUser, {
    autoEnsure: false,
  });
  const { creatorMode, isThemeUnlocked, unlockedIds } = useUnlockedThemes(firebaseUser);
  const { unlockedFontIds } = useUnlockedFonts(firebaseUser);
  const [publishedInvites, setPublishedInvites] = useState<CommunityInviteRecord[]>([]);
  const [inviteDrawerOpen, setInviteDrawerOpen] = useState(false);
  const [cloudAuthBusy, setCloudAuthBusy] = useState(false);
  const [syncingVaultId, setSyncingVaultId] = useState<string | null>(null);
  const [openingVaultId, setOpeningVaultId] = useState<string | null>(null);
  const [editingVault, setEditingVault] = useState<PrivateProjectPublicSummary | null>(null);
  const [privateVaultBannerError, setPrivateVaultBannerError] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [privateSearchQuery, setPrivateSearchQuery] = useState('');
  const [privateVaults, setPrivateVaults] = useState<PrivateProjectPublicSummary[]>([]);
  const [privateSearchLoading, setPrivateSearchLoading] = useState(false);
  const [, setOwnedSyncTick] = useState(0);
  const [createPrivateOpen, setCreatePrivateOpen] = useState(false);
  const [createPrivateSourceId, setCreatePrivateSourceId] = useState<string | null>(null);
  const [unlockModalState, setUnlockModalState] = useState<{
    vault: PrivateProjectPublicSummary;
    mode: 'open' | 'delete';
    legacyMigrationHint?: boolean;
  } | null>(null);

  // Home project organization folders state
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [folderModal, setFolderModal] = useState<{
    mode: 'create' | 'edit';
    folder?: ProjectFolder;
  } | null>(null);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderColorInput, setFolderColorInput] = useState('#38bdf8');
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState<ProjectFolder | null>(null);
  const [moveModalProjectId, setMoveModalProjectId] = useState<string | null>(null);
  const [newFolderInMoveName, setNewFolderInMoveName] = useState('');
  const [addExistingToFolderOpen, setAddExistingToFolderOpen] = useState(false);
  const [draggingProjectId, setDraggingProjectId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Real device storage & Native APK settings (inside Home Configuration modal)
  const [settingsTab, setSettingsTab] = useState<'appearance' | 'account' | 'storage'>('appearance');
  const [storageDiagnostics, setStorageDiagnostics] = useState<DeviceStorageDiagnostics | null>(null);
  const [storageFeedback, setStorageFeedback] = useState<string>('');
  const [serverBaseInput, setServerBaseInput] = useState<string>(() => getApiBaseUrl());
  const [serverTestStatus, setServerTestStatus] = useState<{
    state: 'idle' | 'testing' | 'ok' | 'error';
    message: string;
  }>({ state: 'idle', message: '' });

  const refreshDiagnostics = async () => {
    const diag = await getDeviceStorageDiagnostics();
    setStorageDiagnostics(diag);
  };

  useEffect(() => {
    if (glassMenuOpen) {
      setServerBaseInput(getApiBaseUrl());
      void refreshDiagnostics();
    }
  }, [glassMenuOpen]);

  const handleExportProjectToDevice = async (proj: Project) => {
    try {
      const { savedPath } = await exportProjectToDeviceDocuments(proj);
      setStorageFeedback(`Guardado en dispositivo: ${savedPath}`);
      window.setTimeout(() => setStorageFeedback(''), 4500);
    } catch {
      setImportError('No se pudo guardar el archivo en el almacenamiento del dispositivo.');
    }
  };

  const handleExportAllToDevice = async () => {
    if (projects.length === 0) return;
    let lastPath = '';
    for (const proj of projects) {
      const res = await exportProjectToDeviceDocuments(proj);
      lastPath = res.savedPath;
    }
    setStorageFeedback(
      isNativeAppRuntime()
        ? `${projects.length} proyectos guardados en Documents/JDstudio`
        : `Exportados ${projects.length} proyectos (último: ${lastPath})`
    );
    window.setTimeout(() => setStorageFeedback(''), 5000);
  };

  const handleSaveAndTestServer = async () => {
    setServerTestStatus({ state: 'testing', message: 'Probando conexión con el servidor...' });
    try {
      setApiBaseUrl(serverBaseInput);
      const res = await fetch(apiUrl('/api/health'));
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error('El servidor respondió con un estado inválido.');
      }
      setServerTestStatus({
        state: 'ok',
        message: data.aiConfigured
          ? 'Conectado correctamente · Gyx Ai y Proyectos Remotos Cifrados listos.'
          : 'Servidor conectado (falta GEMINI_API_KEY en el servidor para Gyx Ai).',
      });
    } catch (err: any) {
      setServerTestStatus({
        state: 'error',
        message:
          err?.message ||
          'No se pudo conectar. Verifica la URL https:// y que el servidor esté encendido.',
      });
    }
  };

  const refreshPrivateVaults = async (
    queryText: string = privateSearchQuery,
    forceRefresh: boolean = false
  ) => {
    setPrivateSearchLoading(true);
    try {
      const results = await searchPrivateVaults(queryText, forceRefresh);
      setPrivateVaults(results);
    } finally {
      setPrivateSearchLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setPrivateSearchLoading(true);
      try {
        const results = await searchPrivateVaults(privateSearchQuery, false);
        if (active) setPrivateVaults(results);
      } finally {
        if (active) setPrivateSearchLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [privateSearchQuery, firebaseUser?.uid]);

  // Hydrate owned remote vault IDs from IndexedDB so project creators keep Nombre y Clave access
  useEffect(() => {
    let active = true;
    syncPrivateVaultsFromDevice()
      .then((records) => {
        if (!active || !records.length) return;
        let restored = false;
        for (const rec of records) {
          if (rec.createdByMe) {
            rememberOwnedVaultId(rec.id);
            restored = true;
          }
        }
        if (restored) {
          setOwnedSyncTick((tick) => tick + 1);
        }
      })
      .catch(() => {
        // ignore device storage read failures
      });
    return () => {
      active = false;
    };
  }, []);

  // Live subscription to creator-published community invitation cards visible across the entire server
  useEffect(() => {
    const unsub = subscribePublishedCommunityInvites((invites) => {
      setPublishedInvites(invites);
    });
    return unsub;
  }, []);

  const handleToggleGoogleCloud = async () => {
    setPrivateVaultBannerError('');
    setUnauthorizedDomain(null);
    setCloudAuthBusy(true);
    try {
      if (firebaseUser) {
        await signOutFirebase();
        return;
      } else {
        await signInWithGoogle();
      }
      await refreshPrivateVaults(privateSearchQuery, true);
    } catch (err: any) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setPrivateVaultBannerError(formatted.message);
      }
    } finally {
      setCloudAuthBusy(false);
    }
  };

  const handleSyncVaultToCloud = async (vault: PrivateProjectPublicSummary) => {
    setPrivateVaultBannerError('');
    setUnauthorizedDomain(null);
    setSyncingVaultId(vault.id);
    try {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        await signInWithGoogle();
      }
      await syncLocalVaultToCloud(vault);
      await refreshPrivateVaults(privateSearchQuery, true);
    } catch (err: any) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setPrivateVaultBannerError(formatted.message);
      }
    } finally {
      setSyncingVaultId(null);
    }
  };

  const handleCreatorOpenVault = async (vault: PrivateProjectPublicSummary) => {
    setPrivateVaultBannerError('');
    setOpeningVaultId(vault.id);
    try {
      const session = await unlockPrivateVaultPrivileged(vault);
      onOpenPrivateSession(session);
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg === LEGACY_VAULT_NEEDS_MIGRATION) {
        setUnlockModalState({ vault, mode: 'open', legacyMigrationHint: true });
      } else if (
        msg.toLowerCase().includes('missing or insufficient permissions') ||
        msg.toLowerCase().includes('permission-denied')
      ) {
        setPrivateVaultBannerError(
          'Faltan permisos en Firestore para abrir proyectos remotos sin contraseña como creador. Publica las reglas actualizadas en Firebase Console → Reglas.'
        );
      } else {
        setPrivateVaultBannerError(msg || 'No se pudo abrir el proyecto remoto.');
      }
    } finally {
      setOpeningVaultId(null);
    }
  };

  // Canvas creator form state
  const [selectedPresetId, setSelectedPresetId] = useState<string>('mobile-vertical');
  const [projectMode, setProjectMode] = useState<ProjectMode>('animation');
  const [projectName, setProjectName] = useState<string>('Nueva Animación');
  const [width, setWidth] = useState<number>(1080);
  const [height, setHeight] = useState<number>(1920);
  const [dpi, setDpi] = useState<number>(150);
  const [fps, setFps] = useState<number>(12);
  const [paperColor, setPaperColor] = useState<string>('#ffffff');
  const [initialFrames, setInitialFrames] = useState<number>(3);

  const handleImportJdOrJsonFile = (file: File) => {
    setImportError('');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const textContent = String(ev.target?.result || '{}');
        const existingMats = (await loadMaterialsFromDevice()) || [];
        const result = parseAndImportJdFile(textContent, existingMats);

        if (result.importedMaterials.length > 0) {
          const mergedMats = [...existingMats];
          for (const im of result.importedMaterials) {
            if (!mergedMats.some((m) => m.id === im.id || m.dataUrl === im.dataUrl)) {
              mergedMats.unshift(im);
            }
          }
          await saveMaterialsToDevice(mergedMats);
        }

        onImportProject(result.project);
        setStorageFeedback(result.summaryMessage);
        window.setTimeout(() => setStorageFeedback(''), 6000);
      } catch (err: any) {
        setImportError(err?.message || 'No se pudo leer el archivo .jd / .json.');
      }
    };
    reader.readAsText(file);
  };

  const thumbnails = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of projects) {
      map[p.id] = renderProjectThumbnail(p);
    }
    return map;
  }, [projects]);

  const folderIdsSet = useMemo(() => new Set(folders.map((f) => f.id)), [folders]);

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) || null,
    [folders, activeFolderId]
  );

  useEffect(() => {
    if (activeFolderId && !folders.some((f) => f.id === activeFolderId)) {
      setActiveFolderId(null);
    }
  }, [activeFolderId, folders]);

  const projectsByFolder = useMemo(() => {
    const map: Record<string, Project[]> = {};
    for (const f of folders) {
      map[f.id] = [];
    }
    for (const p of projects) {
      if (p.folderId && map[p.folderId]) {
        map[p.folderId].push(p);
      }
    }
    return map;
  }, [projects, folders]);

  const displayedProjects = useMemo(() => {
    if (activeFolder) {
      return projects.filter((p) => p.folderId === activeFolder.id);
    }
    return projects.filter((p) => !p.folderId || !folderIdsSet.has(p.folderId));
  }, [projects, activeFolder, folderIdsSet]);

  const moveModalProject = useMemo(
    () => projects.find((p) => p.id === moveModalProjectId) || null,
    [projects, moveModalProjectId]
  );

  const projectsEligibleForActiveFolder = useMemo(() => {
    if (!activeFolder) return [];
    return projects.filter((p) => p.folderId !== activeFolder.id);
  }, [projects, activeFolder]);

  const openCreateFolderModal = () => {
    setFolderNameInput('');
    setFolderColorInput('#38bdf8');
    setFolderModal({ mode: 'create' });
  };

  const openEditFolderModal = (folder: ProjectFolder) => {
    setFolderNameInput(folder.name);
    setFolderColorInput(folder.color || '#38bdf8');
    setFolderModal({ mode: 'edit', folder });
  };

  const handleSaveFolderModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = folderNameInput.trim() || 'Nueva Carpeta';
    if (folderModal?.mode === 'edit' && folderModal.folder) {
      onUpdateFolder(folderModal.folder.id, { name: trimmed, color: folderColorInput });
    } else {
      onCreateFolder(trimmed, folderColorInput);
    }
    setFolderModal(null);
  };

  const applyPreset = (preset: CanvasPreset) => {
    setSelectedPresetId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setDpi(preset.dpi);
  };

  const handleSwapOrientation = () => {
    setWidth(height);
    setHeight(width);
    setSelectedPresetId('custom');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeW = Math.max(128, Math.min(4096, Number(width) || 1080));
    const safeH = Math.max(128, Math.min(4096, Number(height) || 1920));
    const defaultTitle = projectMode === 'drawing' ? 'Nuevo Dibujo' : 'Nueva Animación';
    const safeFps = Math.max(1, Math.min(60, Math.round(fps) || 12));
    const safeInitialFrames = Math.max(1, Math.round(initialFrames) || 1);
    onCreateProject({
      name: projectName.trim() || defaultTitle,
      mode: projectMode,
      width: safeW,
      height: safeH,
      dpi,
      fps: safeFps,
      paperColor,
      initialFrames: projectMode === 'drawing' ? 1 : safeInitialFrames,
      folderId: activeFolderId,
    });
    setCreatorOpen(false);
  };

  return (
    <div
      style={{ minHeight: 'var(--app-vh, 100dvh)' }}
      className="bg-neutral-950 text-neutral-100 flex flex-col relative w-full overflow-x-clip"
    >
      {/* User-uploaded custom image background layer */}
      <CustomThemeBackgroundLayer glassMode={glassMode} />

      {/* Ambient lighting / thematic backdrop so Glass & Signature themes visibly shine (hidden in flat, custom-image, frutiger-aero, win7-aero, aqua-gloss-nature, vampyre-darth & cinema modes) */}
      {glassMode !== 'flat' && glassMode !== 'custom-image' && glassMode !== 'frutiger-aero' && glassMode !== 'win7-aero' && glassMode !== 'aqua-gloss-nature' && glassMode !== 'vampyre-darth' && glassMode !== 'cinema' && (() => {
        const orbs = getHomeBackdropOrbs(glassMode);
        return (
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none overflow-hidden z-0"
          >
            <div
              className="w-[520px] h-[520px] rounded-full opacity-40"
              style={{
                position: 'absolute',
                top: '-140px',
                left: '-110px',
                background: orbs.topLeft,
              }}
            />
            <div
              className="w-[460px] h-[460px] rounded-full opacity-35"
              style={{
                position: 'absolute',
                top: '28%',
                right: '-120px',
                background: orbs.midRight,
              }}
            />
            <div
              className="w-[420px] h-[420px] rounded-full opacity-30"
              style={{
                position: 'absolute',
                bottom: '-120px',
                left: '26%',
                background: orbs.bottomLeft,
              }}
            />
          </div>
        );
      })()}

      {/* Clean Single-Row Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-6 md:px-10 py-2 sm:py-3 border-b border-white/15 frosted-matte safe-pt">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-black border border-white/20 overflow-hidden flex items-center justify-center shrink-0 studio-logo-badge">
            <img
              src="/assets/aistudio/file_00000000b7fc820ea3d3c6a18e969435_f86926f9.png"
              alt="JD studio logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-sm sm:text-lg font-bold tracking-tight text-neutral-100 whitespace-nowrap">
            JD studio
          </span>
          {glassMode === 'newyear2027' && (
            <span
              className="px-2 py-0.5 rounded-lg text-[11px] font-black tracking-wider bg-amber-400/20 border border-amber-300/60 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.4)] whitespace-nowrap"
              title="Edición Año Nuevo 2027"
            >
              2027
            </span>
          )}
          {glassMode === 'christmas' && (
            <span
              className="px-2 py-0.5 rounded-lg text-[11px] font-bold tracking-wide bg-red-600/35 border border-white/55 text-white shadow-[0_0_12px_rgba(255,255,255,0.3)] whitespace-nowrap"
              title="Edición Navidad Nevada"
            >
              Navidad
            </span>
          )}
          {glassMode === 'frutiger-aero' && (
            <span
              className="px-2 py-0.5 rounded-lg text-[11px] font-bold tracking-wide bg-cyan-400/25 border border-cyan-200/75 text-cyan-50 shadow-[0_0_14px_rgba(34,211,238,0.45)] whitespace-nowrap"
              title="Tema Frutiger Aero Público"
            >
              Aero
            </span>
          )}
          {glassMode === 'win7-aero' && (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold tracking-wide bg-sky-500/25 border border-sky-200/80 text-white shadow-[0_0_12px_rgba(56,189,248,0.45)] whitespace-nowrap"
              title="Tema Windows 7 Aero Público"
            >
              <Win7OrbFlagIcon className="w-3.5 h-3.5" />
              Win7
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {(() => {
            const isVerified = Boolean(firebaseUser && firebaseUser.emailVerified);
            const accountDisplayName =
              myPublicProfile?.displayName ||
              (creatorMode
                ? 'Creador'
                : firebaseUser?.displayName || firebaseUser?.email || 'Cuenta');
            const accountAvatarUrl =
              myPublicProfile?.avatarUrl ||
              (firebaseUser?.photoURL?.startsWith('https://') ? firebaseUser.photoURL : '');
            return (
              <button
                type="button"
                disabled={cloudAuthBusy}
                onClick={() => {
                  if (isVerified) {
                    setSettingsTab('account');
                    setGlassMenuOpen(true);
                  } else {
                    void handleToggleGoogleCloud();
                  }
                }}
                className={`h-9 w-9 sm:h-11 sm:w-auto sm:px-2.5 border text-xs font-semibold rounded-xl flex items-center justify-center gap-2 shrink-0 studio-interactive ${
                  creatorMode
                    ? 'bg-amber-400/20 hover:bg-amber-400/30 border-amber-400/55 text-amber-200'
                    : isVerified
                      ? 'bg-neutral-900 hover:bg-neutral-800 border-[#93c5fd]/40 hover:border-[#f0489e]/60 text-neutral-100'
                      : 'bg-neutral-900 hover:bg-neutral-800 border-sky-500/40 text-sky-200'
                }`}
                title={
                  isVerified
                    ? `Perfil de ${accountDisplayName} (${firebaseUser?.email}) — clic para personalizar`
                    : 'Conectar cuenta'
                }
                aria-label={isVerified ? `Abrir perfil de ${accountDisplayName}` : 'Conectar cuenta'}
              >
                {isVerified ? (
                  <span className="relative shrink-0 tiktok-feed-surface !bg-transparent">
                    <CreatorAvatar
                      name={accountDisplayName}
                      photo={accountAvatarUrl}
                      sizeClass="w-6 h-6 sm:w-7 sm:h-7"
                      textClass="text-[11px]"
                      ringClass={creatorMode ? 'border-amber-300' : 'border-[#93c5fd]/75'}
                    />
                    {creatorMode && (
                      <Crown className="w-3 h-3 text-amber-300 fill-amber-300 absolute -top-1 -right-1 drop-shadow" />
                    )}
                  </span>
                ) : glassMode === 'win7-aero' ? (
                  <Win7GlobeIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <LogIn className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <span className="hidden md:inline max-w-[130px] truncate">
                  {cloudAuthBusy
                    ? 'Conectando...'
                    : isVerified
                      ? accountDisplayName
                      : 'Conectar'}
                </span>
              </button>
            );
          })()}
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setTikTokFeedOpen(true)}
            className="h-9 w-9 sm:h-11 sm:w-auto sm:px-3 bg-neutral-900 hover:bg-neutral-800 border border-[#93c5fd]/40 hover:border-[#f0489e]/65 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition studio-interactive"
            title="Feed de la comunidad"
            aria-label="Abrir Feed de la comunidad"
          >
            {glassMode === 'win7-aero' ? (
              <Win7MediaPlayerIcon className="w-4 h-4 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 text-[#f0489e] fill-[#f0489e] shrink-0" />
            )}
            <span className="hidden sm:inline">Feed</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsTab('appearance');
              setGlassMenuOpen(true);
            }}
            className="w-9 h-9 sm:w-11 sm:h-11 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl flex items-center justify-center shrink-0 studio-interactive"
            title="Configuración"
            aria-label="Configuración de aspecto, perfil y datos"
          >
            {glassMode === 'win7-aero' ? (
              <Win7GadgetClockIcon className="w-5 h-5" />
            ) : (
              <Settings className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-neutral-200 icon-anim-gear" />
            )}
          </button>

          <button
            onClick={() => setCreatorOpen(true)}
            aria-label="Nuevo Lienzo"
            className="h-9 sm:h-11 px-2 sm:px-4 bg-neutral-200 hover:bg-white text-neutral-950 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1 sm:gap-2 whitespace-nowrap shrink-0 studio-sheen-btn"
          >
            {glassMode === 'win7-aero' ? (
              <Win7MediaFolderIcon className="w-4 h-4 shrink-0" />
            ) : (
              <Plus className="w-4 h-4 icon-anim-plus shrink-0" />
            )}
            <span className="hidden sm:inline">Nuevo Lienzo</span>
            <span className="sm:hidden">Lienzo</span>
          </button>
        </div>
      </header>

      {/* Top-Left Circular "!" Invitation Trigger directly below Home top bar */}
      <div
        data-lg-skip="1"
        className="sticky top-[62px] sm:top-[70px] z-[45] w-full px-3 sm:px-5 pt-2.5 pointer-events-none flex items-center justify-start"
      >
        <button
          type="button"
          data-testid="home-invite-trigger-btn"
          onClick={() => setInviteDrawerOpen((prev) => !prev)}
          aria-expanded={inviteDrawerOpen}
          aria-label={
            publishedInvites.length > 0
              ? `Ver ${publishedInvites.length} ${publishedInvites.length === 1 ? 'tarjeta' : 'tarjetas'} de invitación`
              : 'Ver tarjeta de invitación del servidor'
          }
          title="Ver tarjetas de invitación"
          className="pointer-events-auto relative isolate z-10 liquid-glass-surface w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 via-blue-500 to-sky-400 hover:brightness-110 active:scale-95 border-2 border-white/85 text-white shadow-[0_6px_22px_rgba(37,99,235,0.68)] flex items-center justify-center transition-transform studio-interactive"
        >
          {glassMode === 'win7-aero' ? (
            <Win7InfoOrbIcon className="w-7 h-7 relative z-10" />
          ) : (
            <span className="relative z-10 text-xl font-black leading-none select-none" aria-hidden="true">
              !
            </span>
          )}
          {publishedInvites.length > 0 && (
            <span className="absolute z-20 -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 border border-neutral-950 text-neutral-950 text-[10px] font-black leading-none flex items-center justify-center shadow">
              {publishedInvites.length}
            </span>
          )}
        </button>
      </div>

      {/* Main Home Content */}
      <main
        className={`relative z-10 max-w-6xl w-full mx-auto ${
          screen.isCompactWidth ? 'px-3 pt-2.5 pb-6 space-y-4' : 'px-4 sm:px-6 md:px-10 pt-3 sm:pt-4 pb-8 space-y-4 sm:space-y-5'
        } ${glassMode === 'win7-aero' ? 'pb-14 sm:pb-16' : ''} flex-1 safe-pb`}
      >
        {importError && (
          <div className="bg-neutral-900 border border-neutral-600 rounded-2xl px-4 py-3 text-xs text-neutral-200 flex items-center justify-between">
            <span>{importError}</span>
            <button onClick={() => setImportError('')} className="text-neutral-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {storageFeedback && (
          <div className="bg-emerald-950/70 border border-emerald-500/40 rounded-2xl px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-2">
            <span className="truncate">{storageFeedback}</span>
            <button onClick={() => setStorageFeedback('')} className="text-emerald-300 hover:text-white shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Hero / Quick Start Banner */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-100 tracking-tight">
              Estudio de Animación Táctil
            </h1>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Dibuja fotograma a fotograma sobre lienzo configurable en modo profesional. Gira y acerca con dos dedos, organiza capas con modos de fusión y exporta tu animación al instante.
            </p>
            <a
              href="#como-usar-guia"
              onClick={handleOpenGuideFromHero}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-300 hover:text-white transition-colors pt-1"
            >
              {glassMode === 'win7-aero' ? (
                <Win7InfoOrbIcon className="w-4 h-4 shrink-0" />
              ) : (
                <Settings className="w-4 h-4 text-neutral-300 icon-anim-gear" aria-hidden="true" />
              )}
              Cómo usar herramientas y efectos
            </a>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => {
                setProjectMode('animation');
                setProjectName('Nueva Animación');
                setCreatorOpen(true);
              }}
              className="w-full sm:w-auto flex-1 px-5 py-3.5 bg-neutral-200 hover:bg-white text-neutral-950 text-sm font-semibold rounded-2xl flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-black/30 whitespace-nowrap studio-sheen-btn"
            >
              {glassMode === 'win7-aero' ? (
                <Win7MediaPlayerIcon className="w-5 h-5 shrink-0" />
              ) : (
                <Film className="w-4 h-4 icon-anim-play" />
              )}
              Nueva Animación
            </button>
            <button
              onClick={() => {
                setProjectMode('drawing');
                setProjectName('Nuevo Dibujo');
                setCreatorOpen(true);
              }}
              className="w-full sm:w-auto flex-1 px-5 py-3.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-sm font-semibold rounded-2xl flex items-center justify-center gap-2 min-h-[48px] whitespace-nowrap studio-interactive"
            >
              {glassMode === 'win7-aero' ? (
                <Win7NotepadIcon className="w-5 h-5 shrink-0" />
              ) : (
                <Pencil className="w-4 h-4 text-neutral-300 icon-anim-brush" />
              )}
              Modo Solo Dibujo
            </button>
            <button
              onClick={() => {
                setCreatePrivateSourceId(null);
                setCreatePrivateOpen(true);
              }}
              className="w-full sm:w-auto flex-1 px-5 py-3.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-sm font-semibold rounded-2xl flex items-center justify-center gap-2 min-h-[48px] whitespace-nowrap studio-interactive"
              title="Crear proyecto remoto cifrado con contraseña y nombre público buscable"
            >
              {glassMode === 'win7-aero' ? (
                <Win7GreenShieldIcon className="w-5 h-5 shrink-0" />
              ) : (
                <FolderLock className="w-4 h-4 text-emerald-300" />
              )}
              Proyecto Remoto Cifrado
            </button>
          </div>
        </section>

        {/* Home Section Organizer Bar */}
        <nav
          aria-label="Organizador de secciones de inicio"
          data-testid="home-section-organizer"
          className="bg-neutral-900/85 border border-neutral-800/90 rounded-2xl p-2 sm:p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div
            role="tablist"
            aria-label="Filtrar secciones de inicio"
            className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'all', label: 'Todo', icon: LayoutGrid },
                { id: 'projects', label: 'Proyectos', icon: Folder },
                { id: 'remote', label: 'Remotos', icon: FolderLock },
                { id: 'materials', label: 'Materiales', icon: Sparkles },
                { id: 'guide', label: 'Guía', icon: BookOpen },
                { id: 'community', label: 'Comunidad', icon: Users },
              ] as const
            ).map(({ id, label, icon: TabIcon }) => {
              const isActive = homeOrganizer.activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`home-tab-${id}`}
                  onClick={() => handleSelectHomeTab(id)}
                  className={`px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors min-h-[38px] ${
                    isActive
                      ? 'bg-neutral-100 text-neutral-950 border border-white shadow-sm'
                      : 'bg-neutral-800/75 hover:bg-neutral-800 border border-neutral-700/70 text-neutral-300 hover:text-white'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {homeOrganizer.activeTab === 'all' && (
            <button
              type="button"
              data-testid="home-organizer-toggle-all"
              onClick={() =>
                setHomeOrganizer((prev) =>
                  setAllHomeSections(prev, !allHomeSectionsExpanded)
                )
              }
              className="px-3 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 text-[11px] sm:text-xs font-semibold text-neutral-200 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px]"
            >
              {allHomeSectionsExpanded ? (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5 shrink-0" />
                  <span>Contraer todo</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5 shrink-0" />
                  <span>Expandir todo</span>
                </>
              )}
            </button>
          )}
        </nav>

        {/* Quick Presets Row */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'presets') && (
          <HomeSectionBox
            id="home-section-presets"
            testId="home-section-presets"
            icon={<LayoutGrid className="w-4 h-4 text-sky-300" />}
            title="Tamaños Rápidos"
            subtitle="Toca para iniciar al instante"
            badgeText={`${CANVAS_PRESETS.length} tamaños`}
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'presets')}
            onToggle={() => handleToggleHomeBox('presets')}
          >
            <div className="space-y-3">

          <div
            className={`grid gap-2.5 sm:gap-3 ${
              screen.width < 340
                ? 'grid-cols-1'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {CANVAS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  applyPreset(preset);
                  setProjectName(preset.name);
                  setCreatorOpen(true);
                }}
                className="bg-neutral-900 hover:bg-neutral-800/90 border border-neutral-800 hover:border-neutral-600 rounded-2xl p-3.5 sm:p-4 text-left flex flex-col justify-between gap-2.5 sm:gap-3 min-h-[104px] sm:min-h-[112px] studio-card-hover studio-interactive"
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span className="text-xs font-mono text-neutral-300 font-medium">{preset.aspectLabel}</span>
                  <span className="text-[11px] font-mono text-neutral-400 tabular-nums">{preset.dpi} DPI</span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-neutral-100 leading-snug">{preset.name}</div>
                  <div className="text-xs font-mono text-neutral-400 mt-1 tabular-nums">
                    {preset.width} × {preset.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
            </div>
          </HomeSectionBox>
        )}

        {/* Saved Projects & Folders Gallery */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'projects') && (
          <HomeSectionBox
            id="home-section-projects"
            testId="home-section-projects"
            icon={
              glassMode === 'win7-aero' ? (
                <Win7FolderIcon className="w-4 h-4 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-sky-300" />
              )
            }
            title="Tus Proyectos"
            subtitle={
              folders.length > 0
                ? `${folders.length} ${folders.length === 1 ? 'carpeta' : 'carpetas'} · ${displayedProjects.length} en inicio`
                : 'Guardados en este dispositivo'
            }
            badgeText={`${projects.length} ${projects.length === 1 ? 'proyecto' : 'proyectos'}`}
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'projects')}
            onToggle={() => handleToggleHomeBox('projects')}
          >
            <div className="space-y-4">
          {/* Header / Breadcrumb Bar */}
          {!activeFolder ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-neutral-400 tabular-nums">
                {folders.length > 0
                  ? `${folders.length} ${folders.length === 1 ? 'carpeta' : 'carpetas'} · ${displayedProjects.length} en inicio (${projects.length} total)`
                  : `${projects.length} ${projects.length === 1 ? 'proyecto' : 'proyectos'}`}
              </p>
              <button
                type="button"
                onClick={openCreateFolderModal}
                className="px-3.5 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-500 text-neutral-100 text-xs font-semibold rounded-xl flex items-center gap-2 min-h-[42px] studio-interactive"
              >
                {glassMode === 'win7-aero' ? (
                  <Win7FolderIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <FolderPlus className="w-4 h-4 text-sky-400" />
                )}
                <span>Nueva Carpeta</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveFolderId(null)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverTarget !== 'root') setDragOverTarget('root');
                  }}
                  onDragLeave={() => {
                    if (dragOverTarget === 'root') setDragOverTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || draggingProjectId;
                    if (droppedId) {
                      onMoveProjectToFolder(droppedId, null);
                    }
                    setDraggingProjectId(null);
                    setDragOverTarget(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors studio-interactive ${
                    dragOverTarget === 'root'
                      ? 'bg-sky-500/20 border border-sky-400 text-sky-200'
                      : 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200'
                  }`}
                  title="Volver a Inicio (también puedes soltar un proyecto aquí para sacarlo de la carpeta)"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Inicio</span>
                </button>
                <ChevronRight className="w-4 h-4 text-neutral-500 shrink-0" />
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${activeFolder.color}20`,
                      borderColor: `${activeFolder.color}55`,
                      color: activeFolder.color,
                    }}
                  >
                    <FolderOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-white truncate">
                      {activeFolder.name}
                    </h2>
                    <p className="text-[11px] text-neutral-400 tabular-nums">
                      {displayedProjects.length}{' '}
                      {displayedProjects.length === 1 ? 'elemento' : 'elementos'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditFolderModal(activeFolder)}
                  className="p-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 hover:text-white rounded-xl min-h-[40px] min-w-[40px] flex items-center justify-center studio-interactive"
                  title="Renombrar o cambiar color de carpeta"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAddExistingToFolderOpen(true)}
                  className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-xl flex items-center gap-1.5 min-h-[40px] studio-interactive"
                >
                  <FolderInput className="w-4 h-4 text-sky-400" />
                  <span>Mover aquí</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreatorOpen(true)}
                  className="px-3.5 py-2 bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-semibold rounded-xl flex items-center gap-1.5 min-h-[40px] studio-sheen-btn"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo Lienzo</span>
                </button>
              </div>
            </div>
          )}

          {/* Folders Grid (Root View) */}
          {!activeFolder && folders.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Carpetas
                </span>
                {draggingProjectId && (
                  <span className="text-[11px] text-sky-300 font-medium">
                    Suelta sobre una carpeta para moverlo dentro
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {folders.map((folder) => {
                  const folderItems = projectsByFolder[folder.id] || [];
                  const isDropActive = dragOverTarget === folder.id;
                  return (
                    <div
                      key={folder.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverTarget !== folder.id) setDragOverTarget(folder.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverTarget === folder.id) setDragOverTarget(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedId = e.dataTransfer.getData('text/plain') || draggingProjectId;
                        if (droppedId) {
                          onMoveProjectToFolder(droppedId, folder.id);
                        }
                        setDraggingProjectId(null);
                        setDragOverTarget(null);
                      }}
                      className={`bg-neutral-900 rounded-2xl p-4 flex flex-col justify-between gap-3 border transition-all studio-card-hover ${
                        isDropActive
                          ? 'border-sky-400 ring-2 ring-sky-400/30 bg-neutral-800/90 scale-[1.01]'
                          : 'border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveFolderId(folder.id)}
                          className="flex items-center gap-3 flex-1 min-w-0 text-left group cursor-pointer"
                        >
                          <div
                            className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                            style={{
                              backgroundColor: `${folder.color}20`,
                              borderColor: `${folder.color}55`,
                              color: folder.color,
                            }}
                          >
                            {glassMode === 'win7-aero' ? (
                              <Win7FolderIcon className="w-6 h-6" />
                            ) : (
                              <Folder className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-neutral-100 truncate">
                              {folder.name}
                            </div>
                            <div className="text-xs text-neutral-400 tabular-nums mt-0.5">
                              {folderItems.length}{' '}
                              {folderItems.length === 1 ? 'elemento' : 'elementos'}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditFolderModal(folder)}
                            className="p-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded-xl min-h-[38px] min-w-[38px] flex items-center justify-center studio-interactive"
                            title="Renombrar o cambiar color"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFolder(folder)}
                            className="p-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-300 rounded-xl min-h-[38px] min-w-[38px] flex items-center justify-center studio-interactive"
                            title="Eliminar carpeta"
                          >
                            {glassMode === 'win7-aero' ? (
                              <Win7RecycleBinIcon className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Mini Preview Strip */}
                      <button
                        type="button"
                        onClick={() => setActiveFolderId(folder.id)}
                        className="w-full h-16 rounded-xl bg-neutral-950 border border-neutral-800/80 p-1.5 flex items-center gap-1.5 overflow-hidden cursor-pointer hover:border-neutral-700 transition-colors"
                      >
                        {folderItems.length === 0 ? (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-neutral-500">
                            Carpeta vacía · Toca para abrir o arrastra aquí
                          </div>
                        ) : (
                          <>
                            {folderItems.slice(0, 3).map((item) => (
                              <div
                                key={item.id}
                                className="h-full flex-1 bg-neutral-900 rounded-lg overflow-hidden border border-neutral-800 flex items-center justify-center"
                              >
                                {thumbnails[item.id] ? (
                                  <img
                                    src={thumbnails[item.id]}
                                    alt={item.name}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <div className="w-6 h-4 bg-white/80 rounded-sm" />
                                )}
                              </div>
                            ))}
                            {folderItems.length > 3 && (
                              <div className="h-full px-2.5 bg-neutral-900 rounded-lg border border-neutral-800 flex items-center justify-center text-[11px] font-mono text-neutral-300 shrink-0">
                                +{folderItems.length - 3}
                              </div>
                            )}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Projects Subheader when root has folders */}
          {!activeFolder && folders.length > 0 && displayedProjects.length > 0 && (
            <div className="pt-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                En Inicio (sin carpeta)
              </span>
            </div>
          )}

          {/* Projects Grid or Empty State */}
          {displayedProjects.length === 0 ? (
            activeFolder ? (
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 sm:p-10 text-center space-y-4">
                <div
                  className="w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto"
                  style={{
                    backgroundColor: `${activeFolder.color}20`,
                    borderColor: `${activeFolder.color}55`,
                    color: activeFolder.color,
                  }}
                >
                  <FolderOpen className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-neutral-200">
                    La carpeta "{activeFolder.name}" está vacía
                  </p>
                  <p className="text-xs text-neutral-400">
                    Mueve dibujos o animaciones existentes aquí, o crea un lienzo nuevo dentro de esta carpeta.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddExistingToFolderOpen(true)}
                    className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-xl min-h-[44px] flex items-center gap-2 studio-interactive"
                  >
                    <FolderInput className="w-4 h-4 text-sky-400" />
                    Mover proyectos aquí
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatorOpen(true)}
                    className="px-4 py-2.5 bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-semibold rounded-xl min-h-[44px] flex items-center gap-2 studio-sheen-btn"
                  >
                    <Plus className="w-4 h-4" />
                    Crear Lienzo Aquí
                  </button>
                </div>
              </div>
            ) : folders.length > 0 ? (
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 text-center space-y-2.5">
                <p className="text-xs sm:text-sm text-neutral-400">
                  Todos tus dibujos y animaciones están organizados dentro de carpetas.
                </p>
                <button
                  type="button"
                  onClick={() => setCreatorOpen(true)}
                  className="px-4 py-2 bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-semibold rounded-xl min-h-[40px] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Nuevo Lienzo en Inicio
                </button>
              </div>
            ) : (
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm text-neutral-400">Aún no tienes proyectos guardados.</p>
                <button
                  onClick={() => setCreatorOpen(true)}
                  className="px-5 py-2.5 bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-semibold rounded-xl min-h-[44px]"
                >
                  Crear Primer Lienzo
                </button>
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedProjects.map((proj) => (
                <div
                  key={proj.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingProjectId(proj.id);
                    e.dataTransfer.setData('text/plain', proj.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => {
                    setDraggingProjectId(null);
                    setDragOverTarget(null);
                  }}
                  className={`bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex flex-col hover:border-neutral-600 studio-card-hover transition-opacity ${
                    draggingProjectId === proj.id ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  <button
                    onClick={() => onOpenProject(proj.id)}
                    className="relative bg-neutral-950 h-44 w-full flex items-center justify-center p-4 overflow-hidden group cursor-pointer"
                  >
                    {thumbnails[proj.id] ? (
                      <img
                        src={thumbnails[proj.id]}
                        alt={proj.name}
                        className="max-h-full max-w-full rounded-lg shadow-md border border-neutral-700/50 object-contain group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-28 h-20 bg-white rounded-lg" />
                    )}
                  </button>

                  <div className="p-4 flex flex-col items-stretch gap-3 border-t border-neutral-800">
                    <button
                      onClick={() => onOpenProject(proj.id)}
                      className="text-left w-full min-w-0"
                    >
                      <div className="text-sm font-semibold text-neutral-100 truncate">{proj.name}</div>
                      <div className="text-xs text-neutral-400 mt-0.5 font-mono tabular-nums truncate">
                        {proj.mode === 'drawing'
                          ? `${proj.width}×${proj.height} · Solo Dibujo · ${proj.layers.length} capas`
                          : `${proj.width}×${proj.height} · ${proj.frames.length} fot. · ${proj.fps} FPS`}
                      </div>
                    </button>

                    <div className="flex items-center justify-end gap-1 flex-wrap">
                      <button
                        onClick={() => onOpenProject(proj.id)}
                        className="p-2.5 bg-neutral-800 hover:bg-neutral-200 text-neutral-200 hover:text-neutral-950 rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                        title="Abrir estudio"
                      >
                        {glassMode === 'win7-aero' ? (
                          <Win7MonitorIcon className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 icon-anim-play" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewFolderInMoveName('');
                          setMoveModalProjectId(proj.id);
                        }}
                        className="p-2.5 bg-neutral-800 hover:bg-sky-500/20 text-neutral-300 hover:text-sky-300 rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                        title="Mover a carpeta"
                      >
                        <FolderInput className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setCreatePrivateSourceId(proj.id);
                          setCreatePrivateOpen(true);
                        }}
                        className="p-2.5 bg-neutral-800 hover:bg-emerald-500/20 text-neutral-300 hover:text-emerald-300 rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                        title="Guardar como proyecto remoto cifrado con contraseña"
                      >
                        {glassMode === 'win7-aero' ? (
                          <Win7UacShieldIcon className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportProjectToDevice(proj)}
                        className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                        title="Guardar respaldo en almacenamiento real del dispositivo"
                      >
                        <FolderOutput className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDuplicateProject(proj.id)}
                        className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                        title="Duplicar proyecto"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center studio-interactive"
                          title="Eliminar proyecto"
                        >
                          {glassMode === 'win7-aero' ? (
                            <Win7RecycleBinIcon className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
            </div>
          </HomeSectionBox>
        )}

        {/* Private Encrypted Project Folders & Public Name Search */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'remote') && (
          <HomeSectionBox
            id="home-section-remote"
            testId="home-section-remote"
            icon={
              glassMode === 'win7-aero' ? (
                <Win7GreenShieldIcon className="w-4 h-4 shrink-0" />
              ) : (
                <FolderLock className="w-4 h-4 text-emerald-400" />
              )
            }
            title="Proyectos Remotos Cifrados"
            subtitle={
              creatorMode
                ? 'Sesión de creador activa'
                : 'Busca por nombre público o dueño y accede con contraseña'
            }
            badgeText={privateVaults.length > 0 ? `${privateVaults.length} en nube` : 'Nube'}
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'remote')}
            onToggle={() => handleToggleHomeBox('remote')}
          >
            <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-neutral-400">
              {creatorMode
                ? 'Sesión de creador activa: puedes abrir proyectos remotos sin contraseña, cambiar nombres/claves y editar su contenido.'
                : 'Busca cualquier proyecto remoto cifrado de la nube por su nombre público o dueño e ingresa su contraseña para abrirlo'}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {firebaseUser && firebaseUser.emailVerified ? (
                <button
                  type="button"
                  disabled={cloudAuthBusy}
                  onClick={handleToggleGoogleCloud}
                  className="px-3 py-2 bg-neutral-900 hover:bg-neutral-800 border border-emerald-500/35 text-emerald-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 min-h-[42px] studio-interactive"
                  title="Cerrar sesión de la nube compartida"
                >
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="max-w-[140px] truncate">
                    {firebaseUser.displayName || firebaseUser.email}
                  </span>
                  <LogOut className="w-3.5 h-3.5 text-neutral-400 ml-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={cloudAuthBusy}
                  onClick={handleToggleGoogleCloud}
                  className="px-3 py-2 bg-neutral-900 hover:bg-neutral-800 border border-sky-500/40 text-sky-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 min-h-[42px] studio-interactive"
                  title="Conectar cuenta Google para publicar proyectos en la nube buscable"
                >
                  <LogIn className="w-3.5 h-3.5 text-sky-400" />
                  <span>{cloudAuthBusy ? 'Conectando...' : 'Conectar Google'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCreatePrivateSourceId(null);
                  setCreatePrivateOpen(true);
                }}
                className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 min-h-[42px] studio-interactive"
              >
                <Plus className="w-4 h-4" />
                Crear Proyecto Remoto Cifrado
              </button>
            </div>
          </div>

          {privateVaultBannerError && (
            <div className="bg-rose-950/70 border border-rose-500/45 text-rose-200 rounded-2xl px-4 py-2.5 text-xs flex items-center justify-between gap-3">
              <span>{privateVaultBannerError}</span>
              <button
                type="button"
                onClick={() => setPrivateVaultBannerError('')}
                className="p-1 rounded-lg hover:bg-white/10 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {unauthorizedDomain && (
            <UnauthorizedDomainNotice
              domain={unauthorizedDomain}
              onDismiss={() => setUnauthorizedDomain(null)}
            />
          )}

          {/* Search Public Name Input + Manual Cloud Refresh */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={privateSearchQuery}
                onChange={(e) => setPrivateSearchQuery(e.target.value)}
                placeholder="Buscar proyecto remoto cifrado por nombre público o dueño..."
                className="w-full bg-neutral-900 border border-neutral-800 focus:border-emerald-400 rounded-2xl pl-11 pr-10 py-3 text-sm text-white placeholder:text-neutral-500 outline-none transition-colors"
              />
              {privateSearchQuery && (
                <button
                  type="button"
                  onClick={() => setPrivateSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-neutral-400 hover:text-white"
                  title="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void refreshPrivateVaults(privateSearchQuery, true)}
              disabled={privateSearchLoading}
              className="px-3.5 py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 rounded-2xl flex items-center gap-1.5 text-xs font-semibold shrink-0 studio-interactive disabled:opacity-60"
              title="Actualizar proyectos remotos desde la nube"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-400 ${privateSearchLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          </div>

          {privateSearchLoading && privateVaults.length === 0 ? (
            <div className="bg-neutral-900/70 border border-neutral-800 rounded-2xl p-6 text-center text-xs text-neutral-400">
              Buscando proyectos remotos cifrados en la nube...
            </div>
          ) : privateVaults.length === 0 ? (
            <div className="bg-neutral-900/70 border border-neutral-800 rounded-2xl p-7 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-neutral-800 border border-neutral-700 text-emerald-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-neutral-200">
                {privateSearchQuery.trim()
                  ? `No se encontraron proyectos remotos cifrados con "${privateSearchQuery.trim()}"`
                  : 'Aún no hay proyectos remotos cifrados'}
              </p>
              <p className="text-xs text-neutral-400 max-w-md mx-auto">
                Crea un proyecto remoto cifrado con nombre público y contraseña para compartirlo de forma cifrada con tus amigos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {privateVaults.map((vault) => {
                const isOwner = isVaultOwnedByCurrentUser(vault, firebaseUser);
                const canEditMeta = creatorMode || isOwner;
                const canDelete = creatorMode || isOwner || !vault.ownerUid;
                const isOpening = openingVaultId === vault.id;
                const sourceLabel =
                  vault.source === 'cloud'
                    ? 'Nube compartida'
                    : vault.source === 'server'
                    ? 'Servidor'
                    : 'Solo local';
                const sourceBadgeClass =
                  vault.source === 'cloud'
                    ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
                    : vault.source === 'server'
                    ? 'bg-sky-950/90 border-sky-500/40 text-sky-300'
                    : 'bg-amber-950/90 border-amber-500/40 text-amber-300';

                return (
                  <div
                    key={vault.id}
                    className="bg-neutral-900 border border-neutral-800 hover:border-emerald-500/45 rounded-2xl overflow-hidden flex flex-col studio-card-hover"
                  >
                    {/* Encrypted Vault Cover (never leaks secret artwork thumbnail) */}
                    <button
                      type="button"
                      disabled={isOpening}
                      onClick={() => {
                        if (creatorMode) {
                          void handleCreatorOpenVault(vault);
                        } else {
                          setUnlockModalState({ vault, mode: 'open' });
                        }
                      }}
                      className="relative bg-neutral-950 h-36 w-full flex flex-col items-center justify-center gap-2 p-4 overflow-hidden group cursor-pointer disabled:opacity-70"
                    >
                      <span
                        className={`absolute top-3 left-3 px-2 py-0.5 rounded-md border text-[10px] font-semibold flex items-center gap-1 ${sourceBadgeClass}`}
                      >
                        <Cloud className="w-3 h-3" />
                        {sourceLabel}
                      </span>
                      <div
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center group-hover:scale-105 transition-transform ${
                          creatorMode
                            ? 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                            : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        }`}
                      >
                        {creatorMode ? (
                          <Crown className="w-6 h-6" />
                        ) : (
                          <Lock className="w-6 h-6" />
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                        {creatorMode ? (
                          <>
                            <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
                            {isOpening ? 'Abriendo proyecto...' : 'Acceso de creador · Toca para abrir'}
                          </>
                        ) : (
                          <>
                            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                            Contenido cifrado · Toca para acceder
                          </>
                        )}
                      </span>
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-700 text-[10px] font-semibold text-neutral-300">
                        {vault.mode === 'drawing' ? 'Dibujo' : 'Animación 2D'}
                      </span>
                    </button>

                    <div className="p-4 flex flex-col gap-3 border-t border-neutral-800">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          disabled={isOpening}
                          onClick={() => {
                            if (creatorMode) {
                              void handleCreatorOpenVault(vault);
                            } else {
                              setUnlockModalState({ vault, mode: 'open' });
                            }
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{vault.publicName}</span>
                          </div>
                          <div className="text-xs text-neutral-400 mt-0.5 font-mono tabular-nums truncate">
                            {vault.mode === 'drawing'
                              ? `${vault.width}×${vault.height} · ${vault.layerCount} capas`
                              : `${vault.width}×${vault.height} · ${vault.frameCount} fot. · ${vault.fps} FPS`}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {vault.ownerAlias && (
                              <span className="text-[11px] text-emerald-300/85 truncate max-w-[160px]">
                                Dueño: {vault.ownerAlias}
                              </span>
                            )}
                            {isOwner && (
                              <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/35 text-[10px] font-semibold text-sky-300">
                                Creado por ti
                              </span>
                            )}
                          </div>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {vault.source !== 'cloud' && (
                          <button
                            type="button"
                            disabled={syncingVaultId === vault.id}
                            onClick={() => void handleSyncVaultToCloud(vault)}
                            className="p-2 bg-sky-500/15 hover:bg-sky-500/30 border border-sky-500/35 text-sky-300 rounded-xl min-h-[38px] min-w-[38px] flex items-center justify-center studio-interactive disabled:opacity-50"
                            title="Subir a la nube compartida para que tus amigos puedan buscarlo"
                          >
                            <UploadCloud className={`w-4 h-4 ${syncingVaultId === vault.id ? 'animate-pulse' : ''}`} />
                          </button>
                        )}
                        {canEditMeta && (
                          <button
                            type="button"
                            onClick={() => setEditingVault(vault)}
                            className="px-2.5 py-2 bg-sky-500/15 hover:bg-sky-500/30 border border-sky-500/35 text-sky-200 rounded-xl min-h-[38px] text-[11px] font-semibold flex items-center gap-1.5 studio-interactive"
                            title="Cambiar nombre público y contraseña"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Nombre y Clave</span>
                          </button>
                        )}
                        {creatorMode ? (
                          <button
                            type="button"
                            disabled={isOpening}
                            onClick={() => void handleCreatorOpenVault(vault)}
                            className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 rounded-xl min-h-[38px] text-xs font-bold flex items-center gap-1.5 studio-interactive disabled:opacity-60"
                            title="Abrir proyecto sin contraseña (Modo Creador)"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>{isOpening ? 'Abriendo...' : 'Abrir'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setUnlockModalState({ vault, mode: 'open' })}
                            className="px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-neutral-950 border border-emerald-500/40 rounded-xl min-h-[38px] text-xs font-bold flex items-center gap-1.5 studio-interactive"
                            title="Abrir con contraseña"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Acceder</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setUnlockModalState({ vault, mode: 'delete' })}
                            className="p-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-300 rounded-xl min-h-[38px] min-w-[38px] flex items-center justify-center studio-interactive"
                            title="Eliminar proyecto remoto cifrado"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
            </div>
          </HomeSectionBox>
        )}

        {/* JD Artwork Materials Carousel */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'materials') && (
          <HomeSectionBox
            id="home-section-materials"
            testId="home-section-materials"
            icon={<Sparkles className="w-4 h-4 text-sky-300" />}
            title="Materiales de JD Artwork"
            subtitle="Guarda materiales directo en la herramienta de Materiales del lienzo"
            badgeText="JD Artwork"
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'materials')}
            onToggle={() => handleToggleHomeBox('materials')}
          >
            <JdArtworkMaterialsCarousel
              firebaseUser={firebaseUser}
              creatorMode={creatorMode}
              unlockedThemesCount={unlockedIds.length}
              unlockedFontsCount={unlockedFontIds.length}
              glassMode={glassMode}
              embedded={true}
            />
          </HomeSectionBox>
        )}

        {/* How to Use Tools & Effects Visual Guide */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'guide') && (
          <HomeSectionBox
            id="home-section-guide"
            testId="home-section-guide"
            icon={<BookOpen className="w-4 h-4 text-amber-300" />}
            title="Cómo usar herramientas y efectos"
            subtitle="Guía visual paso a paso de dibujo, rig, animación y efectos"
            badgeText={`${GUIDE_CATALOG_ITEMS.length} guías`}
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'guide')}
            onToggle={() => handleToggleHomeBox('guide')}
          >
            <HowToGuideSection onOpenCreator={() => setCreatorOpen(true)} />
          </HomeSectionBox>
        )}

        {/* Suggested Community & Studio Resources */}
        {isHomeSectionVisibleForTab(homeOrganizer.activeTab, 'community') && (
          <HomeSectionBox
            id="home-section-community"
            testId="home-section-community"
            icon={
              glassMode === 'win7-aero' ? (
                <Win7UsersIcon className="w-4 h-4 shrink-0" />
              ) : (
                <Users className="w-4 h-4 text-sky-300" />
              )
            }
            title="Comunidad y Sugerencias"
            subtitle="Sugerencias rápidas y recursos para tus escenas en el estudio"
            badgeText="2 recursos"
            collapsible={homeOrganizer.activeTab === 'all'}
            expanded={isHomeSectionExpanded(homeOrganizer, 'community')}
            onToggle={() => handleToggleHomeBox('community')}
          >
            <div className="space-y-4">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Suggestion Card 1: Feedback & Animation Challenges */}
            <div className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-5 flex flex-col justify-between gap-4 studio-card-hover">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center icon-anim-float">
                  {glassMode === 'win7-aero' ? (
                    <Win7UsersIcon className="w-6 h-6" />
                  ) : (
                    <Users className="w-5 h-5" />
                  )}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Sugerencia · Showcase
                </div>
                <h3 className="text-sm font-bold text-neutral-100">Retos de Animación y WIPs</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Muestra tus escenas estilo anime, caricatura o bocetos frame a frame en los canales de feedback de la comunidad.
                </p>
              </div>
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3.5 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 min-h-[42px] studio-interactive"
              >
                Compartir en el Servidor
                <ExternalLink className="w-3.5 h-3.5 text-neutral-300 icon-anim-play" />
              </a>
            </div>

            {/* Suggestion Card 2: Pro Animation Styles & 3D References */}
            <div className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-5 flex flex-col justify-between gap-4 studio-card-hover">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center icon-anim-float">
                  <Sparkles className="w-5 h-5 icon-anim-spark" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Sugerencia · Estudio Pro
                </div>
                <h3 className="text-sm font-bold text-neutral-100">Escena Anime 24 FPS + 3D</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Abre un lienzo 1920×1080 listo para pinceles Sakuga, rotación 3D→2D, caricatura y referencias 3D articulables.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProjectMode('animation');
                  setProjectName('Escena Anime 24 FPS');
                  setWidth(1920);
                  setHeight(1080);
                  setDpi(150);
                  setFps(24);
                  setInitialFrames(6);
                  setSelectedPresetId('custom');
                  setCreatorOpen(true);
                }}
                className="w-full px-3.5 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-neutral-100 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 min-h-[42px] studio-interactive"
              >
                <Layers className="w-3.5 h-3.5 text-neutral-300 icon-anim-spark" />
                Crear Escena Pro
              </button>
            </div>
          </div>
            </div>
          </HomeSectionBox>
        )}
      </main>

      {/* Deployed Creator Invitation Cards Overlay triggered by top-left "!" button */}
      {inviteDrawerOpen && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setInviteDrawerOpen(false)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-start justify-start p-3 sm:p-6 pt-[74px] sm:pt-[84px] overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Tarjetas de invitación del servidor"
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-4xl p-4 sm:p-5 space-y-4 shadow-2xl studio-modal-content"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-blue-600 border border-white/60 text-white font-black text-sm flex items-center justify-center shrink-0">
                  !
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-white truncate">
                    {publishedInvites.length > 1
                      ? `Tarjetas de Invitación (${publishedInvites.length})`
                      : 'Tarjeta de Invitación de la Comunidad'}
                  </h2>
                  <p className="text-[11px] text-neutral-300/80 truncate">
                    Invitaciones oficiales publicadas en el servidor
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {creatorMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setInviteDrawerOpen(false);
                      window.dispatchEvent(new CustomEvent('jdstudio-open-invite-editor'));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-400/60 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                    <span>Editar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInviteDrawerOpen(false)}
                  aria-label="Cerrar tarjetas de invitación"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {(publishedInvites.length > 0 ? publishedInvites : [DEFAULT_COMMUNITY_INVITE_DRAFT]).map(
                (invite, idx) => {
                  const key =
                    'id' in invite && typeof invite.id === 'string'
                      ? invite.id
                      : `default-invite-${idx}`;
                  const maxWidthPx = Math.round(
                    440 * Math.max(0.7, Math.min(1.35, invite.cardScale))
                  );
                  return (
                    <div
                      key={key}
                      className={`w-full ${
                        (publishedInvites.length <= 1) ? 'md:col-span-2 flex justify-center' : ''
                      }`}
                    >
                      <div
                        className="w-full max-w-full"
                        style={{ maxWidth: `min(100%, ${maxWidthPx}px)` }}
                      >
                        <CommunityInviteCard invite={invite} />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Bottom Legal / Copyright Bar */}
      <footer
        className={`relative z-10 border-t border-neutral-800/80 bg-neutral-950/90 safe-pb ${
          glassMode === 'win7-aero' ? 'pb-12 sm:pb-12' : ''
        }`}
      >
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 md:px-10 py-3 flex justify-center">
          <button
            type="button"
            onClick={() => setLegalFullscreenOpen(true)}
            className="px-3.5 py-2 rounded-xl text-[11px] sm:text-xs text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900 border border-transparent hover:border-neutral-800 transition-colors flex items-center justify-center gap-2 text-center cursor-pointer studio-interactive"
            title="Ver políticas de privacidad, normas de comunidad y detalles de la app"
          >
            {glassMode === 'win7-aero' ? (
              <Win7UacShieldIcon className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            )}
            <span>2026 • Derechos de autor: Jonasdev enterprise JD studio animation pro</span>
          </button>
        </div>
      </footer>

      {/* CREATE CANVAS MODAL (Portal to document.body so it always centers in viewport) */}
      {creatorOpen && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setCreatorOpen(false)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-neutral-100">Crear Nuevo Lienzo</h2>
                <p className="text-xs text-neutral-300/80">
                  {activeFolder
                    ? `Se guardará dentro de la carpeta "${activeFolder.name}"`
                    : 'Elige tamaño, resolución y fotogramas por segundo'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 studio-interactive"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-5 touch-scroll-y flex-1 min-h-0">
              {/* Studio Mode Selector */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Modo de estudio
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectMode('animation');
                      if (projectName === 'Nuevo Dibujo') setProjectName('Nueva Animación');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all min-h-[58px] flex items-center gap-2.5 ${
                      projectMode === 'animation'
                        ? 'bg-neutral-700/70 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <Film className="w-4 h-4 text-neutral-200 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Animación 2D</div>
                      <div className="text-[10px] text-neutral-400">Con fotogramas y video</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProjectMode('drawing');
                      if (projectName === 'Nueva Animación') setProjectName('Nuevo Dibujo');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all min-h-[58px] flex items-center gap-2.5 ${
                      projectMode === 'drawing'
                        ? 'bg-neutral-700/70 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <Pencil className="w-4 h-4 text-neutral-200 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Solo Dibujo</div>
                      <div className="text-[10px] text-neutral-400">Sin línea de tiempo ni frames</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Nombre del proyecto
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-neutral-100 focus:outline-none focus:border-neutral-400"
                  placeholder={projectMode === 'drawing' ? 'Ej. Retrato o boceto' : 'Ej. Mi escena animada'}
                />
              </div>

              {/* Presets */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Plantilla de tamaño
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CANVAS_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => applyPreset(preset)}
                      className={`p-3 rounded-xl border text-left transition-all min-h-[56px] ${
                        selectedPresetId === preset.id
                          ? 'bg-neutral-700/70 border-neutral-400 text-white'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{preset.name}</div>
                      <div className="text-[11px] font-mono text-neutral-400 tabular-nums mt-0.5">
                        {preset.width}×{preset.height}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Dimensions + Orientation Swap */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-neutral-300">
                    Dimensiones (px)
                  </label>
                  <button
                    type="button"
                    onClick={handleSwapOrientation}
                    className="text-xs font-medium text-neutral-200 hover:text-white flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-neutral-800 border border-neutral-700"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Girar {width > height ? 'a Vertical' : 'a Horizontal'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-neutral-400 block mb-1">Ancho</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={width}
                      onChange={(e) => {
                        setWidth(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-100 focus:outline-none focus:border-neutral-400"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-neutral-400 block mb-1">Alto</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={height}
                      onChange={(e) => {
                        setHeight(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-100 focus:outline-none focus:border-neutral-400"
                    />
                  </div>
                </div>
              </div>

              {/* Resolution DPI & FPS */}
              <div className={`grid gap-4 ${projectMode === 'drawing' || screen.isCompactWidth ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    Resolución (DPI)
                  </label>
                  <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                    {[72, 150, 300].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setDpi(val)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                          dpi === val ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-neutral-300">
                        Velocidad (FPS · 1–60)
                      </label>
                      <EditableNumericBadge
                        value={fps}
                        min={1}
                        max={60}
                        suffix=" fps"
                        showSteppers
                        ariaLabel="Velocidad inicial en FPS (1 a 60)"
                        onChange={(val) => setFps(val)}
                      />
                    </div>
                    <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      {[8, 12, 24, 30, 60].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setFps(val)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            fps === val ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Paper Color & Initial Frames */}
              <div className={`grid gap-4 ${projectMode === 'drawing' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    Color de lienzo
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PAPER_COLORS.map((c) => {
                      const isTransparent = c.value === 'transparent';
                      return (
                        <button
                          type="button"
                          key={c.value}
                          onClick={() => setPaperColor(c.value)}
                          className={`py-2 px-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 min-h-[42px] ${
                            paperColor === c.value
                              ? 'border-neutral-400 bg-neutral-700/70 text-white'
                              : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-neutral-500 shrink-0"
                            style={
                              isTransparent
                                ? {
                                    backgroundImage:
                                      'linear-gradient(45deg, #525252 25%, transparent 25%), linear-gradient(-45deg, #525252 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #525252 75%), linear-gradient(-45deg, transparent 75%, #525252 75%)',
                                    backgroundSize: '8px 8px',
                                    backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                                    backgroundColor: '#262626',
                                  }
                                : { backgroundColor: c.value }
                            }
                          />
                          <span className="truncate">{c.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-neutral-300">
                        Fotogramas iniciales
                      </label>
                      <EditableNumericBadge
                        value={initialFrames}
                        min={1}
                        suffix=" fot."
                        showSteppers
                        ariaLabel="Cantidad de fotogramas iniciales (ilimitado)"
                        onChange={(val) => setInitialFrames(val)}
                      />
                    </div>
                    <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      {[1, 3, 6, 12, 24].map((count) => (
                        <button
                          type="button"
                          key={count}
                          onClick={() => setInitialFrames(count)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            initialFrames === count ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer CTA */}
            <div className="p-5 border-t border-white/10 frosted-matte-subtle shrink-0">
              <button
                type="submit"
                className="w-full py-3.5 bg-neutral-200 hover:bg-white active:scale-[0.99] text-neutral-950 text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-black/30"
              >
                <Check className="w-5 h-5" />
                Crear Lienzo ({width} × {height} px)
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* HOME CONFIGURATION MODAL (UI Theme + Device Storage & Native APK) */}
      {glassMenuOpen && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setGlassMenuOpen(false)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-lg max-h-[88dvh] shadow-2xl overflow-hidden flex flex-col studio-modal-content"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-neutral-100">
                  {glassMode === 'win7-aero' ? (
                    <Win7GadgetClockIcon className="w-5 h-5" />
                  ) : (
                    <Settings className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Configuración de Inicio</h3>
                  <p className="text-[11px] text-neutral-300/80">
                    Apariencia, cuenta y almacenamiento
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGlassMenuOpen(false)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 studio-interactive"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="px-4 pt-3 pb-2 border-b border-white/10 shrink-0">
              <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setSettingsTab('appearance')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    settingsTab === 'appearance'
                      ? 'bg-neutral-200 text-neutral-950 shadow'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {glassMode === 'win7-aero' ? (
                    <Win7OrbFlagIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Palette className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">Aspecto</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('account')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    settingsTab === 'account'
                      ? 'bg-[#c92a7e] text-white border border-[#93c5fd]/55 shadow'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {glassMode === 'win7-aero' ? (
                    <Win7UsersIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <User className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">Perfil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('storage')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    settingsTab === 'storage'
                      ? 'bg-emerald-400 text-neutral-950 shadow'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {glassMode === 'win7-aero' ? (
                    <Win7MonitorIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <HardDrive className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">Datos</span>
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4 touch-scroll-y flex-1 min-h-0">
              {settingsTab === 'appearance' ? (
                <>
              <div className="rounded-2xl bg-neutral-900/75 border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">
                        Abrir en pantalla completa
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug mt-0.5">
                        Al instalar JD studio en tu teléfono, se abre ocultando la barra del navegador y del sistema.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoFullscreen}
                    onClick={() => setAutoFullscreen(!autoFullscreen)}
                    className={`relative shrink-0 w-11 h-6 rounded-full transition-colors border ${
                      autoFullscreen
                        ? 'bg-emerald-500 border-emerald-400'
                        : 'bg-neutral-800 border-neutral-600'
                    }`}
                    title={autoFullscreen ? 'Desactivar pantalla completa automática' : 'Activar pantalla completa automática'}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        autoFullscreen ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (document.fullscreenElement) {
                        void exitFullscreenNow();
                      } else {
                        void enterFullscreenNow();
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white transition-colors"
                  >
                    Probar pantalla completa ahora
                  </button>
                </div>
              </div>

              <RedeemThemeTokenBox />

              <div className="space-y-2.5">
                {UI_GLASS_MODES.filter(
                  (g) => !isUnlockableThemeId(g.id) || isThemeUnlocked(g.id as UnlockableThemeId)
                ).map((g) => {
                  const active = glassMode === g.id;
                  const unlockedSpecial = isUnlockableThemeId(g.id);
                  const previewStyle = getGlassModePreviewStyle(g.id, glassColor, glassBlur);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      data-testid={`theme-option-${g.id}`}
                      onClick={() => setGlassMode(g.id)}
                      className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center gap-3.5 studio-interactive ${
                        active
                          ? 'bg-white/12 border-white/45 text-white shadow-lg'
                          : 'bg-black/25 border-white/10 text-neutral-200 hover:border-white/25'
                      }`}
                    >
                      <div
                        className="w-16 h-11 rounded-xl border shrink-0 flex items-center justify-center"
                        style={previewStyle}
                      >
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            g.id === 'diamond'
                              ? 'text-slate-900 bg-white/55'
                              : 'text-white bg-black/55 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]'
                          }`}
                        >
                          {g.shortLabel}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5 flex-wrap">
                          <span>{g.label}</span>
                          {unlockedSpecial && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/45 text-[10px] font-bold text-amber-200">
                              {creatorMode ? 'Creador' : 'Reclamado'}
                            </span>
                          )}
                          {!unlockedSpecial && g.isNew && (
                            <span className="px-1.5 py-0.5 rounded-md bg-cyan-400/25 border border-cyan-200/60 text-[10px] font-bold text-cyan-100">
                              Público · Gratis
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-300/80 leading-snug mt-0.5">
                          {g.franchise ? `${g.franchise} · ` : ''}
                          {g.description}
                        </div>
                      </div>
                      {active && (
                        <div className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-950 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {(glassMode === 'custom-image' || isThemeUnlocked('custom-image')) && (
                <CustomThemeImageControl
                  compact
                  onImageApplied={() => setGlassMode('custom-image')}
                />
              )}

              <UnlockedFontsShowcase />

              {glassMode === 'frosted' && <LiquidGlassAquaticPreview blurPx={glassBlur} />}

              {/* Glass Blur Intensity */}
              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    Nivel de desenfoque
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-neutral-200 bg-black/30 px-2 py-0.5 rounded-md border border-white/10 tabular-nums">
                      {isFlatUiGlassMode(glassMode)
                        ? glassMode === 'nocturnal'
                          ? 'Desactivado (Nocturno)'
                          : 'Desactivado (Plano)'
                        : `${glassBlur} px`}
                    </span>
                    {!isFlatUiGlassMode(glassMode) && glassBlur !== DEFAULT_UI_GLASS_BLUR && (
                      <button
                        type="button"
                        onClick={() => setGlassBlur(DEFAULT_UI_GLASS_BLUR)}
                        className="text-[11px] text-neutral-200 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 px-2 py-0.5 rounded-lg flex items-center gap-1 studio-interactive"
                        title="Restaurar desenfoque"
                      >
                        <RotateCcw className="w-3 h-3" />
                        24px
                      </button>
                    )}
                  </div>
                </div>

                {isFlatUiGlassMode(glassMode) ? (
                  <p className="text-[11px] text-neutral-400 leading-snug">
                    {glassMode === 'nocturnal'
                      ? 'El tema Nocturno Pastel usa un fondo oscuro y plano sin desenfoque.'
                      : 'El modo Clásico Plano usa superficies sólidas sin desenfoque ni efectos de vidrio.'}
                  </p>
                ) : (
                  <>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={1}
                      value={glassBlur}
                      onChange={(e) => setGlassBlur(Number(e.target.value))}
                      className="w-full studio-slider"
                      aria-label="Nivel de desenfoque"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'Suave', val: 10 },
                        { label: 'Medio', val: 24 },
                        { label: 'Intenso', val: 38 },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() => setGlassBlur(p.val)}
                          className={`py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                            glassBlur === p.val
                              ? 'bg-neutral-200 text-neutral-950 border-white'
                              : 'bg-black/25 text-neutral-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {p.label} ({p.val}px)
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Glass Color Tint Palette */}
              <div className="pt-3 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-neutral-200" />
                    <span className="text-xs font-bold text-white">
                      {isFlatUiGlassMode(glassMode) ? 'Color base de la UI' : 'Color del vidrio'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono uppercase text-neutral-300 bg-black/30 px-2 py-0.5 rounded-md border border-white/10">
                      {glassColor}
                    </span>
                    {glassColor !== DEFAULT_UI_GLASS_COLOR && (
                      <button
                        type="button"
                        onClick={() => setGlassColor(DEFAULT_UI_GLASS_COLOR)}
                        className="text-[11px] text-neutral-200 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 px-2 py-0.5 rounded-lg flex items-center gap-1 studio-interactive"
                        title="Restaurar gris original"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Gris
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {UI_GLASS_COLOR_PRESETS.map((preset) => {
                    const isSelected = glassColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => setGlassColor(preset.hex)}
                        title={preset.label}
                        className={`h-10 rounded-xl border flex items-center justify-center transition-all studio-interactive ${
                          isSelected
                            ? 'border-white ring-2 ring-white/40 scale-[1.04]'
                            : 'border-white/20 hover:border-white/45'
                        }`}
                        style={{
                          backgroundColor: preset.hex,
                          backgroundImage:
                            'linear-gradient(150deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 55%, rgba(0,0,0,0.28) 100%)',
                        }}
                      >
                        {isSelected && (
                          <Check className="w-4 h-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <label className="w-full p-2.5 rounded-xl bg-black/30 hover:bg-black/40 border border-white/15 flex items-center justify-between gap-3 cursor-pointer studio-interactive">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg border border-white/35 shrink-0 shadow-inner"
                      style={{
                        background:
                          'conic-gradient(from 90deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        Elegir color personalizado
                      </div>
                      <div className="text-[10px] text-neutral-300/80 truncate">
                        Toca para abrir el selector libre de color
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="w-6 h-6 rounded-full border border-white/40 shadow"
                      style={{ backgroundColor: glassColor }}
                    />
                    <input
                      type="color"
                      value={glassColor}
                      onChange={(e) => setGlassColor(e.target.value)}
                      className="sr-only"
                      aria-label="Selector libre de color del vidrio"
                    />
                  </div>
                </label>
              </div>
                </>
              ) : settingsTab === 'account' ? (
                <AccountProfileSettingsPanel
                  user={firebaseUser}
                  profile={myPublicProfile}
                  profileLoading={myProfileLoading}
                  onConnectAccount={() => {
                    setGlassMenuOpen(false);
                    void handleToggleGoogleCloud();
                  }}
                  onSignOut={async () => {
                    setGlassMenuOpen(false);
                    await signOutFirebase();
                  }}
                />
              ) : (
                <div className="space-y-4">
                  {/* Storage Backend Card */}
                  <div className="bg-black/35 border border-white/10 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-2">
                        <HardDrive className="w-4 h-4 text-emerald-400" />
                        Estado del almacenamiento actual
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-200 border border-emerald-500/35">
                        {storageDiagnostics?.backend === 'capacitor-native'
                          ? 'App Nativa (Disco Real)'
                          : 'IndexedDB Persistente'}
                      </span>
                    </div>

                    <div className="text-xs text-neutral-300 space-y-1">
                      <div>
                        <span className="text-neutral-400">Ruta / Motor: </span>
                        <span className="font-mono text-[11px] text-neutral-100">
                          {storageDiagnostics?.directoryLabel || 'Detectando...'}
                        </span>
                      </div>
                      {storageDiagnostics && storageDiagnostics.backend !== 'capacitor-native' && (
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono tabular-nums text-neutral-300">
                          <span>
                            Usado:{' '}
                            {(storageDiagnostics.usageBytes / (1024 * 1024)).toFixed(2)} MB
                          </span>
                          {storageDiagnostics.quotaBytes > 0 && (
                            <span>
                              Cuota disp.:{' '}
                              {(storageDiagnostics.quotaBytes / (1024 * 1024 * 1024)).toFixed(2)} GB
                            </span>
                          )}
                          <span
                            className={
                              storageDiagnostics.persisted ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            {storageDiagnostics.persisted
                              ? 'Persistencia protegida'
                              : 'Persistencia estándar'}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleExportAllToDevice}
                      disabled={projects.length === 0}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 border border-neutral-600 text-xs font-semibold text-white flex items-center justify-center gap-2 studio-interactive"
                    >
                      <FolderOutput className="w-4 h-4 text-emerald-300" />
                      Exportar los {projects.length} proyectos a{' '}
                      {isNativeAppRuntime() ? 'Documents/JDstudio' : 'archivos locales (.json)'}
                    </button>
                  </div>

                  {/* Cloud Server URL for Native APK */}
                  <div className="bg-black/35 border border-white/10 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-sky-300" />
                      <h4 className="text-xs font-bold text-white">
                        Servidor en la Nube para App Nativa (.apk)
                      </h4>
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      Si compilas la app Android (.apk), escribe aquí la URL de tu servidor (por ejemplo Render) para que Gyx Ai y el buscador público de proyectos remotos cifrados funcionen dentro de la app instalada. Déjalo vacío en el navegador web.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={serverBaseInput}
                        onChange={(e) => setServerBaseInput(e.target.value)}
                        placeholder="https://tu-jdstudio.onrender.com"
                        className="flex-1 bg-neutral-950 border border-neutral-800 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder:text-neutral-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAndTestServer}
                        disabled={serverTestStatus.state === 'testing'}
                        className="px-4 py-2.5 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap studio-interactive"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            serverTestStatus.state === 'testing' ? 'animate-spin' : ''
                          }`}
                        />
                        Guardar y Probar
                      </button>
                    </div>

                    {serverTestStatus.message && (
                      <div
                        className={`text-[11px] px-3 py-2 rounded-xl border ${
                          serverTestStatus.state === 'ok'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                            : serverTestStatus.state === 'error'
                            ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                        }`}
                      >
                        {serverTestStatus.message}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-white/10 frosted-matte-subtle shrink-0 flex items-center gap-2">
              <button
                type="button"
                onClick={() => importFileInputRef.current?.click()}
                className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-neutral-100 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap studio-interactive"
                title="Importar proyecto .jd o respaldo .json"
              >
                {glassMode === 'win7-aero' ? (
                  <Win7GlobeIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <Upload className="w-4 h-4 text-sky-300 shrink-0 icon-anim-home" />
                )}
                <span>Importar .jd / .json</span>
              </button>
              <input
                ref={importFileInputRef}
                type="file"
                accept=".jd,.json,application/json"
                className="hidden"
                aria-label="Seleccionar archivo .jd o .json para importar"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleImportJdOrJsonFile(file);
                    setGlassMenuOpen(false);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => setGlassMenuOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 studio-interactive"
              >
                <Check className="w-4 h-4" />
                Listo
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* CREATE / EDIT FOLDER MODAL */}
      {folderModal && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setFolderModal(null)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
        >
          <form
            onSubmit={handleSaveFolderModal}
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-md flex flex-col shadow-2xl overflow-hidden studio-modal-content"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl border flex items-center justify-center"
                  style={{
                    backgroundColor: `${folderColorInput}20`,
                    borderColor: `${folderColorInput}55`,
                    color: folderColorInput,
                  }}
                >
                  <FolderPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {folderModal.mode === 'edit' ? 'Editar Carpeta' : 'Nueva Carpeta'}
                  </h3>
                  <p className="text-[11px] text-neutral-300/80">
                    Organiza tus dibujos y animaciones en Inicio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFolderModal(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
                  Nombre de la carpeta
                </label>
                <input
                  type="text"
                  autoFocus
                  value={folderNameInput}
                  onChange={(e) => setFolderNameInput(e.target.value)}
                  placeholder="Ej. Personajes, Fondos, Escena 1..."
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-2">
                  Color identificador
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {FOLDER_COLOR_PRESETS.map((preset) => {
                    const selected = folderColorInput.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setFolderColorInput(preset.hex)}
                        title={preset.label}
                        className={`h-10 rounded-xl border flex items-center justify-center transition-transform ${
                          selected
                            ? 'border-white scale-105 ring-2 ring-white/30'
                            : 'border-white/15 hover:border-white/40'
                        }`}
                        style={{ backgroundColor: `${preset.hex}25` }}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/30"
                          style={{ backgroundColor: preset.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderModal(null)}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold min-h-[40px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold min-h-[40px] flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                {folderModal.mode === 'edit' ? 'Guardar Cambios' : 'Crear Carpeta'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* DELETE FOLDER CONFIRM MODAL */}
      {confirmDeleteFolder && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setConfirmDeleteFolder(null)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl studio-modal-content"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-white">
                ¿Eliminar "{confirmDeleteFolder.name}"?
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Los dibujos y animaciones dentro de esta carpeta no se eliminarán; se moverán automáticamente de vuelta a Inicio.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteFolder(null)}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold min-h-[40px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFolder(confirmDeleteFolder.id);
                  setConfirmDeleteFolder(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold min-h-[40px]"
              >
                Eliminar Carpeta
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MOVE PROJECT TO FOLDER MODAL */}
      {moveModalProject && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setMoveModalProjectId(null)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-md max-h-[85dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  Mover "{moveModalProject.name}"
                </h3>
                <p className="text-[11px] text-neutral-300/80">
                  Elige una carpeta o devuélvelo a Inicio
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveModalProjectId(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 touch-scroll-y flex-1 min-h-0">
              {/* Root / Inicio option */}
              <button
                type="button"
                onClick={() => {
                  onMoveProjectToFolder(moveModalProject.id, null);
                  setMoveModalProjectId(null);
                }}
                className={`w-full px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
                  !moveModalProject.folderId || !folderIdsSet.has(moveModalProject.folderId)
                    ? 'bg-sky-500/15 border-sky-400/60 text-white'
                    : 'bg-neutral-900/80 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                    <ArrowLeft className="w-4 h-4 text-neutral-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">Inicio (Sin carpeta)</div>
                    <div className="text-[11px] text-neutral-400">Visible en la galería principal</div>
                  </div>
                </div>
                {(!moveModalProject.folderId || !folderIdsSet.has(moveModalProject.folderId)) && (
                  <Check className="w-4 h-4 text-sky-400 shrink-0" />
                )}
              </button>

              {folders.map((folder) => {
                const isCurrent = moveModalProject.folderId === folder.id;
                const count = (projectsByFolder[folder.id] || []).length;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      onMoveProjectToFolder(moveModalProject.id, folder.id);
                      setMoveModalProjectId(null);
                    }}
                    className={`w-full px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      isCurrent
                        ? 'bg-sky-500/15 border-sky-400/60 text-white'
                        : 'bg-neutral-900/80 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${folder.color}20`,
                          borderColor: `${folder.color}55`,
                          color: folder.color,
                        }}
                      >
                        <Folder className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{folder.name}</div>
                        <div className="text-[11px] text-neutral-400 tabular-nums">
                          {count} {count === 1 ? 'elemento' : 'elementos'}
                        </div>
                      </div>
                    </div>
                    {isCurrent && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                  </button>
                );
              })}

              {/* Quick Create Folder + Move */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <label className="block text-[11px] font-semibold text-neutral-300">
                  O crea una carpeta nueva y muévelo ahí
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFolderInMoveName}
                    onChange={(e) => setNewFolderInMoveName(e.target.value)}
                    placeholder="Nombre de nueva carpeta..."
                    className="flex-1 bg-neutral-950 border border-neutral-800 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white placeholder:text-neutral-500 outline-none"
                  />
                  <button
                    type="button"
                    disabled={!newFolderInMoveName.trim()}
                    onClick={() => {
                      const trimmed = newFolderInMoveName.trim();
                      if (!trimmed) return;
                      const created = onCreateFolder(trimmed, '#38bdf8');
                      onMoveProjectToFolder(moveModalProject.id, created.id);
                      setNewFolderInMoveName('');
                      setMoveModalProjectId(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-neutral-200 hover:bg-white disabled:opacity-40 text-neutral-950 text-xs font-bold whitespace-nowrap min-h-[38px]"
                  >
                    Crear y Mover
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ADD EXISTING PROJECTS INTO OPEN FOLDER MODAL */}
      {addExistingToFolderOpen && activeFolder && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setAddExistingToFolderOpen(false)}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-lg max-h-[85dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  Mover a "{activeFolder.name}"
                </h3>
                <p className="text-[11px] text-neutral-300/80">
                  Toca cualquier dibujo o animación para traerlo a esta carpeta
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddExistingToFolderOpen(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 touch-scroll-y flex-1 min-h-0">
              {projectsEligibleForActiveFolder.length === 0 ? (
                <div className="py-8 text-center text-xs text-neutral-400">
                  Todos tus dibujos y animaciones ya están dentro de esta carpeta.
                </div>
              ) : (
                projectsEligibleForActiveFolder.map((proj) => {
                  const originFolder = proj.folderId
                    ? folders.find((f) => f.id === proj.folderId)
                    : null;
                  return (
                    <div
                      key={proj.id}
                      className="bg-neutral-900/85 border border-neutral-800 rounded-2xl p-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-11 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center overflow-hidden shrink-0">
                          {thumbnails[proj.id] ? (
                            <img
                              src={thumbnails[proj.id]}
                              alt={proj.name}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="w-6 h-4 bg-white/80 rounded-sm" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{proj.name}</div>
                          <div className="text-[11px] text-neutral-400 truncate">
                            {proj.mode === 'drawing' ? 'Solo Dibujo' : `${proj.frames.length} fot. · ${proj.fps} FPS`}
                            {originFolder ? ` · En "${originFolder.name}"` : ' · En Inicio'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onMoveProjectToFolder(proj.id, activeFolder.id)}
                        className="px-3 py-2 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 min-h-[38px]"
                      >
                        <FolderInput className="w-3.5 h-3.5" />
                        <span>Mover aquí</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-white/10 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setAddExistingToFolderOpen(false)}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold min-h-[40px]"
              >
                Listo
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* PRIVATE ENCRYPTED PROJECT MODALS */}
      <CreatePrivateVaultModal
        open={createPrivateOpen}
        onClose={() => {
          setCreatePrivateOpen(false);
          setCreatePrivateSourceId(null);
        }}
        existingProjects={projects}
        preselectedSourceProjectId={createPrivateSourceId}
        onCreated={(session, options) => {
          if (options.removeSourceProjectId) {
            onDeleteProject(options.removeSourceProjectId);
          }
          void refreshPrivateVaults(privateSearchQuery, true);
          if (options.openImmediately) {
            onOpenPrivateSession(session);
          }
        }}
      />

      <UnlockPrivateVaultModal
        vault={unlockModalState?.vault || null}
        mode={unlockModalState?.mode || 'open'}
        legacyMigrationHint={Boolean(unlockModalState?.legacyMigrationHint)}
        onClose={() => setUnlockModalState(null)}
        onUnlocked={(session) => onOpenPrivateSession(session)}
        onDeleted={(vaultId) => {
          setPrivateVaults((prev) => prev.filter((v) => v.id !== vaultId));
        }}
      />

      <EditPrivateVaultModal
        vault={editingVault}
        isCreatorMode={creatorMode}
        onClose={() => setEditingVault(null)}
        onUpdated={(updatedSummary) => {
          setPrivateVaults((prev) =>
            prev.map((v) => (v.id === updatedSummary.id ? updatedSummary : v))
          );
          void refreshPrivateVaults(privateSearchQuery, true);
        }}
      />

      {/* FULLSCREEN LEGAL, PRIVACY & COMMUNITY MODAL */}
      <LegalInfoFullscreenModal
        open={legalFullscreenOpen}
        onClose={() => setLegalFullscreenOpen(false)}
      />

      {/* TIKTOK COMMUNITY FEED MODAL */}
      <TikTokFeedModal
        isOpen={tiktokFeedOpen}
        onClose={() => setTikTokFeedOpen(false)}
        currentProject={null}
        savedProjects={projects}
        onImportProject={onSaveProjectCopy}
      />
    </div>
  );
};
