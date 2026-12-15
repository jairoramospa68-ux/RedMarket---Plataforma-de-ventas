import React, { useState } from 'react';
import { useDigyGo } from '../context/DigyGoContext';
import { LogoBadge } from './LogoBadge';
import { NetworkBackground } from './NetworkBackground';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Shield,
  Key,
  MessageCircle,
  X,
  Search,
  HelpCircle,
  Send,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const {
    login,
    registerMemberWithNumber,
    findSponsorByCodeOrNumber,
    findMemberByIdentifier,
    resetMemberPassword,
    members,
    maxReferralsPerSeller,
    getActiveDirectReferralsCount,
    profitRates,
  } = useDigyGo();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Login form state - clean defaults
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');

  // Password Recovery state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [forgotMember, setForgotMember] = useState<any | null>(null);
  const [securityKeyInput, setSecurityKeyInput] = useState('');
  const [securityParentInput, setSecurityParentInput] = useState('');
  const [isSecurityKeyVerified, setIsSecurityKeyVerified] = useState(false);
  const [securityKeyError, setSecurityKeyError] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [hasSearchedForgot, setHasSearchedForgot] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDocumentId, setRegDocumentId] = useState('');
  const [regParentName, setRegParentName] = useState('');
  const [regPassword, setRegPassword] = useState('123456');
  const [sponsorInput, setSponsorInput] = useState('DG-L627Q'); // defaults to Luisa Gómez N1 (#DG-L627Q)
  const [noSponsorMode, setNoSponsorMode] = useState(false);
  const [regError, setRegError] = useState('');

  // Dynamic sponsor detection & fallback to Administrator
  const adminSponsor = members.find(m => m.level === 0 || m.id === 'member-admin') || null;
  const detectedSponsor = noSponsorMode || !sponsorInput.trim() ? null : findSponsorByCodeOrNumber(sponsorInput);
  const effectiveSponsor = noSponsorMode || !sponsorInput.trim() ? adminSponsor : detectedSponsor;

  let targetLevel = 1;
  if (effectiveSponsor) {
    if (effectiveSponsor.level === 0) {
      targetLevel = 1;
    } else if (effectiveSponsor.level === 1) {
      targetLevel = 2;
    } else {
      targetLevel = 3;
    }
  }
  const targetPercentage = profitRates.directSeller;

  const detectedSponsorUsed =
    detectedSponsor && detectedSponsor.level !== 0
      ? getActiveDirectReferralsCount(detectedSponsor.id)
      : 0;
  const isSponsorQuotaFull = Boolean(
    !noSponsorMode &&
      detectedSponsor &&
      detectedSponsor.level !== 0 &&
      maxReferralsPerSeller !== null &&
      detectedSponsorUsed >= maxReferralsPerSeller
  );

  const handleForgotSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    setSecurityKeyError('');
    setIsSecurityKeyVerified(false);
    setSecurityKeyInput('');

    if (!forgotInput.trim()) {
      setForgotError('Por favor ingresa tu correo, número de afiliado o código.');
      return;
    }
    const found = findMemberByIdentifier(forgotInput);
    setForgotMember(found);
    setHasSearchedForgot(true);
    if (!found) {
      setForgotError(`No se encontró ningún vendedor registrado con "${forgotInput}". Verifica los datos o contacta al Administrador.`);
    }
  };

  const handleVerifySecurityKey = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityKeyError('');
    if (!forgotMember) return;

    const inputDigits = securityKeyInput.replace(/\D/g, '');
    const registeredDocDigits = (forgotMember.bankInfo?.documentId || '').replace(/\D/g, '');
    const parentInputClean = securityParentInput.trim().toLowerCase();
    const registeredParentClean = (forgotMember.recoveryParentName || '').trim().toLowerCase();

    if (!inputDigits || !parentInputClean) {
      setSecurityKeyError('Por favor ingresa tu Cédula de Ciudadanía y el Nombre de tu Padre o Madre.');
      return;
    }

    const isDocMatch =
      registeredDocDigits &&
      registeredDocDigits.length >= 4 &&
      (registeredDocDigits.includes(inputDigits) || inputDigits.includes(registeredDocDigits));

    const isParentMatch =
      registeredParentClean &&
      (parentInputClean.includes(registeredParentClean) || registeredParentClean.includes(parentInputClean));

    if (isDocMatch && isParentMatch) {
      setIsSecurityKeyVerified(true);
      setSecurityKeyError('');
    } else {
      setIsSecurityKeyVerified(false);
      setSecurityKeyError(
        '⛔ Verificación fallida: La cédula de ciudadanía o el nombre del padre/madre ingresado NO coincide con los datos registrados. Por tu seguridad, el restablecimiento fue bloqueado.'
      );
    }
  };

  const handleForgotResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    if (!forgotMember) return;
    if (!forgotNewPassword.trim() || forgotNewPassword.trim().length < 4) {
      setForgotError('La clave debe contener al menos 4 caracteres.');
      return;
    }

    const res = resetMemberPassword(forgotMember.email, forgotNewPassword);
    if (res.success) {
      setForgotSuccess(`¡Contraseña restablecida exitosamente para ${forgotMember.name}!`);
      setLoginIdentifier(forgotMember.email);
      setLoginPassword(forgotNewPassword.trim());
    } else {
      setForgotError(res.error || 'Error al restablecer la clave.');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier.trim()) {
      setLoginError('Por favor ingresa tu correo o número de afiliado.');
      return;
    }

    const res = login(loginIdentifier, loginPassword);
    if (!res.success) {
      setLoginError(res.error || 'Credenciales inválidas. Verifica tu usuario o contraseña.');
      return;
    }
  };

  const handleAdminPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPinInput.trim() === '1234' || adminPinInput.trim() === '1001') {
      login('1001', '123');
    } else {
      setAdminPinError('PIN incorrecto. El PIN demo es 1234.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName.trim() || !regEmail.trim()) {
      setRegError('Por favor completa tu nombre y correo electrónico.');
      return;
    }

    if (!regDocumentId.trim() || !regParentName.trim()) {
      setRegError('Por favor ingresa tu Documento de Identidad y el Nombre de tu Padre/Madre para la recuperación de contraseña.');
      return;
    }

    const res = registerMemberWithNumber({
      name: regName,
      email: regEmail,
      password: regPassword,
      phone: regPhone,
      documentId: regDocumentId,
      recoveryParentName: regParentName,
      sponsorCodeOrNumber: noSponsorMode ? '' : sponsorInput.trim(),
    });

    if (!res.success) {
      setRegError(res.error || 'Error al completar registro.');
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#07080a] text-slate-100 flex flex-col justify-between overflow-x-hidden selection:bg-[#b42b38] selection:text-white font-sans">
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 min-h-screen">
        {/* Left Column: Brand Hero and Value Proposition */}
        <div className="relative lg:col-span-6 xl:col-span-7 flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800/80">
          <NetworkBackground />

          <div className="absolute -top-32 -left-32 w-96 h-96 bg-white/[0.04] rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute top-1/2 left-1/4 w-80 h-80 bg-[#b42b38]/[0.10] rounded-full blur-[140px] pointer-events-none" />

          <div className="relative z-10 pt-4">
            <LogoBadge size="md" className="mb-10" />

            <div className="max-w-xl space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                <span className="text-[#f1f3f6]">Vende</span>
                <span className="text-white">, </span>
                <span className="text-[#bcc2cf]">invita</span>
                <span className="text-white"> y </span>
                <span className="text-[#d64552] drop-shadow-[0_0_18px_rgba(214,69,82,0.28)]">gana</span>
                <br />
                <span className="text-white">con tu red</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-lg">
                Cada vendedor invita, y su red crece automáticamente debajo de él. El código de invitación posiciona a cada nuevo vendedor bajo la persona que lo invitó, sin límite de niveles.
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-12 text-[11px] font-mono tracking-wider text-slate-500 uppercase">
            REDMARKET · PLATAFORMA COMERCIAL DE VENTA DIRECTA
          </div>
        </div>

        {/* Right Column: Authentication Card Form */}
        <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 sm:px-12 lg:px-14 py-16 relative bg-[#07080a]">
          <div className="max-w-md w-full mx-auto relative z-10 space-y-6">
            {/* Back button to public store */}
            <div className="flex items-center justify-between pb-1">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open_public_store'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer group shadow-sm active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-cyan-400 group-hover:-translate-x-0.5 transition-transform" />
                <span>← Volver a la Tienda Pública</span>
              </button>
            </div>

            {/* Toggle Switch: Ingresar / Registrarme */}
            <div className="flex items-center p-1 rounded-2xl bg-[#12141a] border border-slate-800/80 max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setLoginError('');
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-[#1c1f28] text-white shadow-md border border-slate-700/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Ingresar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('register');
                  setRegError('');
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-[#1c1f28] text-white shadow-md border border-slate-700/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Registrarme</span>
              </button>
            </div>

            {/* TAB: INGRESAR */}
            {activeTab === 'login' ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Iniciar Sesión
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Accede a tu cuenta de Vendedor.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      CORREO, NÚMERO DE AFILIADO O CÓDIGO
                    </label>
                    <input
                      type="text"
                      value={loginIdentifier}
                      onChange={e => setLoginIdentifier(e.target.value)}
                      placeholder="Ej. admin@redmarket.com o 1001"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        CONTRASEÑA
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotModal(true);
                          setForgotInput(loginIdentifier || '');
                          setForgotMember(null);
                          setForgotNewPassword('');
                          setForgotError('');
                          setForgotSuccess('');
                          setHasSearchedForgot(false);
                        }}
                        className="text-xs font-bold text-cyan-400 hover:text-cyan-300 hover:underline transition-colors cursor-pointer"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                        placeholder="Ingresa tu clave"
                        className="w-full px-4 py-3 pr-11 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div className="flex items-center gap-1.5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl bg-[#b42b38] hover:bg-[#c83543] text-white font-extrabold text-sm tracking-wide transition-all shadow-lg shadow-[#b42b38]/20 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Iniciar Sesión en RedMarket</span>
                  </button>

                  <div className="text-center pt-1">
                    <span className="text-xs text-slate-400">¿No tienes cuenta todavía? </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('register')}
                      className="text-xs font-bold text-[#e2e5ec] hover:underline transition-colors inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      Regístrate con un código de invitación
                    </button>
                  </div>
                </form>

                {/* Shield Administrator Access Link */}
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAdminPinModal(true)}
                    className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-slate-400 hover:text-cyan-400 transition-colors py-1 px-3 rounded-lg hover:bg-slate-900 cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-cyan-400" />
                    <span>CONFIGURAR ACCESO DE ADMINISTRADOR</span>
                  </button>
                </div>

                {/* Notice box */}
                <div className="p-4 rounded-xl bg-[#111319] border border-slate-800/80 text-xs text-slate-400 leading-relaxed space-y-2">
                  <p>
                    <strong className="text-slate-300 font-semibold">Demo:</strong> cualquier correo/contraseña te deja entrar como vendedor. El acceso de administrador está protegido con PIN.
                  </p>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">¿Eres un cliente buscando productos?</span>
                    <button
                      type="button"
                      onClick={() => {
                        window.dispatchEvent(new CustomEvent('open_public_store'));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Ver Catálogo Público
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* TAB: REGISTRARSE - Exactly matching image_a751ea97.png */
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Crear cuenta de vendedor
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Ingresa el código de quien te invitó o déjalo sin código para quedar asignado directamente debajo del Administrador.
                  </p>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {/* 1. CÓDIGO DE INVITACIÓN */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        CÓDIGO DE INVITACIÓN (OPCIONAL)
                      </label>
                      {noSponsorMode || !sponsorInput.trim() ? (
                        <span className="text-[11px] font-bold text-cyan-400 flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          Asignación directa al Administrador
                        </span>
                      ) : detectedSponsor ? (
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {detectedSponsor.name} (Nivel {detectedSponsor.level === 0 ? 'Admin' : detectedSponsor.level})
                        </span>
                      ) : null}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        disabled={noSponsorMode}
                        value={noSponsorMode ? '' : sponsorInput}
                        onChange={e => setSponsorInput(e.target.value.toUpperCase())}
                        placeholder={noSponsorMode ? 'Se asignará al Administrador automáticamente' : 'DG-XXXXX (o déjalo vacío)'}
                        className={`w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-[#c93b47] focus:ring-1 focus:ring-[#c93b47] text-white placeholder-slate-500 font-mono text-sm uppercase outline-none transition-all ${
                          noSponsorMode ? 'opacity-60 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>

                    <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={noSponsorMode}
                        onChange={e => {
                          setNoSponsorMode(e.target.checked);
                          setRegError('');
                        }}
                        className="rounded border-slate-600 bg-[#151820] text-cyan-400 focus:ring-cyan-400 cursor-pointer"
                      />
                      <span>No tengo código de referente (asignarme debajo del Administrador)</span>
                    </label>

                    {/* Live sponsor hierarchy & quota preview */}
                    {noSponsorMode || !sponsorInput.trim() ? (
                      <p className="text-[11px] text-cyan-300 mt-1.5">
                        Quedarás registrado en el <strong className="text-white">Nivel 1</strong> directamente debajo del <strong className="text-white">Administrador</strong> ({targetPercentage}% de ganancia en tus ventas directas).
                      </p>
                    ) : isSponsorQuotaFull && detectedSponsor ? (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] space-y-1.5">
                        <p>
                          ⛔ <strong>{detectedSponsor.name}</strong> ya completó su cupo actual de {maxReferralsPerSeller} referido(s) directo(s).
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setNoSponsorMode(true);
                            setRegError('');
                          }}
                          className="text-cyan-300 font-bold underline hover:text-cyan-200 cursor-pointer"
                        >
                          Registrarme sin código (quedar bajo el Administrador)
                        </button>
                      </div>
                    ) : detectedSponsor ? (
                      <p className="text-[11px] text-slate-400 mt-1">
                        Te registrarás en el <strong className="text-white">Nivel {targetLevel}</strong> con <strong className="text-[#d64552]">{targetPercentage}%</strong> en ventas directas bajo {detectedSponsor.name}.
                      </p>
                    ) : (
                      <p className="text-[11px] text-amber-400 mt-1">
                        Código no encontrado. Verifica el código, prueba con <strong>DG-L627Q</strong> o marca la casilla para entrar bajo el Administrador.
                      </p>
                    )}
                  </div>

                  {/* 2. NOMBRE COMPLETO */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      NOMBRE COMPLETO
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={e => setRegName(e.target.value)}
                      placeholder="Tu nombre"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                    />
                  </div>

                  {/* 3. CORREO */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      CORREO
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                    />
                  </div>

                  {/* 4. NÚMERO DE CELULAR */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      NÚMERO DE CELULAR
                    </label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={e => setRegPhone(e.target.value)}
                      placeholder="3XX XXX XXXX"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                    />
                  </div>

                  {/* 5. DOCUMENTO DE IDENTIDAD (DATO CLAVE SEGURIDAD) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        DOCUMENTO DE IDENTIDAD (CC / NIT)
                      </label>
                      <span className="text-[10px] font-bold text-cyan-400">🔒 Dato clave anti-robo</span>
                    </div>
                    <input
                      type="text"
                      required
                      value={regDocumentId}
                      onChange={e => setRegDocumentId(e.target.value)}
                      placeholder="Ej. CC 80.123.456"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm font-mono outline-none transition-all"
                    />
                  </div>

                  {/* 6. NOMBRE DEL PADRE O MADRE (RECUPERACIÓN CLAVE) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        NOMBRE DE TU PADRE O MADRE (PREGUNTA SECRETA)
                      </label>
                      <span className="text-[10px] font-bold text-cyan-400">🔒 Pregunta de rescate</span>
                    </div>
                    <input
                      type="text"
                      required
                      value={regParentName}
                      onChange={e => setRegParentName(e.target.value)}
                      placeholder="Ej. María Gómez o Carlos Pérez"
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                    />
                  </div>

                  {/* 5. CONTRASEÑA */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      CONTRASEÑA
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="Crea una contraseña"
                        className="w-full px-4 py-3 pr-11 rounded-xl bg-[#151820] border border-slate-800 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white placeholder-slate-500 text-sm outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {regError && (
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                      {regError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl bg-[#b42b38] hover:bg-[#c83543] active:scale-[0.99] text-white font-extrabold text-sm tracking-wide transition-all shadow-lg shadow-[#b42b38]/20 flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Crear cuenta y unirme a la red</span>
                  </button>

                  {/* Link back to login */}
                  <div className="text-center pt-1">
                    <span className="text-xs text-slate-400">¿Ya tienes cuenta? </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('login')}
                      className="text-xs font-bold text-[#e2e5ec] hover:underline transition-colors inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      Ingresa aquí
                    </button>
                  </div>
                </form>

                {/* BOTTOM NOTICE BOX */}
                <div className="p-4 rounded-xl bg-[#111319] border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
                  Prueba con un código existente, por ejemplo{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setNoSponsorMode(false);
                      setSponsorInput('DG-L627Q');
                    }}
                    className="text-[#e2e5ec] font-bold hover:underline cursor-pointer"
                  >
                    DG-L627Q
                  </button>{' '}
                  (Luisa Gómez) — o{' '}
                  <button
                    type="button"
                    onClick={() => setNoSponsorMode(true)}
                    className="text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    regístrate sin código
                  </button>{' '}
                  para quedar directamente debajo del Administrador.
                  <span className="block mt-1.5 text-slate-500">
                    También puedes usar:{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setNoSponsorMode(false);
                        setSponsorInput('DG-ADMIN');
                      }}
                      className="text-cyan-400 hover:underline mr-2 cursor-pointer"
                    >
                      DG-ADMIN (N1 - {profitRates.directSeller}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNoSponsorMode(false);
                        setSponsorInput('DG-S841R');
                      }}
                      className="text-purple-400 hover:underline cursor-pointer"
                    >
                      DG-S841R (N3 - {profitRates.directSeller}%)
                    </button>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ventas en vivo Modal */}
      {showLiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#101217] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#d64552] animate-pulse" />
                <h3 className="text-base font-bold text-white">Transmisión de Ventas en Vivo</h3>
              </div>
              <button
                onClick={() => setShowLiveModal(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">Pedro Soto (Nivel 3)</div>
                  <div className="text-slate-400">Vendió Kit POS Touch ($800.00)</div>
                </div>
                <div className="text-right">
                  <div className="text-cyan-400 font-mono font-bold">+3% Admin / +10% N1</div>
                  <div className="text-[10px] text-slate-500">Hace 2 minutos</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">Sofía Méndez (Nivel 2)</div>
                  <div className="text-slate-400">Vendió DigyPOS Cloud Pro ($300.00)</div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-mono font-bold">Comisiones dispersadas</div>
                  <div className="text-[10px] text-slate-500">Hace 6 minutos</div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowLiveModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Cerrar Ventana
            </button>
          </div>
        </div>
      )}

      {/* Admin PIN Modal */}
      {showAdminPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-sm bg-[#101217] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-base font-bold text-white">Acceso Administrador</h3>
                <p className="text-[11px] text-slate-400">Ingresa el PIN de seguridad (Demo: 1234)</p>
              </div>
            </div>

            <form onSubmit={handleAdminPinSubmit} className="space-y-3">
              <input
                type="password"
                maxLength={6}
                value={adminPinInput}
                onChange={e => {
                  setAdminPinInput(e.target.value);
                  setAdminPinError('');
                }}
                placeholder="PIN (1234)"
                autoFocus
                className="w-full px-4 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-center text-lg font-mono tracking-widest text-white outline-none focus:border-cyan-400"
              />

              {adminPinError && (
                <div className="text-xs text-rose-400 text-center">{adminPinError}</div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdminPinModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] text-xs font-bold"
                >
                  Desbloquear
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Forgot / Recovery Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-white/15 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Recuperar Contraseña</h3>
                  <p className="text-xs text-slate-400">Verifica tu cuenta de vendedor para restablecer tu clave</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Account Lookup Form */}
            <form onSubmit={handleForgotSearch} className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                CORREO, NÚMERO DE AFILIADO O CÓDIGO DE INVITACIÓN
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={forgotInput}
                  onChange={e => {
                    setForgotInput(e.target.value);
                    setForgotError('');
                    setForgotSuccess('');
                    setHasSearchedForgot(false);
                  }}
                  placeholder="Ej. carlos@redmarket.com o 2001"
                  className="w-full px-4 py-3 pr-24 rounded-xl bg-[#151820] border border-slate-700 text-white text-sm outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-xs transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Buscar</span>
                </button>
              </div>
            </form>

            {/* Error banner if search fails */}
            {forgotError && !forgotMember && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs text-rose-300">
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{forgotError}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Si no recuerdas tu correo o número de afiliado, puedes escribirle directamente al Administrador para que verifique tu cuenta en el sistema.
                </p>
                <a
                  href={`https://wa.me/573125241200?text=${encodeURIComponent(
                    `Hola Administrador RedMarket, olvidé mi contraseña de vendedor y mi correo/usuario es "${forgotInput}". Por favor me ayudas a restablecer mi acceso.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Solicitar soporte al Admin por WhatsApp (+57 312 524 1200)</span>
                </a>
              </div>
            )}

            {/* Seller Account Found Card */}
            {forgotMember && (
              <div className="space-y-4 animate-in fade-in">
                <div className="p-4 rounded-2xl bg-[#151820] border border-white/15 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-mono text-[10px] uppercase">Paso 1: Cuenta Identificada</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold text-[10px]">
                      Vendedor Registrado
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-white">{forgotMember.name}</div>
                  <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono text-[11px] pt-1 border-t border-slate-800">
                    <div>Afiliado: <strong className="text-cyan-400">#{forgotMember.affiliateNumber}</strong></div>
                    <div>Código: <strong className="text-cyan-400">{forgotMember.inviteCode}</strong></div>
                  </div>
                </div>

                {/* Paso 2: Security Key Verification (Documento CC) */}
                {!isSecurityKeyVerified ? (
                  <form onSubmit={handleVerifySecurityKey} className="p-4 rounded-2xl bg-[#111319] border border-amber-500/40 space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                          🔒 PASO 2: VERIFICACIÓN DE SEGURIDAD
                        </label>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed mb-2.5">
                        Para recuperar tu contraseña, ingresa tus datos de seguridad registrados:
                      </p>

                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Cédula de Ciudadanía:
                          </label>
                          <input
                            type="text"
                            required
                            value={securityKeyInput}
                            onChange={e => {
                              setSecurityKeyInput(e.target.value);
                              setSecurityKeyError('');
                            }}
                            placeholder="Ej. 80.123.456"
                            className="w-full px-4 py-2.5 rounded-xl bg-[#151820] border border-amber-500/50 text-white font-mono text-xs outline-none focus:border-amber-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Nombre de tu Padre o Madre:
                          </label>
                          <input
                            type="text"
                            required
                            value={securityParentInput}
                            onChange={e => {
                              setSecurityParentInput(e.target.value);
                              setSecurityKeyError('');
                            }}
                            placeholder="Ej. María Gómez o Carlos Pérez"
                            className="w-full px-4 py-2.5 rounded-xl bg-[#151820] border border-amber-500/50 text-white text-xs outline-none focus:border-amber-400"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-colors cursor-pointer mt-1"
                        >
                          Verificar mis Datos de Seguridad
                        </button>
                      </div>
                    </div>

                    {securityKeyError && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 space-y-2 text-xs text-rose-300 animate-in fade-in">
                        <div className="font-bold">{securityKeyError}</div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Si no recuerdas tu documento o no lo habías registrado, la clave solo puede ser restablecida directamente por el Administrador.
                        </p>
                        <a
                          href={`https://wa.me/573125241200?text=${encodeURIComponent(
                            `Hola Administrador RedMarket, se me olvidó la contraseña de mi usuario ${forgotMember.name} (Afiliado #${forgotMember.affiliateNumber}, Correo: ${forgotMember.email}). Por seguridad, solicito restablecer mi clave directamente contigo.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-400" />
                          <span>Solicitar ayuda al Admin por WhatsApp (+57 312 524 1200)</span>
                        </a>
                      </div>
                    )}
                  </form>
                ) : (
                  /* Paso 3: Identity Verified -> Password Reset Form */
                  <form onSubmit={handleForgotResetSubmit} className="p-4 rounded-2xl bg-[#151820] border border-emerald-500/40 space-y-3 animate-in fade-in">
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>¡Identidad Verificada! El documento coincide con el titular registrado.</span>
                    </div>

                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 pt-1">
                      PASO 3: ESCRIBE TU NUEVA CONTRASEÑA
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        required
                        value={forgotNewPassword}
                        onChange={e => setForgotNewPassword(e.target.value)}
                        placeholder="Escribe tu nueva clave (mín. 4 caracteres)"
                        className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-sm outline-none focus:border-cyan-400 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {showForgotNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {forgotError && (
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                        {forgotError}
                      </div>
                    )}

                    {forgotSuccess && (
                      <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold space-y-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{forgotSuccess}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotModal(false);
                            setActiveTab('login');
                          }}
                          className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer"
                        >
                          Ingresar a mi cuenta ahora
                        </button>
                      </div>
                    )}

                    {!forgotSuccess && (
                      <button
                        type="submit"
                        className="w-full py-3 px-6 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
                      >
                        Guardar Nueva Contraseña
                      </button>
                    )}
                  </form>
                )}

                {/* Direct WhatsApp help option */}
                <div className="pt-2 border-t border-slate-800/80 text-center space-y-2">
                  <span className="text-[11px] text-slate-400 block">¿Prefieres que el Administrador te la restablezca?</span>
                  <a
                    href={`https://wa.me/573125241200?text=${encodeURIComponent(
                      `Hola Administrador DigyGo, se me olvidó la contraseña de mi usuario ${forgotMember.name} (Afiliado #${forgotMember.affiliateNumber}, Correo: ${forgotMember.email}). Solicito tu ayuda para restablecer mi clave de acceso.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>Enviar mensaje por WhatsApp al Admin (+57 312 524 1200)</span>
                  </a>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
