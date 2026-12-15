import React, { useState } from 'react';
import { useDigyGo } from '../context/DigyGoContext';
import { formatCOP } from '../utils/currency';
import { Member } from '../types';
import {
  Lock,
  UserPlus,
  Share2,
  Copy,
  Check,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Phone,
  Mail,
  ChevronDown,
  X,
  ExternalLink,
  Shield,
  Search,
  Network,
  GitBranch,
  Layers,
  ArrowDown,
  Key,
  Sliders,
  Users,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const NetworkTree: React.FC = () => {
  const {
    currentMember,
    members,
    orders,
    registerMemberWithNumber,
    toggleMemberStatus,
    resetMemberPassword,
    isAdmin,
    isImpersonating,
    profitRates,
    maxReferralsPerSeller,
    updateMaxReferralsPerSeller,
    getActiveDirectReferralsCount,
  } = useDigyGo();

  const isSuperAdmin = isImpersonating ? false : isAdmin;

  // State
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerSponsorId, setRegisterSponsorId] = useState<string>(currentMember.id);
  const [copiedCode, setCopiedCode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [adminResetPasswordInput, setAdminResetPasswordInput] = useState('');
  const [adminResetNotice, setAdminResetNotice] = useState('');
  const [selectedComboMemberId, setSelectedComboMemberId] = useState<string>('');
  const [treeZoom, setTreeZoom] = useState<number>(1.0);

  // Admin Tree Mode: 'global' vs 'two-level' vs 'quotas' (Control de Cupos)
  const [adminTreeMode, setAdminTreeMode] = useState<'global' | 'two-level' | 'quotas'>(
    isSuperAdmin ? 'global' : 'two-level'
  );
  const [adminInspectRootId, setAdminInspectRootId] = useState<string>(
    isSuperAdmin ? 'member-l1-carlos' : currentMember.id
  );
  const [customQuotaInput, setCustomQuotaInput] = useState<string>(
    maxReferralsPerSeller !== null ? String(maxReferralsPerSeller) : '2'
  );
  const [quotaNotice, setQuotaNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // Determine root member for 2-level view:
  // For normal sellers, root is STRICTLY themselves (currentMember).
  // No lines go upwards, satisfying:
  // "no debe ir lineas hacia arriba, pues a el le debe interesar es los que tenga debajo y las ventas de ellos."
  const rootMember = isSuperAdmin
    ? members.find(m => m.id === adminInspectRootId) || members.find(m => m.level === 1) || currentMember
    : currentMember;

  // 1. Primera línea: Direct active invitees of rootMember
  const primeraLinea = members.filter(
    m => m.sponsorId === rootMember.id && m.status === 'ACTIVO'
  );

  // 2. Segunda línea: Active invitees of members in primera línea
  const primeraLineaIds = new Set(primeraLinea.map(m => m.id));
  const segundaLinea = members.filter(
    m => m.sponsorId && primeraLineaIds.has(m.sponsorId) && m.status === 'ACTIVO'
  );

  // 3. Deeper levels: Invitees of segunda línea (hidden / private)
  const segundaLineaIds = new Set(segundaLinea.map(m => m.id));
  const deeperMembers = members.filter(m => m.sponsorId && segundaLineaIds.has(m.sponsorId) && m.status === 'ACTIVO');

  // Retired members across platform (for Admin)
  const retiredMembers = members.filter(m => m.status === 'RETIRADO' || m.status === 'ELIMINADO');

  // Compute sales stats for member
  const getSalesForMember = (memberId: string) => {
    return orders
      .filter(o => o.sellerId === memberId)
      .reduce((sum, o) => sum + o.totalAmount, 0);
  };

  const getOrdersCountForMember = (memberId: string) => {
    return orders.filter(o => o.sellerId === memberId).length;
  };

  // Profit contributed to the root member from a downline seller's sales
  const getProfitContributedToRoot = (seller: Member, lineType: 'l1' | 'l2') => {
    const totalSales = getSalesForMember(seller.id);
    if (isSuperAdmin) {
      return (totalSales * profitRates.admin) / 100;
    }
    const rate = lineType === 'l1' ? profitRates.level1 : profitRates.level2;
    return (totalSales * rate) / 100;
  };

  const primeraSalesTotal = primeraLinea.reduce((sum, m) => sum + getSalesForMember(m.id), 0);
  const segundaSalesTotal = segundaLinea.reduce((sum, m) => sum + getSalesForMember(m.id), 0);
  const totalDownlineSales = primeraSalesTotal + segundaSalesTotal;

  // Global Company Financials (For Admin)
  const totalGlobalGmv = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalAdmin3Pct = (totalGlobalGmv * profitRates.admin) / 100;
  const totalSellerEarnings = members
    .filter(m => m.level > 0)
    .reduce((sum, m) => sum + m.totalEarned, 0);

  // Group members by level for Global Scheme
  const adminMember = members.find(m => m.level === 0) || currentMember;
  const level1Members = members.filter(m => m.level === 1 && m.status === 'ACTIVO');
  const level2Members = members.filter(m => m.level === 2 && m.status === 'ACTIVO');
  const level3Members = members.filter(m => m.level === 3 && m.status === 'ACTIVO');

  // Helpers
  const getInitials = (name: string) => {
    const clean = name.trim();
    if (!clean) return 'DG';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.substring(0, 2).toUpperCase();
  };

  const handleCopyInviteCode = () => {
    navigator.clipboard.writeText(currentMember.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleApplyQuotaLimit = (limit: number | null) => {
    const res = updateMaxReferralsPerSeller(limit);
    if (res.success) {
      if (limit !== null) {
        setCustomQuotaInput(String(limit));
      }
      setQuotaNotice({ type: 'success', text: res.message });
    } else {
      setQuotaNotice({ type: 'error', text: res.message });
    }
    setTimeout(() => setQuotaNotice(null), 5000);
  };

  const handleSaveCustomQuota = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customQuotaInput, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setQuotaNotice({
        type: 'error',
        text: 'Ingresa un número entero válido mayor o igual a 1.',
      });
      setTimeout(() => setQuotaNotice(null), 4000);
      return;
    }
    handleApplyQuotaLimit(parsed);
  };

  const activeSellersForQuota = members.filter(m => m.level > 0 && m.status === 'ACTIVO');
  const fullQuotaSellersCount =
    maxReferralsPerSeller === null
      ? 0
      : activeSellersForQuota.filter(
          m => getActiveDirectReferralsCount(m.id) >= maxReferralsPerSeller
        ).length;
  const availableQuotaSellersCount = activeSellersForQuota.length - fullQuotaSellersCount;
  const adminDirectReferralsCount = getActiveDirectReferralsCount(adminMember.id);

  const selectedModalSponsor = members.find(m => m.id === registerSponsorId) || currentMember;
  const selectedModalSponsorUsed = getActiveDirectReferralsCount(selectedModalSponsor.id);
  const isSelectedModalSponsorFull =
    selectedModalSponsor.level !== 0 &&
    maxReferralsPerSeller !== null &&
    selectedModalSponsorUsed >= maxReferralsPerSeller;

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!regName.trim() || !regEmail.trim()) {
      setRegError('Por favor completa nombre y correo.');
      return;
    }

    const sponsor = members.find(m => m.id === registerSponsorId) || currentMember;

    const res = registerMemberWithNumber({
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      sponsorCodeOrNumber: sponsor.inviteCode || sponsor.affiliateNumber,
    });

    if (!res.success) {
      setRegError(res.error || 'Error al inscribir.');
    } else {
      setRegSuccess(`¡Vendedor inscrito exitosamente bajo ${sponsor.name}!`);
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setTimeout(() => {
        setShowRegisterModal(false);
        setRegSuccess('');
      }, 1500);
    }
  };

  return (
    <div className="space-y-8 font-sans selection:bg-cyan-500 selection:text-slate-950 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Árbol
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Estructura de patrocinio ilimitada
          </p>
          <span className="text-[11px] font-mono text-slate-500 block mt-1">
            v2026.07.19-19:23 · sin sincronización en este navegador
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setRegisterSponsorId(currentMember.id);
              setShowRegisterModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#b42b38] hover:bg-[#c83543] text-white font-extrabold text-xs tracking-wide transition-all shadow-lg shadow-[#b42b38]/20 active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Inscribir en línea</span>
          </button>

          <button
            onClick={handleCopyInviteCode}
            className="px-3.5 py-2.5 rounded-xl bg-[#151820] hover:bg-[#1c1f28] border border-white/15 text-slate-200 text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 cursor-pointer"
            title="Copiar mi código de invitación"
          >
            {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
            <span className="font-mono">{currentMember.inviteCode}</span>
          </button>
        </div>
      </div>


      {/* ADMIN CONTROLS: Switch between Global Company Tree and Specific Seller 2-Level Inspection */}
      {isSuperAdmin && (
        <div className="p-5 rounded-3xl bg-[#101217] border border-cyan-500/40 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white">
                  Panel de Supervisión Global del Administrador
                </h3>
                <p className="text-xs text-slate-400">
                  Como Titular recibes el {profitRates.admin}% de todas las ventas y puedes ver toda la red o inspeccionar cualquier línea particular.
                </p>
              </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex flex-wrap items-center p-1 rounded-xl bg-[#151820] border border-slate-800 self-start sm:self-auto gap-1">
              <button
                type="button"
                onClick={() => setAdminTreeMode('global')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  adminTreeMode === 'global'
                    ? 'bg-cyan-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>Árbol Global Completo</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminTreeMode('two-level')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  adminTreeMode === 'two-level'
                    ? 'bg-cyan-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Modo Vendedor (2 Niveles)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCustomQuotaInput(maxReferralsPerSeller !== null ? String(maxReferralsPerSeller) : '2');
                  setAdminTreeMode('quotas');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  adminTreeMode === 'quotas'
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'text-amber-300 hover:text-amber-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>
                  Control de Cupos ({maxReferralsPerSeller === null ? '∞' : `${maxReferralsPerSeller} máx.`})
                </span>
              </button>
            </div>
          </div>

          {/* Admin Global KPI Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Afiliados en la Red</span>
              <span className="text-lg font-mono font-bold text-white mt-0.5 block">
                {members.filter(m => m.status === 'ACTIVO').length} activos
              </span>
              {retiredMembers.length > 0 && (
                <span className="text-[10px] text-rose-400 font-semibold block mt-0.5">
                  {retiredMembers.length} retirado(s)
                </span>
              )}
            </div>
            <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Ventas Totales (GMV)</span>
              <span className="text-lg font-mono font-bold text-white mt-0.5 block">{formatCOP(totalGlobalGmv)}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#151820] border border-cyan-500/30">
              <span className="text-cyan-400 block text-[10px] uppercase font-bold">Tu Utilidad Titular ({profitRates.admin}%)</span>
              <span className="text-lg font-mono font-bold text-cyan-300 mt-0.5 block">{formatCOP(totalAdmin3Pct)}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#151820] border border-emerald-500/30">
              <span className="text-emerald-400 block text-[10px] uppercase font-bold">Ganancias para Vendedores</span>
              <span className="text-lg font-mono font-bold text-emerald-300 mt-0.5 block">{formatCOP(totalSellerEarnings)}</span>
            </div>
          </div>

          {/* Selector when inspecting specific seller in 2-level mode */}
          {adminTreeMode === 'two-level' && (
            <div className="flex items-center gap-2 pt-1 text-xs">
              <span className="text-slate-400 font-semibold">Inspeccionando la línea de:</span>
              <select
                value={adminInspectRootId}
                onChange={e => setAdminInspectRootId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#151820] border border-cyan-500/50 text-cyan-300 font-bold outline-none cursor-pointer"
              >
                {members
                  .filter(m => m.level > 0)
                  .map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.levelLabel}) - #{m.affiliateNumber}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* VIEW 0: ADMIN CONTROL DE CUPOS DE REFERIDOS */}
      {isSuperAdmin && adminTreeMode === 'quotas' ? (
        <div className="rounded-3xl bg-[#101217] border border-amber-500/40 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <span>Control de Cupos de Referidos por Vendedor</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Regula cuántos vendedores directos activos puede ingresar cada vendedor debajo de su línea para asegurar un crecimiento ordenado y sin fallas en las entregas. <strong className="text-cyan-300">El Administrador no tiene límite</strong> y recibe automáticamente a quien se registre sin código de referente.
              </p>
            </div>

            <div className="px-4 py-2 rounded-2xl bg-[#151820] border border-amber-500/40 text-center shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                Cupo Vigente por Vendedor
              </span>
              <span className="text-xl font-black font-mono text-amber-300">
                {maxReferralsPerSeller === null ? 'Sin límite (∞)' : `${maxReferralsPerSeller} referido(s)`}
              </span>
            </div>
          </div>

          {quotaNotice && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                quotaNotice.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              {quotaNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{quotaNotice.text}</span>
            </div>
          )}

          {/* Quick presets & custom input */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#151820] border border-slate-800 space-y-4">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Ajuste Rápido de Cupos (1 clic)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Puedes iniciar en 2 referidos y aumentar gradualmente a 3, 5, 8 o más según tu capacidad logística.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[2, 3, 5, 8, 10].map(preset => {
                  const isActive = maxReferralsPerSeller === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleApplyQuotaLimit(preset)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/20'
                          : 'bg-[#101217] hover:bg-slate-800 text-slate-200 border-slate-700'
                      }`}
                    >
                      {preset} {preset === 2 ? 'referidos (Inicial)' : 'referidos'}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleApplyQuotaLimit(null)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                    maxReferralsPerSeller === null
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-white/10'
                      : 'bg-[#101217] hover:bg-slate-800 text-cyan-300 border-cyan-500/30'
                  }`}
                >
                  ∞ Sin límite
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSaveCustomQuota}
              className="lg:col-span-5 p-5 rounded-2xl bg-[#151820] border border-slate-800 space-y-3 flex flex-col justify-between"
            >
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-1">
                  Cantidad Personalizada
                </label>
                <p className="text-[11px] text-slate-400 mb-2.5">
                  Escribe cualquier límite exacto de referidos directos por vendedor.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={customQuotaInput}
                    onChange={e => setCustomQuotaInput(e.target.value)}
                    className="w-28 px-3.5 py-2.5 rounded-xl bg-[#101217] border border-slate-700 focus:border-amber-400 text-white font-mono font-bold text-sm outline-none"
                  />
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-all cursor-pointer shadow-md"
                  >
                    Guardar Cupo
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Nota: Los referidos retirados no consumen cupo; al desactivar un referido, el vendedor recupera ese espacio.
              </p>
            </form>
          </div>

          {/* Summary KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-[#151820] border border-emerald-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-400 block">Con Cupo Disponible</span>
                <span className="text-xl font-black font-mono text-white mt-0.5 block">
                  {availableQuotaSellersCount} vendedor(es)
                </span>
              </div>
              <Users className="w-6 h-6 text-emerald-400/70" />
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-amber-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-400 block">Cupo Lleno</span>
                <span className="text-xl font-black font-mono text-white mt-0.5 block">
                  {fullQuotaSellersCount} vendedor(es)
                </span>
              </div>
              <AlertTriangle className="w-6 h-6 text-amber-400/70" />
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-cyan-400 block">Directos del Administrador</span>
                <span className="text-xl font-black font-mono text-cyan-300 mt-0.5 block">
                  {adminDirectReferralsCount} / ∞
                </span>
              </div>
              <Shield className="w-6 h-6 text-cyan-400/70" />
            </div>
          </div>

          {/* Seller quota occupancy table */}
          <div className="rounded-2xl bg-[#0c0e13] border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-[#151820] border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">
                Estado de Cupos por Vendedor Activo ({activeSellersForQuota.length})
              </span>
              <span className="text-[11px] text-slate-400">
                El Administrador ({adminMember.inviteCode}) siempre puede recibir nuevos vendedores sin código o directos.
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#101217] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Vendedor</th>
                    <th className="py-3 px-4">Patrocinador</th>
                    <th className="py-3 px-4 text-center">Referidos Activos</th>
                    <th className="py-3 px-4 text-center">Estado de Cupo</th>
                    <th className="py-3 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {activeSellersForQuota.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                        No hay vendedores activos registrados aún.
                      </td>
                    </tr>
                  ) : (
                    activeSellersForQuota.map(seller => {
                      const used = getActiveDirectReferralsCount(seller.id);
                      const isFull = maxReferralsPerSeller !== null && used >= maxReferralsPerSeller;
                      const remaining =
                        maxReferralsPerSeller !== null ? Math.max(0, maxReferralsPerSeller - used) : null;

                      return (
                        <tr key={seller.id} className="hover:bg-[#151820]/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">{seller.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              #{seller.affiliateNumber} · {seller.inviteCode} · Nivel {seller.level}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-300">
                            {seller.sponsorName || 'Administrador'}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-white">
                            {used} / {maxReferralsPerSeller === null ? '∞' : maxReferralsPerSeller}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {maxReferralsPerSeller === null ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                Sin límite
                              </span>
                            ) : isFull ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                Cupo Lleno ({used}/{maxReferralsPerSeller})
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                {remaining} cupo(s) disponible(s)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={isFull}
                              onClick={() => {
                                setRegisterSponsorId(seller.id);
                                setShowRegisterModal(true);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                                isFull
                                  ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 cursor-pointer'
                              }`}
                            >
                              {isFull ? 'Lleno' : '+ Inscribir'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : isSuperAdmin && adminTreeMode === 'global' ? (
        <div className="rounded-3xl bg-[#101217] border border-cyan-500/30 p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <Network className="w-5 h-5 text-cyan-400" />
                <span>Esquema Completo de Toda la Red de Afiliados</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Visualización integral de todos los vendedores inscritos, sus relaciones jerárquicas y las ventas y utilidades acumuladas en cada nivel.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono text-xs font-bold hidden sm:inline-block">
                Directas ({profitRates.directSeller}%) ➔ Línea 1 ({profitRates.level1}%) ➔ Línea 2 ({profitRates.level2}%)
              </span>
              {/* Zoom Controls */}
              <div className="flex items-center gap-1.5 bg-[#151820] px-2.5 py-1.5 rounded-xl border border-slate-700/80 shrink-0">
                <span className="text-[11px] text-slate-400 font-mono">Zoom:</span>
                <button
                  type="button"
                  onClick={() => setTreeZoom(z => Math.max(0.3, z - 0.1))}
                  className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold flex items-center justify-center text-xs transition-all cursor-pointer"
                  title="Alejar (Zoom Out)"
                >
                  -
                </button>
                <span className="text-xs font-mono text-white font-bold w-12 text-center">
                  {Math.round(treeZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setTreeZoom(z => Math.min(2.0, z + 0.1))}
                  className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold flex items-center justify-center text-xs transition-all cursor-pointer"
                  title="Acercar (Zoom In)"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setTreeZoom(1.0)}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px] transition-all cursor-pointer"
                  title="Restablecer Zoom"
                >
                  100%
                </button>
              </div>
            </div>
          </div>

          {/* Full Global Hierarchy Tree Chart */}
          <div className="overflow-auto py-8 px-4 min-h-[500px] flex justify-start sm:justify-center w-full shadow-inner rounded-2xl bg-[#0c0e13]/60 border border-slate-800/80">
            <div
              className="inline-flex flex-col items-center min-w-[780px] space-y-8"
              style={{ transform: `scale(${treeZoom})`, transformOrigin: 'top center', transition: 'transform 0.15s ease' }}
            >
              {/* Level 0: ADMINISTRADOR (Titular de la App) */}
              <div className="flex flex-col items-center">
                <div
                  onClick={() => setSelectedMember(adminMember)}
                  className="w-64 p-5 rounded-2xl bg-[#151820] border-2 border-cyan-400 shadow-xl text-center cursor-pointer hover:scale-[1.02] transition-all"
                >
                  <div className="w-11 h-11 rounded-full bg-[#d5d9e2] text-[#07080a] font-extrabold flex items-center justify-center font-mono text-base mx-auto shadow-md">
                    {getInitials(adminMember.level === 0 ? 'Titular' : adminMember.name)}
                  </div>
                  <h3 className="font-extrabold text-white text-base mt-2 truncate">
                    {adminMember.level === 0 ? 'Titular' : adminMember.name}
                  </h3>
                  <p className="text-xs font-bold text-cyan-400 mt-0.5">
                    Titular ({profitRates.admin}% Fijo en Todo)
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-slate-800 text-xs flex items-center justify-between font-mono">
                    <span className="text-slate-400">Comisión {profitRates.admin}%:</span>
                    <span className="font-bold text-cyan-300">{formatCOP(totalAdmin3Pct)}</span>
                  </div>
                </div>

                {/* Vertical Trunk Line down to Level 1 */}
                <div className="w-0.5 h-8 bg-slate-700" />
              </div>

              {/* Level 1 */}
              <div className="w-full flex flex-col items-center">
                <div className="mb-2 text-center">
                  <span className="px-3 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    Nivel 1 ({profitRates.directSeller}% de Utilidad por Venta)
                  </span>
                </div>

                <div className="flex items-start justify-center gap-8 w-full">
                  {level1Members.map(l1 => {
                    const l1Children = members.filter(m => m.sponsorId === l1.id);
                    const l1Sales = getSalesForMember(l1.id);

                    return (
                      <div key={l1.id} className="flex flex-col items-center flex-1 max-w-xs">
                        {/* Level 1 Card */}
                        <div
                          onClick={() => setSelectedMember(l1)}
                          className="w-52 p-4 rounded-2xl bg-[#151820] border border-emerald-500/40 text-center hover:border-emerald-400 transition-all shadow-lg cursor-pointer hover:scale-[1.02]"
                        >
                          <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold flex items-center justify-center font-mono text-sm mx-auto">
                            {getInitials(l1.name)}
                          </div>
                          <h4 className="font-bold text-white text-sm mt-2 truncate">{l1.name}</h4>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">
                            {l1.inviteCode} · #{l1.affiliateNumber}
                          </p>

                          <div className="mt-2 grid grid-cols-2 gap-1 pt-2 border-t border-slate-800 text-[11px] font-mono">
                            <div className="text-left">
                              <span className="text-slate-500 block text-[10px]">Ventas:</span>
                              <span className="text-white font-bold">${l1Sales.toFixed(0)}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-500 block text-[10px]">Utilidad:</span>
                              <span className="text-emerald-400 font-bold">{profitRates.directSeller}%</span>
                            </div>
                          </div>
                        </div>

                        {/* Connector down to Level 2 if has children */}
                        {l1Children.length > 0 && (
                          <div className="flex flex-col items-center w-full mt-1">
                            <div className="w-0.5 h-6 bg-slate-700" />

                            {/* Level 2 Container */}
                            <div className="mb-2 text-center">
                              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-400 text-[10px] font-bold uppercase tracking-wider">
                                Nivel 2 (7% Utilidad)
                              </span>
                            </div>

                            <div className="flex items-start justify-center gap-4 w-full">
                              {l1Children.map(l2 => {
                                const l2Children = members.filter(m => m.sponsorId === l2.id);
                                const l2Sales = getSalesForMember(l2.id);

                                return (
                                  <div key={l2.id} className="flex flex-col items-center flex-1 max-w-[180px]">
                                    {/* Level 2 Card */}
                                    <div
                                      onClick={() => setSelectedMember(l2)}
                                      className="w-44 p-3.5 rounded-2xl bg-[#151820] border border-purple-500/40 text-center hover:border-purple-400 transition-all shadow-md cursor-pointer hover:scale-[1.02]"
                                    >
                                      <div className="w-9 h-9 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold flex items-center justify-center font-mono text-xs mx-auto">
                                        {getInitials(l2.name)}
                                      </div>
                                      <h5 className="font-bold text-white text-xs mt-1.5 truncate">{l2.name}</h5>
                                      <p className="text-[11px] text-slate-400 font-mono">{l2.inviteCode}</p>

                                      <div className="mt-2 pt-1.5 border-t border-slate-800/80 text-[10px] font-mono flex items-center justify-between">
                                        <span className="text-slate-400">Ventas: ${l2Sales.toFixed(0)}</span>
                                        <span className="text-purple-400 font-bold">7%</span>
                                      </div>
                                    </div>

                                    {/* Connector down to Level 3 */}
                                    {l2Children.length > 0 && (
                                      <div className="flex flex-col items-center w-full mt-1">
                                        <div className="w-0.5 h-6 bg-slate-700" />

                                        <div className="flex flex-row flex-wrap items-start justify-center gap-4 w-full">
                                          {l2Children.map(l3 => {
                                            const l3Sales = getSalesForMember(l3.id);
                                            return (
                                              <div
                                                key={l3.id}
                                                onClick={() => setSelectedMember(l3)}
                                                className="w-44 p-3 rounded-2xl bg-[#111319] border border-amber-500/40 text-center hover:border-amber-400 transition-all shadow-sm cursor-pointer hover:scale-[1.02]"
                                              >
                                                <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold flex items-center justify-center font-mono text-xs mx-auto">
                                                  {getInitials(l3.name)}
                                                </div>
                                                <div className="font-bold text-white text-xs mt-1 truncate">{l3.name}</div>
                                                <div className="text-[10px] text-amber-400 font-mono">Nivel 3 (2% Utilidad)</div>
                                                <div className="text-[10px] text-slate-400 font-mono mt-1">
                                                  Ventas: ${l3Sales.toFixed(0)}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* VIEW 2: STANDARD SELLER 2-LEVEL DOWNWARDS TREE (matching image_91998362.png) */
        <div className="rounded-3xl bg-[#101217] border border-slate-800/80 p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          {/* Card Header matching screenshot */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Mi red de patrocinio
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Ves tu primera línea (tus invitados) y tu segunda línea (los invitados de tus invitados). Los niveles más profundos son privados de cada vendedor.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#151820] border border-slate-700/80 text-xs font-semibold text-slate-300 font-mono hidden sm:inline-flex">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>
                  {primeraLinea.length}
                  {rootMember.level > 0 && maxReferralsPerSeller !== null
                    ? ` / ${maxReferralsPerSeller}`
                    : ''}{' '}
                  {primeraLinea.length === 1 ? 'invitado directo' : 'invitados directos'}
                </span>
              </span>
              {/* Zoom Controls */}
              <div className="flex items-center gap-1.5 bg-[#151820] px-2.5 py-1.5 rounded-xl border border-slate-700/80 shrink-0">
                <span className="text-[11px] text-slate-400 font-mono">Zoom:</span>
                <button
                  type="button"
                  onClick={() => setTreeZoom(z => Math.max(0.3, z - 0.1))}
                  className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold flex items-center justify-center text-xs transition-all cursor-pointer"
                  title="Alejar (Zoom Out)"
                >
                  -
                </button>
                <span className="text-xs font-mono text-white font-bold w-12 text-center">
                  {Math.round(treeZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setTreeZoom(z => Math.min(2.0, z + 0.1))}
                  className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold flex items-center justify-center text-xs transition-all cursor-pointer"
                  title="Acercar (Zoom In)"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setTreeZoom(1.0)}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px] transition-all cursor-pointer"
                  title="Restablecer Zoom"
                >
                  100%
                </button>
              </div>
            </div>
          </div>

          {/* Tree Canvas */}
          <div className="overflow-auto py-8 px-4 min-h-[460px] flex justify-start sm:justify-center w-full shadow-inner rounded-2xl bg-[#0c0e13]/60 border border-slate-800/80">
            <div
              className="inline-flex flex-col items-center min-w-[620px]"
              style={{ transform: `scale(${treeZoom})`, transformOrigin: 'top center', transition: 'transform 0.15s ease' }}
            >
              {/* 1. ROOT NODE: "Tú" (No lines above) */}
              <div className="flex flex-col items-center">
                <div
                  onClick={() => setSelectedMember(rootMember)}
                  className="w-48 p-4 rounded-2xl bg-[#151820] border-2 border-cyan-400 shadow-xl text-center relative cursor-pointer hover:scale-[1.02] transition-all group"
                >
                  <div className="w-10 h-10 rounded-full bg-[#d5d9e2] text-[#07080a] font-extrabold flex items-center justify-center font-mono text-sm mx-auto shadow-md">
                    {getInitials(rootMember.name)}
                  </div>

                  <h3 className="font-bold text-white text-sm mt-2.5 truncate" title={rootMember.name}>
                    {rootMember.name}
                  </h3>

                  <p className="text-xs text-slate-400 mt-0.5">
                    {rootMember.id === currentMember.id ? 'Tú' : rootMember.levelLabel}
                  </p>

                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-extrabold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>ACTIVO</span>
                  </div>
                </div>

                {primeraLinea.length > 0 && (
                  <div className="w-0.5 h-8 bg-slate-700" />
                )}
              </div>

              {/* 2. PRIMERA LÍNEA (Tus Invitados Directos) */}
              {primeraLinea.length === 0 ? (
                <div className="text-center py-8 px-4 max-w-md">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-3">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Aún no tienes vendedores en tu primera línea</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Comparte tu código de invitación <strong className="text-cyan-400 font-mono">{rootMember.inviteCode}</strong> para que nuevos vendedores se inscriban debajo de ti y comiencen a generar utilidades para tu red.
                  </p>
                  <button
                    onClick={() => {
                      setRegisterSponsorId(rootMember.id);
                      setShowRegisterModal(true);
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
                  >
                    Inscribir mi primer invitado
                  </button>
                </div>
              ) : (
                <div className="relative w-full flex flex-col items-center">
                  {primeraLinea.length > 1 && (
                    <div
                      className="h-0.5 bg-slate-700 absolute top-0"
                      style={{
                        left: `calc(100% / ${primeraLinea.length * 2})`,
                        right: `calc(100% / ${primeraLinea.length * 2})`,
                      }}
                    />
                  )}

                  <div className="flex items-start justify-center gap-8 sm:gap-14 w-full">
                    {primeraLinea.map(child => {
                      const childChildren = members.filter(m => m.sponsorId === child.id);
                      const isSuspended = child.status === 'SUSPENDIDO';

                      return (
                        <div key={child.id} className="flex flex-col items-center flex-1 max-w-[220px]">
                          <div className="w-0.5 h-6 bg-slate-700" />

                          <div
                            onClick={() => setSelectedMember(child)}
                            className="w-44 p-4 rounded-2xl bg-[#151820] border border-slate-800 text-center hover:border-cyan-500/60 transition-all shadow-lg cursor-pointer group hover:scale-[1.02]"
                          >
                            <div className="w-9 h-9 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold flex items-center justify-center font-mono text-xs mx-auto group-hover:border-cyan-400">
                              {getInitials(child.name)}
                            </div>

                            <h4 className="font-bold text-white text-sm mt-2 truncate" title={child.name}>
                              {child.name}
                            </h4>

                            <p className="text-xs text-slate-400 mt-0.5">Primera línea</p>

                            <div
                              className={`mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                isSuspended
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSuspended ? 'bg-amber-400' : 'bg-emerald-400'
                                }`}
                              />
                              <span>{child.status || 'ACTIVO'}</span>
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between font-mono">
                              <span>Ventas:</span>
                              <span className="text-white font-bold">${getSalesForMember(child.id).toFixed(0)}</span>
                            </div>
                          </div>

                          {childChildren.length > 0 && (
                            <div className="flex flex-col items-center w-full mt-1">
                              <div className="w-0.5 h-8 bg-slate-700" />

                              <div className="flex flex-row flex-wrap items-start justify-center gap-4 w-full">
                                {childChildren.map(grandchild => {
                                  const isGrandchildSuspended = grandchild.status === 'SUSPENDIDO';
                                  const grandchildDeeper = members.filter(m => m.sponsorId === grandchild.id);

                                  return (
                                    <div key={grandchild.id} className="flex flex-col items-center w-full">
                                      <div
                                        onClick={() => setSelectedMember(grandchild)}
                                        className="w-44 p-4 rounded-2xl bg-[#151820] border border-slate-800 text-center hover:border-cyan-500/60 transition-all shadow-lg cursor-pointer group hover:scale-[1.02]"
                                      >
                                        <div className="w-9 h-9 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold flex items-center justify-center font-mono text-xs mx-auto group-hover:border-cyan-400">
                                          {getInitials(grandchild.name)}
                                        </div>

                                        <h5 className="font-bold text-white text-sm mt-2 truncate" title={grandchild.name}>
                                          {grandchild.name}
                                        </h5>

                                        <p className="text-xs text-slate-400 mt-0.5">Segunda línea</p>

                                        <div
                                          className={`mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                            isGrandchildSuspended
                                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                          }`}
                                        >
                                          <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                              isGrandchildSuspended ? 'bg-amber-400' : 'bg-emerald-400'
                                            }`}
                                          />
                                          <span>{grandchild.status || 'ACTIVO'}</span>
                                        </div>

                                        <div className="mt-2.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between font-mono">
                                          <span>Ventas:</span>
                                          <span className="text-white font-bold">
                                            ${getSalesForMember(grandchild.id).toFixed(0)}
                                          </span>
                                        </div>
                                      </div>

                                      {grandchildDeeper.length > 0 && (
                                        <div className="mt-3 flex items-center justify-center gap-2">
                                          <span className="w-5 h-5 rounded-md bg-[#111319] border border-white/15 text-cyan-400 flex items-center justify-center text-xs font-mono font-bold select-none">
                                            -
                                          </span>
                                          <div className="px-3 py-1 rounded-full bg-[#111319] border border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5 shadow-sm">
                                            <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                                            <span>{grandchildDeeper.length} más · no visible</span>
                                          </div>
                                          <span className="w-5 h-5 rounded-md bg-[#111319] border border-white/15 text-cyan-400 flex items-center justify-center text-xs font-mono font-bold select-none">
                                            -
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tree Footer Legend */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Activo (generando utilidades)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Suspendido</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-slate-500" />
                <span>Niveles profundos privados</span>
              </div>
            </div>

            <div className="text-slate-500 font-mono text-[11px]">
              Haz clic en cualquier vendedor para ver el detalle de sus ventas.
            </div>
          </div>
        </div>
      )}

      {/* SALES & DOWNLINE METRICS SECTION: "y las ventas de ellos" */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              {isSuperAdmin
                ? 'Consolidado de Ventas y Utilidades por Afiliado'
                : 'Rendimiento Comercial de tu Red Descendente'}
            </h3>
            <p className="text-xs text-slate-400">
              {isSuperAdmin
                ? `Monitorea todas las ventas generadas por cada vendedor, su utilidad acumulada y el ${profitRates.admin}% correspondiente a la administración.`
                : 'Ventas acumuladas de tus invitados (Primera línea) y sus invitados (Segunda línea).'}
            </p>
          </div>
        </div>

        {/* 3 Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#101217] border border-cyan-500/20 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{isSuperAdmin ? 'Total Ventas en Toda la Red' : 'Ventas Primera Línea'}</span>
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 font-bold text-[10px]">
                {isSuperAdmin ? `${profitRates.admin}% Admin` : `${profitRates.level1}% Comisión`}
              </span>
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {formatCOP(isSuperAdmin ? totalGlobalGmv : primeraSalesTotal)}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>{isSuperAdmin ? `${members.length} vendedores` : `${primeraLinea.length} vendedores`}</span>
              <span className="text-emerald-400 font-mono font-bold">
                +{formatCOP((isSuperAdmin ? totalGlobalGmv * profitRates.admin : primeraSalesTotal * profitRates.level1) / 100)} ganancia
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{isSuperAdmin ? 'Ganancias Totales de Vendedores' : 'Ventas Segunda Línea'}</span>
              <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 font-bold text-[10px]">
                {isSuperAdmin ? `${profitRates.directSeller}% / ${profitRates.level1}% / ${profitRates.level2}%` : `${profitRates.level2}% Comisión`}
              </span>
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {formatCOP(isSuperAdmin ? totalSellerEarnings : segundaSalesTotal)}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>{isSuperAdmin ? 'Repartido a la red' : `${segundaLinea.length} vendedores`}</span>
              <span className="text-emerald-400 font-mono font-bold">
                {isSuperAdmin ? 'Liquidado o disponible' : `+${formatCOP((segundaSalesTotal * profitRates.level2) / 100)} ganancia`}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#101217] border border-emerald-500/20 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{isSuperAdmin ? 'Pedidos Totales Procesados' : 'Volumen Total de tu Red'}</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400">
              {isSuperAdmin
                ? `${orders.length} pedidos`
                : `$${totalDownlineSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>{isSuperAdmin ? 'Comisiones 100% dispersadas' : `${primeraLinea.length + segundaLinea.length} vendedores totales`}</span>
              <span className="text-slate-300 font-mono">
                {orders.filter(o => isSuperAdmin || primeraLineaIds.has(o.sellerId) || segundaLineaIds.has(o.sellerId)).length} pedidos
              </span>
            </div>
          </div>
        </div>

        {/* CUADRO COMBINADO Y LISTADO COMPLETO DE AFILIADOS POR LÍNEAS */}
        <div className="rounded-2xl bg-[#101217] border border-slate-800 overflow-hidden shadow-xl space-y-4 p-5">
          {/* Header with Search and Combo Selector */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h4 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <ChevronDown className="w-4 h-4 text-cyan-400" />
                <span>Listado Completo de Afiliados y Acumulación de Ventas</span>
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Selecciona en el cuadro combinado para controlar cada vendedor y ver los vendedores que están debajo de su línea.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Cuadro Combinado (Combo Box Dropdown) */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-semibold whitespace-nowrap hidden sm:inline">
                  Cuadro Combinado:
                </label>
                <select
                  value={selectedComboMemberId}
                  onChange={e => {
                    setSelectedComboMemberId(e.target.value);
                  }}
                  className="px-3 py-2 rounded-xl bg-[#151820] border border-cyan-500/50 text-cyan-300 font-bold text-xs outline-none focus:border-cyan-400 cursor-pointer w-full sm:w-72 shadow-inner"
                >
                  <option value="">
                    -- Mi Línea Directa ({primeraLinea.length} vendedores) --
                  </option>
                  {primeraLinea.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} (#{m.affiliateNumber}) - Ventas: ${getSalesForMember(m.id).toFixed(0)}
                    </option>
                  ))}
                  {isSuperAdmin &&
                    members
                      .filter(m => m.level === 1 && !primeraLinea.some(p => p.id === m.id))
                      .map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} (#{m.affiliateNumber}) [Nivel 1 Admin]
                        </option>
                      ))}
                </select>
              </div>

              {/* Quick Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar vendedor..."
                  className="pl-8 pr-3 py-2 rounded-xl bg-[#151820] border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 w-full sm:w-48"
                />
              </div>
            </div>
          </div>

          {/* Active Line Filtering Indicator Banner */}
          {selectedComboMemberId ? (
            <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-slate-300">
                  Mostrando la línea de vendedores a cargo de:{' '}
                  <strong className="text-cyan-300 font-bold">
                    {members.find(m => m.id === selectedComboMemberId)?.name}
                  </strong>{' '}
                  (#{members.find(m => m.id === selectedComboMemberId)?.affiliateNumber})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComboMemberId('')}
                className="px-2.5 py-1 rounded-lg bg-[#151820] hover:bg-slate-800 text-cyan-400 font-bold text-[11px] border border-cyan-500/30 transition-all flex items-center gap-1 cursor-pointer"
              >
                <span>↺ Volver a mi línea directa</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#151820] border border-slate-800 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Mostrando tus <strong>vendedores en primera línea</strong>. Selecciona un nombre en el Cuadro Combinado para ver sus afiliados correspondientes.
              </span>
            </div>
          )}

          {/* Cuadro de Lista (Interactive List Box Table) */}
          <div className="overflow-x-auto border border-slate-800/80 rounded-xl bg-[#0c0e13]">
            {(() => {
              // Determine which members to list
              let tableMembers: Member[] = [];
              if (selectedComboMemberId) {
                // Show sellers who have selectedComboMemberId as their sponsor
                tableMembers = members.filter(
                  m => m.sponsorId === selectedComboMemberId && m.status !== 'RETIRADO' && m.status !== 'ELIMINADO'
                );
              } else {
                // Show primera línea members
                tableMembers = primeraLinea;
              }

              // Apply search filter
              const filteredTableMembers = tableMembers.filter(
                m =>
                  m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  m.inviteCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  m.affiliateNumber.includes(searchTerm)
              );

              const selectedMemberObj = members.find(m => m.id === selectedComboMemberId);

              if (filteredTableMembers.length === 0) {
                return (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-300">
                      {selectedComboMemberId
                        ? `El vendedor ${selectedMemberObj?.name || ''} no tiene afiliados registrados en su línea.`
                        : 'No hay vendedores para mostrar.'}
                    </p>
                    {selectedComboMemberId && (
                      <button
                        onClick={() => {
                          setRegisterSponsorId(selectedComboMemberId);
                          setShowRegisterModal(true);
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Inscribir vendedor en la línea de {selectedMemberObj?.name?.split(' ')[0]}</span>
                      </button>
                    )}
                  </div>
                );
              }

              return (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Vendedor</th>
                      <th className="py-3 px-4">Nivel / Rol</th>
                      <th className="py-3 px-4">Patrocinador</th>
                      <th className="py-3 px-4 text-right">Ventas Acumuladas</th>
                      <th className="py-3 px-4 text-right">
                        {isSuperAdmin
                          ? `Ganancia Admin (${profitRates.admin}%)`
                          : selectedComboMemberId
                          ? `Comisión Red (${profitRates.level2}%)`
                          : `Tu Ganancia (${profitRates.level1}%)`}
                      </th>
                      <th className="py-3 px-4 text-right">Saldo Billetera</th>
                      <th className="py-3 px-4 text-center">Estado</th>
                      <th className="py-3 px-4 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {filteredTableMembers.map(seller => {
                      const sales = getSalesForMember(seller.id);
                      const adminGain = (sales * profitRates.admin) / 100;
                      const lineKey = selectedComboMemberId ? 'l2' : 'l1';
                      const myGain = isSuperAdmin
                        ? adminGain
                        : getProfitContributedToRoot(seller, lineKey);
                      const isSusp = seller.status === 'SUSPENDIDO';

                      return (
                        <tr
                          key={seller.id}
                          className="transition-colors hover:bg-[#151820]/60"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-300 font-bold flex items-center justify-center font-mono text-xs">
                                {getInitials(seller.name)}
                              </div>
                              <div>
                                <div className="font-bold text-white">
                                  <span>{seller.name}</span>
                                </div>
                                <div className="text-[11px] text-slate-500">{seller.email}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                seller.level === 1
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : seller.level === 2
                                  ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              }`}
                            >
                              Nivel {seller.level} ({seller.profitPercentage}%)
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-slate-300 text-[11px]">
                            {seller.sponsorName || 'Administrador'}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                            {formatCOP(sales)}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                            +{formatCOP(myGain)}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-cyan-300">
                            {formatCOP(seller.availableBalance)}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                isSusp
                                  ? 'bg-amber-500/15 text-amber-400'
                                  : 'bg-emerald-500/15 text-emerald-400'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isSusp ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                              {seller.status || 'ACTIVO'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setSelectedMember(seller)}
                                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold transition-all cursor-pointer"
                              >
                                Ver detalle
                              </button>
                              {isSuperAdmin && (
                                <button
                                  onClick={() => toggleMemberStatus(seller.id)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-all ${
                                    isSusp
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                                  }`}
                                  title={isSusp ? 'Activar cuenta' : 'Suspender cuenta'}
                                >
                                  {isSusp ? 'Activar' : 'Suspender'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              );
            })()}
          </div>
        </div>
      </div>

      {/* MEMBER DETAIL MODAL */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#101217] border border-cyan-500/30 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-400 text-slate-950 font-black text-base flex items-center justify-center font-mono shadow-md">
                  {getInitials(selectedMember.name)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedMember.name}</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Código: <strong className="text-cyan-400">{selectedMember.inviteCode}</strong> · #{selectedMember.affiliateNumber}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Posición en la Red</span>
                <span className="font-bold text-cyan-300 text-sm mt-0.5 block">{selectedMember.levelLabel}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Estado de Cuenta</span>
                <span className={`inline-flex items-center gap-1 font-bold text-sm mt-0.5 ${selectedMember.status === 'SUSPENDIDO' ? 'text-amber-400' : 'text-emerald-400'}`}>
                  ● {selectedMember.status || 'ACTIVO'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Métricas Comerciales
              </h4>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                  <span className="text-slate-500 text-[10px] block">Ventas Generadas</span>
                  <span className="font-mono font-bold text-white text-base">
                    ${getSalesForMember(selectedMember.id).toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                  <span className="text-slate-500 text-[10px] block">Pedidos Hechos</span>
                  <span className="font-mono font-bold text-cyan-400 text-base">
                    {getOrdersCountForMember(selectedMember.id)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#151820] border border-slate-800">
                  <span className="text-slate-500 text-[10px] block">Utilidad Asignada</span>
                  <span className="font-mono font-bold text-emerald-400 text-base">
                    {selectedMember.profitPercentage}%
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#151820] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-2 text-slate-400">
                  <Mail className="w-3.5 h-3.5" /> Correo:
                </span>
                <span className="font-mono">{selectedMember.email}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-2 text-slate-400">
                  <Phone className="w-3.5 h-3.5" /> Teléfono / WhatsApp:
                </span>
                <span className="font-mono">{selectedMember.phone}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Billetera Registrada:</span>
                <span className="text-cyan-300 font-bold font-mono">
                  {selectedMember.bankInfo.walletType || 'NEQUI'} ({selectedMember.bankInfo.accountNumberOrEmail || selectedMember.bankInfo.accountNumber})
                </span>
              </div>

              {/* Admin Password Management */}
              {isSuperAdmin && (
                <div className="pt-2.5 mt-2 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-300 font-bold">
                      <Key className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Contraseña Actual:</span>
                    </span>
                    <span className="font-mono font-bold text-amber-300 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                      {selectedMember.password || '123456'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={adminResetPasswordInput}
                      onChange={e => setAdminResetPasswordInput(e.target.value)}
                      placeholder="Nueva contraseña demo..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#0c0e13] border border-slate-700 text-white font-mono text-xs outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!adminResetPasswordInput.trim()) return;
                        const res = resetMemberPassword(selectedMember.email, adminResetPasswordInput);
                        if (res.success && res.member) {
                          setSelectedMember(res.member);
                          setAdminResetNotice(`¡Clave actualizada a "${res.member.password}"!`);
                          setAdminResetPasswordInput('');
                          setTimeout(() => setAdminResetNotice(''), 3000);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Restablecer Clave
                    </button>
                  </div>

                  {adminResetNotice && (
                    <div className="text-[11px] text-emerald-400 font-bold text-center animate-in fade-in">
                      {adminResetNotice}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => {
                  setRegisterSponsorId(selectedMember.id);
                  setShowRegisterModal(true);
                  setSelectedMember(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Inscribir vendedor debajo de {selectedMember.name.split(' ')[0]}</span>
              </button>
              <button
                onClick={() => setSelectedMember(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REGISTER UNDER LINE MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-cyan-500/40 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-cyan-400" />
                  <span>Inscribir Nuevo Vendedor</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Quedará ubicado debajo de:{' '}
                  <strong className="text-cyan-400">
                    {members.find(m => m.id === registerSponsorId)?.name || currentMember.name}
                  </strong>
                </p>
              </div>

              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">PATROCINADOR ASIGNADO</label>
                <select
                  value={registerSponsorId}
                  onChange={e => setRegisterSponsorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-cyan-300 font-semibold outline-none focus:border-cyan-400"
                >
                  <option value={currentMember.id}>
                    {currentMember.name} (Tú - {currentMember.inviteCode}) ·{' '}
                    {currentMember.level === 0 || maxReferralsPerSeller === null
                      ? 'Ilimitado'
                      : `${getActiveDirectReferralsCount(currentMember.id)}/${maxReferralsPerSeller} cupos`}
                  </option>
                  {members
                    .filter(m => m.id !== currentMember.id && m.status === 'ACTIVO')
                    .map(m => {
                      const used = getActiveDirectReferralsCount(m.id);
                      const slotLabel =
                        m.level === 0 || maxReferralsPerSeller === null
                          ? 'Ilimitado'
                          : used >= maxReferralsPerSeller
                            ? `Cupo lleno ${used}/${maxReferralsPerSeller}`
                            : `${used}/${maxReferralsPerSeller} cupos`;
                      return (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.inviteCode}) · {slotLabel}
                        </option>
                      );
                    })}
                </select>
                {isSelectedModalSponsorFull && (
                  <div className="mt-2 p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>{selectedModalSponsor.name}</strong> ya completó su límite de{' '}
                      {maxReferralsPerSeller} referido(s) directo(s). Selecciona al Administrador u otro vendedor con cupo disponible.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">NOMBRE COMPLETO</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  placeholder="Ej. Andrés Martínez"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">CORREO ELECTRÓNICO</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="andres@correo.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">NÚMERO DE CELULAR</label>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={e => setRegPhone(e.target.value)}
                  placeholder="3XX XXX XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>

              {regError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {regError}
                </div>
              )}

              {regSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                  {regSuccess}
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#b42b38] hover:bg-[#c83543] text-white font-extrabold text-xs shadow-lg shadow-[#b42b38]/20 cursor-pointer"
                >
                  Confirmar e Inscribir en la Red
                </button>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="py-3 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
