import React, { useState, useMemo } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { WalletType, Member } from '../../types';
import {
  User,
  Shield,
  Building2,
  Save,
  CheckCircle2,
  Phone,
  Key,
  UserCheck,
  Layers,
  Users,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  Search,
  Lock,
  Smartphone,
  Mail,
  Hash,
  AlertCircle,
  LogIn,
  Check,
  Wallet,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  Send
} from 'lucide-react';

export const PerfilView: React.FC = () => {
  const {
    currentMember,
    authenticatedMember,
    isAdmin,
    members,
    switchMember,
    resetMemberPassword,
    toggleMemberStatus,
    updateProfile,
    setActiveTab,
  } = useDigyGo();

  // Admin sub-navigation tab: 'personal' | 'sellers_directory'
  const isUserAdmin = isAdmin || currentMember.level === 0 || authenticatedMember.level === 0;
  const [activeSubTab, setActiveSubTab] = useState<'personal' | 'sellers_directory'>(
    isUserAdmin ? 'personal' : 'personal'
  );

  // --- Personal Profile Form State ---
  const [name, setName] = useState(currentMember.name);
  const [email, setEmail] = useState(currentMember.email);
  const [phone, setPhone] = useState(currentMember.phone || '300 123 4567');

  const [walletType, setWalletType] = useState<WalletType>(currentMember.bankInfo.walletType || 'NEQUI');
  const [accountNumberOrEmail, setAccountNumberOrEmail] = useState(
    currentMember.bankInfo.accountNumberOrEmail || currentMember.bankInfo.accountNumber || currentMember.phone || ''
  );
  const [holderName, setHolderName] = useState(currentMember.bankInfo.holderName || currentMember.name);
  const [documentId, setDocumentId] = useState(currentMember.bankInfo.documentId || '');

  const [savedNotice, setSavedNotice] = useState(false);

  // Personal Password state
  const [newPassword, setNewPassword] = useState(currentMember.password || '123456');
  const [passwordNotice, setPasswordNotice] = useState('');

  // --- Admin Sellers Directory State ---
  // List of sellers (non-admin or all members)
  const sellersList = useMemo(() => {
    return members.filter(m => m.level > 0 || m.id !== 'member-admin');
  }, [members]);

  // Cuadro combinado (selected seller ID) - default to first seller or Fadner Suárez if exists
  const [selectedSellerId, setSelectedSellerId] = useState<string>(() => {
    const fadner = members.find(m => m.name.toLowerCase().includes('fadner'));
    if (fadner) return fadner.id;
    const firstSeller = members.find(m => m.level > 0);
    return firstSeller ? firstSeller.id : members[0]?.id || '';
  });

  const [searchFilter, setSearchFilter] = useState('');
  const [showSellerPassword, setShowSellerPassword] = useState(false);
  const [sellerPasswordEdit, setSellerPasswordEdit] = useState('');
  const [sellerPasswordSuccess, setSellerPasswordSuccess] = useState('');
  const [sellerPasswordError, setSellerPasswordError] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Filtered sellers for the cuadro combinado search
  const filteredSellers = useMemo(() => {
    if (!searchFilter.trim()) return sellersList;
    const q = searchFilter.toLowerCase();
    return sellersList.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.affiliateNumber && s.affiliateNumber.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.inviteCode && s.inviteCode.toLowerCase().includes(q))
    );
  }, [sellersList, searchFilter]);

  // Find currently selected seller object
  const selectedSeller = useMemo(() => {
    return members.find(m => m.id === selectedSellerId) || sellersList[0] || null;
  }, [members, selectedSellerId, sellersList]);

  // Sync password input when selected seller changes
  React.useEffect(() => {
    if (selectedSeller) {
      setSellerPasswordEdit(selectedSeller.password || '123456');
      setShowSellerPassword(false);
      setSellerPasswordSuccess('');
      setSellerPasswordError('');
    }
  }, [selectedSellerId, selectedSeller?.id]);

  const copyToClipboard = (text: string, fieldId: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const handleAdminPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeller) return;
    if (!sellerPasswordEdit.trim() || sellerPasswordEdit.trim().length < 4) {
      setSellerPasswordError('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    const res = resetMemberPassword(selectedSeller.id, sellerPasswordEdit.trim());
    if (res.success) {
      setSellerPasswordSuccess(`¡Contraseña actualizada con éxito para ${selectedSeller.name}!`);
      setSellerPasswordError('');
      setTimeout(() => setSellerPasswordSuccess(''), 3500);
    } else {
      setSellerPasswordError(res.error || 'Error al actualizar la contraseña.');
    }
  };

  const [profileError, setProfileError] = useState('');

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');

    if (documentId && documentId.trim()) {
      const cleanDocInput = documentId.replace(/\D/g, '');
      if (cleanDocInput) {
        const docExists = members.some(m => {
          if (m.id === currentMember.id) return false;
          const existingDocDigits = (m.bankInfo?.documentId || '').replace(/\D/g, '');
          return existingDocDigits && existingDocDigits === cleanDocInput;
        });
        if (docExists) {
          setProfileError(`⛔ La Cédula de Ciudadanía (${documentId.trim()}) ya está registrada con otro usuario en la plataforma.`);
          return;
        }
      }
    }

    updateProfile({
      name,
      email,
      phone,
      bankInfo: {
        walletType,
        accountNumberOrEmail,
        holderName,
        documentId,
        bankName: walletType,
        accountType: 'Billetera Digital',
        accountNumber: accountNumberOrEmail,
      },
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePersonalPasswordSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim() || newPassword.trim().length < 4) {
      setPasswordNotice('La contraseña debe tener al menos 4 caracteres.');
      return;
    }
    updateProfile({ password: newPassword.trim() });
    setPasswordNotice('¡Contraseña actualizada exitosamente!');
    setTimeout(() => setPasswordNotice(''), 3000);
  };

  const handleLoginAsSeller = (seller: Member) => {
    switchMember(seller.id);
    setActiveTab('inicio');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <span>Perfil</span>
            {isUserAdmin && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
                ADMINISTRADOR
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {isUserAdmin
              ? 'Gestión de perfil personal y directorio de credenciales de vendedores'
              : 'Tu información personal, billetera digital y seguridad'}
          </p>
        </div>

        {/* Impersonation Indicator if currently viewing as another user */}
        {currentMember.id !== authenticatedMember.id && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Viendo como: <strong>{currentMember.name}</strong></span>
            <button
              type="button"
              onClick={() => switchMember(authenticatedMember.id)}
              className="ml-2 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
            >
              Volver a Administrador
            </button>
          </div>
        )}
      </div>

      {/* Subtab Navigation for Administrator */}
      {isUserAdmin && (
        <div className="flex border-b border-slate-800 bg-[#0c0e13] p-1.5 rounded-2xl border">
          <button
            type="button"
            onClick={() => setActiveSubTab('personal')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'personal'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-white/10 font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Mi Perfil Personal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('sellers_directory')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer relative ${
              activeSubTab === 'sellers_directory'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-white/10 font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Control & Credenciales de Vendedores</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeSubTab === 'sellers_directory'
                  ? 'bg-slate-950 text-cyan-300'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              }`}
            >
              {sellersList.length}
            </span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: MI PERFIL PERSONAL (Original Form)                                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'personal' && (
        <div className="space-y-6">
          <form onSubmit={handleSavePersonal} className="space-y-6">
            {/* Main "Mi perfil" card */}
            <div className="p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-5 shadow-2xl">
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <User className="w-4 h-4 text-cyan-400" />
                <span>Datos Básicos de la Cuenta</span>
              </h2>

              <div className="space-y-4">
                {/* NOMBRE */}
                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                    NOMBRE COMPLETO
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-white font-medium text-sm outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>

                {/* CORREO */}
                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                    CORREO ELECTRÓNICO (USUARIO)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-white font-medium text-sm outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>

                {/* NÚMERO DE CELULAR */}
                <div>
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                    NÚMERO DE CELULAR
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="300 123 4567"
                    className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-white font-medium text-sm outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* ESTADO */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                      ESTADO
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={currentMember.status ? currentMember.status.toLowerCase() : 'activo'}
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-emerald-400 font-bold text-sm outline-none cursor-default capitalize"
                    />
                  </div>

                  {/* NIVEL EN EL ÁRBOL */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                      NIVEL EN EL ÁRBOL
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={currentMember.levelLabel}
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-cyan-300 font-bold text-sm outline-none cursor-default"
                    />
                  </div>

                  {/* CÓDIGO DE INVITACIÓN */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                      CÓDIGO DE INVITACIÓN
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={currentMember.inviteCode}
                      className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700/80 text-cyan-400 font-mono font-bold text-sm outline-none cursor-default"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-extrabold text-xs tracking-wider transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar cambios</span>
                </button>
              </div>
            </div>

            {/* Datos Bancarios - Billeteras Digitales Exclusivas */}
            <div className="p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-cyan-400" />
                    <span>Datos Bancarios para Recibir Transferencias</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Billeteras autorizadas: NEQUI, DAVIPLATA y BRE-B
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] font-bold self-start sm:self-auto">
                  NEQUI · DAVIPLATA · BRE-B
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-300 mb-1 font-bold">
                    BILLETERA DIGITAL
                  </label>
                  <select
                    value={walletType}
                    onChange={e => setWalletType(e.target.value as WalletType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-cyan-500/40 text-cyan-300 font-bold text-sm outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    <option value="NEQUI">NEQUI</option>
                    <option value="DAVIPLATA">DAVIPLATA</option>
                    <option value="BRE-B">BRE-B</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-bold">
                    NÚMERO DE CELULAR O CORREO REGISTRADO
                  </label>
                  <input
                    type="text"
                    required
                    value={accountNumberOrEmail}
                    onChange={e => setAccountNumberOrEmail(e.target.value)}
                    placeholder="Ej. 300 123 4567 o usuario@correo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-xs outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-medium">NOMBRE DEL TITULAR</label>
                  <input
                    type="text"
                    required
                    value={holderName}
                    onChange={e => setHolderName(e.target.value)}
                    placeholder="Nombre y apellidos del titular"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-medium">DOCUMENTO DE IDENTIDAD (CC / NIT)</label>
                  <input
                    type="text"
                    value={documentId}
                    onChange={e => setDocumentId(e.target.value)}
                    placeholder="Ej. CC 1.020.300.400"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {savedNotice && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>¡Información de perfil actualizada exitosamente!</span>
              </div>
            )}
          </form>

          {/* Cambiar Contraseña Card */}
          <div className="p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-cyan-400" />
                  <span>Seguridad & Contraseña Personal</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Actualiza tu clave personal de acceso a la plataforma
                </p>
              </div>
            </div>

            <form onSubmit={handlePersonalPasswordSave} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">NUEVA CONTRASEÑA PERSONAL</label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Crea o actualiza tu contraseña"
                  className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-sm outline-none focus:border-cyan-400"
                />
              </div>

              {passwordNotice && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{passwordNotice}</span>
                </div>
              )}

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs tracking-wider transition-all shadow-md shadow-white/10 active:scale-95 cursor-pointer"
              >
                Actualizar mi contraseña
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CONTROL DE VENDEDORES & CREDENCIALES (Admin Only)                  */}
      {/* ========================================================================= */}
      {activeSubTab === 'sellers_directory' && isUserAdmin && (
        <div className="space-y-6">
          {/* Informational Guidance Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-cyan-950/40 border border-cyan-500/30 shadow-xl space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white tracking-tight">
                  Directorio & Control de Credenciales de Vendedores
                </h3>
                <p className="text-xs text-slate-300">
                  Visualiza el correo y contraseña de cualquier afiliado para realizar pruebas directas o soporte.
                </p>
              </div>
            </div>
          </div>

          {/* CUADRO COMBINADO (SELECTOR DROPDOWN) & SEARCH */}
          <div className="p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span>Cuadro Combinado: Selecciona un Vendedor</span>
                </label>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Elige a cualquier afiliado registrado para ver sus datos de acceso completos y probar su vista.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono font-bold self-start sm:self-auto">
                {sellersList.length} registrados en red
              </span>
            </div>

            {/* Search Filter Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                placeholder="Filtrar por nombre, correo, # de afiliado o celular..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151820] border border-slate-700/80 text-white placeholder-slate-500 text-xs outline-none focus:border-cyan-400 transition-colors"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter('')}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-white"
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* El Cuadro Combinado (Select Dropdown) */}
            <div>
              <select
                value={selectedSellerId}
                onChange={e => setSelectedSellerId(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-[#151820] border-2 border-cyan-500/50 text-white font-bold text-sm outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
              >
                {filteredSellers.map(s => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white py-1">
                    [#{s.affiliateNumber || 'SIN-N°'}] {s.name} · {s.levelLabel} ({s.status}) · {s.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* DETALLES Y CREDENCIALES DEL VENDEDOR SELECCIONADO */}
          {selectedSeller ? (
            <div className="space-y-5">
              {/* Card 1: Identity & 1-Click Login Button */}
              <div className="p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 space-y-5 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-white/10 shrink-0">
                      {selectedSeller.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-black text-white tracking-tight">
                          {selectedSeller.name}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                            selectedSeller.status === 'ACTIVO'
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                              : 'bg-rose-500/15 border border-rose-500/30 text-rose-400'
                          }`}
                        >
                          {selectedSeller.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] font-bold">
                          {selectedSeller.levelLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-2 font-mono">
                        <span>Afiliado: #{selectedSeller.affiliateNumber}</span>
                        <span>•</span>
                        <span>Código: {selectedSeller.inviteCode}</span>
                      </p>
                    </div>
                  </div>

                  {/* 1-CLICK ACTION: INGRESAR COMO ESTE VENDEDOR */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleLoginAsSeller(selectedSeller)}
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 font-black text-xs tracking-wider transition-all shadow-lg shadow-emerald-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Ingresar a su Pantalla (Probar Vista)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleMemberStatus(selectedSeller.id)}
                      className={`px-3.5 py-3 rounded-xl font-bold text-xs border transition-colors cursor-pointer text-center ${
                        selectedSeller.status === 'ACTIVO'
                          ? 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'
                          : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                      }`}
                    >
                      {selectedSeller.status === 'ACTIVO' ? 'Suspender' : 'Reactivar'}
                    </button>
                  </div>
                </div>

                {/* HIGHLIGHTED ACCESS CREDENTIALS CARD (EMAIL & PASSWORD) */}
                <div className="p-5 rounded-2xl bg-[#151820] border-2 border-cyan-500/40 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wider font-mono">
                      <Lock className="w-4 h-4 text-cyan-400" />
                      <span>Credenciales de Ingreso a la Plataforma</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const info = `DigyGo Credenciales:\nVendedor: ${selectedSeller.name}\nCorreo: ${selectedSeller.email}\nContraseña: ${selectedSeller.password || '123456'}\nAfiliado: #${selectedSeller.affiliateNumber}\nCódigo: ${selectedSeller.inviteCode}`;
                        copyToClipboard(info, 'all_creds');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedField === 'all_creds' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">¡Copiadas!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar Todo</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* USERNAME / EMAIL */}
                    <div className="p-3.5 rounded-xl bg-[#101217] border border-slate-700/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                          CORREO ELECTRÓNICO (USUARIO)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(selectedSeller.email, 'email')}
                          className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono font-bold cursor-pointer"
                        >
                          {copiedField === 'email' ? (
                            <span className="text-emerald-400">¡Copiado!</span>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="text-sm font-mono font-extrabold text-white select-all break-all">
                        {selectedSeller.email}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        También puede ingresar escribiendo su número de afiliado:{' '}
                        <strong className="text-cyan-300">{selectedSeller.affiliateNumber}</strong>
                      </div>
                    </div>

                    {/* PASSWORD */}
                    <div className="p-3.5 rounded-xl bg-[#101217] border border-slate-700/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                          CONTRASEÑA ACTUAL
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowSellerPassword(!showSellerPassword)}
                            className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 font-mono cursor-pointer"
                          >
                            {showSellerPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{showSellerPassword ? 'Ocultar' : 'Ver'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => copyToClipboard(selectedSeller.password || '123456', 'pass')}
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono font-bold cursor-pointer"
                          >
                            {copiedField === 'pass' ? (
                              <span className="text-emerald-400">¡Copiada!</span>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="text-base font-mono font-extrabold text-amber-300 select-all tracking-wider">
                        {showSellerPassword ? (selectedSeller.password || '123456') : '••••••••'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Clave activa registrada en la base de datos de DigyGo.
                      </div>
                    </div>
                  </div>

                  {/* RESET OR EDIT SELLER'S PASSWORD DIRECTLY */}
                  <form onSubmit={handleAdminPasswordReset} className="pt-2 border-t border-slate-800 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-300">
                      Asignar o Modificar Contraseña de este Vendedor (Control de Administrador)
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={sellerPasswordEdit}
                        onChange={e => setSellerPasswordEdit(e.target.value)}
                        placeholder="Escribe la nueva contraseña para este afiliado"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#101217] border border-slate-700 text-white font-mono text-xs outline-none focus:border-cyan-400"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs tracking-wider transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar Nueva Clave</span>
                      </button>
                    </div>

                    {sellerPasswordSuccess && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{sellerPasswordSuccess}</span>
                      </div>
                    )}
                    {sellerPasswordError && (
                      <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{sellerPasswordError}</span>
                      </div>
                    )}
                  </form>
                </div>

                {/* Card 2: Contact, Sponsorship, and Digital Wallet Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Contact & Hierarchy Info */}
                  <div className="p-4 rounded-xl bg-[#151820] border border-slate-800 space-y-3">
                    <h3 className="font-bold text-white text-xs flex items-center gap-2 border-b border-slate-800 pb-2">
                      <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Contacto & Jerarquía</span>
                    </h3>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Teléfono Celular:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-white font-bold">{selectedSeller.phone || 'No registrado'}</span>
                          {selectedSeller.phone && (
                            <a
                              href={`https://wa.me/57${selectedSeller.phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold hover:bg-emerald-500/30 transition-colors"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Patrocinador Directo:</span>
                        <span className="font-semibold text-cyan-300">{selectedSeller.sponsorName || 'Administrador (Línea Directa)'}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Nivel en la Red:</span>
                        <span className="font-mono font-bold text-white">{selectedSeller.levelLabel}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Saldo Disponible:</span>
                        <span className="font-mono font-extrabold text-emerald-400 text-sm">
                          ${selectedSeller.availableBalance?.toLocaleString('es-CO') || 0} COP
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Digital Wallet Info */}
                  <div className="p-4 rounded-xl bg-[#151820] border border-slate-800 space-y-3">
                    <h3 className="font-bold text-white text-xs flex items-center gap-2 border-b border-slate-800 pb-2">
                      <Wallet className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Billetera Digital para Pagos</span>
                    </h3>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Billetera Autorizada:</span>
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold text-[10px]">
                          {selectedSeller.bankInfo?.walletType || selectedSeller.bankInfo?.bankName || 'NEQUI'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">N° Cuenta o Celular:</span>
                        <span className="font-mono text-white font-bold">
                          {selectedSeller.bankInfo?.accountNumberOrEmail || selectedSeller.bankInfo?.accountNumber || selectedSeller.phone || 'Pendiente'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Titular de Cuenta:</span>
                        <span className="font-semibold text-white">
                          {selectedSeller.bankInfo?.holderName || selectedSeller.name}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Documento / Cédula:</span>
                        <span className="font-mono text-slate-300">
                          {selectedSeller.bankInfo?.documentId || 'No registrado'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[#101217] border border-slate-800 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">No se encontraron vendedores</p>
              <p className="text-xs text-slate-500">Prueba ajustando el filtro de búsqueda.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
