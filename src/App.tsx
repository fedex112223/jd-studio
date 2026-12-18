/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { createStarterProjects } from './data/presets';
import { Project, ProjectFolder, ProjectMode, UnlockedPrivateSession } from './types/animation';
import { HomeView } from './components/HomeView';
import { AnimationStudio } from './components/AnimationStudio';
import { AccessOnboardingGate } from './components/AccessOnboardingGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SeasonalThemeOverlay } from './components/SeasonalThemeOverlay';
import { CreatorThemePanels } from './components/CreatorThemePanels';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useFirebaseAuthState } from './utils/firebaseClient';
import { useUiGlassMode } from './utils/uiGlassTheme';
import { updatePrivateVaultContent } from './utils/privateVaultApi';
import {
  deleteProjectFromDevice,
  loadFoldersFromDevice,
  loadStoredProjectsFromDevice,
  saveFoldersToDevice,
  saveProjectToDevice,
} from './utils/deviceStorage';

const LEGACY_STORAGE_KEY = 'animatestudio_projects_v1';
const LEGACY_FOLDERS_KEY = 'jdstudio_project_folders_v1';
const INSTALL_STEP_ACK_PREFIX = 'jdstudio_install_step_done_v1:';

function readInstallStepAcknowledged(uid: string | null | undefined): boolean {
  if (!uid) return false;
  try {
    return localStorage.getItem(`${INSTALL_STEP_ACK_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

function writeInstallStepAcknowledged(uid: string): void {
  try {
    localStorage.setItem(`${INSTALL_STEP_ACK_PREFIX}${uid}`, '1');
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function loadInitialProjectsFast(): Project[] {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback to starter projects
  }
  return createStarterProjects();
}

function loadInitialFoldersFast(): ProjectFolder[] {
  try {
    const raw = localStorage.getItem(LEGACY_FOLDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // fallback to empty folders list
  }
  return [];
}

export default function App() {
  const [glassMode] = useUiGlassMode();
  const { user, authReady, emailVerified } = useFirebaseAuthState();
  const {
    isInstalled,
    isInstallable,
    isIOS,
    isInIframe,
    install,
    recheckInstalled,
  } = usePWAInstall();
  const [installAckUid, setInstallAckUid] = useState<string | null>(() =>
    readInstallStepAcknowledged(user?.uid) ? (user?.uid ?? null) : null
  );
  const [sawInstallStepUid, setSawInstallStepUid] = useState<string | null>(null);
  const [enteredFromGateUid, setEnteredFromGateUid] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>(loadInitialProjectsFast);
  const [folders, setFolders] = useState<ProjectFolder[]>(loadInitialFoldersFast);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [unlockedPrivateSession, setUnlockedPrivateSession] =
    useState<UnlockedPrivateSession | null>(null);
  const [privateSaving, setPrivateSaving] = useState<boolean>(false);
  const [privateClosing, setPrivateClosing] = useState<boolean>(false);

  const privateSessionRef = useRef<UnlockedPrivateSession | null>(null);
  privateSessionRef.current = unlockedPrivateSession;
  const activeProjectIdRef = useRef<string | null>(null);
  activeProjectIdRef.current = activeProjectId;
  const privateSaveTimerRef = useRef<number | null>(null);
  const privateSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const closingPrivateRef = useRef<boolean>(false);
  const deviceHydratedRef = useRef<boolean>(false);

  // Hydrate projects & folders from real device storage (Capacitor Filesystem or persistent IndexedDB)
  useEffect(() => {
    let active = true;
    (async () => {
      const [stored, storedFolders] = await Promise.all([
        loadStoredProjectsFromDevice(),
        loadFoldersFromDevice(),
      ]);
      if (!active) return;
      if (stored && stored.length > 0) {
        setProjects(stored);
      } else {
        const starters = loadInitialProjectsFast();
        for (const p of starters) {
          await saveProjectToDevice(p);
        }
      }
      if (storedFolders) {
        setFolders(storedFolders);
      }
      deviceHydratedRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  // Android / native hardware Back button handling
  useEffect(() => {
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('backButton', () => {
        if (privateSessionRef.current) {
          void handleClosePrivateSession();
          return;
        }
        if (activeProjectIdRef.current) {
          setActiveProjectId(null);
          return;
        }
        void CapacitorApp.exitApp();
      })
        .then((handle) => {
          listenerHandle = handle;
        })
        .catch(() => {
          // ignore on unsupported WebViews
        });
    }
    return () => {
      if (listenerHandle) {
        void listenerHandle.remove();
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (privateSaveTimerRef.current) {
        window.clearTimeout(privateSaveTimerRef.current);
      }
    };
  }, []);

  // Sync per-user install acknowledgment & clear active workspace on sign-out
  useEffect(() => {
    if (!user) {
      setInstallAckUid(null);
      setSawInstallStepUid(null);
      setEnteredFromGateUid(null);
      if (authReady) {
        if (privateSaveTimerRef.current) {
          window.clearTimeout(privateSaveTimerRef.current);
          privateSaveTimerRef.current = null;
        }
        privateSessionRef.current = null;
        setUnlockedPrivateSession(null);
        setActiveProjectId(null);
        setPrivateSaving(false);
        setPrivateClosing(false);
        closingPrivateRef.current = false;
      }
      return;
    }

    const acked = readInstallStepAcknowledged(user.uid);
    setInstallAckUid(acked ? user.uid : null);
    if (emailVerified && !isInstalled && !acked) {
      setSawInstallStepUid(user.uid);
    }
  }, [user, authReady, emailVerified, isInstalled]);

  const installAcknowledged = Boolean(
    user && (installAckUid === user.uid || readInstallStepAcknowledged(user.uid))
  );

  const isLocalVerificationAutostart =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const needsAccessGate =
    !isLocalVerificationAutostart &&
    (!authReady ||
      !user ||
      !emailVerified ||
      (!isInstalled && !installAcknowledged) ||
      (sawInstallStepUid === user.uid && enteredFromGateUid !== user.uid));

  const handleCompleteOnboarding = () => {
    if (!user) return;
    writeInstallStepAcknowledged(user.uid);
    setInstallAckUid(user.uid);
    setEnteredFromGateUid(user.uid);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  const handleCreateProject = (config: {
    name: string;
    mode: ProjectMode;
    width: number;
    height: number;
    dpi: number;
    fps: number;
    paperColor: string;
    initialFrames: number;
    folderId?: string | null;
  }) => {
    const newId = `proj-${Date.now()}`;
    const frameCount = config.mode === 'drawing' ? 1 : Math.max(1, config.initialFrames);
    const newProject: Project = {
      id: newId,
      name: config.name,
      mode: config.mode,
      width: config.width,
      height: config.height,
      dpi: config.dpi,
      fps: config.fps,
      paperColor: config.paperColor,
      folderId: config.folderId ?? null,
      updatedAt: Date.now(),
      layers: [
        { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 1 },
        { id: 'layer-ink', name: 'Tinta', visible: true, opacity: 1 },
      ],
      frames: Array.from({ length: frameCount }, (_, i) => ({
        id: `f-${Date.now()}-${i}`,
        elements: [],
      })),
    };

    setProjects((prev) => [newProject, ...prev]);
    void saveProjectToDevice(newProject);
    setUnlockedPrivateSession(null);
    setActiveProjectId(newId);
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (deviceHydratedRef.current) {
      void saveProjectToDevice(updated);
    }
  };

  const enqueuePrivateVaultSave = (
    sessionSnapshot: UnlockedPrivateSession,
    networkTimeoutMs: number = 15000
  ): Promise<void> => {
    const run = privateSaveQueueRef.current
      .catch(() => {})
      .then(async () => {
        await updatePrivateVaultContent(sessionSnapshot, sessionSnapshot.project, {
          networkTimeoutMs,
        });
      });
    privateSaveQueueRef.current = run.catch(() => {});
    return run;
  };

  const handleUpdatePrivateProject = (updated: Project) => {
    const currentSession = privateSessionRef.current;
    if (!currentSession || closingPrivateRef.current) return;
    const nextPublicName = updated.name?.trim().slice(0, 80) || currentSession.publicName;
    const nextSession: UnlockedPrivateSession = {
      ...currentSession,
      publicName: nextPublicName,
      project: updated,
    };
    privateSessionRef.current = nextSession;
    setUnlockedPrivateSession(nextSession);

    if (privateSaveTimerRef.current) {
      window.clearTimeout(privateSaveTimerRef.current);
    }
    setPrivateSaving(true);
    privateSaveTimerRef.current = window.setTimeout(async () => {
      privateSaveTimerRef.current = null;
      const latest = privateSessionRef.current;
      if (!latest || closingPrivateRef.current) {
        setPrivateSaving(false);
        return;
      }
      try {
        await enqueuePrivateVaultSave(latest, 15000);
      } catch {
        // Keep in-memory state cleanly
      } finally {
        if (!closingPrivateRef.current) {
          setPrivateSaving(false);
        }
      }
    }, 450);
  };

  const handleClosePrivateSession = async () => {
    if (closingPrivateRef.current) return;
    closingPrivateRef.current = true;
    setPrivateClosing(true);

    if (privateSaveTimerRef.current) {
      window.clearTimeout(privateSaveTimerRef.current);
      privateSaveTimerRef.current = null;
    }

    const latest = privateSessionRef.current;
    try {
      if (latest) {
        setPrivateSaving(true);
        const saveTask = enqueuePrivateVaultSave(latest, 12000);
        await Promise.race([
          saveTask,
          new Promise<void>((resolve) => window.setTimeout(resolve, 13000)),
        ]);
      }
    } catch {
      // Ignore network error; local encrypted copy still saved
    } finally {
      privateSessionRef.current = null;
      setUnlockedPrivateSession(null);
      setPrivateSaving(false);
      setPrivateClosing(false);
      closingPrivateRef.current = false;
    }
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    void deleteProjectFromDevice(projectId);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
  };

  const handleDuplicateProject = (projectId: string) => {
    const source = projects.find((p) => p.id === projectId);
    if (!source) return;
    const copyId = `proj-${Date.now()}`;
    const cloned: Project = {
      ...JSON.parse(JSON.stringify(source)),
      id: copyId,
      name: `${source.name} (Copia)`,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [cloned, ...prev]);
    void saveProjectToDevice(cloned);
  };

  const handleImportProject = (imported: Project) => {
    const newId = `proj-${Date.now()}`;
    const normalized: Project = {
      ...imported,
      id: newId,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [normalized, ...prev]);
    void saveProjectToDevice(normalized);
    setUnlockedPrivateSession(null);
    setActiveProjectId(newId);
  };

  const handleSaveProjectCopy = (imported: Project) => {
    const newId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const normalized: Project = {
      ...imported,
      id: newId,
      folderId: null,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [normalized, ...prev]);
    void saveProjectToDevice(normalized);
  };

  const handleCreateFolder = (name: string, color: string): ProjectFolder => {
    const now = Date.now();
    const newFolder: ProjectFolder = {
      id: `folder-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim() || 'Nueva Carpeta',
      color,
      createdAt: now,
      updatedAt: now,
    };
    const nextFolders = [newFolder, ...folders];
    setFolders(nextFolders);
    void saveFoldersToDevice(nextFolders);
    return newFolder;
  };

  const handleUpdateFolder = (folderId: string, updates: { name: string; color: string }) => {
    const nextFolders = folders.map((f) =>
      f.id === folderId
        ? {
            ...f,
            name: updates.name.trim() || f.name,
            color: updates.color,
            updatedAt: Date.now(),
          }
        : f
    );
    setFolders(nextFolders);
    void saveFoldersToDevice(nextFolders);
  };

  const handleDeleteFolder = (folderId: string) => {
    const nextFolders = folders.filter((f) => f.id !== folderId);
    setFolders(nextFolders);
    void saveFoldersToDevice(nextFolders);

    const affected = projects.filter((p) => p.folderId === folderId);
    if (affected.length > 0) {
      const now = Date.now();
      const updatedList = projects.map((p) =>
        p.folderId === folderId ? { ...p, folderId: null, updatedAt: now } : p
      );
      setProjects(updatedList);
      for (const proj of updatedList) {
        if (affected.some((a) => a.id === proj.id)) {
          void saveProjectToDevice(proj);
        }
      }
    }
  };

  const handleMoveProjectToFolder = (projectId: string, folderId: string | null) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target || (target.folderId ?? null) === folderId) return;
    const updated: Project = {
      ...target,
      folderId,
      updatedAt: Date.now(),
    };
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
    void saveProjectToDevice(updated);
  };

  if (needsAccessGate) {
    return (
      <AccessOnboardingGate
        user={user}
        authReady={authReady}
        emailVerified={emailVerified}
        isInstalled={isInstalled}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isInIframe={isInIframe}
        onInstallApp={install}
        onRecheckInstalled={recheckInstalled}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  if (unlockedPrivateSession) {
    return (
      <>
        <AnimationStudio
          key={`vault-${unlockedPrivateSession.vaultId}`}
          project={unlockedPrivateSession.project}
          onUpdateProject={handleUpdatePrivateProject}
          onGoHome={handleClosePrivateSession}
          savedProjects={projects}
          onSaveProjectCopy={handleSaveProjectCopy}
          privateVaultInfo={{
            publicName: unlockedPrivateSession.publicName,
            isSaving: privateSaving,
            isExiting: privateClosing,
            openedByCreator: unlockedPrivateSession.openedByCreator,
          }}
        />
        <CreatorThemePanels />
        <OfflineIndicator />
      </>
    );
  }

  if (activeProject) {
    return (
      <>
        <AnimationStudio
          key={activeProject.id}
          project={activeProject}
          onUpdateProject={handleUpdateProject}
          onGoHome={() => setActiveProjectId(null)}
          savedProjects={projects}
          onSaveProjectCopy={handleSaveProjectCopy}
        />
        <CreatorThemePanels />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <HomeView
        projects={projects}
        folders={folders}
        onOpenProject={(id) => {
          setUnlockedPrivateSession(null);
          setActiveProjectId(id);
        }}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onDuplicateProject={handleDuplicateProject}
        onImportProject={handleImportProject}
        onSaveProjectCopy={handleSaveProjectCopy}
        onCreateFolder={handleCreateFolder}
        onUpdateFolder={handleUpdateFolder}
        onDeleteFolder={handleDeleteFolder}
        onMoveProjectToFolder={handleMoveProjectToFolder}
        onOpenPrivateSession={(session) => {
          closingPrivateRef.current = false;
          setPrivateClosing(false);
          setActiveProjectId(null);
          setUnlockedPrivateSession(session);
        }}
      />
      <CreatorThemePanels />
      <SeasonalThemeOverlay glassMode={glassMode} />
      <OfflineIndicator />
    </>
  );
}

