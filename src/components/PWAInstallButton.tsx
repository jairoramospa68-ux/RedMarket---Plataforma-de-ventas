import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, X, CheckCircle } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  // If already running as an installed standalone app
  if (isInstalled) {
    return (
      <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
        <CheckCircle className="w-3.5 h-3.5" />
        <span>App Instalada</span>
      </div>
    );
  }

  // Android / Chrome / Edge / Desktop standard PWA prompt available
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-semibold text-xs shadow-lg transition-all active:scale-95"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Instalar App</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 font-semibold text-xs transition-all"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl relative text-left">
              <button
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
                <Smartphone className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold text-white">Instalar DigyGo en tu iPhone</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Sigue estos dos pasos en tu navegador Safari para tener la aplicación en la pantalla de inicio de tu celular:
              </p>

              <div className="mt-4 space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                  <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center shrink-0">1</span>
                  <p className="text-xs text-slate-300">
                    Toca el botón <strong className="text-white">Compartir</strong> (el ícono de un cuadrado con flecha hacia arriba en la barra inferior de Safari).
                  </p>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                  <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center shrink-0">2</span>
                  <p className="text-xs text-slate-300">
                    Desplázate hacia abajo y selecciona <strong className="text-white">"Agregar a inicio"</strong>.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 font-bold text-slate-950 text-xs transition"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Generic fallback button to display install instructions for any browser
  return (
    <>
      <button
        onClick={() => setShowInfoModal(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-slate-300 hover:text-white font-medium text-xs transition-all cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
        <span className="hidden sm:inline">Instalar en Celular</span>
      </button>

      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-md my-auto rounded-2xl bg-[#101217] border border-white/15 p-6 shadow-2xl relative text-left max-h-[85vh] overflow-y-auto space-y-4">
            <button
              onClick={() => setShowInfoModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-2">
              <Download className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-white">Instalar RedMarket en tu Celular</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              RedMarket es una <strong>App Web Progresiva (PWA)</strong> que puedes instalar directamente en la pantalla de inicio de tu teléfono sin pasar por las tiendas de aplicaciones:
            </p>

            <div className="space-y-2.5 pt-1">
              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                <p className="text-xs font-bold text-cyan-400 mb-1">📱 Android (Chrome / Edge / Samsung)</p>
                <p className="text-xs text-slate-300">
                  Toca el menú de 3 puntos en la esquina superior derecha y selecciona <strong>"Agregar a pantalla principal"</strong> o <strong>"Instalar aplicación"</strong>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                <p className="text-xs font-bold text-cyan-400 mb-1">🍎 iPhone / iPad (Safari)</p>
                <p className="text-xs text-slate-300">
                  Toca el botón <strong>Compartir</strong> (el ícono de un cuadrado con flecha hacia arriba) y elige <strong>"Agregar a inicio"</strong>.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowInfoModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] font-bold text-[#07080a] text-xs transition-colors shadow-lg cursor-pointer"
            >
              Entendido / Cerrar
            </button>
          </div>
        </div>
      )}
    </>
  );
};
