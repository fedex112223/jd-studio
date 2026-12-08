import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { MaterialItem, PrivateProjectVaultRecord, Project, ProjectFolder } from '../types/animation';

const LEGACY_PROJECTS_KEY = 'animatestudio_projects_v1';
const LEGACY_VAULTS_KEY = 'jdstudio_private_vaults_v1';
const LEGACY_MATERIALS_KEY = 'animatestudio_materials_v1';
const LEGACY_FOLDERS_KEY = 'jdstudio_project_folders_v1';

const IDB_NAME = 'jdstudio_device_storage_v1';
const IDB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_VAULTS = 'private_vaults';
const STORE_META = 'meta';

const NATIVE_ROOT_DIR = 'JDstudio';
const NATIVE_PROJECTS_DIR = `${NATIVE_ROOT_DIR}/projects`;
const NATIVE_VAULTS_DIR = `${NATIVE_ROOT_DIR}/private-vaults`;
const NATIVE_MATERIALS_FILE = `${NATIVE_ROOT_DIR}/materials.json`;
const NATIVE_FOLDERS_FILE = `${NATIVE_ROOT_DIR}/folders.json`;

export interface DeviceStorageDiagnostics {
  backend: 'capacitor-native' | 'indexeddb-persistent';
  platform: string;
  directoryLabel: string;
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
}

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function safeFileId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || `item_${Date.now()}`;
}

// ============================================================
// IndexedDB High-Capacity Browser Fallback (replaces 5MB localStorage)
// ============================================================

function openStorageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_VAULTS)) {
        db.createObjectStore(STORE_VAULTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGetMeta<T>(key: string): Promise<T | null> {
  const db = await openStorageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const store = tx.objectStore(STORE_META);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? (req.result.value as T) : null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSetMeta<T>(key: string, value: T): Promise<void> {
  await idbPut(STORE_META, { key, value });
}

export async function requestPersistentBrowserStorage(): Promise<boolean> {
  try {
    if (navigator?.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}

// ============================================================
// Native Capacitor Filesystem Helpers (Real Device Disk)
// ============================================================

async function ensureNativeDirectories(): Promise<void> {
  for (const dir of [NATIVE_ROOT_DIR, NATIVE_PROJECTS_DIR, NATIVE_VAULTS_DIR]) {
    try {
      await Filesystem.mkdir({
        path: dir,
        directory: Directory.Data,
        recursive: true,
      });
    } catch {
      // Directory already exists
    }
  }
}

async function readNativeJsonDir<T>(dirPath: string): Promise<T[]> {
  await ensureNativeDirectories();
  try {
    const listing = await Filesystem.readdir({
      path: dirPath,
      directory: Directory.Data,
    });
    const items: T[] = [];
    for (const entry of listing.files) {
      const name = typeof entry === 'string' ? entry : entry.name;
      if (!name || !name.endsWith('.json')) continue;
      try {
        const res = await Filesystem.readFile({
          path: `${dirPath}/${name}`,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        });
        if (typeof res.data === 'string') {
          items.push(JSON.parse(res.data) as T);
        }
      } catch {
        // skip corrupted file cleanly
      }
    }
    return items;
  } catch {
    return [];
  }
}

// ============================================================
// Public Unified Storage API (Projects, Private Vaults, Materials)
// ============================================================

export async function loadStoredProjectsFromDevice(): Promise<Project[] | null> {
  try {
    if (isNative()) {
      const nativeList = await readNativeJsonDir<Project>(NATIVE_PROJECTS_DIR);
      if (nativeList.length > 0) {
        return nativeList.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
      // Migrate legacy localStorage projects into real native filesystem if present
      const legacyRaw = localStorage.getItem(LEGACY_PROJECTS_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          for (const proj of parsed as Project[]) {
            await saveProjectToDevice(proj);
          }
          localStorage.removeItem(LEGACY_PROJECTS_KEY);
          return parsed;
        }
      }
      return null;
    }

    await requestPersistentBrowserStorage();
    const idbList = await idbGetAll<Project>(STORE_PROJECTS);
    if (idbList.length > 0) {
      return idbList.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    // One-time migration from 5MB localStorage into high-capacity IndexedDB
    const legacyRaw = localStorage.getItem(LEGACY_PROJECTS_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        for (const proj of parsed as Project[]) {
          await idbPut(STORE_PROJECTS, proj);
        }
        return parsed;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveProjectToDevice(project: Project): Promise<void> {
  try {
    if (isNative()) {
      await ensureNativeDirectories();
      await Filesystem.writeFile({
        path: `${NATIVE_PROJECTS_DIR}/${safeFileId(project.id)}.json`,
        directory: Directory.Data,
        data: JSON.stringify(project),
        encoding: Encoding.UTF8,
      });
      return;
    }
    await idbPut(STORE_PROJECTS, project);
  } catch {
    // Keep UI responsive; fallback gracefully
  }
}

export async function deleteProjectFromDevice(projectId: string): Promise<void> {
  try {
    if (isNative()) {
      await Filesystem.deleteFile({
        path: `${NATIVE_PROJECTS_DIR}/${safeFileId(projectId)}.json`,
        directory: Directory.Data,
      });
      return;
    }
    await idbDelete(STORE_PROJECTS, projectId);
  } catch {
    // ignore missing file
  }
}

export async function exportProjectToDeviceDocuments(
  project: Project
): Promise<{ savedPath: string }> {
  const safeName =
    (project.name || 'proyecto')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 48) || 'proyecto';
  const fileName = `${safeName}_${Date.now()}.jdstudio.json`;
  const json = JSON.stringify(project, null, 2);

  if (isNative()) {
    try {
      await Filesystem.mkdir({
        path: 'JDstudio',
        directory: Directory.Documents,
        recursive: true,
      });
    } catch {
      // ignore if exists
    }
    await Filesystem.writeFile({
      path: `JDstudio/${fileName}`,
      directory: Directory.Documents,
      data: json,
      encoding: Encoding.UTF8,
    });
    return { savedPath: `Documents/JDstudio/${fileName}` };
  }

  // Web browser file download fallback
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
  return { savedPath: fileName };
}

// ============================================================
// Encrypted Private Vaults Persistence (Never stores plaintext)
// ============================================================

export async function syncPrivateVaultsFromDevice(): Promise<PrivateProjectVaultRecord[]> {
  try {
    if (isNative()) {
      const records = await readNativeJsonDir<PrivateProjectVaultRecord>(NATIVE_VAULTS_DIR);
      if (records.length > 0) {
        try {
          localStorage.setItem(LEGACY_VAULTS_KEY, JSON.stringify(records));
        } catch {
          // ignore
        }
      }
      return records;
    }

    const records = await idbGetAll<PrivateProjectVaultRecord>(STORE_VAULTS);
    if (records.length > 0) {
      try {
        localStorage.setItem(LEGACY_VAULTS_KEY, JSON.stringify(records));
      } catch {
        // ignore quota errors if very large encrypted vaults exist
      }
      return records;
    }
  } catch {
    // ignore
  }
  return [];
}

export async function savePrivateVaultToDevice(
  record: PrivateProjectVaultRecord
): Promise<void> {
  try {
    if (isNative()) {
      await ensureNativeDirectories();
      await Filesystem.writeFile({
        path: `${NATIVE_VAULTS_DIR}/${safeFileId(record.id)}.json`,
        directory: Directory.Data,
        data: JSON.stringify(record),
        encoding: Encoding.UTF8,
      });
      return;
    }
    await idbPut(STORE_VAULTS, record);
  } catch {
    // ignore
  }
}

export async function deletePrivateVaultFromDevice(vaultId: string): Promise<void> {
  try {
    if (isNative()) {
      await Filesystem.deleteFile({
        path: `${NATIVE_VAULTS_DIR}/${safeFileId(vaultId)}.json`,
        directory: Directory.Data,
      });
      return;
    }
    await idbDelete(STORE_VAULTS, vaultId);
  } catch {
    // ignore
  }
}

// ============================================================
// Materials Library Persistence
// ============================================================

export async function loadMaterialsFromDevice(): Promise<MaterialItem[] | null> {
  try {
    if (isNative()) {
      await ensureNativeDirectories();
      try {
        const res = await Filesystem.readFile({
          path: NATIVE_MATERIALS_FILE,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        });
        if (typeof res.data === 'string') {
          const parsed = JSON.parse(res.data);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // not created yet
      }
      return null;
    }

    const stored = await idbGetMeta<MaterialItem[]>('materials_v1');
    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }

    const legacyRaw = localStorage.getItem(LEGACY_MATERIALS_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        await idbSetMeta('materials_v1', parsed);
        return parsed;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveMaterialsToDevice(items: MaterialItem[]): Promise<void> {
  try {
    if (isNative()) {
      await ensureNativeDirectories();
      await Filesystem.writeFile({
        path: NATIVE_MATERIALS_FILE,
        directory: Directory.Data,
        data: JSON.stringify(items),
        encoding: Encoding.UTF8,
      });
      return;
    }
    await idbSetMeta('materials_v1', items);
  } catch {
    // ignore
  }
}

// ============================================================
// Home Project Folders Persistence
// ============================================================

export async function loadFoldersFromDevice(): Promise<ProjectFolder[] | null> {
  try {
    if (isNative()) {
      await ensureNativeDirectories();
      try {
        const res = await Filesystem.readFile({
          path: NATIVE_FOLDERS_FILE,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        });
        if (typeof res.data === 'string') {
          const parsed = JSON.parse(res.data);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // not created yet
      }
      return null;
    }

    const stored = await idbGetMeta<ProjectFolder[]>('folders_v1');
    if (Array.isArray(stored)) {
      return stored;
    }

    const legacyRaw = localStorage.getItem(LEGACY_FOLDERS_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        await idbSetMeta('folders_v1', parsed);
        return parsed;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveFoldersToDevice(folders: ProjectFolder[]): Promise<void> {
  try {
    try {
      localStorage.setItem(LEGACY_FOLDERS_KEY, JSON.stringify(folders));
    } catch {
      // ignore quota
    }
    if (isNative()) {
      await ensureNativeDirectories();
      await Filesystem.writeFile({
        path: NATIVE_FOLDERS_FILE,
        directory: Directory.Data,
        data: JSON.stringify(folders),
        encoding: Encoding.UTF8,
      });
      return;
    }
    await idbSetMeta('folders_v1', folders);
  } catch {
    // ignore
  }
}

export async function getDeviceStorageDiagnostics(): Promise<DeviceStorageDiagnostics> {
  const native = isNative();
  let persisted = native;
  let usageBytes = 0;
  let quotaBytes = 0;

  if (!native) {
    try {
      if (navigator?.storage?.persisted) {
        persisted = await navigator.storage.persisted();
      }
      if (navigator?.storage?.estimate) {
        const est = await navigator.storage.estimate();
        usageBytes = est.usage || 0;
        quotaBytes = est.quota || 0;
      }
    } catch {
      // ignore
    }
  }

  return {
    backend: native ? 'capacitor-native' : 'indexeddb-persistent',
    platform: native ? Capacitor.getPlatform() : 'web',
    directoryLabel: native
      ? 'Almacenamiento Nativo (App Data / Documents/JDstudio)'
      : 'Almacenamiento Persistente de Alta Capacidad (IndexedDB)',
    persisted,
    usageBytes,
    quotaBytes,
  };
}
