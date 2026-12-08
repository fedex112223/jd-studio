import {
  PrivateProjectPublicSummary,
  PrivateProjectVaultRecord,
  Project,
  UnlockedPrivateSession,
} from '../types/animation';
import {
  decryptProjectWithPassword,
  deriveAuthProof,
  encryptProjectWithPassword,
  loadLocalPrivateVaults,
  removeLocalPrivateVault,
  sha256Base64,
  toPublicVaultSummary,
  upsertLocalPrivateVault,
} from './privateVaultCrypto';
import { apiUrl } from './apiBase';
import { syncPrivateVaultsFromDevice } from './deviceStorage';

export async function searchPrivateVaults(
  query: string = ''
): Promise<PrivateProjectPublicSummary[]> {
  const q = query.trim().toLowerCase();
  const byId = new Map<string, PrivateProjectPublicSummary>();

  // 1. Query server directory (only public metadata is returned; no ciphertext or keys)
  try {
    const res = await fetch(
      apiUrl(`/api/private-vaults?q=${encodeURIComponent(query.trim())}`)
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.vaults)) {
        for (const item of data.vaults as PrivateProjectPublicSummary[]) {
          if (item && typeof item.id === 'string') {
            byId.set(item.id, item);
          }
        }
      }
    }
  } catch {
    // Offline fallback handled cleanly by local encrypted vaults below
  }

  // 2. Merge device disk / IndexedDB + local encrypted vault summaries matching query
  const deviceRecords = await syncPrivateVaultsFromDevice();
  const cachedRecords = loadLocalPrivateVaults();
  const mergedLocal = new Map<string, PrivateProjectVaultRecord>();
  for (const rec of cachedRecords) mergedLocal.set(rec.id, rec);
  for (const rec of deviceRecords) mergedLocal.set(rec.id, rec);

  for (const rec of mergedLocal.values()) {
    if (q) {
      const nameMatch = rec.publicName.toLowerCase().includes(q);
      const ownerMatch = (rec.ownerAlias || '').toLowerCase().includes(q);
      if (!nameMatch && !ownerMatch) continue;
    }
    if (!byId.has(rec.id)) {
      byId.set(rec.id, toPublicVaultSummary(rec));
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function createPrivateVault(params: {
  publicName: string;
  ownerAlias?: string;
  password: string;
  project: Project;
}): Promise<{
  summary: PrivateProjectPublicSummary;
  session: UnlockedPrivateSession;
}> {
  const cleanPublicName = params.publicName.trim().slice(0, 80);
  const cleanOwnerAlias = params.ownerAlias?.trim().slice(0, 50) || undefined;
  if (!cleanPublicName) {
    throw new Error('Escribe un nombre público para poder buscar este proyecto.');
  }
  if (!params.password || params.password.length < 4) {
    throw new Error('La contraseña debe tener al menos 4 caracteres.');
  }

  const normalizedProject: Project = {
    ...params.project,
    name: cleanPublicName,
    updatedAt: Date.now(),
  };

  const { cryptoPayload, authSalt, authProof, localAuthHash } =
    await encryptProjectWithPassword(normalizedProject, params.password);

  const clientId = `pv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const mode = normalizedProject.mode === 'drawing' ? 'drawing' : 'animation';

  const requestBody = {
    id: clientId,
    publicName: cleanPublicName,
    ownerAlias: cleanOwnerAlias,
    mode,
    width: normalizedProject.width,
    height: normalizedProject.height,
    fps: normalizedProject.fps,
    frameCount: normalizedProject.frames.length,
    layerCount: normalizedProject.layers.length,
    authSalt,
    authProof,
    crypto: cryptoPayload,
  };

  let finalSummary: PrivateProjectPublicSummary = {
    id: clientId,
    publicName: cleanPublicName,
    ownerAlias: cleanOwnerAlias,
    mode,
    width: normalizedProject.width,
    height: normalizedProject.height,
    fps: normalizedProject.fps,
    frameCount: normalizedProject.frames.length,
    layerCount: normalizedProject.layers.length,
    authSalt,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  try {
    const res = await fetch(apiUrl('/api/private-vaults'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.summary?.id) {
        finalSummary = data.summary as PrivateProjectPublicSummary;
      }
    } else {
      const errData = await res.json().catch(() => null);
      if (res.status >= 400 && res.status < 500 && errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err: any) {
    if (err?.message && !err.message.includes('Failed to fetch')) {
      throw err;
    }
    // Offline fallback: encrypted local vault record still persists safely
  }

  const encryptedRecord: PrivateProjectVaultRecord = {
    ...finalSummary,
    crypto: cryptoPayload,
    localAuthHash,
  };
  upsertLocalPrivateVault(encryptedRecord);

  return {
    summary: finalSummary,
    session: {
      vaultId: finalSummary.id,
      publicName: finalSummary.publicName,
      ownerAlias: finalSummary.ownerAlias,
      password: params.password,
      authSalt,
      authProof,
      project: normalizedProject,
    },
  };
}

export async function unlockPrivateVault(
  summary: PrivateProjectPublicSummary,
  password: string
): Promise<UnlockedPrivateSession> {
  if (!password) {
    throw new Error('Ingresa la contraseña del proyecto privado.');
  }

  const authProof = await deriveAuthProof(password, summary.authSalt);
  let encryptedCrypto = null as PrivateProjectVaultRecord['crypto'] | null;
  let resolvedSummary = summary;

  let serverHandled = false;
  try {
    const res = await fetch(
      apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}/unlock`),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authProof }),
      }
    );

    if (res.ok) {
      const data = await res.json();
      if (data?.crypto) {
        encryptedCrypto = data.crypto;
        if (data?.summary) resolvedSummary = data.summary;
        serverHandled = true;
      }
    } else if (res.status === 401 || res.status === 429) {
      const errData = await res.json().catch(() => null);
      throw new Error(
        errData?.error || 'Contraseña incorrecta. No se pudo abrir el proyecto privado.'
      );
    }
  } catch (err: any) {
    if (
      err?.message &&
      (err.message.includes('Contraseña incorrecta') ||
        err.message.includes('Demasiados intentos') ||
        err.message.includes('Acceso denegado'))
    ) {
      throw err;
    }
  }

  // Fallback to encrypted local/device vault if offline or server restarted
  if (!serverHandled) {
    const deviceRecords = await syncPrivateVaultsFromDevice();
    const localRec =
      deviceRecords.find((r) => r.id === summary.id) ||
      loadLocalPrivateVaults().find((r) => r.id === summary.id);
    if (!localRec) {
      throw new Error('No se encontró el archivo cifrado de esta carpeta privada.');
    }
    if (localRec.localAuthHash) {
      const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${authProof}`);
      if (candidateHash !== localRec.localAuthHash) {
        throw new Error('Contraseña incorrecta. Acceso denegado.');
      }
    }
    encryptedCrypto = localRec.crypto;
    resolvedSummary = toPublicVaultSummary(localRec);
  }

  if (!encryptedCrypto) {
    throw new Error('No se pudo obtener el contenido cifrado del proyecto.');
  }

  const decryptedProject = await decryptProjectWithPassword(encryptedCrypto, password);

  // Sync encrypted local backup cleanly
  const localAuthHash = await sha256Base64(`local-verify:${resolvedSummary.authSalt}:${authProof}`);
  upsertLocalPrivateVault({
    ...resolvedSummary,
    crypto: encryptedCrypto,
    localAuthHash,
  });

  return {
    vaultId: resolvedSummary.id,
    publicName: resolvedSummary.publicName,
    ownerAlias: resolvedSummary.ownerAlias,
    password,
    authSalt: resolvedSummary.authSalt,
    authProof,
    project: decryptedProject,
  };
}

export async function updatePrivateVaultContent(
  session: UnlockedPrivateSession,
  updatedProject: Project
): Promise<PrivateProjectPublicSummary> {
  const { cryptoPayload, localAuthHash } = await encryptProjectWithPassword(
    updatedProject,
    session.password,
    session.authSalt
  );

  const mode = updatedProject.mode === 'drawing' ? 'drawing' : 'animation';
  const now = Date.now();

  let updatedSummary: PrivateProjectPublicSummary = {
    id: session.vaultId,
    publicName: session.publicName,
    ownerAlias: session.ownerAlias,
    mode,
    width: updatedProject.width,
    height: updatedProject.height,
    fps: updatedProject.fps,
    frameCount: updatedProject.frames.length,
    layerCount: updatedProject.layers.length,
    authSalt: session.authSalt,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const res = await fetch(
      apiUrl(`/api/private-vaults/${encodeURIComponent(session.vaultId)}`),
      {
        method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.authProof}`,
      },
      body: JSON.stringify({
        publicName: session.publicName,
        mode,
        width: updatedProject.width,
        height: updatedProject.height,
        fps: updatedProject.fps,
        frameCount: updatedProject.frames.length,
        layerCount: updatedProject.layers.length,
        crypto: cryptoPayload,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.summary?.id) {
        updatedSummary = data.summary;
      }
    }
  } catch {
    // Offline fallback still saves encrypted record locally
  }

  upsertLocalPrivateVault({
    ...updatedSummary,
    crypto: cryptoPayload,
    localAuthHash,
  });

  return updatedSummary;
}

export async function deletePrivateVaultWithPassword(
  summary: PrivateProjectPublicSummary,
  password: string
): Promise<void> {
  if (!password) {
    throw new Error('Ingresa la contraseña del dueño para eliminar esta carpeta.');
  }

  const authProof = await deriveAuthProof(password, summary.authSalt);

  let serverDeleted = false;
  try {
    const res = await fetch(
      apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}`),
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authProof}`,
        },
      }
    );
    if (res.ok) {
      serverDeleted = true;
    } else if (res.status === 401) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || 'Contraseña incorrecta.');
    }
  } catch (err: any) {
    if (err?.message && err.message.includes('Contraseña incorrecta')) {
      throw err;
    }
  }

  if (!serverDeleted) {
    const deviceRecords = await syncPrivateVaultsFromDevice();
    const localRec =
      deviceRecords.find((r) => r.id === summary.id) ||
      loadLocalPrivateVaults().find((r) => r.id === summary.id);
    if (localRec) {
      if (localRec.localAuthHash) {
        const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${authProof}`);
        if (candidateHash !== localRec.localAuthHash) {
          throw new Error('Contraseña incorrecta.');
        }
      } else {
        // Fallback verify by decrypting
        await decryptProjectWithPassword(localRec.crypto, password);
      }
    }
  }

  removeLocalPrivateVault(summary.id);
}
