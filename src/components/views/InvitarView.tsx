import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import { Member } from '../../types';
import {
  Share2,
  Copy,
  Check,
  UserPlus,
  Shield,
  Users,
  Trash2,
  AlertTriangle,
  X,
  UserX,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  Info,
} from 'lucide-react';

export const InvitarView: React.FC = () => {
  const {
    currentMember,
    members,
    registerMemberWithNumber,
    deleteMemberFromNetwork,
    reactivateMember,
    profitRates,
    maxReferralsPerSeller,
    getActiveDirectReferralsCount,
  } = useDigyGo();

  const isAdmin = currentMember.level === 0;

  const [copied, setCopied] = useState(false);

  // Admin view tab: 'directos' | 'retirados'
  const [adminViewTab, setAdminViewTab] = useState<'directos' | 'retirados'>('directos');

  // Quick form to directly add someone right here too
  const [quickName, setQuickName] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [successAdd, setSuccessAdd] = useState(false);
  const [errorAdd, setErrorAdd] = useState('');

  // Delete referral state
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  // Reactivate member state (for Admin)
  const [memberToReactivate, setMemberToReactivate] = useState<Member | null>(null);
  const [selectedNewSponsorId, setSelectedNewSponsorId] = useState<string>('former');
  const [reactivateNotice, setReactivateNotice] = useState<string | null>(null);

  const inviteUrl = `https://digygo.app/ref/${currentMember.inviteCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentMember.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(
      `¡Hola! Te invito a unirte a mi equipo en DigyGo. Regístrate con mi código de invitación *${currentMember.inviteCode}* aquí: ${inviteUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleDirectRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAdd('');
    if (!quickName.trim() || !quickEmail.trim()) {
      setErrorAdd('Por favor ingresa nombre y correo.');
      return;
    }

    const res = registerMemberWithNumber({
      name: quickName,
      email: quickEmail,
      phone: quickPhone,
      sponsorCodeOrNumber: currentMember.inviteCode,
    });

    if (!res.success) {
      setErrorAdd(res.error || 'Error al inscribir.');
    } else {
      setSuccessAdd(true);
      setQuickName('');
      setQuickEmail('');
      setQuickPhone('');
      setTimeout(() => setSuccessAdd(false), 2500);
    }
  };

  const handleConfirmDelete = () => {
    if (!memberToDelete) return;
    const res = deleteMemberFromNetwork(memberToDelete.id, {
      retiredByMemberId: currentMember.id,
      retiredByMemberName: currentMember.name,
      reason: `Desvinculado por su patrocinador ${currentMember.name}`,
    });
    if (res.success) {
      setDeleteNotice(
        `El vendedor "${memberToDelete.name}" ha sido retirado de tu línea. Ahora se encuentra desvinculado de la app y transferido al registro general de la administración con estado RETIRADO.`
      );
      setTimeout(() => setDeleteNotice(null), 5000);
    }
    setMemberToDelete(null);
  };

  const handleConfirmReactivation = () => {
    if (!memberToReactivate) return;

    let targetSponsorId: string | undefined = undefined;
    if (selectedNewSponsorId === 'former') {
      targetSponsorId = memberToReactivate.formerSponsorId || currentMember.id;
    } else if (selectedNewSponsorId === 'admin') {
      const admin = members.find(m => m.level === 0) || currentMember;
      targetSponsorId = admin.id;
    } else {
      targetSponsorId = selectedNewSponsorId;
    }

    const res = reactivateMember(memberToReactivate.id, targetSponsorId);
    if (res.success) {
      setReactivateNotice(`El vendedor "${memberToReactivate.name}" ha sido REACTIVADO con éxito en la red.`);
      setTimeout(() => setReactivateNotice(null), 4000);
    }
    setMemberToReactivate(null);
  };

  // Direct active referrals sponsored by currentMember
  const directReferrals = members.filter(
    m => m.sponsorId === currentMember.id && m.status === 'ACTIVO'
  );
  const usedDirectSlots = getActiveDirectReferralsCount(currentMember.id);
  const isQuotaReached =
    !isAdmin && maxReferralsPerSeller !== null && usedDirectSlots >= maxReferralsPerSeller;

  // All retired members across the platform (for Admin)
  const retiredMembers = members.filter(
    m => m.status === 'RETIRADO' || m.status === 'ELIMINADO'
  );

  // Active sponsors available to receive reactivated members
  const activeSponsors = members.filter(m => m.status === 'ACTIVO' && m.id !== memberToReactivate?.id);

  // Determine what level they will be placed in
  const nextLevel = currentMember.level === 0 ? 1 : currentMember.level === 1 ? 2 : 3;
  const nextPercentage = profitRates.directSeller;

  return (
    <div className="space-y-6 pb-16 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Header matching image reference */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">Invitar</h1>
        <p className="text-xs text-slate-400 mt-0.5">Tu código y tus referidos directos</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card: Tu código de invitación */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 space-y-5 shadow-xl">
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">Tu código de invitación</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Comparte tu código con nuevos vendedores para posicionarlos en tu red.</p>
          </div>

          <div className="p-4 rounded-xl bg-[#151820] border border-cyan-500/30 flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block mb-1">
                COMPARTE ESTE CÓDIGO
              </span>
              <div className="text-2xl font-mono font-black text-cyan-400 tracking-wider">
                {currentMember.inviteCode}
              </div>
            </div>

            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer border border-slate-700"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-block px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-300 font-medium">
              Quien se registre con este código queda debajo de ti
            </div>
            <div
              className={`inline-block px-3 py-1 rounded-lg text-[11px] font-bold border ${
                isAdmin
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : isQuotaReached
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              {isAdmin
                ? 'Cupo Administrador: Ilimitado'
                : maxReferralsPerSeller === null
                  ? 'Cupo actual: Sin límite'
                  : `Cupos ocupados: ${usedDirectSlots} / ${maxReferralsPerSeller}`}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Comparte tu código con nuevos vendedores. Al registrarse con <strong className="text-cyan-400 font-bold">{currentMember.inviteCode}</strong>, quedan posicionados automáticamente como tu primera línea — ganas el {profitRates.level1}% de sus ventas y el {profitRates.level2}% de las ventas que realice tu segunda línea (ellos ganan {nextPercentage}% en ventas directas).
          </p>

          <button
            onClick={handleWhatsApp}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartir invitación por WhatsApp</span>
          </button>
        </div>

        {/* Right Card: Tus referidos directos o Vendedores Retirados (Coordinación Administrador vs Vendedor) */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                {isAdmin ? (
                  <span>Supervisión de Afiliados ({adminViewTab === 'directos' ? 'Referidos Directos' : 'Vendedores Retirados'})</span>
                ) : (
                  <span>Tus referidos directos</span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isAdmin
                  ? 'Coordinación general de altas, bajas y reincorporaciones de vendedores'
                  : 'Vendedores activos inscritos directamente en tu primera línea'}
              </p>
            </div>

            {/* If Admin, show tab switcher between Direct Referrals and Retired Vendors */}
            {isAdmin ? (
              <div className="flex items-center p-1 rounded-xl bg-[#151820] border border-slate-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setAdminViewTab('directos')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    adminViewTab === 'directos'
                      ? 'bg-cyan-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Directos ({directReferrals.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminViewTab('retirados')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    adminViewTab === 'retirados'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-rose-400/80 hover:text-rose-300'
                  }`}
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>Retirados ({retiredMembers.length})</span>
                </button>
              </div>
            ) : (
              <span
                className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md border ${
                  isQuotaReached
                    ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                    : 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
                }`}
              >
                {maxReferralsPerSeller === null
                  ? `${directReferrals.length} activo(s)`
                  : `${usedDirectSlots} / ${maxReferralsPerSeller} cupos`}
              </span>
            )}
          </div>

          {deleteNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{deleteNotice}</span>
            </div>
          )}

          {reactivateNotice && (
            <div className="p-3 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{reactivateNotice}</span>
            </div>
          )}

          {/* Vendedor or Admin Direct Referrals Table */}
          {(!isAdmin || adminViewTab === 'directos') && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">NOMBRE</th>
                    <th className="py-3 px-3 text-center">ESTADO</th>
                    <th className="py-3 px-3 text-right">VENTAS</th>
                    <th className="py-3 px-3 text-center">ACCIÓN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {directReferrals.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                        Aún no tienes referidos directos registrados. Comparte tu código para empezar a crecer tu red.
                      </td>
                    </tr>
                  ) : (
                    directReferrals.map(ref => (
                      <tr key={ref.id} className="hover:bg-[#151820] transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-white">{ref.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{ref.email}</div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>ACTIVO</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-white">
                          {ref.directSalesCount || Math.floor(Math.random() * 20) + 2}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setMemberToDelete(ref)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition-all cursor-pointer flex items-center gap-1 mx-auto shadow-sm"
                            title="Retirar de la línea y remitir a administración"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold">Eliminar</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Admin Exclusive: Vendedores Retirados Table */}
          {isAdmin && adminViewTab === 'retirados' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-rose-500/20 text-xs text-slate-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Coordinación de Vendedores Retirados:</strong> Los vendedores desvinculados por un patrocinador (como Pedro Salas) son preservados aquí para control financiero y pueden ser <strong>reactivados o reasignados</strong> en cualquier momento por la administración.
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-3">VENDEDOR</th>
                      <th className="py-3 px-3">PATROCINADOR PREVIO</th>
                      <th className="py-3 px-3 text-center">ESTADO</th>
                      <th className="py-3 px-3 text-right">SALDO</th>
                      <th className="py-3 px-3 text-center">ACCIÓN ADMIN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {retiredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                          No hay vendedores con estado Retirado en la plataforma.
                        </td>
                      </tr>
                    ) : (
                      retiredMembers.map(ret => (
                        <tr key={ret.id} className="hover:bg-[#151820] transition-colors">
                          <td className="py-3 px-3">
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <span>{ret.name}</span>
                              <span className="text-[10px] font-mono text-cyan-400">#{ret.inviteCode}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">{ret.email}</div>
                            {ret.retiredReason && (
                              <div className="text-[10px] text-rose-400/90 italic mt-0.5">
                                Motivo: {ret.retiredReason}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="text-slate-300 font-semibold">
                              {ret.formerSponsorName || ret.retiredByMemberName || 'Carlos Ramírez'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Retirado: {ret.retiredAt ? new Date(ret.retiredAt).toLocaleDateString() : '28/03/2026'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                              <span>RETIRADO</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-cyan-400">
                            {formatCOP(ret.availableBalance)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setMemberToReactivate(ret);
                                setSelectedNewSponsorId(ret.formerSponsorId || 'former');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 mx-auto shadow-sm"
                              title="Reactivar y reincorporar a la red"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                              <span className="text-[10px] font-bold">Reactivar</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal to Delete and Retire Member (Seller/Admin Action) */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-rose-500/40 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 text-rose-400">
                <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Retirar Vendedor de tu Línea
                  </h3>
                  <p className="text-xs text-slate-400">Coordinación con la Administración</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-rose-500/20 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300 pb-1.5 border-b border-slate-800">
                <span className="text-slate-400">Vendedor a retirar:</span>
                <span className="font-bold text-white">{memberToDelete.name}</span>
              </div>
              <div className="flex justify-between text-slate-300 pb-1.5 border-b border-slate-800">
                <span className="text-slate-400">Correo:</span>
                <span className="font-mono text-cyan-300">{memberToDelete.email}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Código Afiliado:</span>
                <span className="font-mono font-bold text-amber-300">{memberToDelete.inviteCode}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-1.5">
              <p className="font-bold text-rose-300">Consecuencias automáticas inmediatas:</p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-rose-200/90 leading-relaxed">
                <li>Se retira de tu línea de patrocinio y no percibirás más comisiones por sus ventas.</li>
                <li>El vendedor queda inhabilitado para ingresar a la app o realizar pedidos.</li>
                <li>Pasa al registro general de la administración con estado <strong>RETIRADO</strong>, permitiendo al Administrador auditar su cuenta o reactivarlo si procede.</li>
              </ul>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/25 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirmar Retiro del Vendedor</span>
              </button>
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reactivation Modal */}
      {memberToReactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-cyan-500/40 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 text-cyan-400">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Reactivar y Reincorporar Vendedor
                  </h3>
                  <p className="text-xs text-slate-400">Control de Coordinación Administrativa</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMemberToReactivate(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/20 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300 pb-1.5 border-b border-slate-800">
                <span className="text-slate-400">Vendedor:</span>
                <span className="font-bold text-white">{memberToReactivate.name}</span>
              </div>
              <div className="flex justify-between text-slate-300 pb-1.5 border-b border-slate-800">
                <span className="text-slate-400">Correo:</span>
                <span className="font-mono text-cyan-300">{memberToReactivate.email}</span>
              </div>
              <div className="flex justify-between text-slate-300 pb-1.5 border-b border-slate-800">
                <span className="text-slate-400">Patrocinador previo:</span>
                <span className="font-bold text-amber-300">{memberToReactivate.formerSponsorName || 'Carlos Ramírez'}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-slate-400">Motivo de baja:</span>
                <span className="text-rose-300">{memberToReactivate.retiredReason || 'Desvinculado por patrocinador'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-white">
                ¿Bajo qué patrocinador deseas reincorporarlo?
              </label>
              <select
                value={selectedNewSponsorId}
                onChange={e => setSelectedNewSponsorId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#151820] border border-cyan-500/30 text-white text-xs outline-none focus:border-cyan-400"
              >
                {memberToReactivate.formerSponsorId && (
                  <option value="former">
                    Reasignar a su patrocinador previo ({memberToReactivate.formerSponsorName || 'Carlos Ramírez'})
                  </option>
                )}
                <option value="admin">
                  Asignar directamente al Administrador (Nivel 1 de la empresa)
                </option>
                {activeSponsors
                  .filter(s => s.id !== memberToReactivate.formerSponsorId && s.level !== 0)
                  .map(s => (
                    <option key={s.id} value={s.id}>
                      Asignar a {s.name} (#{s.affiliateNumber} - N{s.level})
                    </option>
                  ))}
              </select>
            </div>

            <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-xs space-y-1">
              <p className="font-bold text-cyan-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                Efectos de la reactivación:
              </p>
              <p className="text-[11px] text-cyan-200/90 leading-relaxed">
                El estado cambiará a <strong>ACTIVO</strong>. Se restablecerá el inicio de sesión y la facultad de realizar pedidos bajo la nueva línea asignada.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmReactivation}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-white/10 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Confirmar Reactivación en la Red</span>
              </button>
              <button
                type="button"
                onClick={() => setMemberToReactivate(null)}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Inscription Form */}
      <div className="p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 space-y-4 shadow-xl max-w-2xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-cyan-400" />
            <span>Inscribir un nuevo vendedor directamente debajo de ti</span>
          </h2>
          {!isAdmin && maxReferralsPerSeller !== null && (
            <span
              className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${
                isQuotaReached
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
              }`}
            >
              {usedDirectSlots} / {maxReferralsPerSeller} referidos directos
            </span>
          )}
        </div>
        <p className="text-xs text-slate-400">
          El nuevo miembro se registrará automáticamente con tu código <strong>{currentMember.inviteCode}</strong> (Nivel {nextLevel}).
        </p>

        {isQuotaReached && (
          <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Has alcanzado el límite actual de <strong>{maxReferralsPerSeller} referido(s) directo(s)</strong> permitido por la Administración. Cuando el Administrador amplíe los cupos, podrás inscribir más vendedores en tu primera línea.
            </span>
          </div>
        )}

        <form onSubmit={handleDirectRegister} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo</label>
              <input
                type="text"
                required
                disabled={isQuotaReached}
                value={quickName}
                onChange={e => setQuickName(e.target.value)}
                placeholder="Ej. Carlos Martínez"
                className="w-full px-3 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Correo Electrónico</label>
              <input
                type="email"
                required
                disabled={isQuotaReached}
                value={quickEmail}
                onChange={e => setQuickEmail(e.target.value)}
                placeholder="carlos@correo.com"
                className="w-full px-3 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Número de Celular</label>
            <input
              type="tel"
              disabled={isQuotaReached}
              value={quickPhone}
              onChange={e => setQuickPhone(e.target.value)}
              placeholder="300 000 0000"
              className="w-full px-3 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 disabled:opacity-50"
            />
          </div>

          {errorAdd && <div className="text-xs text-rose-400">{errorAdd}</div>}

          {successAdd && (
            <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="w-4 h-4" /> ¡Inscrito y posicionado en tu red exitosamente con tu código!
            </div>
          )}

          <button
            type="submit"
            disabled={isQuotaReached}
            className={`w-full py-3 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all shadow-md ${
              isQuotaReached
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] cursor-pointer'
            }`}
          >
            {isQuotaReached ? 'Cupo Completo de Referidos Directos' : 'Registrar Nuevo Vendedor con Mi Código'}
          </button>
        </form>
      </div>
    </div>
  );
};
