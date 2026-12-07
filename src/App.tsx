/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { createStarterProjects } from './data/presets';
import { Project, ProjectMode } from './types/animation';
import { HomeView } from './components/HomeView';
import { AnimationStudio } from './components/AnimationStudio';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useUiGlassMode } from './utils/uiGlassTheme';

const STORAGE_KEY = 'animatestudio_projects_v1';

function loadSavedProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

export default function App() {
  useUiGlassMode();
  const [projects, setProjects] = useState<Project[]>(loadSavedProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota errors
    }
  }, [projects]);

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
    setActiveProjectId(newId);
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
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
  };

  const handleImportProject = (imported: Project) => {
    const newId = `proj-${Date.now()}`;
    const normalized: Project = {
      ...imported,
      id: newId,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [normalized, ...prev]);
    setActiveProjectId(newId);
  };

  if (activeProject) {
    return (
      <>
        <AnimationStudio
          key={activeProject.id}
          project={activeProject}
          onUpdateProject={handleUpdateProject}
          onGoHome={() => setActiveProjectId(null)}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <HomeView
        projects={projects}
        onOpenProject={(id) => setActiveProjectId(id)}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onDuplicateProject={handleDuplicateProject}
        onImportProject={handleImportProject}
      />
      <OfflineIndicator />
    </>
  );
}
