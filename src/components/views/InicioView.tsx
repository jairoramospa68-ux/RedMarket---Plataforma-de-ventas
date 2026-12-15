import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  ArrowRight,
  Shield,
  User,
  Clock,
  Sparkles,
  ArrowUpRight,
  Send,
  Calculator,
  Eye,
  CornerUpLeft,
  UserCheck,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

export const InicioView: React.FC = () => {
  const {
    currentMember,
    orders,
    withdrawals,
    setActiveTab,
    members,
    switchMember,
    isAdmin,
    isImpersonating,
    returnToAdmin,
    authenticatedMember,
    profitRates,
    selectiveResetData,
  } = useDigyGo();

  const [showZeroModal, setShowZeroModal] = useState(false);
  const [clearOrdersWithReset, setClearOrdersWithReset] = useState(true);
  const [isZeroing, setIsZeroing] = useState(false);

  const isSuperAdmin = currentMember.level === 0;
  const sellersTotalPct = Number((profitRates.directSeller + profitRates.level1 + profitRates.level2).toFixed(2));
  const baseCostPct = Number((100 - (sellersTotalPct + profitRates.admin + profitRates.shippingTransfer)).toFixed(2));

  // Filter orders of today for current user (privacy: sellers only see their own orders)
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const myOrders = isImpersonating
    ? orders.filter(o => o.sellerId === currentMember.id)
    : (isSuperAdmin ? orders : orders.filter(o => o.sellerId === currentMember.id));
  const todayOrders = myOrders.filter(o => o.date.slice(0, 10) === todayDateStr);

  // Total sales of today
  const todaySalesVolume = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Total platform GMV
  const totalGlobalGmv = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Pending withdrawals for admin
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'Pendiente');
  const pendingWithdrawalsTotal = pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0);

  // Today profit for current user
  const todayProfit = todayOrders.reduce((sum, o) => {
    if (currentMember.level === 0) return sum + o.distribution.adminShare.amount;
    let earned = 0;
    if (o.sellerId === currentMember.id) earned += o.distribution.directSellerShare.amount;
    if (o.distribution.level1Share.memberId === currentMember.id) earned += o.distribution.level1Share.amount;
    if (o.distribution.level2Share.memberId === currentMember.id) earned += o.distribution.level2Share.amount;
    return sum + earned;
  }, 0);

  return (
    <div className="space-y-6 pb-16 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Welcome Banner */}
      <div className={`relative overflow-hidden p-6 sm:p-8 rounded-2xl border shadow-xl ${
        isImpersonating
          ? 'bg-gradient-to-r from-[#171920] to-[#111319] border-amber-500/50'
          : 'bg-gradient-to-r from-[#14171f] to-[#0d0f14] border-white/15'
      }`}>
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#b42b38]/[0.07] rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-slate-700 bg-slate-900/60">
              {isImpersonating ? (
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  Modo Supervisión · Pantalla de {currentMember.name} (#{currentMember.affiliateNumber})
                </span>
              ) : (
                <span className="text-cyan-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Panel Principal · {currentMember.levelLabel}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {isImpersonating ? (
                <>
                  Supervisando cuenta de <span className="text-amber-300">{currentMember.name}</span>
                </>
              ) : (
                <>Bienvenido, {currentMember.name}</>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isImpersonating ? (
                <>
                  Estás visualizando la plataforma con las opciones y catálogo de este vendedor. Como Administrador, puedes revisar su panel, pedidos y saldo.
                </>
              ) : currentMember.level === 0 ? (
                `Como Titular de la app, recibes el ${profitRates.admin}% de cada venta en cualquier línea del sistema.`
              ) : (
                `Ganas el ${profitRates.directSeller}% por tus ventas directas, el ${profitRates.level1}% por las ventas de tu primera línea y el ${profitRates.level2}% por las de tu segunda línea.`
              )}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isImpersonating && (
              <button
                onClick={returnToAdmin}
                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs tracking-wide transition-all shadow-md shadow-amber-500/20 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <CornerUpLeft className="w-4 h-4" />
                <span>Volver a Administrador</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('productos')}
              className="py-2.5 px-4 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-xs tracking-wide transition-all shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Nuevo Pedido</span>
            </button>
            <button
              onClick={() => setActiveTab('billetera')}
              className="py-2.5 px-3.5 rounded-xl bg-[#181b24] hover:bg-[#222633] text-cyan-300 font-semibold text-xs border border-white/15 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <DollarSign className="w-4 h-4" />
              <span>Ver Billetera</span>
            </button>
          </div>
        </div>
      </div>

      {/* SELLER SUPERVISION PANEL FOR ADMINISTRATOR */}
      {isAdmin && (
        <div className="p-5 sm:p-6 rounded-3xl bg-[#101217] border border-cyan-500/40 shadow-2xl space-y-5 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[11px] font-bold uppercase tracking-wider mb-1">
                <Shield className="w-3.5 h-3.5" />
                <span>Supervisión de Vendedores</span>
              </div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-cyan-400" />
                <span>Ingresar a la Pantalla Principal de Cualquier Vendedor</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Selecciona cualquier vendedor registrado para ingresar a su pantalla principal y supervisar su catálogo, red de ventas, pedidos y billetera tal como él la ve.
              </p>
            </div>

            {isImpersonating && (
              <button
                onClick={returnToAdmin}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <CornerUpLeft className="w-4 h-4" />
                <span>Volver a mi Cuenta de Administrador</span>
              </button>
            )}
          </div>

          {/* Combined Dropdown Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Seleccionar vendedor en cuadro combinado:</span>
                <span className="text-cyan-400 font-mono text-[10px]">
                  {members.length} afiliados en el sistema
                </span>
              </label>
              <select
                value={currentMember.id}
                onChange={e => switchMember(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#151820] border border-cyan-500/40 focus:border-cyan-400 text-white font-bold text-sm outline-none cursor-pointer"
              >
                {members.map(m => (
                  <option key={m.id} value={m.id} className="bg-[#101217] text-white">
                    {m.name} (#{m.affiliateNumber}) — {m.level === 0 ? 'Titular / Administrador' : `Nivel ${m.level} (${m.profitPercentage}%)`}{m.status === 'RETIRADO' ? ' [RETIRADO]' : m.status === 'SUSPENDIDO' ? ' [SUSPENDIDO]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:self-end">
              <button
                onClick={() => {
                  if (isImpersonating) {
                    returnToAdmin();
                  } else {
                    const firstSeller = members.find(m => m.level > 0);
                    if (firstSeller) switchMember(firstSeller.id);
                  }
                }}
                className={`w-full sm:w-auto px-5 py-3 rounded-xl font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 ${
                  isImpersonating
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-white/10'
                }`}
              >
                {isImpersonating ? (
                  <>
                    <CornerUpLeft className="w-4 h-4" />
                    <span>Salir a Administrador</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Ingresar a Pantalla de este Vendedor</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Cards Grid for All Registered Sellers */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
              <span>Accesos Directos a Vendedores de la Red:</span>
              <span className="text-[11px] text-cyan-400 hidden sm:inline">
                Toca cualquier vendedor para ingresar directamente a su pantalla
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {members
                .filter(m => m.level > 0)
                .map(seller => {
                  const isSelected = currentMember.id === seller.id;
                  return (
                    <button
                      key={seller.id}
                      onClick={() => switchMember(seller.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-white/10 border-cyan-400 shadow-md ring-1 ring-cyan-400'
                          : 'bg-[#151820] border-slate-800 hover:border-white/25 hover:bg-[#1b1f2a]'
                      }`}
                    >
                      <div className="space-y-0.5 truncate">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-white truncate">{seller.name}</span>
                          {isSelected && (
                            <span className="px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 text-[9px] font-black uppercase">
                              Viendo Ahora
                            </span>
                          )}
                          {seller.status === 'RETIRADO' && (
                            <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[9px] font-bold uppercase">
                              Retirado
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <span className="font-mono text-cyan-300 font-bold">#{seller.affiliateNumber}</span>
                          <span>·</span>
                          <span>Nivel {seller.level}</span>
                          <span>·</span>
                          <span className="text-emerald-400 font-semibold">{seller.profitPercentage}%</span>
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          Patrocinador: {seller.sponsorName || 'Administrador'}
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center">
                        <span className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                          isSelected
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* PENDING WITHDRAWALS ALERT FOR ADMIN */}
      {isSuperAdmin && pendingWithdrawals.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#151820] border border-amber-500/40 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span>{pendingWithdrawals.length} Solicitud(es) de Retiro de Vendedores Pendiente(s)</span>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Hay <strong className="text-amber-400 font-mono">{formatCOP(pendingWithdrawalsTotal)}</strong> en utilidades listas para liquidar mediante transferencia bancaria.
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('billetera')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Hacer Transferencias en Billetera</span>
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Profit */}
        <div className="p-5 rounded-2xl bg-[#101217] border border-cyan-500/40 shadow-xl relative overflow-hidden group">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">
            <span>{isSuperAdmin ? `Tu Utilidad de Hoy (${profitRates.admin}%)` : 'Ganancia de Hoy'}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
            {formatCOP(todayProfit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
            <span>{todayOrders.length} pedido(s) hoy</span>
            <button
              onClick={() => setActiveTab('pedidos')}
              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-0.5 cursor-pointer"
            >
              Ver pedidos <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Available Balance */}
        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              {isSuperAdmin ? `Tu Saldo Disponible (${profitRates.admin}%)` : 'Saldo en Billetera'}
            </div>
            {isAdmin && currentMember.availableBalance > 0 && (
              <button
                type="button"
                onClick={() => setShowZeroModal(true)}
                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 flex items-center gap-1 cursor-pointer transition-colors"
                title="Reiniciar saldos de billetera a $ 0"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Poner en $ 0</span>
              </button>
            )}
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
            {formatCOP(currentMember.availableBalance)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
            <span>Disponible para retiro</span>
            <button
              onClick={() => setActiveTab('billetera')}
              className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-0.5 cursor-pointer"
            >
              Retirar <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Total Earned */}
        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">
            {isSuperAdmin ? `Total Histórico Ganado (${profitRates.admin}%)` : 'Total Ganado Acumulado'}
          </div>
          <div className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {formatCOP(currentMember.totalEarned)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            {isSuperAdmin ? `${profitRates.admin}% de todas las ventas de la red` : 'Histórico de comisiones acreditadas'}
          </div>
        </div>

        {/* Sales Volume */}
        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">
            {isSuperAdmin ? 'Ventas Globales de la Red' : 'Volumen de Ventas'}
          </div>
          <div className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {formatCOP(isSuperAdmin ? totalGlobalGmv : currentMember.totalSalesGenerated)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            {isSuperAdmin ? `${orders.length} pedidos procesados en total` : `${currentMember.directSalesCount} ventas directas registradas`}
          </div>
        </div>
      </div>

      {/* ACCOUNTING CONTROL & PLATFORM BALANCE PANEL FOR ADMIN / SELLER SUMMARY */}
      {isSuperAdmin ? (
        /* ADMIN FINANCIAL CONTROL PANEL */
        <div className="p-4 sm:p-5 rounded-2xl bg-[#101217] border border-cyan-500/40 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-cyan-400" />
                <span>Control Contable y Arqueo Financiero de la Plataforma</span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Desglose matemático transparente de las ventas brutas, retenciones de costos, comisiones de la red y margen neto del Administrador.
              </p>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold font-mono self-start sm:self-auto shrink-0">
              Auditoría en Tiempo Real
            </span>
          </div>

          {/* 4 Accounting Breakdown Pillars (100% Total) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 sm:p-3.5 rounded-xl bg-[#151820] border border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Costo Base de Productos ({baseCostPct}%)
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-white">
                {formatCOP((totalGlobalGmv * baseCostPct) / 100)}
              </div>
              <p className="text-[10px] text-slate-400">
                Fondo reservado para inventario y proveedores.
              </p>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-[#151820] border border-emerald-500/30 space-y-1">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
                Comisiones Vendedores ({sellersTotalPct}%)
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-emerald-300">
                {formatCOP((totalGlobalGmv * sellersTotalPct) / 100)}
              </div>
              <p className="text-[10px] text-slate-400">
                Directas {profitRates.directSeller}% + Línea 1 ({profitRates.level1}%) + Línea 2 ({profitRates.level2}%).
              </p>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-[#151820] border border-purple-500/30 space-y-1">
              <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider block">
                Gastos Envío y Bancos ({profitRates.shippingTransfer}%)
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-purple-300">
                {formatCOP((totalGlobalGmv * profitRates.shippingTransfer) / 100)}
              </div>
              <p className="text-[10px] text-slate-400">
                Fondo para fletes y transferencias.
              </p>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-[#151820] border border-cyan-500/40 space-y-1">
              <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block">
                Utilidad Administrador ({profitRates.admin}%)
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-cyan-300">
                {formatCOP((totalGlobalGmv * profitRates.admin) / 100)}
              </div>
              <p className="text-[10px] text-slate-400">
                Margen neto depositado al titular/dueño.
              </p>
            </div>
          </div>

          {/* Today's Daily Audit Table & Balance Summary */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#151820] border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Arqueo y Cierre Financiero del Día (Hoy)</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Suma total recaudada hoy y distribución exacta de los fondos del día.
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Facturación de Hoy</span>
                <span className="text-sm sm:text-base font-bold font-mono text-cyan-400">
                  {formatCOP(todaySalesVolume)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#0c0e13] border border-slate-800 space-y-0.5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Costo Base ({baseCostPct}%):</span>
                <span className="font-mono font-bold text-white text-xs sm:text-sm block">{formatCOP((todaySalesVolume * baseCostPct) / 100)}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0c0e13] border border-emerald-500/20 space-y-0.5">
                <span className="text-emerald-400 block text-[10px] uppercase font-bold">Comisiones Vendedores ({sellersTotalPct}%):</span>
                <span className="font-mono font-bold text-emerald-300 text-xs sm:text-sm block">{formatCOP((todaySalesVolume * sellersTotalPct) / 100)}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0c0e13] border border-purple-500/20 space-y-0.5">
                <span className="text-purple-400 block text-[10px] uppercase font-bold">Fondo Envío/Bancos ({profitRates.shippingTransfer}%):</span>
                <span className="font-mono font-bold text-purple-300 text-xs sm:text-sm block">{formatCOP((todaySalesVolume * profitRates.shippingTransfer) / 100)}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0c0e13] border border-cyan-500/30 space-y-0.5">
                <span className="text-cyan-400 block text-[10px] uppercase font-bold">Utilidad Admin ({profitRates.admin}%):</span>
                <span className="font-mono font-bold text-cyan-300 text-xs sm:text-sm block">{formatCOP((todaySalesVolume * profitRates.admin) / 100)}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* SELLER SUMMARY BOARD */
        <div className="p-6 rounded-3xl bg-[#101217] border border-cyan-500/30 space-y-4 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" />
                <span>Rendimiento de tu Cuenta y Red de Ventas</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Resumen consolidado de tus ingresos acumulados y ventas registradas.
              </p>
            </div>

            <button
              onClick={() => setActiveTab('invitar')}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Users className="w-4 h-4" />
              <span>Invitar Nuevo Vendedor</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/20">
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Utilidad Ventas Directas</span>
              <span className="text-xl font-mono font-bold text-cyan-300 block mt-1">{profitRates.directSeller}% por venta</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Acreditación inmediata</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-emerald-500/20">
              <span className="text-emerald-400 block text-[10px] font-bold uppercase">Comisión Primera Línea</span>
              <span className="text-xl font-mono font-bold text-emerald-300 block mt-1">{profitRates.level1}% por venta</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Tus invitados directos</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#151820] border border-purple-500/20">
              <span className="text-purple-400 block text-[10px] font-bold uppercase">Comisión Segunda Línea</span>
              <span className="text-xl font-mono font-bold text-purple-300 block mt-1">{profitRates.level2}% por venta</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Invitados de tu equipo</span>
            </div>
          </div>
        </div>
      )}

      {/* Rules & Today's Orders split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Orders Preview */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Pedidos Realizados Hoy</span>
              </h2>
              <p className="text-xs text-slate-400">
                Muestra los pedidos que hacen los clientes en el día y acumula tus ganancias al instante.
              </p>
            </div>

            <button
              onClick={() => setActiveTab('pedidos')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              Ver todos ({orders.length}) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {todayOrders.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                Aún no hay pedidos registrados hoy. ¡Crea uno desde el Carrito o Catálogo!
              </div>
            ) : (
              todayOrders.map(order => {
                let userCut = 0;
                if (currentMember.level === 0) {
                  userCut = order.distribution.adminShare.amount;
                } else {
                  if (order.sellerId === currentMember.id) userCut += order.distribution.directSellerShare.amount;
                  if (order.distribution.level1Share.memberId === currentMember.id) userCut += order.distribution.level1Share.amount;
                  if (order.distribution.level2Share.memberId === currentMember.id) userCut += order.distribution.level2Share.amount;
                }

                return (
                  <div key={order.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{order.clientName}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-cyan-500/15 text-cyan-300 font-semibold font-mono">
                          {order.id}
                        </span>
                        <span className="text-[10px] px-2 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-semibold">
                          {order.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {order.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-bold font-mono text-white">
                        {formatCOP(order.totalAmount)}
                      </div>
                      <div className="text-[11px] font-bold font-mono text-emerald-400">
                        +{userCut > 0 ? formatCOP(userCut) : formatCOP(0)} tu ganancia
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Personal Plan Benefit Card */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 shadow-xl space-y-4">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span>Tu Plan de Comisiones</span>
          </h2>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#151820] border border-cyan-500/30">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Rango Asignado:</span>
              <span className="text-white font-bold text-sm block mt-0.5">{currentMember.levelLabel}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#151820] border border-emerald-500/30 flex items-center justify-between">
              <span className="text-slate-300 font-semibold">Tu Utilidad Directa:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">+{currentMember.profitPercentage}% por venta</span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Tus comisiones por ventas propias y de tu red descendente se acreditan de forma automática a tu billetera para liquidación diaria.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('arbol')}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Explorar Mi Red Descendente</span>
          </button>
        </div>
      </div>

      {showZeroModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-[#101217] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Poner Saldos en $ 0</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Limpia los saldos acumulados si todavía no hay transacciones reales.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#151820] border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Todos los saldos disponibles y acumulados (incluido el saldo actual de{' '}
                <strong className="text-emerald-300">{formatCOP(currentMember.availableBalance)}</strong>) quedarán en{' '}
                <strong className="text-cyan-300">$ 0</strong>.
              </p>
              <label className="flex items-center gap-2 pt-1 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearOrdersWithReset}
                  onChange={e => setClearOrdersWithReset(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4 rounded cursor-pointer"
                />
                <span>Vaciar también pedidos y retiros de prueba ({orders.length} pedidos, {withdrawals.length} retiros)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowZeroModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isZeroing}
                onClick={async () => {
                  setIsZeroing(true);
                  await selectiveResetData({
                    resetMoneyBalances: true,
                    clearSalesOrders: clearOrdersWithReset,
                    clearWithdrawalsHistory: clearOrdersWithReset,
                  });
                  setIsZeroing(false);
                  setShowZeroModal(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs shadow-lg cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isZeroing ? 'animate-spin' : ''}`} />
                <span>{isZeroing ? 'Reiniciando...' : 'Sí, poner en $ 0'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
