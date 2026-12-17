import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Mail,
  MoreVertical,
  RefreshCw,
  Share,
} from 'lucide-react';
import {
  FIREBASE_AUTH_PROVIDERS_URL,
  formatFirebaseAuthError,
  refreshCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  signUpWithEmail,
} from '../utils/firebaseClient';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';

export interface AccessOnboardingGateProps {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  isInstalled: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onInstallApp: () => Promise<boolean>;
  onRecheckInstalled: () => boolean;
  onComplete: () => void;
}

type AuthMode = 'signup' | 'signin';

const RESEND_COOLDOWN_SECONDS = 60;
const AUTO_RECHECK_MIN_INTERVAL_MS = 4000;

const GoogleMark: React.FC = () => (
  <svg
    className="w-[18px] h-[18px] shrink-0"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const BrandIcon: React.FC<{ sizeClass?: string }> = ({ sizeClass = 'w-11 h-11' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-[#181822] border border-[#93c5fd]/40 flex items-center justify-center shrink-0 select-none`}
        aria-hidden="true"
      >
        <span className="text-sm font-bold tracking-tight tiktok-keep-white">JD</span>
      </div>
    );
  }

  return (
    <img
      src="/pwa-192x192.png"
      alt="JD studio"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-xl border border-white/15 object-cover shrink-0 bg-[#14141b]`}
    />
  );
};

export const AccessOnboardingGate: React.FC<AccessOnboardingGateProps> = ({
  user,
  authReady,
  emailVerified,
  isInstalled,
  isInstallable,
  isIOS,
  isInIframe,
  onInstallApp,
  onRecheckInstalled,
  onComplete,
}) => {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [installBusy, setInstallBusy] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [installDismissed, setInstallDismissed] = useState(false);

  const lastAutoRecheckRef = useRef<number>(0);

  const currentStep: 1 | 2 | 3 = !user ? 1 : !emailVerified ? 2 : 3;

  const clearFeedback = () => {
    setErrorMessage('');
    setInfoMessage('');
    setUnauthorizedDomain(null);
    setProviderDisabled(false);
  };

  // Clear transient step feedback when advancing across steps (preserve Step 2 verification notice set on sign-up)
  useEffect(() => {
    setUnauthorizedDomain(null);
    setProviderDisabled(false);
    if (currentStep !== 2) {
      setErrorMessage('');
      setInfoMessage('');
    }
    if (currentStep !== 3) {
      setInstallDismissed(false);
    }
  }, [currentStep]);

  // Countdown timer for resending the verification email
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const checkVerificationSilently = useCallback(async () => {
    const now = Date.now();
    if (now - lastAutoRecheckRef.current < AUTO_RECHECK_MIN_INTERVAL_MS) return;
    lastAutoRecheckRef.current = now;
    try {
      await refreshCurrentUser();
    } catch {
      // Ignore silent check errors; user can still click manually
    }
  }, []);

  // Automatically recheck email verification when the user returns from their mail app
  useEffect(() => {
    if (currentStep !== 2) return;
    const onFocus = () => {
      void checkVerificationSilently();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVerificationSilently();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [currentStep, checkVerificationSilently]);

  // Recheck standalone mode on focus while on Step 3
  useEffect(() => {
    if (currentStep !== 3) return;
    const onFocus = () => {
      onRecheckInstalled();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [currentStep, onRecheckInstalled]);

  const handleModeChange = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    clearFeedback();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Ingresa una dirección de correo electrónico válida.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (mode === 'signin' && !password) {
      setErrorMessage('Ingresa tu contraseña para continuar.');
      return;
    }

    setAuthBusy(true);
    try {
      if (mode === 'signup') {
        const result = await signUpWithEmail(trimmedEmail, password, displayName);
        if (result.verificationEmailSent) {
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
          setInfoMessage('Enviamos un enlace de verificación a tu correo.');
        } else if (result.verificationError) {
          setErrorMessage(
            `Creamos tu cuenta, pero no pudimos enviar el correo todavía: ${result.verificationError}`
          );
        }
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
      setPassword('');
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (formatted.providerDisabled) {
        setProviderDisabled(true);
      } else if (!formatted.cancelled) {
        setErrorMessage(formatted.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    clearFeedback();
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (formatted.providerDisabled) {
        setProviderDisabled(true);
      } else if (!formatted.cancelled) {
        setErrorMessage(formatted.message);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    clearFeedback();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Escribe tu correo electrónico arriba y vuelve a pulsar para recibir el enlace.');
      return;
    }
    setResetBusy(true);
    try {
      await sendPasswordReset(trimmedEmail);
      setInfoMessage(`Enviamos instrucciones para restablecer tu contraseña a ${trimmedEmail}.`);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.providerDisabled) {
        setProviderDisabled(true);
      } else if (!formatted.cancelled) {
        setErrorMessage(formatted.message);
      }
    } finally {
      setResetBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    clearFeedback();
    setVerifyBusy(true);
    try {
      lastAutoRecheckRef.current = Date.now();
      const updated = await refreshCurrentUser();
      if (!updated?.emailVerified) {
        setErrorMessage(
          'Todavía no detectamos la verificación. Abre el enlace del correo (revisa spam) y vuelve a intentarlo.'
        );
      }
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setErrorMessage(formatted.message);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0 || resendBusy) return;
    clearFeedback();
    setResendBusy(true);
    try {
      await resendVerificationEmail();
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage('Reenviamos el correo de verificación. Revisa tu bandeja de entrada y spam.');
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setErrorMessage(formatted.message);
    } finally {
      setResendBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    clearFeedback();
    setSignOutBusy(true);
    try {
      await signOutFirebase();
      setPassword('');
      setResendCooldown(0);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setErrorMessage(formatted.message);
    } finally {
      setSignOutBusy(false);
    }
  };

  const handleInstallClick = async () => {
    clearFeedback();
    setInstallDismissed(false);
    setInstallBusy(true);
    try {
      const accepted = await onInstallApp();
      if (!accepted) {
        setInstallDismissed(true);
      }
    } finally {
      setInstallBusy(false);
    }
  };

  const handleContinueClick = () => {
    onRecheckInstalled();
    onComplete();
  };

  if (!authReady) {
    return (
      <div className="tiktok-feed-surface min-h-dvh w-full">
        <div className="min-h-dvh w-full bg-[#09090c] flex flex-col">
          <div className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40 shrink-0" />
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
            <BrandIcon sizeClass="w-14 h-14" />
            <div className="flex items-center gap-2.5 text-sm tiktok-keep-muted">
              <Loader2 className="w-4 h-4 animate-spin jd-keep-sky" />
              <span>Preparando JD studio...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    {
      number: 1 as const,
      shortLabel: 'Cuenta',
      title: 'Crear cuenta o iniciar sesión',
      description:
        user && user.email ? user.email : 'Usa tu correo electrónico o tu cuenta de Google.',
    },
    {
      number: 2 as const,
      shortLabel: 'Correo',
      title: 'Verificar correo electrónico',
      description: emailVerified
        ? 'Correo electrónico verificado.'
        : 'Confirma el enlace que enviamos a tu bandeja.',
    },
    {
      number: 3 as const,
      shortLabel: 'Instalar',
      title: 'Instalar JD studio',
      description: isInstalled
        ? 'Aplicación lista en este dispositivo.'
        : 'Agrégala para abrirla a pantalla completa.',
    },
  ];

  const anyStep1Busy = authBusy || googleBusy || resetBusy;

  const stepHeading =
    currentStep === 1
      ? mode === 'signup'
        ? 'Crea tu cuenta'
        : 'Inicia sesión'
      : currentStep === 2
        ? 'Verifica tu correo'
        : isInstalled
          ? 'JD studio está lista'
          : 'Instala JD studio';

  const stepSubtitle =
    currentStep === 1
      ? mode === 'signup'
        ? 'Regístrate para guardar tu perfil, compartir en el feed y acceder al estudio.'
        : 'Ingresa con tu cuenta registrada para continuar.'
      : currentStep === 2
        ? 'Necesitamos confirmar tu dirección antes de habilitar el acceso a JD studio.'
        : isInstalled
          ? 'Ya tienes la aplicación instalada en este dispositivo.'
          : 'Último paso: instala la app para trabajar con más espacio y acceso directo.';

  return (
    <div className="tiktok-feed-surface min-h-dvh w-full">
      <div className="min-h-dvh w-full bg-[#09090c] relative overflow-x-hidden flex flex-col">
        {/* Top brand hairline */}
        <div
          className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40 shrink-0"
          aria-hidden="true"
        />

        {/* Restrained ambient backdrop glow */}
        <div
          className="pointer-events-none fixed inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-[#93c5fd]/[0.05] blur-[140px]" />
          <div className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full bg-[#c92a7e]/[0.06] blur-[150px]" />
        </div>

        <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12 flex flex-col justify-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left column: brand identity & 3-step guide */}
            <section className="lg:col-span-5 space-y-5 lg:space-y-8" aria-label="Pasos de acceso">
              <div className="flex items-center gap-3">
                <BrandIcon sizeClass="w-11 h-11" />
                <div className="min-w-0">
                  <div className="text-lg font-semibold tracking-tight tiktok-keep-white leading-tight">
                    JD studio
                  </div>
                  <div className="text-xs tiktok-keep-muted mt-0.5">
                    Animación 2D y dibujo
                  </div>
                </div>
              </div>

              <div className="hidden lg:block space-y-3">
                <h1 className="text-[32px] font-semibold tracking-tight leading-[1.15] tiktok-keep-white">
                  Tu espacio creativo, listo en tres pasos.
                </h1>
                <p className="text-sm tiktok-keep-muted leading-relaxed max-w-sm">
                  Inicia sesión, confirma tu correo electrónico e instala JD studio para entrar al estudio.
                </p>
              </div>

              {/* Mobile horizontal stepper */}
              <ol className="flex lg:hidden items-center gap-2 pt-1" aria-label="Progreso">
                {steps.map((step, index) => {
                  const isDone =
                    step.number < currentStep || (step.number === 3 && currentStep === 3 && isInstalled);
                  const isActive = step.number === currentStep && !isDone;
                  return (
                    <React.Fragment key={step.number}>
                      <li className="flex items-center gap-2 shrink-0">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs tabular-nums transition-colors ${
                            isDone
                              ? 'bg-[#93c5fd]/15 border border-[#93c5fd]/55 jd-keep-sky'
                              : isActive
                                ? 'bg-[#c92a7e] border-2 border-[#93c5fd] tiktok-keep-white font-semibold'
                                : 'bg-[#14141b] border border-white/15 tiktok-keep-muted font-medium'
                          }`}
                          aria-current={isActive ? 'step' : undefined}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : step.number}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            isActive || isDone ? 'tiktok-keep-white' : 'tiktok-keep-muted'
                          }`}
                        >
                          {step.shortLabel}
                        </span>
                      </li>
                      {index < steps.length - 1 && (
                        <div
                          className={`h-[2px] flex-1 rounded-full transition-colors ${
                            step.number < currentStep
                              ? 'bg-[#93c5fd]/65'
                              : step.number === currentStep
                                ? 'bg-[#c92a7e]/60'
                                : 'bg-white/10'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </ol>

              {/* Desktop vertical stepper rail */}
              <ol className="hidden lg:block space-y-0" aria-label="Progreso">
                {steps.map((step, index) => {
                  const isDone =
                    step.number < currentStep || (step.number === 3 && currentStep === 3 && isInstalled);
                  const isActive = step.number === currentStep && !isDone;
                  const isLast = index === steps.length - 1;
                  return (
                    <li
                      key={step.number}
                      className="flex items-start gap-4"
                      aria-current={isActive ? 'step' : undefined}
                    >
                      <div className="flex flex-col items-center shrink-0">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs tabular-nums transition-colors ${
                            isDone
                              ? 'bg-[#93c5fd]/15 border border-[#93c5fd]/55 jd-keep-sky'
                              : isActive
                                ? 'bg-[#c92a7e] border-2 border-[#93c5fd] tiktok-keep-white font-semibold'
                                : 'bg-[#14141b] border border-white/15 tiktok-keep-muted font-medium'
                          }`}
                        >
                          {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : step.number}
                        </span>
                        {!isLast && (
                          <div
                            className={`w-px h-10 my-1.5 transition-colors ${
                              step.number < currentStep ? 'bg-[#93c5fd]/55' : 'bg-white/12'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className={`min-w-0 pt-0.5 ${isLast ? '' : 'pb-5'}`}>
                        <div
                          className={`text-sm font-semibold leading-snug ${
                            isActive || isDone ? 'tiktok-keep-white' : 'tiktok-keep-muted'
                          }`}
                        >
                          {step.title}
                        </div>
                        <p className="text-xs tiktok-keep-muted mt-0.5 leading-relaxed truncate">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Right column: active step card */}
            <section className="lg:col-span-7">
              <div className="w-full max-w-md mx-auto lg:ml-auto lg:mr-0 rounded-2xl bg-[#101015] border border-white/10 p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                <header className="mb-5">
                  <div className="text-xs font-medium jd-keep-sky tabular-nums">
                    Paso {currentStep} de 3
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight tiktok-keep-white mt-1">
                    {stepHeading}
                  </h2>
                  <p className="text-sm tiktok-keep-muted mt-1 leading-relaxed">
                    {stepSubtitle}
                  </p>
                </header>

                {/* Shared inline notices */}
                {unauthorizedDomain && (
                  <div className="mb-4">
                    <UnauthorizedDomainNotice
                      domain={unauthorizedDomain}
                      onDismiss={() => setUnauthorizedDomain(null)}
                    />
                  </div>
                )}

                {providerDisabled && (
                  <div className="mb-4 rounded-xl bg-amber-950/50 border border-amber-500/40 p-3.5 text-xs text-amber-100 space-y-2.5 leading-relaxed">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-amber-200">
                          Proveedor pendiente de activar en Firebase
                        </p>
                        <p className="mt-0.5 text-amber-100/90">
                          Activa <strong>Correo electrónico/contraseña</strong> (y Google si deseas usarlo) en{' '}
                          <span className="font-medium">
                            Firebase Console → Authentication → Sign-in method
                          </span>
                          .
                        </p>
                      </div>
                    </div>
                    <a
                      href={FIREBASE_AUTH_PROVIDERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-xs transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Abrir Sign-in method en Firebase
                    </a>
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-4 rounded-xl bg-rose-500/10 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="mb-4 rounded-xl bg-[#93c5fd]/10 border border-[#93c5fd]/35 px-3.5 py-2.5 text-xs jd-keep-sky leading-relaxed flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 jd-keep-sky shrink-0 mt-0.5" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {/* STEP 1: Sign up / Sign in */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    <div
                      role="tablist"
                      aria-label="Modo de acceso"
                      className="grid grid-cols-2 p-1 rounded-xl bg-[#09090c] border border-white/10 gap-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        disabled={anyStep1Busy}
                        onClick={() => handleModeChange('signup')}
                        className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors ${
                          mode === 'signup'
                            ? 'bg-[#1c1c25] border border-[#93c5fd]/40 tiktok-keep-white'
                            : 'border border-transparent tiktok-keep-muted hover:text-white'
                        }`}
                      >
                        Crear cuenta
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signin'}
                        disabled={anyStep1Busy}
                        onClick={() => handleModeChange('signin')}
                        className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors ${
                          mode === 'signin'
                            ? 'bg-[#1c1c25] border border-[#93c5fd]/40 tiktok-keep-white'
                            : 'border border-transparent tiktok-keep-muted hover:text-white'
                        }`}
                      >
                        Iniciar sesión
                      </button>
                    </div>

                    <form onSubmit={(e) => void handleEmailSubmit(e)} noValidate className="space-y-3.5">
                      {mode === 'signup' && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="jd-auth-name"
                            className="block text-xs font-medium tiktok-keep-muted"
                          >
                            Nombre (opcional)
                          </label>
                          <input
                            id="jd-auth-name"
                            type="text"
                            autoComplete="name"
                            maxLength={40}
                            value={displayName}
                            disabled={anyStep1Busy}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Ej. Alex Ramírez"
                            className="w-full h-11 px-3.5 rounded-xl bg-[#09090c] border border-white/12 focus:border-[#93c5fd]/70 focus:outline-none text-sm tiktok-keep-white placeholder:text-zinc-500 transition-colors disabled:opacity-60"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label
                          htmlFor="jd-auth-email"
                          className="block text-xs font-medium tiktok-keep-muted"
                        >
                          Correo electrónico
                        </label>
                        <input
                          id="jd-auth-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          value={email}
                          disabled={anyStep1Busy}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu@correo.com"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#09090c] border border-white/12 focus:border-[#93c5fd]/70 focus:outline-none text-sm tiktok-keep-white placeholder:text-zinc-500 transition-colors disabled:opacity-60"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="jd-auth-password"
                            className="block text-xs font-medium tiktok-keep-muted"
                          >
                            Contraseña
                          </label>
                          {mode === 'signin' && (
                            <button
                              type="button"
                              disabled={anyStep1Busy}
                              onClick={() => void handlePasswordReset()}
                              className="text-xs font-medium jd-keep-sky hover:underline py-0.5 disabled:opacity-50"
                            >
                              {resetBusy ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            id="jd-auth-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                            value={password}
                            disabled={anyStep1Busy}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={mode === 'signup' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                            className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#09090c] border border-white/12 focus:border-[#93c5fd]/70 focus:outline-none text-sm tiktok-keep-white placeholder:text-zinc-500 transition-colors disabled:opacity-60"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center tiktok-keep-muted hover:text-white transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={anyStep1Busy}
                        className="mt-1 w-full min-h-[48px] px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] active:scale-[0.99] border border-[#93c5fd]/65 tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-55"
                      >
                        {authBusy ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>{mode === 'signup' ? 'Creando cuenta...' : 'Iniciando sesión...'}</span>
                          </>
                        ) : (
                          <>
                            <span>{mode === 'signup' ? 'Crear cuenta' : 'Iniciar sesión'}</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="flex items-center gap-3 py-0.5" aria-hidden="true">
                      <div className="h-px flex-1 bg-white/10" />
                      <span className="text-xs tiktok-keep-muted">o</span>
                      <div className="h-px flex-1 bg-white/10" />
                    </div>

                    <button
                      type="button"
                      disabled={anyStep1Busy}
                      onClick={() => void handleGoogleAuth()}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#181820] hover:bg-[#22222d] border border-white/14 tiktok-keep-white font-medium text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-55"
                    >
                      {googleBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin jd-keep-sky" />
                      ) : (
                        <GoogleMark />
                      )}
                      <span>{googleBusy ? 'Conectando...' : 'Continuar con Google'}</span>
                    </button>
                  </div>
                )}

                {/* STEP 2: Verify email */}
                {currentStep === 2 && user && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-[#09090c] border border-white/10 px-4 py-3.5 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#93c5fd]/12 border border-[#93c5fd]/30 flex items-center justify-center shrink-0 jd-keep-sky">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs tiktok-keep-muted">Correo por verificar</div>
                        <div className="text-sm font-medium tiktok-keep-white break-all mt-0.5">
                          {user.email || 'Tu dirección registrada'}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs tiktok-keep-muted leading-relaxed">
                      Abre el mensaje de verificación en tu bandeja de entrada o en la carpeta de spam y toca el enlace. Al volver aquí, confirmaremos tu cuenta automáticamente.
                    </p>

                    <button
                      type="button"
                      disabled={verifyBusy || signOutBusy}
                      onClick={() => void handleCheckVerification()}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] active:scale-[0.99] border border-[#93c5fd]/65 tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-55"
                    >
                      {verifyBusy ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Comprobando...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4" />
                          <span>Ya verifiqué mi correo</span>
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || resendBusy || signOutBusy}
                        onClick={() => void handleResendVerification()}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#93c5fd]/12 hover:bg-[#93c5fd]/20 border border-[#93c5fd]/35 jd-keep-sky font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 tabular-nums"
                      >
                        {resendBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Mail className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {resendBusy
                            ? 'Enviando...'
                            : resendCooldown > 0
                              ? `Reenviar en ${resendCooldown}s`
                              : 'Reenviar correo'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={signOutBusy || verifyBusy}
                        onClick={() => void handleSwitchAccount()}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#181820] hover:bg-[#22222d] border border-white/12 tiktok-keep-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        {signOutBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <LogOut className="w-3.5 h-3.5" />
                        )}
                        <span>Usar otra cuenta</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Install JD studio */}
                {currentStep === 3 && user && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-[#09090c] border border-white/10 p-3.5 flex items-center gap-3.5">
                      <BrandIcon sizeClass="w-12 h-12" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold tiktok-keep-white">JD studio</div>
                        <div className="text-xs tiktok-keep-muted mt-0.5">
                          Pantalla completa · Acceso directo · Sin conexión
                        </div>
                      </div>
                      {isInstalled && (
                        <CheckCircle2 className="w-5 h-5 jd-keep-sky shrink-0" aria-label="Instalada" />
                      )}
                    </div>

                    {isInstalled ? (
                      <div className="space-y-4">
                        <p className="text-xs tiktok-keep-muted leading-relaxed">
                          Completaste los tres pasos. Ya puedes entrar a JD studio para crear, animar y compartir tus obras.
                        </p>
                        <button
                          type="button"
                          onClick={handleContinueClick}
                          className="w-full min-h-[48px] px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] active:scale-[0.99] border border-[#93c5fd]/65 tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                        >
                          <span>Entrar a JD studio</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : isInstallable ? (
                      <div className="space-y-4">
                        <ul className="space-y-2 text-xs tiktok-keep-muted">
                          <li className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 jd-keep-sky shrink-0 mt-0.5" />
                            <span>Ábrela directo desde tu pantalla de inicio o escritorio.</span>
                          </li>
                          <li className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 jd-keep-sky shrink-0 mt-0.5" />
                            <span>Disfruta de todo el lienzo sin las barras del navegador.</span>
                          </li>
                          <li className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 jd-keep-sky shrink-0 mt-0.5" />
                            <span>Sigue editando tus proyectos locales incluso sin internet.</span>
                          </li>
                        </ul>

                        <button
                          type="button"
                          disabled={installBusy}
                          onClick={() => void handleInstallClick()}
                          className="w-full min-h-[48px] px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] active:scale-[0.99] border border-[#93c5fd]/65 tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-55"
                        >
                          {installBusy ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Abriendo instalador...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              <span>Instalar JD studio</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleContinueClick}
                          className="w-full min-h-[40px] text-xs font-medium tiktok-keep-muted hover:text-white transition-colors"
                        >
                          Continuar en el navegador por ahora
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {installDismissed && (
                          <p className="text-xs jd-keep-sky leading-relaxed">
                            Puedes completar la instalación en cualquier momento desde el menú de tu navegador:
                          </p>
                        )}

                        {isIOS ? (
                          <ol className="space-y-2.5 text-xs tiktok-keep-muted leading-relaxed">
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                1
                              </span>
                              <span>Abre JD studio en <strong className="tiktok-keep-white font-medium">Safari</strong>.</span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                2
                              </span>
                              <span className="inline-flex items-center gap-1 flex-wrap">
                                Toca <Share className="w-3.5 h-3.5 jd-keep-sky inline" /> <strong className="tiktok-keep-white font-medium">Compartir</strong> en la barra inferior.
                              </span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                3
                              </span>
                              <span>Elige <strong className="tiktok-keep-white font-medium">Añadir a pantalla de inicio</strong> y confirma.</span>
                            </li>
                          </ol>
                        ) : (
                          <ol className="space-y-2.5 text-xs tiktok-keep-muted leading-relaxed">
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                1
                              </span>
                              <span>
                                {isInIframe
                                  ? 'Abre JD studio en una pestaña directa de Google Chrome o Edge.'
                                  : 'Abre el menú de tu navegador o el ícono de instalar en la barra.'}
                              </span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                2
                              </span>
                              <span className="inline-flex items-center gap-1 flex-wrap">
                                Toca <MoreVertical className="w-3.5 h-3.5 jd-keep-sky inline" /> y elige <strong className="tiktok-keep-white font-medium">Instalar aplicación</strong> o <strong className="tiktok-keep-white font-medium">Añadir a pantalla de inicio</strong>.
                              </span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-[#181822] border border-white/15 flex items-center justify-center text-[11px] font-medium tiktok-keep-white shrink-0 tabular-nums">
                                3
                              </span>
                              <span>Confirma para tener JD studio en tu dispositivo.</span>
                            </li>
                          </ol>
                        )}

                        {isInIframe && (
                          <p className="text-[11px] tiktok-keep-muted/90 leading-relaxed">
                            Las vistas previas integradas ocultan el botón automático de instalación; para instalarla, ábrela desde tu navegador principal.
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={handleContinueClick}
                          className="w-full min-h-[48px] px-4 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] active:scale-[0.99] border border-[#93c5fd]/65 tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                        >
                          <span>Ya la instalé, entrar</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className="pt-3 border-t border-white/8 flex items-center justify-between gap-3 text-xs">
                      <span className="tiktok-keep-muted truncate">
                        {user.email}
                      </span>
                      <button
                        type="button"
                        disabled={signOutBusy}
                        onClick={() => void handleSwitchAccount()}
                        className="shrink-0 font-medium jd-keep-sky hover:underline py-1 disabled:opacity-50"
                      >
                        {signOutBusy ? 'Saliendo...' : 'Cambiar cuenta'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};
