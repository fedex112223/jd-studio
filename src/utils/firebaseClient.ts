import { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export interface FormattedFirebaseAuthError {
  code: string;
  message: string;
  unauthorizedDomain: string | null;
  cancelled: boolean;
}

export function formatFirebaseAuthError(err: unknown): FormattedFirebaseAuthError {
  const code = String((err as any)?.code || '');
  const rawMessage = String((err as any)?.message || err || '');

  if (
    code.includes('popup-closed-by-user') ||
    code.includes('cancelled-popup-request')
  ) {
    return {
      code,
      message: 'Se cerró la ventana de inicio de sesión de Google.',
      unauthorizedDomain: null,
      cancelled: true,
    };
  }

  if (
    code.includes('unauthorized-domain') ||
    rawMessage.includes('auth/unauthorized-domain')
  ) {
    const hostname =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'este dominio';
    return {
      code: 'auth/unauthorized-domain',
      message: `El dominio "${hostname}" aún no está autorizado en Firebase Authentication. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains para conectar tu cuenta Google aquí.`,
      unauthorizedDomain: hostname,
      cancelled: false,
    };
  }

  if (code.includes('popup-blocked')) {
    return {
      code,
      message:
        'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.',
      unauthorizedDomain: null,
      cancelled: false,
    };
  }

  if (code.includes('network-request-failed')) {
    return {
      code,
      message: 'Error de red al conectar con Google. Verifica tu conexión a internet.',
      unauthorizedDomain: null,
      cancelled: false,
    };
  }

  return {
    code,
    message: rawMessage || 'No se pudo conectar la cuenta de Google.',
    unauthorizedDomain: null,
    cancelled: false,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function useFirebaseAuthState(): {
  user: User | null;
  authReady: boolean;
} {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  return { user, authReady };
}
