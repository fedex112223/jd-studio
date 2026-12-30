export type HomeSectionId =
  | 'presets'
  | 'projects'
  | 'remote'
  | 'materials'
  | 'guide'
  | 'community';

export type HomeOrganizerTab =
  | 'all'
  | 'projects'
  | 'remote'
  | 'materials'
  | 'guide'
  | 'community';

export interface HomeOrganizerState {
  activeTab: HomeOrganizerTab;
  openSections: Record<HomeSectionId, boolean>;
}

export const HOME_ORGANIZER_STORAGE_KEY = 'jdstudio_home_organizer_v1';

export const DEFAULT_HOME_OPEN_SECTIONS: Record<HomeSectionId, boolean> = {
  presets: true,
  projects: true,
  remote: false,
  materials: false,
  guide: false,
  community: false,
};

export const DEFAULT_HOME_ORGANIZER_STATE: HomeOrganizerState = {
  activeTab: 'all',
  openSections: { ...DEFAULT_HOME_OPEN_SECTIONS },
};

const VALID_TABS: ReadonlySet<HomeOrganizerTab> = new Set([
  'all',
  'projects',
  'remote',
  'materials',
  'guide',
  'community',
]);

const SECTION_IDS: readonly HomeSectionId[] = [
  'presets',
  'projects',
  'remote',
  'materials',
  'guide',
  'community',
];

export function normalizeHomeOrganizerState(raw: unknown): HomeOrganizerState {
  if (!raw || typeof raw !== 'object') {
    return {
      activeTab: DEFAULT_HOME_ORGANIZER_STATE.activeTab,
      openSections: { ...DEFAULT_HOME_OPEN_SECTIONS },
    };
  }
  const obj = raw as Record<string, any>;
  const tabCandidate = String(obj.activeTab || 'all') as HomeOrganizerTab;
  const activeTab: HomeOrganizerTab = VALID_TABS.has(tabCandidate) ? tabCandidate : 'all';

  const openSections: Record<HomeSectionId, boolean> = { ...DEFAULT_HOME_OPEN_SECTIONS };
  if (obj.openSections && typeof obj.openSections === 'object') {
    const src = obj.openSections as Record<string, unknown>;
    for (const id of SECTION_IDS) {
      if (typeof src[id] === 'boolean') {
        openSections[id] = src[id] as boolean;
      }
    }
  }
  return { activeTab, openSections };
}

export function loadHomeOrganizerState(): HomeOrganizerState {
  if (typeof window === 'undefined') {
    return {
      activeTab: DEFAULT_HOME_ORGANIZER_STATE.activeTab,
      openSections: { ...DEFAULT_HOME_OPEN_SECTIONS },
    };
  }
  try {
    const raw = window.localStorage.getItem(HOME_ORGANIZER_STORAGE_KEY);
    if (!raw) {
      return {
        activeTab: DEFAULT_HOME_ORGANIZER_STATE.activeTab,
        openSections: { ...DEFAULT_HOME_OPEN_SECTIONS },
      };
    }
    return normalizeHomeOrganizerState(JSON.parse(raw));
  } catch {
    return {
      activeTab: DEFAULT_HOME_ORGANIZER_STATE.activeTab,
      openSections: { ...DEFAULT_HOME_OPEN_SECTIONS },
    };
  }
}

export function saveHomeOrganizerState(state: HomeOrganizerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HOME_ORGANIZER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function toggleHomeSection(
  state: HomeOrganizerState,
  sectionId: HomeSectionId
): HomeOrganizerState {
  return {
    ...state,
    openSections: {
      ...state.openSections,
      [sectionId]: !state.openSections[sectionId],
    },
  };
}

export function setAllHomeSections(
  state: HomeOrganizerState,
  expanded: boolean
): HomeOrganizerState {
  return {
    ...state,
    openSections: {
      presets: expanded,
      projects: expanded,
      remote: expanded,
      materials: expanded,
      guide: expanded,
      community: expanded,
    },
  };
}

export function areAllHomeSectionsExpanded(
  openSections: Record<HomeSectionId, boolean>
): boolean {
  return SECTION_IDS.every((id) => Boolean(openSections[id]));
}

export function isHomeSectionVisibleForTab(
  tab: HomeOrganizerTab,
  sectionId: HomeSectionId
): boolean {
  if (tab === 'all') return true;
  if (tab === 'projects') return sectionId === 'presets' || sectionId === 'projects';
  return tab === sectionId;
}

export function isHomeSectionExpanded(
  state: HomeOrganizerState,
  sectionId: HomeSectionId
): boolean {
  if (state.activeTab !== 'all') {
    return isHomeSectionVisibleForTab(state.activeTab, sectionId);
  }
  return Boolean(state.openSections[sectionId]);
}
