import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  PieChart,
  Shield,
  Crown,
  Users,
  Wallet,
  Trash2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Receipt,
  ArrowUpRight,
} from 'lucide-react';

export const MisIngresosView: React.FC = () => {
  const { currentMember, orders, deleteOrder, profitRates } = useDigyGo();

  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const oneWeekAgo = new Date(Date.now() - 7 * 86400000);
  const oneMonthAgo = new Date(Date.now() - 30 * 86400000);

  const isAdmin = currentMember.level === 0;

  // Filter orders related to current member
  const relevantOrders = isAdmin
    ? orders
    : orders.filter(
        o =>
          o.sellerId === currentMember.id ||
          o.distribution.level1Share.memberId === currentMember.id ||
          o.distribution.level2Share.memberId === currentMember.id
      );

  // Calculations for current user
  let todayIncome = 0;
  let weekIncome = 0;
  let monthIncome = 0;

  let adminGlobalSales = 0;
  let adminTotal3Percent = 0;

  let sellerPersonalSales = 0;
  let sellerLevel1Network = 0;
  let sellerLevel2Network = 0;

  orders.forEach(order => {
    const orderDate = new Date(order.date);
    const isToday = order.date.slice(0, 10) === todayStr;
    const isWeek = orderDate >= oneWeekAgo;
    const isMonth = orderDate >= oneMonthAgo;

    if (isAdmin) {
      const adminEarned = order.distribution.adminShare.amount;
      if (isToday) todayIncome += adminEarned;
      if (isWeek) weekIncome += adminEarned;
      if (isMonth) monthIncome += adminEarned;
      adminGlobalSales += order.totalAmount;
      adminTotal3Percent += adminEarned;
    } else {
      if (order.sellerId === currentMember.id) {
        const ownCut = order.distribution.directSellerShare.amount;
        sellerPersonalSales += ownCut;
        if (isToday) todayIncome += ownCut;
        if (isWeek) weekIncome += ownCut;
        if (isMonth) monthIncome += ownCut;
      }

      if (order.distribution.level1Share.memberId === currentMember.id && order.sellerId !== currentMember.id) {
        const l1Cut = order.distribution.level1Share.amount;
        sellerLevel1Network += l1Cut;
        if (isToday) todayIncome += l1Cut;
        if (isWeek) weekIncome += l1Cut;
        if (isMonth) monthIncome += l1Cut;
      }

      if (order.distribution.level2Share.memberId === currentMember.id && order.sellerId !== currentMember.id) {
        const l2Cut = order.distribution.level2Share.amount;
        sellerLevel2Network += l2Cut;
        if (isToday) todayIncome += l2Cut;
        if (isWeek) weekIncome += l2Cut;
        if (isMonth) monthIncome += l2Cut;
      }
    }
  });

  const handleDeleteEntry = (orderId: string) => {
    deleteOrder(orderId);
    setDeletingOrderId(null);
  };

  return (
    <div className="space-y-6 pb-20 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold uppercase tracking-wider mb-2">
            {isAdmin ? <Crown className="w-3.5 h-3.5 text-amber-400" /> : <Users className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{isAdmin ? 'Cuenta de Administrador Titular' : 'Cuenta de Vendedor / Distribuidor'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Mis Ingresos y Rendimiento Financiero
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {isAdmin
              ? `Como Administrador, percibes el ${profitRates.admin}% fijo de todas las ventas globales de cualquier línea en la app.`
              : `Visualiza tus ganancias por ventas propias (${profitRates.directSeller}%), tu primera línea (${profitRates.level1}%) y tu segunda línea (${profitRates.level2}%).`}
          </p>
        </div>

        {/* Top Balance Summary */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-[#151820] border border-emerald-500/30 text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Saldo Disponible</span>
            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-400">
              {formatCOP(currentMember.availableBalance)}
            </span>
          </div>

          <div className="px-4 py-2.5 rounded-xl bg-[#151820] border border-cyan-500/30 text-right">
            <span className="text-[10px] uppercase font-bold text-cyan-300 block">🌟 Acumulado Histórico</span>
            <span className="text-xl sm:text-2xl font-black font-mono text-white">
              {formatCOP(currentMember.totalEarned)}
            </span>
          </div>
        </div>
      </div>

      {/* CLARIFICATION BANNER REGARDING TRANSFERS & MOTIVATION */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#151820] to-[#0c0e13] border border-cyan-500/30 text-xs text-slate-300 space-y-2 shadow-lg">
        <div className="font-extrabold text-white text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Control de Saldos, Transferencias y Motivación Histórica</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-[#0c0e13] border border-emerald-500/30">
            <span className="font-bold text-emerald-400 block text-xs">
              1. Saldo Disponible en Billetera ({formatCOP(currentMember.availableBalance)})
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Es el valor que tienes libre para retirar. Al momento en que el Administrador realiza la transferencia a tu cuenta (Nequi/Banco), este valor **pasa a $ 0** o se descuenta según el monto transferido.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#0c0e13] border border-cyan-500/30">
            <span className="font-bold text-cyan-300 block text-xs">
              2. Total Acumulado Histórico ({formatCOP(currentMember.totalEarned)})
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Este valor **NO se borra al transferir**. Acumula en un solo lugar todas las utilidades recibidas a lo largo del tiempo para motivarte a seguir trabajando y ganar cada día más.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* RENDER FOR VENDORS / DISTRIBUTORS */}
      {/* ========================================================= */}
      {!isAdmin ? (
        <>
          {/* 4 Cards: Por tus ventas | Por tu primera línea | Por tu segunda línea | Total acumulado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#101217] border border-cyan-500/30 shadow-xl">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-2">
                Por tus ventas
              </span>
              <div className="text-2xl sm:text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
                {formatCOP(sellerPersonalSales)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Utilidad directa ({profitRates.directSeller}%)
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-2">
                Por tu primera línea
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
                {formatCOP(sellerLevel1Network)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Comisión de primera línea ({profitRates.level1}%)</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-2">
                Por tu segunda línea
              </span>
              <div className="text-2xl sm:text-3xl font-black text-purple-400 font-mono tracking-tight tabular-nums">
                {formatCOP(sellerLevel2Network)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Comisión de segunda línea ({profitRates.level2}%)</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#101217] border border-amber-500/30 shadow-xl">
              <span className="text-xs uppercase font-bold text-amber-300 tracking-wider block mb-2">
                🌟 Total Acumulado Motivador
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight tabular-nums">
                {formatCOP(currentMember.totalEarned)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Suma histórica de todas tus ganancias</p>
            </div>
          </div>
        </>
      ) : (
        /* ========================================================= */
        /* RENDER FOR ADMINISTRATOR (Global Company Accounts)        */
        /* ========================================================= */
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-[#101217] border border-cyan-500/30 shadow-xl">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-2">
                Volumen Global de Ventas (App)
              </span>
              <div className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
                {formatCOP(adminGlobalSales)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Facturación total de todas las líneas</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#101217] border border-emerald-500/40 shadow-xl">
              <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider block mb-2">
                Utilidad Admin {profitRates.admin}% Global
              </span>
              <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
                {formatCOP(adminTotal3Percent)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Ingreso automático del {profitRates.admin}% global</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block mb-2">
                Ingresos de Hoy (Admin)
              </span>
              <div className="text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
                {formatCOP(todayIncome)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Comisión {profitRates.admin}% recibida hoy</p>
            </div>
          </div>
        </>
      )}

      {/* Timeframes breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            <span>Ingresos de Hoy</span>
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
            {formatCOP(todayIncome)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Generado en las últimas 24 horas</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider mb-2">
            Últimos 7 Días (Semana)
          </div>
          <div className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {formatCOP(weekIncome)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Rendimiento semanal acumulado</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider mb-2">
            Últimos 30 Días (Mes)
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
            {formatCOP(monthIncome)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Volumen mensual acreditado</p>
        </div>
      </div>

      {/* HISTORIAL DETALLADO CON OPCIÓN DE ELIMINACIÓN (CANASTA DE BASURA) */}
      <div className="p-6 rounded-3xl bg-[#101217] border border-slate-800 space-y-4 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-cyan-400" />
              <span>Historial de Registros de Ingresos por Venta / Pedido</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Listado de transacciones que generaron ganancias para tu cuenta. Puedes usar el ícono de **caneca de basura** si deseas eliminar algún registro o prueba realizada.
            </p>
          </div>

          <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-bold self-start sm:self-auto">
            {relevantOrders.length} transacciones registradas
          </span>
        </div>

        {relevantOrders.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs">
            No hay registros de ingresos en el historial.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151820] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-3">Nº Pedido / Cliente</th>
                  <th className="py-3 px-3">Fecha</th>
                  <th className="py-3 px-3">Vendedor Directo</th>
                  <th className="py-3 px-3">Total Venta</th>
                  <th className="py-3 px-3">Tu Ganancia</th>
                  <th className="py-3 px-3 text-center">Eliminar (Caneca)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {relevantOrders.map(order => {
                  let cut = 0;
                  let cutLabel = '';

                  if (isAdmin) {
                    cut = order.distribution.adminShare.amount;
                    cutLabel = `Utilidad Admin ${order.distribution.adminShare.percentage}%`;
                  } else {
                    if (order.sellerId === currentMember.id) {
                      cut += order.distribution.directSellerShare.amount;
                      cutLabel = `Venta Directa ${order.distribution.directSellerShare.percentage}%`;
                    }
                    if (order.distribution.level1Share.memberId === currentMember.id && order.sellerId !== currentMember.id) {
                      cut += order.distribution.level1Share.amount;
                      cutLabel = `Comisión Nivel 1 (${order.distribution.level1Share.percentage}%)`;
                    }
                    if (order.distribution.level2Share.memberId === currentMember.id && order.sellerId !== currentMember.id) {
                      cut += order.distribution.level2Share.amount;
                      cutLabel = `Comisión Nivel 2 (${order.distribution.level2Share.percentage}%)`;
                    }
                  }

                  return (
                    <tr key={order.id} className="hover:bg-[#151820]/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{order.clientName}</span>
                          <span className="font-mono text-[10px] px-2 py-0.2 rounded bg-cyan-500/15 text-cyan-300">
                            {order.id}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {order.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(order.date).toLocaleDateString('es-CO')}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-200">{order.sellerName}</div>
                        <div className="text-[10px] text-slate-500">Nivel {order.sellerLevel}</div>
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-white">
                        {formatCOP(order.totalAmount)}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-mono font-extrabold text-emerald-400 text-sm">
                          +{formatCOP(cut)}
                        </div>
                        <div className="text-[10px] text-slate-400">{cutLabel}</div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setDeletingOrderId(order.id)}
                          className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 cursor-pointer transition-colors"
                          title="Borrar este registro del historial"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN */}
      {deletingOrderId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#101217] border border-rose-500/40 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">¿Eliminar este registro del historial?</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Esta acción eliminará el registro de pedido <strong className="text-white font-mono">{deletingOrderId}</strong> de la base de datos y recalculará los balances en tiempo real.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOrderId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDeleteEntry(deletingOrderId)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirmar Eliminación</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

