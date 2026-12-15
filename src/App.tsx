/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DigyGoProvider, useDigyGo } from './context/DigyGoContext';
import { formatCOP } from './utils/currency';
import { NavTab } from './types';
import { LogoBadge } from './components/LogoBadge';
import { AuthScreen } from './components/AuthScreen';

// Import all 10 Views
import { InicioView } from './components/views/InicioView';
import { NetworkTree } from './components/NetworkTree';
import { ProductosView } from './components/views/ProductosView';
import { CarritoView } from './components/views/CarritoView';
import { MisPedidosView } from './components/views/MisPedidosView';
import { MisIngresosView } from './components/views/MisIngresosView';
import { BilleteraView } from './components/views/BilleteraView';
import { ReportesView } from './components/views/ReportesView';
import { InvitarView } from './components/views/InvitarView';
import { PerfilView } from './components/views/PerfilView';

import {
  Home,
  GitBranch,
  ShoppingBag,
  ShoppingCart,
  ClipboardList,
  TrendingUp,
  Wallet,
  BarChart3,
  UserPlus,
  User,
  LogOut,
  RefreshCcw,
  Menu,
  X,
  Trash2,
  Shield,
  ArrowLeft,
} from 'lucide-react';

const PublicStorefront: React.FC<{ onOpenAuth: () => void }> = ({ onOpenAuth }) => {
  const { activeTab, setActiveTab, cart } = useDigyGo();
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#07080a] text-slate-100 flex flex-col font-sans selection:bg-[#b42b38] selection:text-white">
      {/* Top Header Bar for Guest Visitors */}
      <header className="sticky top-0 z-40 bg-[#0b0c10]/95 backdrop-blur-md border-b border-white/10 px-2.5 sm:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <LogoBadge size="sm" />
          <span className="hidden md:inline-block text-[11px] font-medium text-slate-400 tracking-wide">
            Tienda Pública
          </span>
        </div>

        {/* Navigation buttons for guests - perfectly optimized for mobile & desktop */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('productos')}
            title="Ver catálogo de productos"
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab !== 'carrito'
                ? 'bg-[#e2e5ec] text-[#07080a] shadow-sm'
                : 'bg-[#14171f] text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Catálogo</span>
          </button>

          <button
            onClick={() => setActiveTab('carrito')}
            title="Ver carrito de compras"
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'carrito'
                ? 'bg-[#e2e5ec] text-[#07080a] shadow-sm'
                : 'bg-[#14171f] text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Carrito</span>
            {totalCartCount > 0 ? (
              <span className="px-1.5 py-0.2 rounded-full bg-[#b42b38] text-white text-[10px] font-black">
                {totalCartCount}
              </span>
            ) : (
              <span className="sm:hidden text-[10px] opacity-75">(0)</span>
            )}
          </button>

          <div className="h-4 w-px bg-white/10 mx-0.5 hidden sm:block" />

          {/* Login as Seller / Admin Button */}
          <button
            onClick={onOpenAuth}
            title="Ingreso de Vendedores y Administrador"
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#b42b38] hover:bg-[#c83543] text-white font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-[#b42b38]/20 active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Ingreso</span>
            <span className="hidden sm:inline">Acceso Vendedores / Admin</span>
          </button>
        </div>
      </header>

      {/* Main Content for Guest */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        {activeTab === 'carrito' && (
          <div className="pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('productos')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#12141a] hover:bg-[#191c24] border border-white/10 hover:border-white/25 text-slate-200 hover:text-white font-extrabold text-xs transition-all shadow-md active:scale-95 cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 text-slate-300 group-hover:-translate-x-0.5 transition-transform" />
              <span>← Seguir Comprando (Volver al Catálogo)</span>
            </button>
          </div>
        )}
        {activeTab === 'carrito' ? <CarritoView /> : <ProductosView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050608] py-4 px-6 text-center text-xs font-mono font-bold text-slate-500 tracking-widest flex items-center justify-between">
        <span>REDMARKET · TIENDA PÚBLICA</span>
        <button
          onClick={onOpenAuth}
          className="text-slate-300 hover:text-white hover:underline text-[11px] font-sans cursor-pointer"
        >
          ¿Eres vendedor o administrador? Ingresa aquí ➔
        </button>
      </footer>
    </div>
  );
};

const MainApp: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentMember,
    members,
    orders,
    deleteOrder,
    clearOrdersByTimeframe,
    switchMember,
    cart,
    logout,
    resetToDemo,
    isAdmin,
    isImpersonating,
    returnToAdmin,
    authenticatedMember,
  } = useDigyGo();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLiveSales, setShowLiveSales] = useState(false);
  const [liveFilter, setLiveFilter] = useState<'all' | 'today' | 'week'>('all');

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navItems: { tab: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { tab: 'inicio', label: 'Inicio', icon: <Home className="w-4 h-4" /> },
    { tab: 'arbol', label: 'Mi árbol', icon: <GitBranch className="w-4 h-4" /> },
    { tab: 'productos', label: 'Productos', icon: <ShoppingBag className="w-4 h-4" /> },
    { tab: 'carrito', label: 'Carrito', icon: <ShoppingCart className="w-4 h-4" />, badge: totalCartCount },
    { tab: 'pedidos', label: 'Mis pedidos', icon: <ClipboardList className="w-4 h-4" /> },
    { tab: 'ingresos', label: 'Mis ingresos', icon: <TrendingUp className="w-4 h-4" /> },
    { tab: 'billetera', label: 'Billetera', icon: <Wallet className="w-4 h-4" /> },
    { tab: 'reportes', label: 'Reportes', icon: <BarChart3 className="w-4 h-4" /> },
    { tab: 'invitar', label: 'Invitar', icon: <UserPlus className="w-4 h-4" /> },
    { tab: 'perfil', label: 'Perfil', icon: <User className="w-4 h-4" /> },
  ];

  const [tabHistory, setTabHistory] = useState<NavTab[]>([]);

  const navItemLabels: Record<NavTab, string> = {
    inicio: 'Inicio',
    arbol: 'Mi árbol',
    productos: 'Productos',
    carrito: 'Carrito',
    pedidos: 'Mis pedidos',
    ingresos: 'Mis ingresos',
    billetera: 'Billetera',
    reportes: 'Reportes',
    invitar: 'Invitar',
    perfil: 'Perfil',
  };

  const handleNavClick = (tab: NavTab, pushToHistory = true) => {
    if (tab === activeTab) {
      setMobileMenuOpen(false);
      return;
    }
    if (pushToHistory) {
      setTabHistory(prev => [...prev, activeTab]);
      try {
        window.history.pushState({ tab, time: Date.now() }, '', window.location.pathname);
      } catch {}
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleGoBack = () => {
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      return;
    }
    if (showLiveSales) {
      setShowLiveSales(false);
      return;
    }
    setTabHistory(prev => {
      if (prev.length > 0) {
        const nextStack = [...prev];
        const previous = nextStack.pop() || 'inicio';
        setActiveTab(previous);
        return nextStack;
      } else {
        setActiveTab('inicio');
        return [];
      }
    });
  };

  // Intercept physical and gesture back button from mobile phone to navigate inside app
  React.useEffect(() => {
    try {
      window.history.replaceState({ tab: 'root', initial: true }, '', window.location.pathname);
      window.history.pushState({ tab: activeTab, initial: false }, '', window.location.pathname);
    } catch {}

    const handlePopState = () => {
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        try {
          window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        } catch {}
        return;
      }
      if (showLiveSales) {
        setShowLiveSales(false);
        try {
          window.history.pushState({ tab: activeTab }, '', window.location.pathname);
        } catch {}
        return;
      }

      // If viewing another tab, return to previous tab instead of exiting the browser/app
      if (activeTab !== 'inicio') {
        handleGoBack();
        try {
          window.history.pushState({ tab: 'guard', time: Date.now() }, '', window.location.pathname);
        } catch {}
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [mobileMenuOpen, showLiveSales, activeTab, tabHistory]);

  return (
    <div className="min-h-screen bg-[#07080a] text-slate-100 flex flex-col font-sans selection:bg-[#b42b38] selection:text-white">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-[#0b0c10]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-2 flex items-center justify-between gap-4">
        {/* Left: Brand Logo & Mobile menu toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white lg:hidden hover:bg-slate-800 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <LogoBadge size="sm" />
        </div>

        {/* Center: Desktop horizontal nav bar for quick navigation */}
        <nav className="hidden lg:flex items-center gap-1 overflow-x-auto text-xs font-semibold">
          {navItems.map(item => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => handleNavClick(item.tab)}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#b42b38]/20 border border-[#c93b47]/40 text-white font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-[#e2636e]' : ''}>{item.icon}</span>
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full font-mono text-[10px] font-bold ${
                      isActive ? 'bg-[#b42b38] text-white' : 'bg-[#e2e5ec] text-[#07080a]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Active user identity / Admin controls & Logout */}
        <div className="flex items-center gap-2.5">
          {isAdmin ? (
            /* Admin Mode: Can inspect accounts and reset demo */
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#13151b] border border-white/15 shadow-sm">
              <span className="text-[10px] font-bold text-amber-400 uppercase hidden sm:inline flex items-center gap-1">
                <Shield className="w-3 h-3 text-amber-400" />
                Supervisor:
              </span>
              <select
                value={currentMember.id}
                onChange={e => switchMember(e.target.value)}
                className="bg-transparent text-slate-200 font-bold text-xs outline-none cursor-pointer max-w-[170px] sm:max-w-xs"
                title="Supervisión de cuentas (Exclusivo Administrador)"
              >
                {members.map(m => (
                  <option key={m.id} value={m.id} className="bg-[#111318] text-white">
                    {m.name} (#{m.affiliateNumber}) — {m.level === 0 ? 'Admin 3%' : `N${m.level} ${m.profitPercentage}%`}{m.status === 'RETIRADO' ? ' [RETIRADO]' : m.status === 'SUSPENDIDO' ? ' [SUSPENDIDO]' : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            /* Seller Mode: Strict private identity badge (No dropdown, no switching) */
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#13151b] border border-white/10 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <div className="flex items-center gap-1.5">
                <span className="text-white font-bold truncate max-w-[110px] sm:max-w-[160px]">
                  {currentMember.name}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1b1e26] border border-white/10 text-slate-300 font-mono font-bold">
                  #{currentMember.affiliateNumber} · N{currentMember.level}
                </span>
              </div>
            </div>
          )}

          {/* Ventas en vivo button (Admin only) */}
          {isAdmin && (
            <button
              onClick={() => setShowLiveSales(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#13151b] hover:bg-[#191c24] border border-white/15 text-slate-200 text-xs font-semibold tracking-wide transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#d64552] animate-pulse" />
              <span>Ventas en vivo</span>
            </button>
          )}

          {/* Reset Demo Data button (Admin only) */}
          {isAdmin && (
            <button
              onClick={() => {
                if (confirm('¿Restablecer datos demo del sistema a los valores iniciales?')) {
                  resetToDemo();
                }
              }}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Reiniciar valores predeterminados (Exclusivo Administrador)"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={logout}
            className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Persistent Supervisor Banner when Admin is inspecting any seller's screen */}
      {isImpersonating && (
        <div className="print:hidden bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-3 sm:px-8 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-lg border-b border-amber-400/40 sticky top-[57px] z-30">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse shrink-0" />
            <span>
              Modo Supervisión Administrador: Estás viendo la pantalla y catálogo de{' '}
              <strong className="underline text-amber-100">{currentMember.name}</strong> (#{currentMember.affiliateNumber} · Nivel {currentMember.level}).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={returnToAdmin}
              className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-900 text-amber-300 hover:text-white rounded-xl font-extrabold text-xs cursor-pointer shadow-md transition-all active:scale-95 flex items-center gap-1.5 border border-amber-400/50"
            >
              <span>🔙 Volver a mi Cuenta de Administrador</span>
            </button>
          </div>
        </div>
      )}

      {/* Ventas en vivo Modal */}
      {showLiveSales && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="relative w-full max-w-xl my-auto bg-[#101217] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#d64552] animate-pulse" />
                <div>
                  <h3 className="text-base font-bold text-white">Transmisión de Ventas en Vivo</h3>
                  <p className="text-[11px] text-slate-400">Control de flujo y depuración diaria/semanal con caneca de eliminación.</p>
                </div>
              </div>
              <button
                onClick={() => setShowLiveSales(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter and Purge Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#151820] border border-slate-800 text-xs">
              {/* Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  onClick={() => setLiveFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                    liveFilter === 'all' ? 'bg-[#d5d9e2] text-[#07080a]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todas ({orders.length})
                </button>
                <button
                  onClick={() => setLiveFilter('today')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                    liveFilter === 'today' ? 'bg-[#d5d9e2] text-[#07080a]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hoy
                </button>
                <button
                  onClick={() => setLiveFilter('week')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                    liveFilter === 'week' ? 'bg-[#d5d9e2] text-[#07080a]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Semanal
                </button>
              </div>

              {/* Purge Actions */}
              <div className="flex items-center gap-1.5 justify-end">
                <button
                  onClick={() => {
                    clearOrdersByTimeframe('day');
                  }}
                  title="Eliminar ventas anteriores a 24 horas"
                  className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-medium flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
                  <span>Limpiar Diario</span>
                </button>

                <button
                  onClick={() => {
                    clearOrdersByTimeframe('week');
                  }}
                  title="Eliminar ventas anteriores a 7 días"
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-medium flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <Trash2 className="w-3 h-3 text-amber-400" />
                  <span>Limpiar Semanal</span>
                </button>
              </div>
            </div>

            {/* Live Sales List with individual trash cans */}
            <div className="space-y-2.5 text-xs max-h-64 overflow-y-auto pr-1">
              {(() => {
                const now = new Date();
                const filteredOrders = orders.filter(o => {
                  if (liveFilter === 'today') {
                    return o.date.slice(0, 10) === now.toISOString().slice(0, 10);
                  }
                  if (liveFilter === 'week') {
                    const age = now.getTime() - new Date(o.date).getTime();
                    return age <= 7 * 24 * 60 * 60 * 1000;
                  }
                  return true;
                });

                if (filteredOrders.length === 0) {
                  return (
                    <div className="p-8 text-center rounded-xl bg-[#151820] border border-slate-800 text-slate-500">
                      No hay registros de ventas en vivo para este filtro.
                    </div>
                  );
                }

                return filteredOrders.map(o => (
                  <div
                    key={o.id}
                    className="p-3 rounded-xl bg-[#151820] border border-slate-800 flex items-center justify-between gap-3 group hover:border-white/25 transition-all"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate flex items-center gap-2">
                        <span>{o.sellerName}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300 font-mono">
                          Nivel {o.sellerLevel}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[11px] truncate">
                        {o.items[0]?.productName || 'Producto DigyGo'} ({formatCOP(o.totalAmount)})
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-emerald-400 font-mono font-bold text-xs">Venta Acreditada</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {new Date(o.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      {/* Individual Trash Can Button */}
                      <button
                        onClick={() => {
                          deleteOrder(o.id);
                        }}
                        title="Eliminar esta venta con la caneca"
                        className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500 hover:text-white text-rose-400 transition-colors cursor-pointer border border-slate-700 active:scale-95"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ));
              })()}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-mono text-[11px]">
                Total ventas registradas: {orders.length}
              </span>
              <button
                onClick={() => setShowLiveSales(false)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cerrar Ventana
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[57px] z-30 bg-[#0d0f14] border-b border-white/10 p-4 space-y-1 shadow-2xl animate-in slide-in-from-top duration-200">
          <div className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1">
            Menú de la Aplicación
          </div>
          {navItems.map(item => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => handleNavClick(item.tab)}
                className={`w-full px-3 py-2.5 rounded-xl transition-all flex items-center justify-between text-xs font-semibold ${
                  isActive
                    ? 'bg-[#b42b38]/20 border border-[#c93b47]/40 text-white font-bold'
                    : 'text-slate-300 hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-[#e2636e]' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#b42b38] text-white font-mono text-[10px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {currentMember.status === 'RETIRADO' && (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
              <div>
                <strong className="text-white block font-bold uppercase tracking-wider text-[11px]">
                  CUENTA CON ESTADO RETIRADO
                </strong>
                <span className="text-rose-200/90 text-xs">
                  Este vendedor ha sido desvinculado de la red por su patrocinador ({currentMember.formerSponsorName || 'Carlos Ramírez'}). Sus compras y despacho comercial están inhabilitados hasta que la Administración coordine su reactivación.
                </span>
              </div>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={returnToAdmin}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs shrink-0 self-start sm:self-auto cursor-pointer border border-white/15"
              >
                Volver a Administrador
              </button>
            )}
          </div>
        )}

        {/* In-App Back Button Bar when viewing any sub-section */}
        {activeTab !== 'inicio' && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl bg-[#101217] border border-white/10 shadow-xl -mt-1 mb-2">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151820] hover:bg-[#1d212c] border border-white/10 hover:border-white/25 text-slate-200 hover:text-white font-extrabold text-xs transition-all shadow-md active:scale-95 cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 text-[#d64552] group-hover:-translate-x-0.5 transition-transform" />
              <span>← Volver ({navItemLabels[tabHistory[tabHistory.length - 1]] || 'Inicio'})</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                Estás en: <strong className="text-slate-200 font-bold">{navItemLabels[activeTab]}</strong>
              </span>
              <button
                type="button"
                onClick={() => handleNavClick('inicio')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#151820] hover:bg-[#1d212c] border border-white/10 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Ir al Inicio</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'inicio' && <InicioView />}
        {activeTab === 'arbol' && <NetworkTree />}
        {activeTab === 'productos' && <ProductosView />}
        {activeTab === 'carrito' && <CarritoView />}
        {activeTab === 'pedidos' && <MisPedidosView />}
        {activeTab === 'ingresos' && <MisIngresosView />}
        {activeTab === 'billetera' && <BilleteraView />}
        {activeTab === 'reportes' && <ReportesView />}
        {activeTab === 'invitar' && <InvitarView />}
        {activeTab === 'perfil' && <PerfilView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050608] py-4 px-6 text-center text-xs font-mono font-bold text-slate-500 tracking-widest">
        REDMARKET
      </footer>
    </div>
  );
};

const AppRoot: React.FC = () => {
  const { isAuthenticated } = useDigyGo();
  const [showAuthModal, setShowAuthModal] = React.useState(false);

  React.useEffect(() => {
    const handleOpenPublic = () => setShowAuthModal(false);
    window.addEventListener('open_public_store', handleOpenPublic);
    return () => window.removeEventListener('open_public_store', handleOpenPublic);
  }, []);

  if (!isAuthenticated) {
    if (showAuthModal) {
      return (
        <div className="relative">
          <button
            onClick={() => setShowAuthModal(false)}
            className="fixed top-4 right-4 z-50 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 cursor-pointer shadow-xl flex items-center gap-1.5"
          >
            ← Volver a la Tienda Pública
          </button>
          <AuthScreen />
        </div>
      );
    }
    return <PublicStorefront onOpenAuth={() => setShowAuthModal(true)} />;
  }

  return <MainApp />;
};

export default function App() {
  return (
    <DigyGoProvider>
      <AppRoot />
    </DigyGoProvider>
  );
}
