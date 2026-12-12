import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ExternalLink,
  FileText,
  HardDrive,
  Info,
  KeyRound,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

interface LegalInfoFullscreenModalProps {
  open: boolean;
  onClose: () => void;
}

type LegalTab = 'all' | 'privacy' | 'community' | 'details';

export const LegalInfoFullscreenModal: React.FC<LegalInfoFullscreenModalProps> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>('all');

  if (!open || typeof document === 'undefined') return null;

  const showPrivacy = activeTab === 'all' || activeTab === 'privacy';
  const showCommunity = activeTab === 'all' || activeTab === 'community';
  const showDetails = activeTab === 'all' || activeTab === 'details';

  return createPortal(
    <div
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[120] bg-neutral-950 text-neutral-100 flex flex-col overflow-hidden studio-modal-content"
      role="dialog"
      aria-modal="true"
      aria-label="Políticas de privacidad, normas de comunidad y detalles de JD studio animation pro"
    >
      {/* Top Fullscreen Header */}
      <header className="shrink-0 border-b border-white/10 frosted-matte px-4 sm:px-8 py-3.5 safe-pt flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-black border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/file_00000000413c820ebe8647528293cd78_6446a333.png"
              alt="JD studio animation pro"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white truncate">
              JD studio animation pro · Centro Legal y de Comunidad
            </h2>
            <p className="text-[11px] sm:text-xs text-neutral-400 truncate">
              2026 • Derechos de autor: Jonasdev enterprise
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 sm:px-4 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 min-h-[40px] studio-interactive"
        >
          <X className="w-4 h-4" />
          <span>Cerrar</span>
        </button>
      </header>

      {/* Section Filter Bar */}
      <div className="shrink-0 border-b border-neutral-800/80 bg-neutral-900/70 px-4 sm:px-8 py-2.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-2">
          {[
            { id: 'all' as const, label: 'Ver Todo', icon: FileText },
            { id: 'privacy' as const, label: 'Privacidad y Derechos del Creador', icon: ShieldCheck },
            { id: 'community' as const, label: 'Normas de Comunidad', icon: Users },
            { id: 'details' as const, label: 'Detalles de la App', icon: Info },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors min-h-[38px] ${
                  active
                    ? 'bg-neutral-200 text-neutral-950'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Fullscreen Content */}
      <div className="flex-1 min-h-0 touch-scroll-y px-4 sm:px-8 py-6 sm:py-8 safe-pb">
        <div className="max-w-5xl mx-auto space-y-6 pb-8">
          {/* Hero Ownership Banner */}
          <section className="bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-950 border border-neutral-800 rounded-3xl p-5 sm:p-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-[11px] font-semibold text-neutral-200">
                <Scale className="w-3.5 h-3.5 text-sky-400" />
                <span>Documento Oficial · Vigente 2026</span>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">
                Jonasdev enterprise
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              2026 • Derechos de autor: Jonasdev enterprise JD studio animation pro
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-3xl">
              Al acceder, instalar o utilizar JD studio animation pro en versión web, PWA o aplicación móvil, el usuario acepta íntegramente las políticas de privacidad, reserva de derechos de propiedad intelectual y normas de comunidad establecidas para proteger la obra, infraestructura y derechos de Jonasdev enterprise.
            </p>
          </section>

          {/* Privacy Policies & Creator Protection */}
          {showPrivacy && (
            <section className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Políticas de Privacidad y Protección al Creador
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Condiciones legales, privacidad técnica y resguardo exclusivo a favor de Jonasdev enterprise
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Scale className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>1. Propiedad Intelectual Exclusiva del Creador</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Todo el código fuente, arquitectura de software, diseño visual, interfaz, nombre comercial, logotipos, motores de trazado y efectos de <strong className="text-white">JD studio animation pro</strong> pertenecen de forma exclusiva a <strong className="text-white">Jonasdev enterprise</strong>. Queda estrictamente prohibida su copia, ingeniería inversa, descompilación, reventa, sublicencia o distribución no autorizada.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>2. Almacenamiento Local y Exención de Pérdida de Datos</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Tus dibujos, capas, carpetas y animaciones se almacenan localmente en el dispositivo del usuario (IndexedDB / sistema de archivos nativo). <strong className="text-white">Jonasdev enterprise</strong> no asume responsabilidad por pérdida de proyectos derivada de limpieza de caché, fallos del dispositivo o desinstalación sin respaldo previo en archivo (.json).
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>3. Proyectos Remotos Cifrados y Responsabilidad</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Los proyectos remotos cifrados utilizan cifrado definido por la contraseña del usuario. <strong className="text-white">Jonasdev enterprise</strong> no almacena contraseñas en texto plano, no tiene obligación de recuperar accesos olvidados y queda libre de toda responsabilidad legal sobre el contenido que cada usuario decida cifrar, nombrar públicamente o compartir.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>4. Servicios Conectados, Seguridad y Límites de Uso</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Cuando el usuario emplea herramientas en la nube o servidores configurados, autoriza el procesamiento técnico indispensable para entregar la respuesta y protege la continuidad del servicio. <strong className="text-white">Jonasdev enterprise</strong> puede aplicar límites de tráfico, registros técnicos anti-abuso y bloqueos preventivos para proteger su infraestructura sin obligación de indemnización.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-2.5 md:col-span-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <KeyRound className="w-4 h-4 text-violet-300 shrink-0" />
                    <span>5. Licencia de Uso, Cambios y Ausencia de Garantías Implícitas</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Se otorga al usuario una licencia personal, revocable y no exclusiva para crear obras propias dentro de la app. El software se proporciona &ldquo;tal cual&rdquo; y &ldquo;según disponibilidad&rdquo;. <strong className="text-white">Jonasdev enterprise</strong> se reserva el derecho absoluto de modificar funciones, actualizar estas políticas, cambiar modelos de acceso o suspender módulos en cualquier momento. El usuario mantiene los derechos sobre sus ilustraciones originales siempre que no infrinjan derechos de terceros ni de Jonasdev enterprise.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Community Guidelines */}
          {showCommunity && (
            <section className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Normas de Comunidad
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Reglas de convivencia para carpetas públicas, comunidad y espacios oficiales de JD studio
                  </p>
                </div>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-3.5">
                {[
                  {
                    title: 'Respeto y convivencia creativa',
                    desc: 'Trata con respeto a otros animadores e ilustradores. No se tolera acoso, discriminación, amenazas, difamación ni spam en nombres públicos de proyectos remotos cifrados o canales de la comunidad.',
                  },
                  {
                    title: 'Contenido legal y respeto a derechos de autor',
                    desc: 'No publiques, distribuyas ni atribuyas como propios proyectos ajenos, material ilegal, contenido explícito no permitido o archivos que infrinjan propiedad intelectual de terceros o de Jonasdev enterprise.',
                  },
                  {
                    title: 'Integridad técnica de la plataforma',
                    desc: 'Está prohibido intentar vulnerar el cifrado, sobrecargar servidores, automatizar solicitudes maliciosas o alterar la aplicación para eludir controles de seguridad.',
                  },
                  {
                    title: 'Facultad de moderación y retiro',
                    desc: 'Jonasdev enterprise y el equipo de moderación de la comunidad pueden eliminar nombres o registros públicos, revocar accesos o bloquear usuarios que incumplan estas normas de forma inmediata.',
                  },
                ].map((rule) => (
                  <div
                    key={rule.title}
                    className="flex items-start gap-3 bg-neutral-950/70 border border-neutral-800/80 rounded-xl p-3.5"
                  >
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-bold text-white">{rule.title}</div>
                      <p className="text-xs text-neutral-300 leading-relaxed">{rule.desc}</p>
                    </div>
                  </div>
                ))}

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-neutral-400">
                    Comunidad oficial de creadores: Kamraland Army (Discord)
                  </span>
                  <a
                    href="https://discord.gg/4XWZmVvm3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-100 inline-flex items-center gap-1.5"
                  >
                    <span>Visitar Comunidad</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* App Details */}
          {showDetails && (
            <section className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-200 flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Detalles de la Aplicación
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Ficha técnica, capacidades del estudio y créditos oficiales
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Aplicación y Marca
                  </div>
                  <div className="text-sm font-bold text-white">JD studio animation pro</div>
                  <p className="text-xs text-neutral-400">
                    Estudio táctil de dibujo profesional y animación 2D cuadro por cuadro.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Titular y Desarrollo
                  </div>
                  <div className="text-sm font-bold text-white">Jonasdev enterprise (2026)</div>
                  <p className="text-xs text-neutral-400">
                    Todos los derechos reservados sobre diseño, código, marca y tecnología propia.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Plataformas Soportadas
                  </div>
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    <span>Web · PWA · Android (.apk)</span>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Funciona sin conexión con persistencia local y respaldos exportables en .json.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Capacidades del Motor</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Incluye modo Animación 2D configurable (FPS, DPI y papel cebolla), modo Solo Dibujo, sistema de capas con modos de fusión, carpetas organizadoras en Inicio, proyectos remotos cifrados con contraseña, referencias 3D articulables, trazador de trayectorias, efectos cinematográficos y exportación de proyectos.
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Sticky Close Bar */}
      <footer className="shrink-0 border-t border-white/10 frosted-matte px-4 sm:px-8 py-3 safe-pb">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs text-neutral-400">
            2026 • Derechos de autor: Jonasdev enterprise JD studio animation pro
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold min-h-[38px] studio-interactive"
          >
            Volver a Inicio
          </button>
        </div>
      </footer>
    </div>,
    document.body
  );
};
