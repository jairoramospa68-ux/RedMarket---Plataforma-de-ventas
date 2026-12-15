import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import {
  Wallet,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
  DollarSign,
  Shield,
  Send,
  X,
  Copy,
  Check,
  TrendingUp,
  FileCheck2,
  Users,
  RefreshCw,
  XCircle,
  CreditCard,
  ArrowRight,
  Sparkles,
  Layers,
  ListFilter,
  CheckCheck,
  Search,
  Receipt,
  Share2,
  Eye,
  Filter,
  ChevronDown,
  Phone,
  Mail,
  FileText,
  Trash2,
} from 'lucide-react';
import { WithdrawalRequest, WithdrawalStatus } from '../../types';

export const BilleteraView: React.FC = () => {
  const {
    currentMember,
    members,
    orders,
    withdrawals,
    requestWithdrawal,
    promoteWithdrawalToFormal,
    promoteAllWaitingToFormal,
    approveWithdrawal,
    rejectWithdrawal,
    deleteWithdrawal,
    profitRates,
    isAdmin,
    selectiveResetData,
  } = useDigyGo();

  const isSuperAdmin = currentMember.level === 0 || currentMember.email === 'jairoramospa68@gmail.com';
  const totalAllBalances = members.reduce((sum, m) => sum + (m.availableBalance || 0) + (m.totalEarned || 0), 0);
  const [isZeroBalanceModalOpen, setIsZeroBalanceModalOpen] = useState(false);
  const [alsoClearTestOrders, setAlsoClearTestOrders] = useState(true);
  const [isResettingBalances, setIsResettingBalances] = useState(false);

  // Seller withdrawal request form state
  const [withdrawalCategory, setWithdrawalCategory] = useState<'Ganancias del Día' | 'Saldo Acumulado'>('Ganancias del Día');
  const [amount, setAmount] = useState<string>('80000');
  const [bankInfo, setBankInfo] = useState(
    `${currentMember.bankInfo.walletType || 'NEQUI'}: ${currentMember.bankInfo.accountNumberOrEmail || currentMember.bankInfo.accountNumber || currentMember.phone}`
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Admin / Seller Action State
  const [processingWithdrawalId, setProcessingWithdrawalId] = useState<string | null>(null);
  const [directPayoutMemberId, setDirectPayoutMemberId] = useState<string | null>(null);
  const [directPayoutAmount, setDirectPayoutAmount] = useState<string>('');
  const [directPayoutType, setDirectPayoutType] = useState<'total' | 'abono'>('total');
  const [transferRefInput, setTransferRefInput] = useState('');
  const [adminActionError, setAdminActionError] = useState('');
  const [adminActionSuccess, setAdminActionSuccess] = useState('');
  const [rejectingWithdrawalId, setRejectingWithdrawalId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'Todos' | WithdrawalStatus>('Todos');

  // Deletion modal state (canasta de basura)
  const [deletingWithdrawalId, setDeletingWithdrawalId] = useState<string | null>(null);
  const [deleteConfirmError, setDeleteConfirmError] = useState('');

  // Etapa 3 and Combobox states
  const [approvedSearchQuery, setApprovedSearchQuery] = useState('');
  const [selectedVoucherWithdrawal, setSelectedVoucherWithdrawal] = useState<WithdrawalRequest | null>(null);
  const [selectedSellerId, setSelectedSellerId] = useState<string>('');
  const [sellerComboboxSearch, setSellerComboboxSearch] = useState<string>('');
  const [sellerViewMode, setSellerViewMode] = useState<'combobox' | 'table'>('combobox');

  // History Combobox States
  const [historyComboboxSearch, setHistoryComboboxSearch] = useState('');
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>('');
  const [historyViewMode, setHistoryViewMode] = useState<'combobox' | 'table'>('combobox');

  // Calculations for Admin Overview
  const totalPaidToVendors = withdrawals
    .filter(w => w.status === 'Aprobado')
    .reduce((sum, w) => sum + w.amount, 0);
  const totalPendingFormalPayouts = withdrawals
    .filter(w => w.status === 'Pendiente')
    .reduce((sum, w) => sum + w.amount, 0);
  const totalWaitingPayouts = withdrawals
    .filter(w => w.status === 'En Espera')
    .reduce((sum, w) => sum + w.amount, 0);
  const totalSellerBalances = members
    .filter(m => m.level > 0)
    .reduce((sum, m) => sum + m.availableBalance, 0);

  // Filter requests
  const myWithdrawals = withdrawals.filter(w => w.memberId === currentMember.id);
  const waitingRequests = withdrawals.filter(w => w.status === 'En Espera');
  const pendingFormalRequests = withdrawals.filter(w => w.status === 'Pendiente');

  // Sellers with available balance > 0
  const sellersWithBalance = members.filter(m => m.level > 0 && m.availableBalance > 0);

  // Calculate today's earnings for current member
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter(o => o.date.startsWith(todayStr));
  const todayEarnings = todayOrders.reduce((sum, o) => {
    let earned = 0;
    if (o.sellerId === currentMember.id) earned += o.distribution.directSellerShare.amount;
    if (o.distribution.level1Share.memberId === currentMember.id) earned += o.distribution.level1Share.amount;
    if (o.distribution.level2Share.memberId === currentMember.id) earned += o.distribution.level2Share.amount;
    if (isSuperAdmin && o.distribution.adminShare.memberId === currentMember.id) earned += o.distribution.adminShare.amount;
    return sum + earned;
  }, 0);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleSellerWithdrawalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) {
      setErrorMsg('Ingresa un monto válido mayor a 0.');
      return;
    }

    const res = requestWithdrawal(val, bankInfo, undefined, withdrawalCategory);
    if (!res.success) {
      setErrorMsg(res.error || 'Error al solicitar retiro.');
    } else {
      setSuccessMsg(`¡Solicitud enviada en estado "En Espera"! Aparecerá en tu lista en cola de ganancias y luego pasará a Solicitud Formal Pendiente para el pago por parte de la administración.`);
      setTimeout(() => setSuccessMsg(''), 4500);
    }
  };

  const handlePromoteToFormal = (wId: string) => {
    const res = promoteWithdrawalToFormal(wId);
    if (!res.success) {
      setAdminActionError(res.error || 'Error al pasar a solicitud formal.');
    } else {
      setAdminActionSuccess('¡Solicitud radicada con éxito a Solicitudes Formales Pendientes!');
      setTimeout(() => setAdminActionSuccess(''), 2500);
    }
  };

  const handlePromoteAllBatch = () => {
    const res = promoteAllWaitingToFormal();
    if (res.success && res.count > 0) {
      setAdminActionSuccess(`¡Se radicaron ${res.count} solicitud(es) "En Espera" a Solicitudes Formales Pendientes de Pago!`);
      setTimeout(() => setAdminActionSuccess(''), 3000);
    }
  };

  const handleOpenApproveModal = (wId: string) => {
    setProcessingWithdrawalId(wId);
    setDirectPayoutMemberId(null);
    setTransferRefInput(`TRF-BANCO-${Math.floor(100000 + Math.random() * 899999)}`);
    setAdminActionError('');
    setAdminActionSuccess('');
  };

  const handleOpenDirectPayout = (memberId: string, customAmount?: number, type: 'total' | 'abono' = 'total') => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    setDirectPayoutMemberId(memberId);
    setProcessingWithdrawalId(null);
    setDirectPayoutType(type);
    const initialAmt = customAmount !== undefined 
      ? customAmount.toFixed(2) 
      : member.availableBalance.toFixed(2);
    setDirectPayoutAmount(initialAmt);

    const walletTag = (member.bankInfo.walletType || 'NEQUI').toUpperCase().replace(/[^A-Z]/g, '');
    setTransferRefInput(`TRF-${walletTag || 'BANC'}-${Math.floor(100000 + Math.random() * 899999)}`);
    setAdminActionError('');
    setAdminActionSuccess('');
  };

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!processingWithdrawalId) return;

    const res = approveWithdrawal(processingWithdrawalId, transferRefInput);
    if (!res.success) {
      setAdminActionError(res.error || 'Error al procesar la transferencia.');
    } else {
      setAdminActionSuccess('¡Transferencia bancaria registrada y aprobada con éxito en Etapa 3!');
      setTimeout(() => {
        setProcessingWithdrawalId(null);
        setAdminActionSuccess('');
      }, 1500);
    }
  };

  const handleConfirmDirectPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directPayoutMemberId) return;
    const member = members.find(m => m.id === directPayoutMemberId);
    if (!member) return;

    const payoutVal = parseFloat(directPayoutAmount);
    if (isNaN(payoutVal) || payoutVal <= 0) {
      setAdminActionError('Ingresa un monto válido mayor a 0 para la transferencia.');
      return;
    }
    if (payoutVal > member.availableBalance) {
      setAdminActionError(`El monto no puede superar el saldo disponible de ${formatCOP(member.availableBalance)}.`);
      return;
    }

    const isPartial = payoutVal < member.availableBalance || directPayoutType === 'abono';
    const payoutCategory = isPartial ? 'Abono Parcial a Billetera' : 'Pago Saldo Acumulado';

    const accountStr = `${member.bankInfo.walletType || 'NEQUI'}: ${member.bankInfo.accountNumberOrEmail || member.bankInfo.accountNumber || member.phone} (Titular: ${member.bankInfo.holderName || member.name})`;

    // Create withdrawal request
    const res = requestWithdrawal(
      payoutVal,
      accountStr,
      directPayoutMemberId,
      payoutCategory
    );

    if (!res.success) {
      setAdminActionError(res.error || 'Error al procesar desembolso.');
      return;
    }

    // Instantly approve the newly created withdrawal with the bank reference
    const targetWId = res.withdrawalId || withdrawals.find(w => w.memberId === directPayoutMemberId && w.status === 'En Espera')?.id;
    if (targetWId) {
      approveWithdrawal(targetWId, transferRefInput);
    }

    const remainingBal = (member.availableBalance - payoutVal).toFixed(2);
    setAdminActionSuccess(`¡Transferencia de ${formatCOP(payoutVal)} completada exitosamente a ${member.name}! Saldo restante coordinado: ${formatCOP(Number(remainingBal))}.`);
    setTimeout(() => {
      setDirectPayoutMemberId(null);
      setAdminActionSuccess('');
    }, 2000);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingWithdrawalId) return;

    const res = rejectWithdrawal(rejectingWithdrawalId, rejectionReason);
    if (!res.success) {
      setAdminActionError(res.error || 'Error al rechazar solicitud.');
    } else {
      setRejectingWithdrawalId(null);
      setRejectionReason('');
    }
  };

  const handleExecuteDelete = () => {
    if (!deletingWithdrawalId) return;
    const res = deleteWithdrawal(deletingWithdrawalId);
    if (!res.success) {
      setDeleteConfirmError(res.error || 'Error al eliminar el elemento.');
    } else {
      setAdminActionSuccess('¡Elemento eliminado del archivo con éxito!');
      setDeletingWithdrawalId(null);
      setDeleteConfirmError('');
      setTimeout(() => setAdminActionSuccess(''), 3000);
    }
  };

  const deletingItem = withdrawals.find(w => w.id === deletingWithdrawalId);

  const selectedProcessingReq = withdrawals.find(w => w.id === processingWithdrawalId);
  const targetSellerMember = selectedProcessingReq
    ? members.find(m => m.id === selectedProcessingReq.memberId)
    : null;

  const directPayoutMember = members.find(m => m.id === directPayoutMemberId);

  // Etapa 3 approved requests
  const approvedRequests = withdrawals.filter(w => w.status === 'Aprobado');
  const filteredApprovedRequests = approvedRequests.filter(w => {
    if (!approvedSearchQuery.trim()) return true;
    const q = approvedSearchQuery.toLowerCase();
    return (
      w.memberName.toLowerCase().includes(q) ||
      (w.referenceNumber && w.referenceNumber.toLowerCase().includes(q)) ||
      w.bankInfo.toLowerCase().includes(q) ||
      w.id.toLowerCase().includes(q)
    );
  });

  // Sellers for combobox
  const allSellers = members.filter(m => m.level > 0);
  const filteredComboboxSellers = allSellers.filter(m => {
    if (!sellerComboboxSearch.trim()) return true;
    const q = sellerComboboxSearch.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.affiliateNumber.toLowerCase().includes(q) ||
      (m.bankInfo.walletType && m.bankInfo.walletType.toLowerCase().includes(q))
    );
  });

  // Active selected seller in combobox (fallback to first with balance or first seller)
  const activeSelectedSeller = members.find(m => m.id === selectedSellerId) 
    || sellersWithBalance[0] 
    || allSellers[0];

  // Specific seller's paid history
  const activeSellerPaidWithdrawals = activeSelectedSeller 
    ? withdrawals.filter(w => w.memberId === activeSelectedSeller.id && w.status === 'Aprobado')
    : [];

  // List to show in History
  const rawList = isSuperAdmin ? withdrawals : myWithdrawals;
  const filteredHistory = historyFilter === 'Todos'
    ? rawList
    : rawList.filter(w => w.status === historyFilter);

  const filteredComboboxHistory = filteredHistory.filter(w => {
    if (!historyComboboxSearch.trim()) return true;
    const q = historyComboboxSearch.toLowerCase();
    return (
      w.memberName.toLowerCase().includes(q) ||
      (w.referenceNumber && w.referenceNumber.toLowerCase().includes(q)) ||
      w.bankInfo.toLowerCase().includes(q) ||
      (w.category && w.category.toLowerCase().includes(q)) ||
      w.id.toLowerCase().includes(q)
    );
  });

  const activeSelectedHistoryItem = withdrawals.find(w => w.id === selectedHistoryId)
    || filteredComboboxHistory[0]
    || filteredHistory[0];

  return (
    <div className="space-y-6 sm:space-y-8 font-sans selection:bg-cyan-500 selection:text-slate-950 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-cyan-400 shrink-0" />
            <span>{isSuperAdmin ? 'Gestión de Tesorería, Billeteras y Retiros' : 'Mi Billetera y Solicitud de Retiros'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {isSuperAdmin
              ? 'Control de retiros en 3 etapas: solicitudes en espera (ganancias del día), solicitudes formales pendientes y transferencias bancarias aprobadas.'
              : 'Gestión de comisiones y utilidades. Puedes solicitar tus ganancias del día o saldo acumulado y hacerle seguimiento paso a paso.'}
          </p>
        </div>

        {isSuperAdmin && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 flex-wrap">
            {isAdmin && (totalAllBalances > 0 || orders.length > 0 || withdrawals.length > 0) && (
              <button
                type="button"
                onClick={() => setIsZeroBalanceModalOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold shadow-md transition-all cursor-pointer"
                title="Reiniciar saldos de billetera a $ 0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Poner Saldos en $ 0</span>
              </button>
            )}
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold shadow-md">
              <Shield className="w-4 h-4 shrink-0 text-cyan-400" />
              <span>Centro Oficial de Pagos DigyGo</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-bold shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sincronizado en Tiempo Real</span>
            </div>
          </div>
        )}
      </div>

      {/* METRIC HERO CARDS */}
      {isSuperAdmin ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Admin Personal Saldo */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/40 shadow-xl">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
              <span>Tu Saldo Propietario ({profitRates.admin}%)</span>
              <Shield className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
              {formatCOP(currentMember.availableBalance)}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Total ganado: <strong className="text-white">{formatCOP(currentMember.totalEarned)}</strong>
            </p>
          </div>

          {/* Card 2: Retiros En Espera (Ganancias del Día) */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-amber-500/40 shadow-xl">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
              <span>Etapa 1: En Espera</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight tabular-nums">
              {formatCOP(totalWaitingPayouts)}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {waitingRequests.length} solicitud(es) en cola diaria
            </p>
          </div>

          {/* Card 3: Solicitudes Formales Pendientes */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 shadow-xl">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
              <span>Etapa 2: Formales Pendientes</span>
              <Send className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight tabular-nums">
              {formatCOP(totalPendingFormalPayouts)}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {pendingFormalRequests.length} solicitud(es) listas para pagar
            </p>
          </div>

          {/* Card 4: Total Pagado a Red */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-emerald-500/30 shadow-xl">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
              <span>Etapa 3: Total Transferido</span>
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
              {formatCOP(totalPaidToVendors)}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Pagos bancarios ejecutados
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/40 shadow-xl">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Saldo Disponible en Billetera
            </div>
            <div className="text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
              {formatCOP(currentMember.availableBalance)}
            </div>
            <div className="text-[11px] text-slate-400 mt-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Ganancias listas para solicitar retiro</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-amber-500/30 shadow-xl">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Ganancias Estimadas de Hoy
            </div>
            <div className="text-3xl font-black text-amber-400 font-mono tracking-tight tabular-nums">
              {formatCOP(todayEarnings)}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Utilidades generadas el día de hoy
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Mi Cuenta Destino Registrada
            </div>
            <div className="text-sm font-bold text-cyan-300 flex items-center gap-1.5 mt-1 font-mono">
              <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">{currentMember.bankInfo.walletType || 'NEQUI'}</span>
            </div>
            <p className="text-xs text-white font-mono font-bold mt-1">
              {currentMember.bankInfo.accountNumberOrEmail || currentMember.bankInfo.accountNumber || currentMember.phone}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              Titular: {currentMember.bankInfo.holderName || currentMember.name}
            </p>
          </div>
        </div>
      )}

      {/* PIPELINE PIPELINE WORKFLOW BANNER (Visual guide) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-lg">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Flujo de Procesamiento de Retiros y Ganancias Diarias</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#151820] border border-amber-500/30 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <div className="font-bold text-amber-300 flex items-center gap-1">
                <span>En Espera (Cola Diaria)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Al solicitar ganancias del día, la orden entra en cola en estado "En Espera" para consolidación diaria.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#151820] border border-cyan-500/30 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono font-bold flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <div className="font-bold text-cyan-300 flex items-center gap-1">
                <span>Solicitud Formal Radicada</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                La solicitud pasa a estado "Pendiente de Transferencia", lista para el desembolso bancario por parte de la administración.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#151820] border border-emerald-500/30 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold flex items-center justify-center shrink-0">
              3
            </div>
            <div>
              <div className="font-bold text-emerald-300 flex items-center gap-1">
                <span>Transferido / Pagado</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                El administrador realiza la transferencia y registra el número de comprobante bancario.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ADMIN SECTION 1: SOLICITUDES EN ESPERA (GANANCIAS DEL DÍA) */}
      {isSuperAdmin && (
        <div className="p-5 sm:p-7 rounded-3xl bg-[#101217] border border-amber-500/35 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <span>Etapa 1: Solicitudes de Retiro "En Espera" (Ganancias del Día)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Solicitudes de retiro ingresadas recientemente en cola diaria (ej. Carlos Ramírez). Puedes radicarlas a Solicitudes Formales o pagarlas directamente.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {waitingRequests.length > 0 && (
                <button
                  onClick={handlePromoteAllBatch}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Radicar Lote Completo ({waitingRequests.length})</span>
                </button>
              )}
              <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                {waitingRequests.length} en espera
              </span>
            </div>
          </div>

          {waitingRequests.length === 0 ? (
            <div className="text-center py-6 px-4 bg-[#151820] rounded-2xl border border-slate-800">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
              <h3 className="text-xs font-bold text-white">No hay solicitudes "En Espera" en este momento</h3>
              <p className="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                Cuando los vendedores retiren sus ganancias del día, aparecerán en esta cola previa.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Vendedor / Afiliado</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3">Fecha Solicitud</th>
                    <th className="py-3 px-3">Monto</th>
                    <th className="py-3 px-3">Cuenta Destino</th>
                    <th className="py-3 px-3 text-center">Acciones de Radicación / Pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {waitingRequests.map(req => {
                    const seller = members.find(m => m.id === req.memberId);
                    return (
                      <tr key={req.id} className="hover:bg-[#151820]/80 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-white">{req.memberName}</div>
                          <div className="text-[11px] text-cyan-400 font-mono">
                            {seller?.levelLabel || 'Vendedor'} (#{seller?.affiliateNumber})
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 font-bold text-[10px]">
                            {req.category || 'Ganancias del Día'}
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(req.date).toLocaleDateString('es-CO')} {new Date(req.date).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-mono font-extrabold text-amber-400 text-sm sm:text-base">
                            {formatCOP(req.amount)}
                          </div>
                        </td>

                        <td className="py-3 px-3 max-w-xs font-mono text-slate-200">
                          {req.bankInfo}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handlePromoteToFormal(req.id)}
                              className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              title="Mover a Solicitudes Formales Pendientes"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span>Pasar a Solicitud Formal</span>
                            </button>

                            <button
                              onClick={() => handleOpenApproveModal(req.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              title="Pagar Directamente Ahora"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Pagar Ahora</span>
                            </button>

                            <button
                              onClick={() => setDeletingWithdrawalId(req.id)}
                              className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors"
                              title="Eliminar de cola (reintegrar saldo)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADMIN SECTION 2: SOLICITUDES FORMALES PENDIENTES */}
      {isSuperAdmin && (
        <div className="p-5 sm:p-7 rounded-3xl bg-[#101217] border border-cyan-500/30 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-cyan-400" />
                <span>Etapa 2: Solicitudes Formales Radicadas (Pendientes de Transferencia)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Retiros radicados formalmente en Tesorería listos para realizar la transferencia bancaria y adjuntar comprobante.
              </p>
            </div>

            <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>{pendingFormalRequests.length} solicitudes formales</span>
            </span>
          </div>

          {pendingFormalRequests.length === 0 ? (
            <div className="text-center py-6 px-4 bg-[#151820] rounded-2xl border border-slate-800">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
              <h3 className="text-xs font-bold text-white">No hay solicitudes formales pendientes</h3>
              <p className="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                Todas las solicitudes formales han sido liquidadas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Vendedor</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3">Fecha Solicitud</th>
                    <th className="py-3 px-3">Monto</th>
                    <th className="py-3 px-3">Cuenta Destino</th>
                    <th className="py-3 px-3 text-center">Acciones de Pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {pendingFormalRequests.map(req => {
                    const seller = members.find(m => m.id === req.memberId);
                    return (
                      <tr key={req.id} className="hover:bg-[#151820]/80 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-white">{req.memberName}</div>
                          <div className="text-[11px] text-cyan-400 font-mono">
                            {seller?.levelLabel || 'Vendedor'} (#{seller?.affiliateNumber})
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 font-bold text-[10px]">
                            {req.category || 'Solicitud Formal'}
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(req.date).toLocaleDateString('es-CO')}
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-mono font-extrabold text-emerald-400 text-sm sm:text-base">
                            {formatCOP(req.amount)}
                          </div>
                        </td>

                        <td className="py-3 px-3 max-w-xs font-mono text-slate-200">
                          {req.bankInfo}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenApproveModal(req.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Registrar Pago</span>
                            </button>
                            <button
                              onClick={() => {
                                setRejectingWithdrawalId(req.id);
                                setRejectionReason('Datos de cuenta incorrectos.');
                              }}
                              className="p-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-pointer transition-colors"
                              title="Rechazar y devolver saldo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingWithdrawalId(req.id)}
                              className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors"
                              title="Eliminar del archivo (reintegrar saldo)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADMIN SECTION 3: ETAPA 3 - TRANSFERIDO Y PAGADO */}
      {isSuperAdmin && (
        <div className="p-5 sm:p-7 rounded-3xl bg-[#101217] border border-emerald-500/35 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-400" />
                <span>Etapa 3: Solicitudes Transferidas y Pagadas (Comprobantes Oficiales Emitidos)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Registro de transferencias bancarias completadas y desembolsos abonados a los vendedores. Cada orden cuenta con su comprobante oficial.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{approvedRequests.length} transferencias</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold">
                Total Pagado: {formatCOP(totalPaidToVendors)}
              </span>
            </div>
          </div>

          {/* Search bar inside Etapa 3 */}
          {approvedRequests.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar por vendedor, comprobante o cuenta..."
                  value={approvedSearchQuery}
                  onChange={e => setApprovedSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#151820] border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              {approvedSearchQuery && (
                <button
                  onClick={() => setApprovedSearchQuery('')}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer px-2 py-1"
                >
                  Limpiar
                </button>
              )}
            </div>
          )}

          {approvedRequests.length === 0 ? (
            <div className="text-center py-8 px-4 bg-[#151820] rounded-2xl border border-slate-800">
              <Clock className="w-8 h-8 text-slate-500 mx-auto mb-2" />
              <h3 className="text-xs font-bold text-white">No hay transferencias pagadas aún</h3>
              <p className="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                Al registrar el comprobante de una transferencia en la Etapa 1 o Etapa 2, aparecerá aquí como comprobante oficial pagado.
              </p>
            </div>
          ) : filteredApprovedRequests.length === 0 ? (
            <div className="text-center py-6 px-4 bg-[#151820] rounded-2xl border border-slate-800 text-xs text-slate-400">
              No se encontraron transferencias con el criterio de búsqueda "{approvedSearchQuery}".
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Vendedor / Beneficiario</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3">Fecha y Hora de Pago</th>
                    <th className="py-3 px-3">Monto Pagado</th>
                    <th className="py-3 px-3">Cuenta Destino</th>
                    <th className="py-3 px-3">Nº Comprobante / Referencia</th>
                    <th className="py-3 px-3 text-center">Estado / Recibo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {filteredApprovedRequests.map(req => {
                    const seller = members.find(m => m.id === req.memberId);
                    const payDate = req.processedAt ? new Date(req.processedAt) : new Date(req.date);
                    return (
                      <tr key={req.id} className="hover:bg-[#151820]/80 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-white">{req.memberName}</div>
                          <div className="text-[11px] text-cyan-400 font-mono">
                            {seller?.levelLabel || 'Vendedor'} (#{seller?.affiliateNumber})
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                            {req.category || 'Liquidación'}
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                          <div>{payDate.toLocaleDateString('es-CO')}</div>
                          <div className="text-[10px] text-slate-500">{payDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-mono font-extrabold text-emerald-400 text-sm sm:text-base">
                            {formatCOP(req.amount)}
                          </div>
                        </td>

                        <td className="py-3 px-3 max-w-xs font-mono text-slate-200">
                          {req.bankInfo}
                        </td>

                        <td className="py-3 px-3">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c0e13] border border-emerald-500/40 text-emerald-300 font-mono font-bold text-xs">
                            <span>{req.referenceNumber || 'N/A'}</span>
                            {req.referenceNumber && (
                              <button
                                onClick={() => handleCopy(req.referenceNumber || '', `ref-${req.id}`)}
                                title="Copiar comprobante"
                                className="p-0.5 hover:text-white cursor-pointer"
                              >
                                {copiedText === `ref-${req.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/40">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>Pagado</span>
                            </span>

                            <button
                              onClick={() => setSelectedVoucherWithdrawal(req)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                              title="Ver Comprobante Digital"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Comprobante</span>
                            </button>

                            <button
                              onClick={() => setDeletingWithdrawalId(req.id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors"
                              title="Eliminar este comprobante del archivo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADMIN SECTION 4: COORDINACIÓN DE BILLETERAS Y SALDOS ACUMULADOS (CUADRO COMBINADO) */}
      {isSuperAdmin && (
        <div className="p-5 sm:p-7 rounded-3xl bg-[#101217] border border-cyan-500/40 space-y-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" />
                <span>Coordinación de Billeteras: Vendedores con Dinero Acumulado</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Cuadro combinado para seleccionar cualquier vendedor, coordinar su saldo en vivo con su billetera personal y realizar transferencias o abonos inmediatos.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" />
                <span>{sellersWithBalance.length} con saldo a favor</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold">
                Total Red: {formatCOP(totalSellerBalances)}
              </span>
              <button
                onClick={() => setSellerViewMode(prev => prev === 'combobox' ? 'table' : 'combobox')}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer border border-slate-700 transition-colors"
              >
                {sellerViewMode === 'combobox' ? 'Ver Tabla Completa' : 'Ver Cuadro Combinado'}
              </button>
            </div>
          </div>

          {sellersWithBalance.length === 0 ? (
            <div className="text-center py-6 px-4 bg-[#151820] rounded-2xl border border-slate-800">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
              <h3 className="text-xs font-bold text-white">No hay saldos pendientes en vendedores</h3>
              <p className="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                Todos los saldos acumulados de la red de vendedores están al día y liquidados.
              </p>
            </div>
          ) : sellerViewMode === 'combobox' ? (
            /* CUADRO COMBINADO (COMBOBOX) VIEW */
            <div className="space-y-5">
              {/* Selector Controls */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-[#151820] border border-cyan-500/25">
                {/* Search in combobox */}
                <div className="md:col-span-5 relative">
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Filtrar Vendedor en Lista</span>
                  </label>
                  <input
                    type="text"
                    value={sellerComboboxSearch}
                    onChange={e => setSellerComboboxSearch(e.target.value)}
                    placeholder="Escribe nombre, correo o #afiliado..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Combobox Dropdown */}
                <div className="md:col-span-7">
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ListFilter className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Cuadro Combinado (Selecciona Vendedor)</span>
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      {filteredComboboxSellers.length} disponibles
                    </span>
                  </label>
                  <select
                    value={activeSelectedSeller?.id || ''}
                    onChange={e => setSelectedSellerId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0e13] border border-cyan-500/50 text-white font-mono text-xs outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {filteredComboboxSellers.map(m => (
                      <option key={m.id} value={m.id}>
                        [#{m.affiliateNumber}] {m.name} — {formatCOP(m.availableBalance)} ({m.bankInfo.walletType || 'NEQUI'}: {m.bankInfo.accountNumberOrEmail || m.bankInfo.accountNumber || m.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* FICHA DE COORDINACIÓN DEL VENDEDOR SELECCIONADO */}
              {activeSelectedSeller && (
                <div className="p-5 sm:p-6 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/30 flex items-center justify-center text-white font-extrabold text-lg font-mono">
                        {activeSelectedSeller.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-extrabold text-white">
                            {activeSelectedSeller.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold text-[10px]">
                            {activeSelectedSeller.levelLabel} (#{activeSelectedSeller.affiliateNumber})
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3 flex-wrap">
                          <span className="flex items-center gap-1 font-mono">
                            <Mail className="w-3 h-3 text-slate-500" />
                            {activeSelectedSeller.email}
                          </span>
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-slate-500" />
                            {activeSelectedSeller.phone}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Billetera Sincronizada en Vivo</span>
                      </span>
                    </div>
                  </div>

                  {/* 3 Pillars Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Pillar 1: Saldo Disponible */}
                    <div className="lg:col-span-4 p-4 rounded-xl bg-[#0c0e13] border border-emerald-500/30 flex flex-col justify-between">
                      <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Saldo Disponible en Billetera
                        </span>
                        <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
                          {formatCOP(activeSelectedSeller.availableBalance)}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">
                          Total acumulado ganado: <strong className="text-white">{formatCOP(activeSelectedSeller.totalEarned)}</strong>
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
                        <span>Patrocinador directo:</span>
                        <span className="text-cyan-300 font-semibold">{activeSelectedSeller.sponsorName || 'Administrador'}</span>
                      </div>
                    </div>

                    {/* Pillar 2: Datos Bancarios Oficiales */}
                    <div className="lg:col-span-4 p-4 rounded-xl bg-[#0c0e13] border border-cyan-500/30 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          Datos de Transferencia
                        </span>
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold text-[10px]">
                          {activeSelectedSeller.bankInfo.walletType || 'NEQUI'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-slate-400 text-[10px] uppercase">Número / Billetera:</div>
                        <div className="flex items-center justify-between bg-[#151820] px-2.5 py-1.5 rounded-lg border border-slate-800">
                          <span className="font-mono font-bold text-white text-xs">
                            {activeSelectedSeller.bankInfo.accountNumberOrEmail || activeSelectedSeller.bankInfo.accountNumber || activeSelectedSeller.phone}
                          </span>
                          <button
                            onClick={() => handleCopy(activeSelectedSeller.bankInfo.accountNumberOrEmail || activeSelectedSeller.bankInfo.accountNumber || activeSelectedSeller.phone, 'coor-acc')}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                            title="Copiar número"
                          >
                            {copiedText === 'coor-acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-slate-400 text-[10px] uppercase">Titular y Cédula:</div>
                        <div className="flex items-center justify-between bg-[#151820] px-2.5 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-200 text-xs font-semibold truncate">
                            {activeSelectedSeller.bankInfo.holderName || activeSelectedSeller.name} ({activeSelectedSeller.bankInfo.documentId || 'C.C.'})
                          </span>
                          <button
                            onClick={() => handleCopy(`${activeSelectedSeller.bankInfo.holderName || activeSelectedSeller.name} - ${activeSelectedSeller.bankInfo.documentId || ''}`, 'coor-tit')}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                            title="Copiar titular"
                          >
                            {copiedText === 'coor-tit' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const infoStr = `Beneficiario: ${activeSelectedSeller.bankInfo.holderName || activeSelectedSeller.name}\nDocumento: ${activeSelectedSeller.bankInfo.documentId || ''}\nBilletera: ${activeSelectedSeller.bankInfo.walletType || 'NEQUI'}\nCuenta/Cel: ${activeSelectedSeller.bankInfo.accountNumberOrEmail || activeSelectedSeller.bankInfo.accountNumber || activeSelectedSeller.phone}`;
                          handleCopy(infoStr, 'all-bank');
                        }}
                        className="w-full py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        {copiedText === 'all-bank' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>Copiar Todos los Datos para Nequi / App</span>
                      </button>
                    </div>

                    {/* Pillar 3: Acciones de Transferencia / Abonos */}
                    <div className="lg:col-span-4 p-4 rounded-xl bg-[#0c0e13] border border-cyan-500/30 flex flex-col justify-between space-y-3">
                      <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                          Acciones de Desembolso / Abono
                        </span>
                        <p className="text-[11px] text-slate-300">
                          Puedes transferir el saldo total o registrar un <strong>abono parcial</strong> acordado con el vendedor.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <button
                          onClick={() => handleOpenDirectPayout(activeSelectedSeller.id, activeSelectedSeller.availableBalance, 'total')}
                          disabled={activeSelectedSeller.availableBalance <= 0}
                          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Transferir Todo ({formatCOP(activeSelectedSeller.availableBalance)})</span>
                        </button>

                        <button
                          onClick={() => handleOpenDirectPayout(activeSelectedSeller.id, Math.min(50, activeSelectedSeller.availableBalance), 'abono')}
                          disabled={activeSelectedSeller.availableBalance <= 0}
                          className="w-full py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 disabled:opacity-40 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Hacer Abono Parcial Personalizado</span>
                        </button>
                      </div>

                      {/* Mini Historial de Transferencias a este vendedor */}
                      <div className="pt-2 border-t border-slate-800 text-[10px]">
                        <span className="text-slate-400 font-semibold block mb-1">
                          Últimos pagos transferidos a este vendedor ({activeSellerPaidWithdrawals.length}):
                        </span>
                        {activeSellerPaidWithdrawals.length === 0 ? (
                          <span className="text-slate-500 italic">Sin transferencias previas registradas.</span>
                        ) : (
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {activeSellerPaidWithdrawals.slice(0, 3).map(pw => (
                              <div key={pw.id} className="flex items-center justify-between text-slate-300 bg-[#151820] px-2 py-1 rounded border border-slate-800/80">
                                <span className="font-mono text-emerald-400 font-bold">{formatCOP(pw.amount)}</span>
                                <span className="font-mono text-[9px] text-slate-400 truncate max-w-[90px]">{pw.referenceNumber}</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-500">{new Date(pw.processedAt || pw.date).toLocaleDateString('es-CO')}</span>
                                  <button
                                    onClick={() => setDeletingWithdrawalId(pw.id)}
                                    className="p-0.5 text-slate-500 hover:text-rose-400 cursor-pointer transition-colors"
                                    title="Eliminar del archivo"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* FALLBACK TABLE VIEW */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Vendedor</th>
                    <th className="py-3 px-3">Nivel</th>
                    <th className="py-3 px-3">Saldo Disponible</th>
                    <th className="py-3 px-3">Datos Bancarios de Destino</th>
                    <th className="py-3 px-3 text-center">Acción de Envío</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {sellersWithBalance.map(m => (
                    <tr key={m.id} className="hover:bg-[#151820]/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-white">{m.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{m.email}</div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 font-bold text-[10px]">
                          {m.levelLabel} (#{m.affiliateNumber})
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-mono text-sm sm:text-base font-black text-emerald-400">
                          {formatCOP(m.availableBalance)}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-bold text-cyan-300 text-xs font-mono">
                          {m.bankInfo.walletType || 'NEQUI'}
                        </div>
                        <div className="font-mono text-xs text-white font-bold">
                          {m.bankInfo.accountNumberOrEmail || m.bankInfo.accountNumber}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Titular: {m.bankInfo.holderName}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenDirectPayout(m.id, m.availableBalance, 'total')}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Pagar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* WITHDRAWAL FORM & ACTIVE REQUESTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Withdrawal Form (For Sellers or Admin personal) */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSellerWithdrawalSubmit}
            className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 space-y-4 shadow-xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />

            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-cyan-400 shrink-0" />
                <span>
                  {isSuperAdmin
                    ? `Transferir Mis Ganancias Titular (${profitRates.admin}%)`
                    : 'Solicitar Retiro de Utilidades'}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Selecciona si deseas retirar tus ganancias del día de hoy o tu saldo acumulado.
              </p>
            </div>

            {/* Category Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                TIPO DE RETIRO
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalCategory('Ganancias del Día');
                    const val = todayEarnings > 0 ? Math.min(todayEarnings, currentMember.availableBalance) : Math.min(80000, currentMember.availableBalance);
                    setAmount(val > 0 ? val.toString() : '80000');
                  }}
                  className={`py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-all ${
                    withdrawalCategory === 'Ganancias del Día'
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-md'
                      : 'bg-[#151820] border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ganancias del Día</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalCategory('Saldo Acumulado');
                    setAmount(currentMember.availableBalance > 0 ? currentMember.availableBalance.toString() : '80000');
                  }}
                  className={`py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-all ${
                    withdrawalCategory === 'Saldo Acumulado'
                      ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 shadow-md'
                      : 'bg-[#151820] border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Saldo Acumulado</span>
                </button>
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                MONTO A RETIRAR (COP)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min={1000}
                  max={currentMember.availableBalance}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono font-bold text-base outline-none focus:border-cyan-400"
                />
                <DollarSign className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              </div>

              {/* Quick presets */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalCategory('Ganancias del Día');
                    const val = todayEarnings > 0 ? Math.min(todayEarnings, currentMember.availableBalance) : currentMember.availableBalance;
                    setAmount(val.toString());
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold hover:bg-amber-500/25 cursor-pointer"
                >
                  ⚡ Ganancias Hoy ({formatCOP(todayEarnings)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawalCategory('Saldo Acumulado');
                    setAmount(currentMember.availableBalance.toString());
                  }}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold hover:bg-cyan-500/25 cursor-pointer"
                >
                  💰 Retirar Todo ({formatCOP(currentMember.availableBalance)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(Math.min(50000, currentMember.availableBalance).toString())}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 cursor-pointer"
                >
                  $50.000 COP
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(Math.min(80000, currentMember.availableBalance).toString())}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 cursor-pointer"
                >
                  $80.000 COP
                </button>
              </div>

              <div className="text-[11px] text-slate-400 mt-2 flex justify-between">
                <span>Disponible en Billetera:</span>
                <span className="font-mono text-cyan-400 font-bold">{formatCOP(currentMember.availableBalance)}</span>
              </div>
            </div>

            {/* Bank Info Input */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                BILLETERA DIGITAL / DATOS BANCARIOS DE DESTINO
              </label>
              <input
                type="text"
                required
                value={bankInfo}
                onChange={e => setBankInfo(e.target.value)}
                placeholder="Ej. NEQUI / DAVIPLATA - 312 884 9201"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-xs outline-none focus:border-cyan-400"
              />
            </div>

            {errorMsg && (
              <div className="flex items-center gap-1.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-1.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={currentMember.availableBalance <= 0}
              className="w-full py-3 px-4 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] disabled:opacity-40 text-[#07080a] font-extrabold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Solicitar Retiro ({withdrawalCategory})</span>
            </button>
          </form>
        </div>

        {/* History List / Cuadro Combinado de Liquidaciones */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              <span>{isSuperAdmin ? 'Historial General de Liquidaciones' : 'Mi Historial de Solicitudes y Retiros'}</span>
            </h2>

            <div className="flex items-center gap-2 flex-wrap">
              {/* View mode toggle */}
              {isSuperAdmin && (
                <button
                  onClick={() => setHistoryViewMode(prev => prev === 'combobox' ? 'table' : 'combobox')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer border border-slate-700 transition-colors"
                >
                  {historyViewMode === 'combobox' ? 'Ver como Tabla' : 'Ver como Cuadro Combinado'}
                </button>
              )}

              {/* Filter Pills */}
              <div className="flex items-center gap-1 text-[11px] overflow-x-auto pb-1 sm:pb-0">
                {(['Todos', 'En Espera', 'Pendiente', 'Aprobado', 'Rechazado'] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setHistoryFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      historyFilter === st
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-white bg-[#151820]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isSuperAdmin && historyViewMode === 'combobox' ? (
            /* CUADRO COMBINADO (COMBOBOX) VIEW FOR HISTORY */
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-2xl bg-[#151820] border border-cyan-500/25">
                <div className="md:col-span-5 relative">
                  <label className="block text-[10px] font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Search className="w-3 h-3 text-cyan-400" />
                    <span>Filtrar Historial</span>
                  </label>
                  <input
                    type="text"
                    value={historyComboboxSearch}
                    onChange={e => setHistoryComboboxSearch(e.target.value)}
                    placeholder="Buscar vendedor, ref, cuenta..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="md:col-span-7">
                  <label className="block text-[10px] font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <ListFilter className="w-3 h-3 text-cyan-400" />
                      <span>Cuadro Combinado (Selecciona Registro)</span>
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      {filteredComboboxHistory.length} registros
                    </span>
                  </label>
                  <select
                    value={activeSelectedHistoryItem?.id || ''}
                    onChange={e => setSelectedHistoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0e13] border border-cyan-500/50 text-white font-mono text-xs outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {filteredComboboxHistory.map(w => (
                      <option key={w.id} value={w.id}>
                        [{new Date(w.date).toLocaleDateString('es-CO')}] {w.memberName} — {formatCOP(w.amount)} ({w.status}) {w.referenceNumber ? `[Ref: ${w.referenceNumber}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Selected History Item Detail Card */}
              {activeSelectedHistoryItem ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-white text-sm sm:text-base">
                          {activeSelectedHistoryItem.memberName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            activeSelectedHistoryItem.status === 'Aprobado'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : activeSelectedHistoryItem.status === 'Pendiente'
                              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                              : activeSelectedHistoryItem.status === 'En Espera'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {activeSelectedHistoryItem.status}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono font-semibold text-[10px]">
                          {activeSelectedHistoryItem.category || 'Retiro'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-1">
                        ID: {activeSelectedHistoryItem.id} | Fecha: {new Date(activeSelectedHistoryItem.date).toLocaleString('es-CO')}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-xl sm:text-2xl font-black text-emerald-400">
                        {formatCOP(activeSelectedHistoryItem.amount)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#0c0e13] border border-slate-800 space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Cuenta / Destino:</div>
                      <div className="font-mono text-slate-200 text-xs">{activeSelectedHistoryItem.bankInfo}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#0c0e13] border border-slate-800 space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Comprobante / Referencia:</div>
                      <div className="font-mono text-emerald-400 font-bold flex items-center gap-2">
                        <span>{activeSelectedHistoryItem.referenceNumber || 'N/A (Pendiente o En Espera)'}</span>
                        {activeSelectedHistoryItem.referenceNumber && (
                          <button
                            onClick={() => setSelectedVoucherWithdrawal(activeSelectedHistoryItem)}
                            className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-bold cursor-pointer hover:bg-cyan-500/30"
                          >
                            Ver Recibo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-[11px] text-slate-400">Acción sobre este registro:</span>
                    <div className="flex items-center gap-2">
                      {activeSelectedHistoryItem.status === 'En Espera' && (
                        <button
                          onClick={() => handlePromoteToFormal(activeSelectedHistoryItem.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer flex items-center gap-1"
                        >
                          <span>Radicar Formal</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setDeletingWithdrawalId(activeSelectedHistoryItem.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar (Canasta)</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-slate-400 text-xs bg-[#151820] rounded-2xl">
                  No hay registros de liquidaciones disponibles.
                </div>
              )}
            </div>
          ) : (
            /* TABLE VIEW FOR HISTORY */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#151820] text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-3">Fecha</th>
                    {isSuperAdmin && <th className="px-3 py-3">Vendedor</th>}
                    <th className="px-3 py-3">Categoría</th>
                    <th className="px-3 py-3 text-right">Monto</th>
                    <th className="px-3 py-3 text-center">Estado</th>
                    <th className="px-3 py-3">Comprobante / Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 6 : 5} className="px-3 py-8 text-center text-slate-500">
                        No hay registros de retiros con el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map(w => (
                      <tr key={w.id} className="hover:bg-[#151820] transition-colors">
                        <td className="px-3 py-3 text-slate-400 font-mono whitespace-nowrap">
                          {new Date(w.date).toLocaleDateString('es-CO')}
                        </td>

                        {isSuperAdmin && (
                          <td className="px-3 py-3 font-bold text-white whitespace-nowrap">
                            {w.memberName}
                          </td>
                        )}

                        <td className="px-3 py-3 text-slate-300 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono font-semibold">
                            {w.category || 'Retiro'}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-right font-mono font-bold text-white">
                          {formatCOP(w.amount)}
                        </td>

                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              w.status === 'Aprobado'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : w.status === 'Pendiente'
                                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                : w.status === 'En Espera'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {w.status}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-cyan-400 font-mono text-[11px]">
                          <div className="flex items-center justify-between gap-1.5">
                            <div>
                              {w.status === 'En Espera' ? (
                                !isSuperAdmin ? (
                                  <button
                                    onClick={() => handlePromoteToFormal(w.id)}
                                    className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-[10px] cursor-pointer flex items-center gap-1"
                                  >
                                    <span>Radicar Formal</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <span className="text-amber-400 font-bold">En Cola Diaria</span>
                                )
                              ) : w.referenceNumber ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-emerald-400 font-bold">{w.referenceNumber}</span>
                                  <button
                                    onClick={() => setSelectedVoucherWithdrawal(w)}
                                    className="p-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 cursor-pointer transition-colors"
                                    title="Ver Comprobante Digital"
                                  >
                                    <Receipt className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : w.status === 'Pendiente' ? (
                                <span className="text-cyan-300 font-bold">En Tesorería</span>
                              ) : (
                                <span className="text-rose-400 font-bold">Rechazado</span>
                              )}
                            </div>

                            {isSuperAdmin && (
                              <button
                                onClick={() => setDeletingWithdrawalId(w.id)}
                                className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors shrink-0"
                                title="Eliminar este registro del archivo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ADMIN MODAL 1: PROCESAR TRANSFERENCIA DESDE SOLICITUD */}
      {processingWithdrawalId && selectedProcessingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#101217] border border-cyan-500/40 rounded-3xl shadow-2xl p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-cyan-400" />
                  <span>Procesar Transferencia Bancaria</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Beneficiario: <strong className="text-white">{selectedProcessingReq.memberName}</strong>
                </p>
              </div>

              <button
                onClick={() => setProcessingWithdrawalId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Monto a Transferir:</span>
                <span className="font-mono text-xl font-black text-emerald-400">
                  {formatCOP(selectedProcessingReq.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Categoría:</span>
                <span className="font-bold text-amber-300 font-mono">{selectedProcessingReq.category || 'Retiro'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Billetera Digital:</span>
                <span className="font-bold text-cyan-300 font-mono">{targetSellerMember?.bankInfo.walletType || 'NEQUI'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Número / Correo Registrado:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-white">
                    {targetSellerMember?.bankInfo.accountNumberOrEmail || targetSellerMember?.bankInfo.accountNumber}
                  </span>
                  <button
                    onClick={() => handleCopy(targetSellerMember?.bankInfo.accountNumberOrEmail || targetSellerMember?.bankInfo.accountNumber || '', 'acc1')}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copiedText === 'acc1' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Titular y Cédula:</span>
                <span className="font-bold text-white">
                  {targetSellerMember?.bankInfo.holderName} ({targetSellerMember?.bankInfo.documentId})
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  NÚMERO DE COMPROBANTE / REFERENCIA BANCARIA
                </label>
                <input
                  type="text"
                  required
                  value={transferRefInput}
                  onChange={e => setTransferRefInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0c0e13] border border-cyan-500/50 text-white font-mono text-sm outline-none focus:border-cyan-400"
                />
              </div>

              {adminActionError && <div className="p-3 rounded-lg bg-rose-500/10 text-xs text-rose-300">{adminActionError}</div>}
              {adminActionSuccess && <div className="p-3 rounded-lg bg-emerald-500/10 text-xs text-emerald-300">{adminActionSuccess}</div>}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Aprobar y Marcar como Transferido</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProcessingWithdrawalId(null)}
                  className="py-3 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN MODAL 2: PAGO DIRECTO O ABONO A VENDEDOR */}
      {directPayoutMemberId && directPayoutMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#101217] border border-cyan-500/40 rounded-3xl shadow-2xl p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-cyan-400" />
                  <span>Transferencia Bancaria / Abono a Vendedor</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Vendedor: <strong className="text-white">{directPayoutMember.name}</strong> ({directPayoutMember.levelLabel})
                </p>
              </div>

              <button
                onClick={() => setDirectPayoutMemberId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Seller Account & Info */}
            <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Saldo Disponible en Billetera:</span>
                <span className="font-mono text-lg font-black text-emerald-400">
                  {formatCOP(directPayoutMember.availableBalance)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Billetera / Banco:</span>
                <span className="font-bold text-cyan-300 font-mono">
                  {directPayoutMember.bankInfo.walletType || 'NEQUI'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Número de Cuenta / Celular:</span>
                <div className="flex items-center gap-2 font-mono font-bold text-white">
                  <span>{directPayoutMember.bankInfo.accountNumberOrEmail || directPayoutMember.bankInfo.accountNumber || directPayoutMember.phone}</span>
                  <button
                    onClick={() => handleCopy(directPayoutMember.bankInfo.accountNumberOrEmail || directPayoutMember.bankInfo.accountNumber || directPayoutMember.phone, 'modal-acc')}
                    className="p-1 hover:text-white cursor-pointer"
                    title="Copiar"
                  >
                    {copiedText === 'modal-acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Titular y Cédula:</span>
                <span className="font-bold text-white">
                  {directPayoutMember.bankInfo.holderName || directPayoutMember.name} ({directPayoutMember.bankInfo.documentId || 'C.C.'})
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmDirectPayout} className="space-y-4">
              {/* Type selection: Total vs Abono */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  MODALIDAD DE TRANSFERENCIA
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setDirectPayoutType('total');
                      setDirectPayoutAmount(directPayoutMember.availableBalance.toFixed(2));
                    }}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                      directPayoutType === 'total'
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#151820] border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Saldo Total ({formatCOP(directPayoutMember.availableBalance)})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDirectPayoutType('abono');
                      const half = Math.min(directPayoutMember.availableBalance, Math.round(directPayoutMember.availableBalance / 2));
                      setDirectPayoutAmount(half.toString());
                    }}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                      directPayoutType === 'abono'
                        ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300'
                        : 'bg-[#151820] border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Abono Parcial</span>
                  </button>
                </div>
              </div>

              {/* Amount to transfer */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  MONTO A TRANSFERIR (COP)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max={directPayoutMember.availableBalance}
                    required
                    value={directPayoutAmount}
                    onChange={e => setDirectPayoutAmount(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0c0e13] border border-cyan-500/50 text-white font-mono font-bold text-base outline-none focus:border-cyan-400"
                  />
                  <DollarSign className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                </div>
                <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                  <span>Saldo actual en billetera: {formatCOP(directPayoutMember.availableBalance)}</span>
                  <span className="font-mono text-cyan-400">
                    Restante tras pago: {formatCOP(Math.max(0, directPayoutMember.availableBalance - (parseFloat(directPayoutAmount) || 0)))}
                  </span>
                </div>
              </div>

              {/* Voucher Reference Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  NÚMERO DE COMPROBANTE DE LA TRANSFERENCIA BANCARIA (NEQUI / BANCO)
                </label>
                <input
                  type="text"
                  required
                  value={transferRefInput}
                  onChange={e => setTransferRefInput(e.target.value)}
                  placeholder="Ej. TRF-NEQUI-928174 o comprobante de la app"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0c0e13] border border-cyan-500/50 text-white font-mono text-sm outline-none focus:border-cyan-400"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  El comprobante quedará registrado de forma oficial en la Etapa 3 y se coordinará con la billetera del vendedor.
                </p>
              </div>

              {adminActionError && <div className="p-3 rounded-lg bg-rose-500/10 text-xs text-rose-300">{adminActionError}</div>}
              {adminActionSuccess && <div className="p-3 rounded-lg bg-emerald-500/10 text-xs text-emerald-300">{adminActionSuccess}</div>}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Confirmar Envío y Marcar como Pagado</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDirectPayoutMemberId(null)}
                  className="py-3 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN MODAL 3: COMPROBANTE OFICIAL DIGITAL DE PAGO */}
      {selectedVoucherWithdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-emerald-500/50 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                  <Receipt className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Comprobante Oficial de Transferencia
                  </h3>
                  <p className="text-[11px] text-emerald-400 font-mono font-bold">
                    DigyGo Plataforma Oficial
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedVoucherWithdrawal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Voucher Body */}
            <div className="p-4 rounded-2xl bg-[#151820] border border-slate-800 space-y-3 text-xs font-sans">
              <div className="text-center py-2 border-b border-slate-800/80">
                <div className="text-[11px] text-slate-400 uppercase tracking-wider">Monto Transferido y Liquidado</div>
                <div className="text-3xl font-black text-emerald-400 font-mono mt-0.5">
                  {formatCOP(selectedVoucherWithdrawal.amount)}
                </div>
                <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Transferencia Exitosa (Etapa 3)</span>
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Nº de Comprobante / Ref:</span>
                  <span className="font-mono font-black text-cyan-300 text-xs">
                    {selectedVoucherWithdrawal.referenceNumber || selectedVoucherWithdrawal.id}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Beneficiario:</span>
                  <span className="font-bold text-white">{selectedVoucherWithdrawal.memberName}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Categoría:</span>
                  <span className="font-mono text-amber-300">{selectedVoucherWithdrawal.category || 'Retiro de Ganancias'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Fecha y Hora de Pago:</span>
                  <span className="font-mono text-slate-300">
                    {new Date(selectedVoucherWithdrawal.processedAt || selectedVoucherWithdrawal.date).toLocaleString('es-CO')}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-800/80">
                  <span className="text-slate-400">Cuenta Destino:</span>
                  <span className="font-mono text-slate-200 text-right text-[11px] max-w-[210px]">
                    {selectedVoucherWithdrawal.bankInfo}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: Copy for WhatsApp */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  const payDate = new Date(selectedVoucherWithdrawal.processedAt || selectedVoucherWithdrawal.date).toLocaleString('es-CO');
                  const message = `✅ *COMPROBANTE OFICIAL DE PAGO - DIGYGO*\n` +
                    `-----------------------------------------\n` +
                    `👤 *Beneficiario:* ${selectedVoucherWithdrawal.memberName}\n` +
                    `💵 *Monto:* ${formatCOP(selectedVoucherWithdrawal.amount)}\n` +
                    `🏦 *Destino:* ${selectedVoucherWithdrawal.bankInfo}\n` +
                    `🔖 *Comprobante / Ref:* ${selectedVoucherWithdrawal.referenceNumber || selectedVoucherWithdrawal.id}\n` +
                    `📅 *Fecha:* ${payDate}\n` +
                    `✨ *Estado:* Transferido y Pagado con Éxito\n` +
                    `-----------------------------------------\n` +
                    `¡Gracias por ser parte del equipo DigyGo!`;
                  handleCopy(message, 'whatsapp-msg');
                }}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                {copiedText === 'whatsapp-msg' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>¡Copiado para WhatsApp!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>Copiar Datos del Comprobante para WhatsApp</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setSelectedVoucherWithdrawal(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer text-center"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN REJECT MODAL */}
      {rejectingWithdrawalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-rose-500/30 rounded-3xl shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <XCircle className="w-5 h-5 text-rose-400" />
              <span>Rechazar Solicitud de Retiro</span>
            </h3>
            <p className="text-xs text-slate-400">
              El monto será devuelto al saldo disponible de la billetera del vendedor.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Motivo del Rechazo
                </label>
                <input
                  type="text"
                  required
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Ej. Datos de cuenta erróneos"
                  className="w-full px-3 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-rose-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer"
                >
                  Confirmar Rechazo y Reintegrar
                </button>
                <button
                  type="button"
                  onClick={() => setRejectingWithdrawalId(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN DELETE CONFIRMATION MODAL (CANASTA DE BASURA) */}
      {deletingWithdrawalId && deletingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#101217] border border-rose-500/40 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Eliminar Registro del Archivo
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Depuración de archivo y registros de la plataforma
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setDeletingWithdrawalId(null);
                  setDeleteConfirmError('');
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Item details */}
            <div className="p-4 rounded-2xl bg-[#151820] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Beneficiario / Vendedor:</span>
                <span className="font-bold text-white">{deletingItem.memberName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Monto:</span>
                <span className="font-mono font-black text-rose-400 text-sm">
                  {formatCOP(deletingItem.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Estado Actual:</span>
                <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-800 text-slate-300">
                  {deletingItem.status}
                </span>
              </div>
              {deletingItem.referenceNumber && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Comprobante Bancario:</span>
                  <span className="font-mono text-emerald-400 font-bold">{deletingItem.referenceNumber}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Fecha:</span>
                <span className="font-mono text-slate-400">
                  {new Date(deletingItem.date).toLocaleDateString('es-CO')}
                </span>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300">
              {deletingItem.status === 'En Espera' || deletingItem.status === 'Pendiente' ? (
                <span>
                  ⚠️ Como esta solicitud se encuentra en <strong>{deletingItem.status}</strong>, al eliminarla el dinero (<strong>{formatCOP(deletingItem.amount)}</strong>) será reintegrado automáticamente al saldo disponible de la billetera del vendedor.
                </span>
              ) : (
                <span>
                  🗑️ Este registro se removerá permanentemente del archivo oficial y de la base de datos de la plataforma, evitando acumulación innecesaria.
                </span>
              )}
            </div>

            {deleteConfirmError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {deleteConfirmError}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirmar y Eliminar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeletingWithdrawalId(null);
                  setDeleteConfirmError('');
                }}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: Reiniciar Saldos a $ 0 (Admin) */}
      {isZeroBalanceModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-[#101217] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Reiniciar Saldos a $ 0</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Deja las billeteras limpias en cero si aún no hay transacciones reales.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsZeroBalanceModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#151820] border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Se pondrá en <strong className="text-cyan-300">$ 0</strong> el saldo disponible y acumulado de todos los usuarios (incluido el Administrador).
              </p>
              <label className="flex items-center gap-2 pt-1 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoClearTestOrders}
                  onChange={e => setAlsoClearTestOrders(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4 rounded cursor-pointer"
                />
                <span>También vaciar pedidos y retiros de prueba ({orders.length} pedidos, {withdrawals.length} retiros)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsZeroBalanceModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isResettingBalances}
                onClick={async () => {
                  setIsResettingBalances(true);
                  const res = await selectiveResetData({
                    resetMoneyBalances: true,
                    clearSalesOrders: alsoClearTestOrders,
                    clearWithdrawalsHistory: alsoClearTestOrders,
                  });
                  setIsResettingBalances(false);
                  setIsZeroBalanceModalOpen(false);
                  if (res.success) {
                    setAdminActionSuccess('¡Todos los saldos de billetera quedaron en $ 0!');
                    setTimeout(() => setAdminActionSuccess(''), 4000);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs shadow-lg cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isResettingBalances ? 'animate-spin' : ''}`} />
                <span>{isResettingBalances ? 'Limpiando...' : 'Sí, poner en $ 0'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
