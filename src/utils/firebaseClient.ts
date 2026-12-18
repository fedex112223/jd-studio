import { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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
auth.languageCode = 'es';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const authRevisionListeners = new Set<() => void>();

function notifyAuthListeners(): void {
  authRevisionListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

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
export const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
export const FIREBASE_RULES_CONSOLE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/rules`;

export interface FormattedFirebaseAuthError {
  code: string;
  message: string;
  unauthorizedDomain: string | null;
  providerDisabled: boolean;
  cancelled: boolean;
}

export function formatFirebaseAuthError(err: unknown): FormattedFirebaseAuthError {
  const code = String((err as { code?: unknown } | null)?.code || '');
  const rawMessage = String((err as { message?: unknown } | null)?.message || err || '');

  if (
    code.includes('popup-closed-by-user') ||
    code.includes('cancelled-popup-request')
  ) {
    return {
      code,
      message: 'Se cerró la ventana de inicio de sesión.',
      unauthorizedDomain: null,
      providerDisabled: false,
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
      message: `El dominio "${hostname}" aún no está autorizado en Firebase Authentication. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains para iniciar sesión aquí.`,
      unauthorizedDomain: hostname,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (
    code.includes('operation-not-allowed') ||
    code.includes('admin-restricted-operation')
  ) {
    return {
      code,
      message:
        'El inicio de sesión con correo y contraseña aún no está activado en Firebase Authentication. Actívalo en Firebase Console → Authentication → Sign-in method.',
      unauthorizedDomain: null,
      providerDisabled: true,
      cancelled: false,
    };
  }

  if (code.includes('email-already-in-use')) {
    return {
      code,
      message: 'Ya existe una cuenta registrada con este correo. Prueba iniciar sesión.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('invalid-email')) {
    return {
      code,
      message: 'Ingresa una dirección de correo electrónico válida.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('weak-password')) {
    return {
      code,
      message: 'La contraseña es demasiado corta. Usa al menos 6 caracteres.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('missing-password')) {
    return {
      code,
      message: 'Ingresa tu contraseña para continuar.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found') ||
    code.includes('invalid-login-credentials')
  ) {
    return {
      code,
      message: 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('user-disabled')) {
    return {
      code,
      message: 'Esta cuenta está deshabilitada temporalmente.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('too-many-requests')) {
    return {
      code,
      message: 'Demasiados intentos en poco tiempo. Espera unos minutos antes de volver a intentarlo.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('popup-blocked')) {
    return {
      code,
      message:
        'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('network-request-failed')) {
    return {
      code,
      message: 'Error de red al conectar con el servidor. Verifica tu conexión a internet.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  if (code.includes('requires-recent-login')) {
    return {
      code,
      message: 'Por seguridad, vuelve a iniciar sesión para completar esta acción.',
      unauthorizedDomain: null,
      providerDisabled: false,
      cancelled: false,
    };
  }

  return {
    code,
    message: rawMessage || 'No se pudo completar la autenticación. Inténtalo de nuevo.',
    unauthorizedDomain: null,
    providerDisabled: false,
    cancelled: false,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  notifyAuthListeners();
  return cred.user;
}

export interface EmailSignUpResult {
  user: User;
  verificationEmailSent: boolean;
  verificationError?: string;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<EmailSignUpResult> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = (displayName || '').trim().slice(0, 40);
  if (trimmedName) {
    try {
      await updateProfile(cred.user, { displayName: trimmedName });
    } catch {
      // Account was created; do not fail sign-up if profile displayName update hits a transient error
    }
  }

  let verificationEmailSent = false;
  let verificationError: string | undefined;
  try {
    await sendEmailVerification(cred.user);
    verificationEmailSent = true;
  } catch (err) {
    verificationError = formatFirebaseAuthError(err).message;
  }

  notifyAuthListeners();
  return { user: cred.user, verificationEmailSent, verificationError };
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  notifyAuthListeners();
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('No hay una sesión activa para reenviar el correo.');
  }
  if (current.emailVerified) {
    notifyAuthListeners();
    return;
  }
  await sendEmailVerification(current);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function refreshCurrentUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) {
    notifyAuthListeners();
    return null;
  }
  await reload(current);
  try {
    await current.getIdToken(true);
  } catch {
    // Keep reloaded user state even if token refresh hits a transient network issue
  }
  notifyAuthListeners();
  return auth.currentUser;
}

export async function syncFirebaseAuthDisplayName(
  displayName: string,
  avatarUrl?: string
): Promise<void> {
  const current = auth.currentUser;
  if (!current) return;
  const trimmedName = displayName.trim().slice(0, 40);
  const payload: { displayName?: string; photoURL?: string } = {};
  if (trimmedName && current.displayName !== trimmedName) {
    payload.displayName = trimmedName;
  }
  if (typeof avatarUrl === 'string') {
    const trimmedUrl = avatarUrl.trim();
    if (trimmedUrl === '' && current.photoURL) {
      payload.photoURL = '';
    } else if (
      trimmedUrl.startsWith('https://') &&
      trimmedUrl.length <= 500 &&
      current.photoURL !== trimmedUrl
    ) {
      payload.photoURL = trimmedUrl;
    }
  }
  if (payload.displayName === undefined && payload.photoURL === undefined) return;
  try {
    await updateProfile(current, payload);
    notifyAuthListeners();
  } catch {
    // Firestore public_profiles is already the authoritative profile record
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
  notifyAuthListeners();
}

export function useFirebaseAuthState(): {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
} {
  const [state, setState] = useState<{
    user: User | null;
    authReady: boolean;
    emailVerified: boolean;
    displayName: string | null;
    revision: number;
  }>(() => ({
    user: auth.currentUser,
    authReady: false,
    emailVerified: Boolean(auth.currentUser?.emailVerified),
    displayName: auth.currentUser?.displayName ?? null,
    revision: 0,
  }));

  useEffect(() => {
    const sync = (nextUser: User | null, markReady: boolean, force = false) => {
      const nextVerified = Boolean(nextUser?.emailVerified);
      const nextUid = nextUser?.uid ?? null;
      const nextName = nextUser?.displayName ?? null;
      setState((prev) => {
        const nextReady = markReady ? true : prev.authReady;
        if (
          !force &&
          prev.authReady === nextReady &&
          (prev.user?.uid ?? null) === nextUid &&
          prev.emailVerified === nextVerified &&
          prev.displayName === nextName
        ) {
          return prev;
        }
        return {
          user: nextUser,
          authReady: nextReady,
          emailVerified: nextVerified,
          displayName: nextName,
          revision: prev.revision + 1,
        };
      });
    };

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => sync(nextUser, true));
    const unsubToken = onIdTokenChanged(auth, (nextUser) => sync(nextUser, true));
    const onRevision = () => sync(auth.currentUser, false, true);
    authRevisionListeners.add(onRevision);

    return () => {
      unsubAuth();
      unsubToken();
      authRevisionListeners.delete(onRevision);
    };
  }, []);

  return {
    user: state.user,
    authReady: state.authReady,
    emailVerified: state.emailVerified,
  };
}
