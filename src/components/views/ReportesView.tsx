import React, { useState, useMemo, useEffect } from 'react';
import { useDigyGo, DEFAULT_PROFIT_RATES } from '../../context/DigyGoContext';
import { Member, ProfitRatesConfig, CommissionPlan } from '../../types';
import {
  FileSpreadsheet,
  Download,
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  TrendingUp,
  Layers,
  DollarSign,
  UserCheck,
  UserX,
  Filter,
  Info,
  Trash2,
  UserPlus,
  Settings,
  ShieldAlert,
  RefreshCw,
  CheckSquare,
  Square,
  Sparkles,
  Database,
  AlertCircle,
  Printer,
  ChevronDown,
  ChevronUp,
  Percent,
  Save,
  Calculator,
  Upload,
} from 'lucide-react';

interface ReportRow {
  member: Member;
  displayName: string;
  code: string;
  email: string;
  phone: string;
  status: string;
  // Level info
  displayLevel: string; // e.g. "Nivel 1", "Nivel 2", etc.
  numericLevel: number;
  isDirectForViewer?: boolean;
  sponsorInfo: string;
  // Metrics
  salesCount: number;
  totalVolume: number;
  earnedByMember: number;
  commissionForViewer: number;
  rateForViewerLabel?: string;
  // Audit info
  retiredReason?: string;
  retiredByName?: string;
  joinedAt?: string;
}

export const ReportesView: React.FC = () => {
  const {
    currentMember,
    members,
    orders,
    products,
    categories,
    catalogs,
    withdrawals,
    profitRates,
    commissionPlans,
    saveCommissionPlan,
    deleteCommissionPlan,
    resetCommissionPlans,
    reactivateMember,
    deleteMemberFromNetwork,
    purgeMemberFromDatabase,
    selectiveResetData,
    restoreFromBackupJSON,
  } = useDigyGo();

  const isAdmin = currentMember.level === 0;

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>('todos');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('todos');
  const [exportToast, setExportToast] = useState<string | null>(null);
  const [memberToRetire, setMemberToRetire] = useState<Member | null>(null);
  const [retireReasonInput, setRetireReasonInput] = useState('');
  const [expandedSellerId, setExpandedSellerId] = useState<string | null>(null);

  // Sub-tabs state for Admin
  const [adminSubTab, setAdminSubTab] = useState<'reportes' | 'comisiones' | 'mantenimiento'>('reportes');

  // Editable Commission Plans (tabbed UI for Plan 1, Plan 2, etc.)
  const [activePlanTabId, setActivePlanTabId] = useState<string>('plan-1');
  const [isCreatingNewPlan, setIsCreatingNewPlan] = useState<boolean>(false);
  const [draftPlan, setDraftPlan] = useState<CommissionPlan>(
    () =>
      commissionPlans[0] || {
        id: 'plan-1',
        name: 'Plan 1',
        description: 'Mercancía estándar (25% distribuible)',
        rates: profitRates,
      }
  );
  const [simulationAmount, setSimulationAmount] = useState<string>('100000');
  const [ratesErrorMsg, setRatesErrorMsg] = useState<string>('');

  // Backup JSON restore states
  const [restoreJsonText, setRestoreJsonText] = useState<string>('');
  const [restoreFileName, setRestoreFileName] = useState<string>('');
  const [isRestoringBackup, setIsRestoringBackup] = useState<boolean>(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isCreatingNewPlan) return;
    const found =
      commissionPlans.find(p => p.id === activePlanTabId) || commissionPlans[0];
    if (found) {
      setDraftPlan(found);
      if (found.id !== activePlanTabId) {
        setActivePlanTabId(found.id);
      }
    }
  }, [commissionPlans, activePlanTabId, isCreatingNewPlan]);

  // Selective Reset checkboxes state
  const [resetMoneyBalances, setResetMoneyBalances] = useState(true);
  const [clearSalesOrders, setClearSalesOrders] = useState(true);
  const [clearWithdrawalsHistory, setClearWithdrawalsHistory] = useState(true);
  const [clearProductsCatalog, setClearProductsCatalog] = useState(false);
  const [resetSellersNetwork, setResetSellersNetwork] = useState(false);

  // Security confirmation modal state
  const [confirmResetModalOpen, setConfirmResetModalOpen] = useState(false);
  const [confirmSecurityCode, setConfirmSecurityCode] = useState('');
  const [resetErrorMsg, setResetErrorMsg] = useState('');
  const [isResettingData, setIsResettingData] = useState(false);

  const totalCurrentBalances = useMemo(
    () => members.reduce((sum, m) => sum + (m.availableBalance || 0), 0),
    [members]
  );

  const handleExecuteSelectiveReset = async () => {
    setResetErrorMsg('');
    if (confirmSecurityCode.trim().toUpperCase() !== 'REINICIAR') {
      setResetErrorMsg('Por favor escribe la palabra REINICIAR en mayúsculas para confirmar.');
      return;
    }

    setIsResettingData(true);
    const res = await selectiveResetData({
      resetMoneyBalances,
      clearSalesOrders,
      clearWithdrawalsHistory,
      clearProductsCatalog,
      resetSellersNetwork,
    });
    setIsResettingData(false);

    if (res.success) {
      showNotification(res.message);
      setConfirmResetModalOpen(false);
      setConfirmSecurityCode('');
      setAdminSubTab('reportes');
    } else {
      setResetErrorMsg(res.message);
    }
  };

  // Today's date string YYYY-MM-DD
  const todayStr = new Date().toISOString().slice(0, 10);

  // Currency formatter matching Colombian / Spanish locale ($1.284,50)
  const formatCurrency = (val: number): string => {
    return '$' + val.toLocaleString('es-CO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Build rows based on whether viewer is Admin or Seller
  const reportRows: ReportRow[] = useMemo(() => {
    if (isAdmin) {
      // ADMINISTRATOR VIEW:
      // Show ALL members registered across the entire network according to their level
      // Sorted by level ascending, then direct sales descending (matching screenshot)
      return members
        .filter(m => m.level > 0) // exclude Admin self from the affiliates list
        .map(m => {
          const isRetired = m.status === 'RETIRADO' || m.status === 'ELIMINADO';
          const isSuspended = m.status === 'SUSPENDIDO';
          const status: 'ACTIVO' | 'RETIRADO' | 'SUSPENDIDO' = isRetired ? 'RETIRADO' : isSuspended ? 'SUSPENDIDO' : 'ACTIVO';

          // Admin commission is 3% on all sales
          const adminCommission = (m.totalSalesGenerated || (m.directSalesCount * 250)) * (profitRates.admin / 100);

          return {
            member: m,
            displayName: m.name,
            code: m.inviteCode || `#${m.affiliateNumber}`,
            email: m.email,
            phone: m.phone,
            status,
            displayLevel: `Nivel ${m.level}`,
            numericLevel: m.level,
            sponsorInfo: m.sponsorName || (m.formerSponsorName ? `Ex: ${m.formerSponsorName}` : 'Admin'),
            salesCount: m.directSalesCount,
            totalVolume: m.totalSalesGenerated,
            earnedByMember: m.totalEarned,
            commissionForViewer: adminCommission,
            rateForViewerLabel: `${profitRates.admin}% (Admin)`,
            retiredReason: m.retiredReason,
            retiredByName: m.retiredByMemberName,
            joinedAt: m.joinedAt,
          };
        })
        .sort((a, b) => {
          if (a.numericLevel !== b.numericLevel) {
            return a.numericLevel - b.numericLevel;
          }
          return b.salesCount - a.salesCount;
        });
    } else {
      // SELLER VIEW:
      const rows: ReportRow[] = [];

      const directRecruits = members.filter(
        m => m.sponsorId === currentMember.id || (m.formerSponsorId === currentMember.id)
      );

      directRecruits.forEach(m => {
        const isRetired = m.status === 'RETIRADO' || m.status === 'ELIMINADO';
        const isSuspended = m.status === 'SUSPENDIDO';
        const status = isRetired ? 'RETIRADO' : isSuspended ? 'SUSPENDIDO' : 'ACTIVO';

        const commissionForViewer = isRetired
          ? 0
          : (m.totalSalesGenerated || (m.directSalesCount * 250)) * (profitRates.level1 / 100);

        rows.push({
          member: m,
          displayName: m.name,
          code: m.inviteCode || `#${m.affiliateNumber}`,
          email: m.email,
          phone: m.phone,
          status,
          displayLevel: 'Nivel 1 (Directo)',
          numericLevel: 1,
          isDirectForViewer: true,
          sponsorInfo: 'Tú (Patrocinador directo)',
          salesCount: m.directSalesCount,
          totalVolume: m.totalSalesGenerated,
          earnedByMember: m.totalEarned,
          commissionForViewer,
          rateForViewerLabel: `${profitRates.level1}% para ti`,
          retiredReason: m.retiredReason,
          retiredByName: m.retiredByMemberName,
          joinedAt: m.joinedAt,
        });

        const subRecruits = members.filter(
          sub => sub.sponsorId === m.id || (sub.formerSponsorId === m.id)
        );

        subRecruits.forEach(sub => {
          const subRetired = sub.status === 'RETIRADO' || sub.status === 'ELIMINADO';
          const subSuspended = sub.status === 'SUSPENDIDO';
          const subStatus = subRetired ? 'RETIRADO' : subSuspended ? 'SUSPENDIDO' : 'ACTIVO';

          const subCommissionForViewer = subRetired
            ? 0
            : (sub.totalSalesGenerated || (sub.directSalesCount * 250)) * (profitRates.level2 / 100);

          rows.push({
            member: sub,
            displayName: sub.name,
            code: sub.inviteCode || `#${sub.affiliateNumber}`,
            email: sub.email,
            phone: sub.phone,
            status: subStatus,
            displayLevel: 'Nivel 2 (Segunda Línea)',
            numericLevel: 2,
            isDirectForViewer: false,
            sponsorInfo: `Invitado por ${m.name}`,
            salesCount: sub.directSalesCount,
            totalVolume: sub.totalSalesGenerated,
            earnedByMember: sub.totalEarned,
            commissionForViewer: subCommissionForViewer,
            rateForViewerLabel: `${profitRates.level2}% para ti`,
            retiredReason: sub.retiredReason,
            retiredByName: sub.retiredByMemberName,
            joinedAt: sub.joinedAt,
          });
        });
      });

      return rows.sort((a, b) => {
        if (a.numericLevel !== b.numericLevel) {
          return a.numericLevel - b.numericLevel;
        }
        return b.salesCount - a.salesCount;
      });
    }
  }, [isAdmin, members, currentMember, profitRates]);

  // Afiliados ingresados en el día
  const afiliadosHoyCount = useMemo(() => {
    return members.filter(m => {
      if (m.level === 0) return false;
      if (!m.joinedAt) return false;
      return m.joinedAt.slice(0, 10) === todayStr;
    }).length;
  }, [members, todayStr]);

  const afiliadosAcumuladosCount = useMemo(() => {
    return members.filter(m => m.level > 0).length;
  }, [members]);

  // Filter rows by level, status, and search query
  const filteredRows = useMemo(() => {
    return reportRows.filter(row => {
      if (selectedLevelFilter !== 'todos') {
        if (selectedLevelFilter === 'retirados') {
          if (row.status !== 'RETIRADO') return false;
        } else if (selectedLevelFilter === '1' && row.numericLevel !== 1) {
          return false;
        } else if (selectedLevelFilter === '2' && row.numericLevel !== 2) {
          return false;
        } else if (selectedLevelFilter === '3' && row.numericLevel !== 3) {
          return false;
        } else if (selectedLevelFilter === '4+' && row.numericLevel < 4) {
          return false;
        }
      }

      if (selectedStatusFilter !== 'todos') {
        if (row.status !== selectedStatusFilter) return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = row.displayName.toLowerCase().includes(q);
        const matchesCode = row.code.toLowerCase().includes(q);
        const matchesEmail = row.email.toLowerCase().includes(q);
        const matchesSponsor = row.sponsorInfo.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesEmail && !matchesSponsor) {
          return false;
        }
      }

      return true;
    });
  }, [reportRows, selectedLevelFilter, selectedStatusFilter, searchTerm]);

  // Sales Management Report by Seller (replaces Level 4+ slot while operating on 3 levels)
  const salesManagementRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return members
      .filter(m => m.level > 0)
      .filter(m => {
        if (!q) return true;
        const code = (m.inviteCode || `#${m.affiliateNumber}`).toLowerCase();
        const sponsor = (m.sponsorName || '').toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          code.includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          sponsor.includes(q)
        );
      })
      .map(m => {
        const sellerOrders = orders
          .filter(o => o.sellerId === m.id)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const validOrders = sellerOrders.filter(o => o.status !== 'Anulado');
        const completedCount = sellerOrders.filter(
          o => o.status === 'Despachado' || o.status === 'Recibido a Satisfacción'
        ).length;
        const pendingCount = sellerOrders.filter(
          o => o.status === 'Pendiente' || o.status === 'En proceso' || o.status === 'Entregado'
        ).length;
        const cancelledCount = sellerOrders.filter(o => o.status === 'Anulado').length;
        const totalVolumeSold = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
        const directCommission = validOrders.reduce(
          (sum, o) => sum + (o.distribution?.directSellerShare?.amount || 0),
          0
        );
        const lastSaleDate = validOrders.length > 0 ? validOrders[0].date : null;
        const isRetired = m.status === 'RETIRADO' || m.status === 'ELIMINADO';
        const isSuspended = m.status === 'SUSPENDIDO';
        const status = isRetired ? 'RETIRADO' : isSuspended ? 'SUSPENDIDO' : 'ACTIVO';

        return {
          member: m,
          displayName: m.name,
          code: m.inviteCode || `#${m.affiliateNumber}`,
          levelLabel: `Nivel ${m.level}`,
          status,
          sponsorInfo: m.sponsorName || 'Admin',
          ordersCount: validOrders.length,
          completedCount,
          pendingCount,
          cancelledCount,
          totalVolumeSold,
          directCommission,
          totalEarned: m.totalEarned,
          lastSaleDate,
          sellerOrders,
        };
      })
      .sort((a, b) => {
        if (b.totalVolumeSold !== a.totalVolumeSold) return b.totalVolumeSold - a.totalVolumeSold;
        if (b.ordersCount !== a.ordersCount) return b.ordersCount - a.ordersCount;
        return a.member.level - b.member.level;
      });
  }, [members, orders, searchTerm]);

  const salesTotals = useMemo(() => {
    return salesManagementRows.reduce(
      (acc, r) => ({
        ordersCount: acc.ordersCount + r.ordersCount,
        completedCount: acc.completedCount + r.completedCount,
        pendingCount: acc.pendingCount + r.pendingCount,
        cancelledCount: acc.cancelledCount + r.cancelledCount,
        totalVolumeSold: acc.totalVolumeSold + r.totalVolumeSold,
        directCommission: acc.directCommission + r.directCommission,
      }),
      {
        ordersCount: 0,
        completedCount: 0,
        pendingCount: 0,
        cancelledCount: 0,
        totalVolumeSold: 0,
        directCommission: 0,
      }
    );
  }, [salesManagementRows]);

  // Aggregates
  const totalSalesCount = filteredRows.reduce((acc, r) => acc + r.salesCount, 0);
  const totalEarnedOverall = filteredRows.reduce((acc, r) => acc + r.earnedByMember, 0);
  const totalCommissionsForViewer = filteredRows.reduce((acc, r) => acc + r.commissionForViewer, 0);
  const activeCount = filteredRows.filter(r => r.status === 'ACTIVO').length;
  const retiredCount = filteredRows.filter(r => r.status === 'RETIRADO').length;

  const showNotification = (msg: string) => {
    setExportToast(msg);
    setTimeout(() => setExportToast(null), 3500);
  };

  const isSalesManagementView = isAdmin && selectedLevelFilter === 'gestion-ventas';

  const handleExportCSV = () => {
    if (isSalesManagementView) {
      const title = 'Reporte de Gestión en Ventas por Vendedor - DigyGo';
      const headerRow =
        'VENDEDOR,CODIGO,NIVEL,ESTADO,PATROCINADOR,PEDIDOS_VALIDOS,CONCRETADOS,EN_PROCESO_PEND,ANULADOS,VOLUMEN_VENDIDO,COMISION_VENTAS,ULTIMA_VENTA\n';
      const content = salesManagementRows
        .map(r => {
          const lastDateStr = r.lastSaleDate
            ? new Date(r.lastSaleDate).toLocaleDateString('es-CO')
            : 'Sin ventas';
          return `"${r.displayName}","${r.code}","${r.levelLabel}","${r.status}","${r.sponsorInfo}",${r.ordersCount},${r.completedCount},${r.pendingCount},${r.cancelledCount},${r.totalVolumeSold.toFixed(2)},${r.directCommission.toFixed(2)},"${lastDateStr}"`;
        })
        .join('\n');

      const blob = new Blob([`${title}\n${headerRow}${content}`], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte-gestion-ventas-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      showNotification('Reporte CSV de Gestión en Ventas descargado con éxito');
      return;
    }

    const title = isAdmin ? 'Reporte General de Afiliados por Nivel' : `Reporte de Red de ${currentMember.name}`;
    const headerRow = isAdmin
      ? 'VENDEDOR,ESTADO,NIVEL,PATROCINADOR,VENTAS_CANTIDAD,VOLUMEN_TOTAL,GANADO_AFILIADO,COMISION_ADMIN_3\n'
      : 'VENDEDOR,ESTADO,NIVEL_EN_TU_RED,PATROCINADOR,VENTAS_CANTIDAD,VOLUMEN_TOTAL,GANADO_VENDEDOR,COMISION_GENERADA_PARA_TI\n';

    const content = filteredRows.map(r =>
      `"${r.displayName}","${r.status}","${r.displayLevel}","${r.sponsorInfo}",${r.salesCount},${r.totalVolume.toFixed(2)},${r.earnedByMember.toFixed(2)},${r.commissionForViewer.toFixed(2)}`
    ).join('\n');

    const blob = new Blob([`${title}\n${headerRow}${content}`], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-vendedores-${isAdmin ? 'admin' : 'vendedor'}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showNotification('Reporte CSV descargado con éxito');
  };

  const handleExportExcel = () => {
    if (isSalesManagementView) {
      const title = 'REPORTE DE GESTIÓN EN VENTAS POR VENDEDOR - DIGYGO';
      const headers =
        'Vendedor;Código;Nivel;Estado;Patrocinador;Pedidos Válidos;Concretados;En Proceso/Pendientes;Anulados;Volumen Vendido;Comisión Ventas;Última Venta\n';
      const rows = salesManagementRows
        .map(r => {
          const lastDateStr = r.lastSaleDate
            ? new Date(r.lastSaleDate).toLocaleDateString('es-CO')
            : 'Sin ventas';
          return `"${r.displayName}";"${r.code}";"${r.levelLabel}";"${r.status}";"${r.sponsorInfo}";${r.ordersCount};${r.completedCount};${r.pendingCount};${r.cancelledCount};${r.totalVolumeSold.toFixed(2)};${r.directCommission.toFixed(2)};"${lastDateStr}"`;
        })
        .join('\n');

      const blob = new Blob(['\ufeff' + title + '\n\n' + headers + rows], {
        type: 'application/vnd.ms-excel;charset=utf-8;',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte-gestion-ventas-digygo-${new Date().toISOString().slice(0, 10)}.xls`;
      a.click();
      showNotification('Archivo Excel (.xls) de Gestión en Ventas generado');
      return;
    }

    const title = isAdmin ? 'REPORTE GENERAL DE AFILIADOS POR NIVEL - DIGYGO' : `REPORTE DE RED DE ${currentMember.name.toUpperCase()} - DIGYGO`;
    const headers = isAdmin
      ? `Vendedor;Estado;Nivel en Red;Código;Patrocinador;Cantidad Ventas;Volumen Total;Ganancia Vendedor;Comisión Admin (${profitRates.admin}%)\n`
      : `Vendedor;Estado;Nivel en Tu Red;Código;Patrocinador;Cantidad Ventas;Volumen Total;Ganancia Vendedor;Ganancia Para Ti (${profitRates.level1}% L1 / ${profitRates.level2}% L2)\n`;

    const rows = filteredRows.map(r =>
      `"${r.displayName}";"${r.status}";"${r.displayLevel}";"${r.code}";"${r.sponsorInfo}";${r.salesCount};${r.totalVolume.toFixed(2)};${r.earnedByMember.toFixed(2)};${r.commissionForViewer.toFixed(2)}`
    ).join('\n');

    const blob = new Blob(['\ufeff' + title + '\n\n' + headers + rows], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-red-digygo-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    showNotification('Archivo Excel (.xls) generado y descargado');
  };

  const handleExportPDF = () => {
    window.print();
    showNotification('Vista de impresión / PDF lista');
  };

  const handleExportFullBackupJSON = () => {
    const now = new Date();
    const dateStamp = `${now.toISOString().slice(0, 10)}_${now.toTimeString().slice(0, 5).replace(':', '-')}`;
    const backupData = {
      app: 'DigyGo',
      exportedAt: now.toISOString(),
      exportedBy: {
        id: currentMember.id,
        name: currentMember.name,
        email: currentMember.email,
      },
      summary: {
        products: products.length,
        categories: categories.length,
        catalogs: catalogs.length,
        members: members.length,
        orders: orders.length,
        withdrawals: withdrawals.length,
      },
      products,
      categories,
      catalogs,
      members,
      orders,
      withdrawals,
      profitRates,
      commissionPlans,
    };

    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-completo-digygo-${dateStamp}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    showNotification('Respaldo completo en .JSON descargado con éxito');
  };

  const restorePreview = useMemo(() => {
    if (!restoreJsonText.trim()) return null;
    try {
      const parsed = JSON.parse(restoreJsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { valid: false as const, error: 'El JSON debe contener un objeto de respaldo de DigyGo.' };
      }
      const obj = parsed as Record<string, unknown>;
      const productsCount = Array.isArray(obj.products) ? obj.products.length : null;
      const categoriesCount = Array.isArray(obj.categories) ? obj.categories.length : null;
      const catalogsCount = Array.isArray(obj.catalogs) ? obj.catalogs.length : null;
      const membersCount = Array.isArray(obj.members) ? obj.members.length : null;
      const ordersCount = Array.isArray(obj.orders) ? obj.orders.length : null;
      const withdrawalsCount = Array.isArray(obj.withdrawals) ? obj.withdrawals.length : null;
      const hasRates = Boolean(obj.profitRates && typeof obj.profitRates === 'object' && !Array.isArray(obj.profitRates));

      if (
        productsCount === null &&
        categoriesCount === null &&
        catalogsCount === null &&
        membersCount === null &&
        ordersCount === null &&
        withdrawalsCount === null &&
        !hasRates
      ) {
        return {
          valid: false as const,
          error: 'No se encontraron datos de respaldo (products, categories, catalogs, members, orders, withdrawals o profitRates).',
        };
      }

      return {
        valid: true as const,
        parsed: obj,
        productsCount,
        categoriesCount,
        catalogsCount,
        membersCount,
        ordersCount,
        withdrawalsCount,
        hasRates,
      };
    } catch {
      return { valid: false as const, error: 'El texto no es un JSON válido. Revisa que esté completo.' };
    }
  }, [restoreJsonText]);

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFeedback(null);
    setRestoreFileName(file.name);
    const reader = new FileReader();
    reader.onload = ev => {
      const content = typeof ev.target?.result === 'string' ? ev.target.result : '';
      setRestoreJsonText(content);
    };
    reader.onerror = () => {
      setRestoreFeedback({ type: 'error', text: 'No se pudo leer el archivo .JSON seleccionado.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExecuteRestoreBackup = async () => {
    if (!restorePreview || !restorePreview.valid) {
      setRestoreFeedback({
        type: 'error',
        text: restorePreview?.error || 'Primero carga un archivo .JSON o pega su contenido válido.',
      });
      return;
    }
    setIsRestoringBackup(true);
    setRestoreFeedback(null);
    const res = await restoreFromBackupJSON(restorePreview.parsed);
    setIsRestoringBackup(false);
    if (res.success) {
      setRestoreFeedback({ type: 'success', text: res.message });
      showNotification(res.message);
    } else {
      setRestoreFeedback({ type: 'error', text: res.message });
    }
  };

  return (
    <div className="space-y-6 pb-20 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Toast Notification */}
      {exportToast && (
        <div className="print:hidden fixed top-6 right-6 z-50 p-4 rounded-2xl bg-[#101217] border border-cyan-500 text-cyan-300 text-xs font-bold shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
          <span>{exportToast}</span>
        </div>
      )}

      {/* Modal for Retiring/Deleting Member with Reason */}
      {memberToRetire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#101217] border border-rose-500/40 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Retirar / Eliminar Afiliado</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Desvincular o borrar a <strong className="text-white">{memberToRetire.name}</strong> de la red.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 leading-relaxed">
              <span className="font-bold block mb-1">Opciones de Gestión:</span>
              • <strong className="text-white">Retirar de la Red:</strong> El afiliado quedará en estado RETIRADO y no podrá hacer nuevos pedidos.<br />
              • <strong className="text-white">Borrar Definitivamente:</strong> Elimina el registro del usuario por completo de la base de datos.
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">
                Motivo del Retiro / Conflicto (Opcional):
              </label>
              <textarea
                value={retireReasonInput}
                onChange={e => setRetireReasonInput(e.target.value)}
                placeholder="Ej: Decisión del patrocinador, solicitud del usuario, conflicto o prueba..."
                rows={3}
                className="w-full p-3 rounded-xl bg-[#151820] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setMemberToRetire(null);
                  setRetireReasonInput('');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => {
                  const finalReason = retireReasonInput.trim() || 'Desvinculado por su patrocinador / administración';
                  const res = deleteMemberFromNetwork(memberToRetire.id, {
                    reason: finalReason,
                    retiredByMemberName: currentMember.name,
                  });
                  if (res.success) {
                    showNotification(`Vendedor ${memberToRetire.name} pasado a estado RETIRADO.`);
                    setMemberToRetire(null);
                    setRetireReasonInput('');
                  } else {
                    showNotification(res.error || 'Error al retirar afiliado');
                  }
                }}
                className="px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shadow-lg transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span>Marcar Retirado</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = purgeMemberFromDatabase(memberToRetire.id);
                  if (res.success) {
                    showNotification(`Vendedor ${memberToRetire.name} eliminado definitivamente de la base de datos.`);
                    setMemberToRetire(null);
                    setRetireReasonInput('');
                  } else {
                    showNotification(res.error || 'Error al borrar afiliado');
                  }
                }}
                className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shadow-lg shadow-rose-600/30 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Borrar Definitivamente</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Confirmation Modal for Selective Reset */}
      {confirmResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#101217] border border-rose-500/50 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Confirmar Limpieza Comercial</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Escribe la palabra <strong className="text-white font-mono uppercase">REINICIAR</strong> para ejecutar la acción.
                </p>
              </div>
            </div>

            {resetErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{resetErrorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Clave de Confirmación:
              </label>
              <input
                type="text"
                value={confirmSecurityCode}
                onChange={e => setConfirmSecurityCode(e.target.value)}
                placeholder="Escribe REINICIAR"
                className="w-full p-3 rounded-xl bg-[#151820] border border-slate-700 text-xs text-white font-mono uppercase focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetModalOpen(false);
                  setConfirmSecurityCode('');
                  setResetErrorMsg('');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={isResettingData}
                onClick={handleExecuteSelectiveReset}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs shadow-lg shadow-rose-600/30 cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className={`w-4 h-4 ${isResettingData ? 'animate-spin' : ''}`} />
                <span>{isResettingData ? 'Limpiando...' : 'Confirmar e Iniciar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Sub-tabs navigation bar */}
      {isAdmin && (
        <div className="print:hidden flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#101217] border border-slate-800 w-fit">
          <button
            onClick={() => setAdminSubTab('reportes')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              adminSubTab === 'reportes'
                ? 'bg-cyan-500 text-slate-950 shadow-lg font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Reportes y Descarga de Datos</span>
          </button>

          <button
            onClick={() => {
              setRatesErrorMsg('');
              setIsCreatingNewPlan(false);
              const first = commissionPlans[0];
              if (first) {
                setActivePlanTabId(first.id);
                setDraftPlan(first);
              }
              setAdminSubTab('comisiones');
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              adminSubTab === 'comisiones'
                ? 'bg-emerald-500 text-slate-950 shadow-lg font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Percent className="w-4 h-4" />
            <span>Planes y Porcentajes ({commissionPlans.length})</span>
          </button>

          <button
            onClick={() => setAdminSubTab('mantenimiento')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              adminSubTab === 'mantenimiento'
                ? 'bg-rose-500 text-white shadow-lg font-black'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Mantenimiento y Reinicio Comercial</span>
          </button>
        </div>
      )}

      {/* Admin Sub-tab: Planes de Comisión (con Pestañas Compactas) */}
      {isAdmin && adminSubTab === 'comisiones' ? (
        (() => {
          const draftRates = draftPlan.rates;
          const totalDraftPct = Number(
            (
              (Number(draftRates.directSeller) || 0) +
              (Number(draftRates.level1) || 0) +
              (Number(draftRates.level2) || 0) +
              (Number(draftRates.admin) || 0) +
              (Number(draftRates.shippingTransfer) || 0)
            ).toFixed(2)
          );
          const baseCostPct = Number((100 - totalDraftPct).toFixed(2));
          const isOver100 = totalDraftPct > 100;
          const simVal = Math.max(0, Number(simulationAmount) || 0);
          const simDirect = (simVal * (Number(draftRates.directSeller) || 0)) / 100;
          const simL1 = (simVal * (Number(draftRates.level1) || 0)) / 100;
          const simL2 = (simVal * (Number(draftRates.level2) || 0)) / 100;
          const simAdmin = (simVal * (Number(draftRates.admin) || 0)) / 100;
          const simShipping = (simVal * (Number(draftRates.shippingTransfer) || 0)) / 100;
          const simBase = simVal - (simDirect + simL1 + simL2 + simAdmin + simShipping);

          const productsUsingDraftPlan = isCreatingNewPlan
            ? 0
            : products.filter(p => (p.commissionPlanId || 'plan-1') === draftPlan.id).length;

          const updateField = (key: keyof ProfitRatesConfig, rawValue: string) => {
            setRatesErrorMsg('');
            const parsed = rawValue === '' ? 0 : Math.max(0, Math.min(100, parseFloat(rawValue)));
            setDraftPlan(prev => ({
              ...prev,
              rates: {
                ...prev.rates,
                [key]: Number.isNaN(parsed) ? 0 : parsed,
              },
            }));
          };

          const handleSelectPlanTab = (plan: CommissionPlan) => {
            setRatesErrorMsg('');
            setIsCreatingNewPlan(false);
            setActivePlanTabId(plan.id);
            setDraftPlan(plan);
          };

          const handleStartNewPlan = () => {
            setRatesErrorMsg('');
            const nextNum = commissionPlans.length + 1;
            const newId = `plan-${Date.now().toString().slice(-5)}`;
            setIsCreatingNewPlan(true);
            setActivePlanTabId(newId);
            setDraftPlan({
              id: newId,
              name: `Plan ${nextNum}`,
              description: 'Nuevo esquema de comisión por producto',
              rates: {
                directSeller: 6,
                level1: 3,
                level2: 2,
                admin: 2,
                shippingTransfer: 2,
              },
            });
          };

          const handleSavePlan = (e: React.FormEvent) => {
            e.preventDefault();
            setRatesErrorMsg('');
            const res = saveCommissionPlan(draftPlan);
            if (!res.success) {
              setRatesErrorMsg(res.message);
              return;
            }
            setIsCreatingNewPlan(false);
            setActivePlanTabId(draftPlan.id);
            showNotification(res.message);
          };

          const handleDeleteCurrentPlan = () => {
            if (isCreatingNewPlan) {
              setIsCreatingNewPlan(false);
              const first = commissionPlans[0];
              if (first) {
                setActivePlanTabId(first.id);
                setDraftPlan(first);
              }
              return;
            }
            const res = deleteCommissionPlan(draftPlan.id);
            if (!res.success) {
              setRatesErrorMsg(res.message);
              return;
            }
            const first = commissionPlans[0];
            if (first) {
              setActivePlanTabId(first.id);
              setDraftPlan(first);
            }
            showNotification(res.message);
          };

          const handleRestoreDefaultPlans = () => {
            setRatesErrorMsg('');
            setIsCreatingNewPlan(false);
            const res = resetCommissionPlans();
            if (res.success) {
              setActivePlanTabId('plan-1');
              showNotification(res.message);
            } else {
              setRatesErrorMsg(res.message);
            }
          };

          return (
            <form onSubmit={handleSavePlan} className="space-y-4 animate-fade-in">
              {/* Compact Header */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#101217] border border-emerald-500/30 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                    <Percent className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-white">
                      Planes de Utilidades por Tipo de Producto
                    </h2>
                    <p className="text-xs text-slate-400">
                      Usa las pestañas para configurar Plan 1, Plan 2 o crear nuevos planes y asignarlos a cada producto en el catálogo.
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold font-mono self-start sm:self-auto shrink-0">
                  Exclusivo Administrador
                </span>
              </div>

              {/* HORIZONTAL PLAN TABS BAR (keeps layout compact!) */}
              <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#101217] border border-slate-800">
                {commissionPlans.map(plan => {
                  const planSum = Number(
                    (
                      plan.rates.directSeller +
                      plan.rates.level1 +
                      plan.rates.level2 +
                      plan.rates.admin +
                      plan.rates.shippingTransfer
                    ).toFixed(1)
                  );
                  const isActiveTab = !isCreatingNewPlan && activePlanTabId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => handleSelectPlanTab(plan)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        isActiveTab
                          ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                          : 'bg-[#151820] text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span>{plan.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                          isActiveTab
                            ? 'bg-slate-950/20 text-slate-950'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {planSum}%
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleStartNewPlan}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                    isCreatingNewPlan
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md font-black'
                      : 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                  }`}
                >
                  <span>+ Crear Plan {commissionPlans.length + 1}</span>
                </button>
              </div>

              {ratesErrorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{ratesErrorMsg}</span>
                </div>
              )}

              {/* Plan Metadata Row (compact 1-row) */}
              <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Nombre del Plan *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={draftPlan.name}
                    onChange={e => setDraftPlan(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Plan 1, Plan 2..."
                    className="w-full px-3 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs font-bold focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div className="md:col-span-5 space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Descripción / Tipo de Mercancía
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={draftPlan.description || ''}
                    onChange={e => setDraftPlan(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Ej. Productos con margen del 15% o 20%"
                    className="w-full px-3 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2 pt-2 md:pt-4">
                  <span className="px-3 py-1.5 rounded-xl bg-[#151820] border border-slate-800 text-[11px] font-mono text-cyan-300 font-bold">
                    {isCreatingNewPlan
                      ? 'Nuevo sin guardar'
                      : `${productsUsingDraftPlan} producto(s)`}
                  </span>
                  {draftPlan.id === 'plan-1' && !isCreatingNewPlan && (
                    <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                      Base
                    </span>
                  )}
                </div>
              </div>

              {/* Editable Inputs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#101217] border border-cyan-500/30 space-y-2">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-wider block">
                    1. Venta Directa (%)
                  </label>
                  <p className="text-[11px] text-slate-400 min-h-[28px]">
                    Para el vendedor que cierra la venta.
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftRates.directSeller}
                      onChange={e => updateField('directSeller', e.target.value)}
                      className="w-full px-3 py-2 pr-8 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-base font-black focus:outline-none focus:border-cyan-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">%</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#101217] border border-emerald-500/30 space-y-2">
                  <label className="text-xs font-black text-emerald-400 uppercase tracking-wider block">
                    2. Línea 1 (%)
                  </label>
                  <p className="text-[11px] text-slate-400 min-h-[28px]">
                    Patrocinador directo (Nivel 1).
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftRates.level1}
                      onChange={e => updateField('level1', e.target.value)}
                      className="w-full px-3 py-2 pr-8 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-base font-black focus:outline-none focus:border-emerald-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">%</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#101217] border border-indigo-500/30 space-y-2">
                  <label className="text-xs font-black text-indigo-400 uppercase tracking-wider block">
                    3. Línea 2 (%)
                  </label>
                  <p className="text-[11px] text-slate-400 min-h-[28px]">
                    Patrocinador superior (Nivel 2).
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftRates.level2}
                      onChange={e => updateField('level2', e.target.value)}
                      className="w-full px-3 py-2 pr-8 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-base font-black focus:outline-none focus:border-indigo-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">%</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#101217] border border-amber-500/30 space-y-2">
                  <label className="text-xs font-black text-amber-400 uppercase tracking-wider block">
                    4. Admin / Titular (%)
                  </label>
                  <p className="text-[11px] text-slate-400 min-h-[28px]">
                    Utilidad para la administración.
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftRates.admin}
                      onChange={e => updateField('admin', e.target.value)}
                      className="w-full px-3 py-2 pr-8 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-base font-black focus:outline-none focus:border-amber-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">%</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#101217] border border-purple-500/30 space-y-2 col-span-2 sm:col-span-1">
                  <label className="text-xs font-black text-purple-400 uppercase tracking-wider block">
                    5. Envíos / Bancos (%)
                  </label>
                  <p className="text-[11px] text-slate-400 min-h-[28px]">
                    Reserva fletes y transferencias.
                  </p>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftRates.shippingTransfer}
                      onChange={e => updateField('shippingTransfer', e.target.value)}
                      className="w-full px-3 py-2 pr-8 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-base font-black focus:outline-none focus:border-purple-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">%</span>
                  </div>
                </div>
              </div>

              {/* Compact Distribution Summary + Live Simulator */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6 p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-cyan-400" />
                      <span>Balance de {draftPlan.name || 'este Plan'}</span>
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                        isOver100
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {isOver100 ? `Excede 100% (${totalDraftPct}%)` : `${totalDraftPct}% distribuido`}
                    </span>
                  </div>

                  <div className="w-full h-3.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex">
                    <div style={{ width: `${Math.min(100, draftRates.directSeller)}%` }} className="bg-cyan-400 transition-all" />
                    <div style={{ width: `${Math.min(100, draftRates.level1)}%` }} className="bg-emerald-400 transition-all" />
                    <div style={{ width: `${Math.min(100, draftRates.level2)}%` }} className="bg-indigo-400 transition-all" />
                    <div style={{ width: `${Math.min(100, draftRates.admin)}%` }} className="bg-amber-400 transition-all" />
                    <div style={{ width: `${Math.min(100, draftRates.shippingTransfer)}%` }} className="bg-purple-400 transition-all" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-[#151820] border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400 text-[11px]">Comisión Total:</span>
                      <span className={`text-base font-black font-mono ${isOver100 ? 'text-rose-400' : 'text-cyan-400'}`}>
                        {totalDraftPct}%
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#151820] border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400 text-[11px]">Costo Retenido:</span>
                      <span className={`text-base font-black font-mono ${baseCostPct < 0 ? 'text-rose-400' : 'text-white'}`}>
                        {baseCostPct}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-white flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-emerald-400" />
                      <span>Simulador ({draftPlan.name})</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 font-bold">Venta:</span>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={simulationAmount}
                        onChange={e => setSimulationAmount(e.target.value)}
                        className="w-28 px-2.5 py-1 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-800">
                      <span className="text-cyan-400 font-bold block text-[10px]">Directa ({draftRates.directSeller}%)</span>
                      <span className="font-mono font-black text-white">{formatCurrency(simDirect)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-800">
                      <span className="text-emerald-400 font-bold block text-[10px]">Línea 1 ({draftRates.level1}%)</span>
                      <span className="font-mono font-black text-white">{formatCurrency(simL1)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-800">
                      <span className="text-indigo-400 font-bold block text-[10px]">Línea 2 ({draftRates.level2}%)</span>
                      <span className="font-mono font-black text-white">{formatCurrency(simL2)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-800">
                      <span className="text-amber-400 font-bold block text-[10px]">Admin ({draftRates.admin}%)</span>
                      <span className="font-mono font-black text-white">{formatCurrency(simAdmin)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-800">
                      <span className="text-purple-400 font-bold block text-[10px]">Envíos ({draftRates.shippingTransfer}%)</span>
                      <span className="font-mono font-black text-white">{formatCurrency(simShipping)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#151820] border border-slate-700">
                      <span className="text-slate-300 font-bold block text-[10px]">Base ({baseCostPct}%)</span>
                      <span className="font-mono font-black text-slate-200">{formatCurrency(simBase)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Save / Delete / Reset Actions */}
              <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestoreDefaultPlans}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                    <span>Restaurar Plan 1 y Plan 2</span>
                  </button>

                  {(isCreatingNewPlan || draftPlan.id !== 'plan-1') && (
                    <button
                      type="button"
                      onClick={handleDeleteCurrentPlan}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isCreatingNewPlan ? 'Cancelar nuevo plan' : `Eliminar ${draftPlan.name}`}</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isOver100}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar {draftPlan.name || 'Plan'}</span>
                </button>
              </div>
            </form>
          );
        })()
      ) : isAdmin && adminSubTab === 'mantenimiento' ? (
        <div className="space-y-6 animate-fade-in">
          {/* Banner Info */}
          <div className="p-6 rounded-3xl bg-[#101217] border border-rose-500/30 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Settings className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    Panel de Mantenimiento y Reinicio Comercial
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Ajusta y limpia los recuadros de datos para lanzar la aplicación a un nuevo negocio o reiniciar la operación.
                  </p>
                </div>
              </div>

              <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold font-mono">
                Exclusivo Administrador
              </span>
            </div>
          </div>

          {/* Metric Counts Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-1">
              <span className="text-slate-400 font-bold block">Ventas Registradas</span>
              <span className="text-2xl font-black text-white font-mono">{orders.length} pedidos</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-1">
              <span className="text-slate-400 font-bold block">Historial de Retiros</span>
              <span className="text-2xl font-black text-white font-mono">{withdrawals.length} registros</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-1">
              <span className="text-slate-400 font-bold block">Catálogo de Productos</span>
              <span className="text-2xl font-black text-white font-mono">{products.length} ítems</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#101217] border border-slate-800 space-y-1">
              <span className="text-slate-400 font-bold block">Red de Afiliados</span>
              <span className="text-2xl font-black text-white font-mono">{members.filter(m => m.level > 0).length} vendedores</span>
            </div>
          </div>

          {/* Full JSON Backup Card */}
          <div className="p-6 rounded-3xl bg-[#101217] border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-2xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">
                  Respaldo Completo de la Plataforma (.JSON)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Descarga una copia de seguridad en un solo archivo con todos tus datos actuales:{' '}
                  <strong className="text-slate-200">{products.length} productos</strong>,{' '}
                  <strong className="text-slate-200">{categories.length} categorías</strong>,{' '}
                  <strong className="text-slate-200">{members.length} usuarios</strong>,{' '}
                  <strong className="text-slate-200">{orders.length} pedidos</strong>,{' '}
                  <strong className="text-slate-200">{withdrawals.length} retiros</strong> y{' '}
                  <strong className="text-slate-200">porcentajes de comisión</strong>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportFullBackupJSON}
              className="px-5 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-lg shadow-white/10 active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Respaldo (.JSON)</span>
            </button>
          </div>

          {/* Restore JSON Backup Card */}
          <div className="p-6 rounded-3xl bg-[#101217] border border-emerald-500/30 space-y-4 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">
                    Recuperar Información y Textos de la App Original
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Carga aquí el archivo .JSON exportado desde la app original (o pega su contenido) para restaurar todos tus productos, textos, categorías, vendedores y pedidos.
                  </p>
                </div>
              </div>

              <label className="px-5 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-black text-xs flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-all">
                <Upload className="w-4 h-4" />
                <span>Subir Archivo .JSON</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {restoreFileName && (
              <div className="text-[11px] text-cyan-300 font-mono flex items-center justify-between px-3 py-2 rounded-xl bg-[#151820] border border-slate-800">
                <span>Archivo cargado: <strong>{restoreFileName}</strong></span>
                <button
                  type="button"
                  onClick={() => {
                    setRestoreJsonText('');
                    setRestoreFileName('');
                    setRestoreFeedback(null);
                  }}
                  className="text-slate-400 hover:text-rose-300 font-sans font-bold cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                Contenido del respaldo .JSON (puedes subir el archivo arriba o pegarlo aquí directamente):
              </label>
              <textarea
                rows={5}
                value={restoreJsonText}
                onChange={e => {
                  setRestoreJsonText(e.target.value);
                  setRestoreFeedback(null);
                }}
                placeholder='Pega aquí el contenido del archivo .JSON exportado (ejemplo: { "products": [...], "categories": [...], "members": [...], "orders": [...] })'
                className="w-full p-3.5 rounded-2xl bg-[#151820] border border-slate-800 text-xs text-slate-200 font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-y"
              />
            </div>

            {restorePreview && (
              <div
                className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  restorePreview.valid
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {restorePreview.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  {restorePreview.valid ? (
                    <>
                      <span className="font-bold block text-white">Respaldo .JSON detectado y listo para restaurar:</span>
                      <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                        {restorePreview.productsCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.productsCount} productos
                          </span>
                        )}
                        {restorePreview.categoriesCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.categoriesCount} categorías
                          </span>
                        )}
                        {restorePreview.catalogsCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.catalogsCount} catálogos
                          </span>
                        )}
                        {restorePreview.membersCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.membersCount} vendedores/usuarios
                          </span>
                        )}
                        {restorePreview.ordersCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.ordersCount} pedidos
                          </span>
                        )}
                        {restorePreview.withdrawalsCount !== null && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            {restorePreview.withdrawalsCount} retiros
                          </span>
                        )}
                        {restorePreview.hasRates && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700">
                            Porcentajes de comisión
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <span>{restorePreview.error}</span>
                  )}
                </div>
              </div>
            )}

            {restoreFeedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
                  restoreFeedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}
              >
                {restoreFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{restoreFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-400">
                Al restaurar, los datos cargados reemplazarán los registros actuales de las secciones incluidas en el respaldo.
              </span>
              <button
                type="button"
                disabled={!restorePreview?.valid || isRestoringBackup}
                onClick={handleExecuteRestoreBackup}
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shrink-0 transition-all w-full sm:w-auto"
              >
                {isRestoringBackup ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Restaurando...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4" />
                    <span>Restaurar Información del .JSON</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Interactive Checkbox Selectors */}
          <div className="p-6 rounded-3xl bg-[#101217] border border-slate-800 space-y-5 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <CheckSquare className="w-5 h-5 text-cyan-400" />
              <span>Selecciona los recuadros de datos que deseas reiniciar o vaciar:</span>
            </h3>

            <div className="space-y-3">
              {/* Checkbox 1: Reset Money & Balances */}
              <div
                onClick={() => setResetMoneyBalances(!resetMoneyBalances)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                  resetMoneyBalances
                    ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {resetMoneyBalances ? (
                    <CheckSquare className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">1. Reiniciar Dinero y Saldos de Billetera a $ 0</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                      Saldo actual en billeteras: {formatCurrency(totalCurrentBalances)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Establece el saldo disponible, utilidades acumuladas e ingresos históricos de todos los usuarios (incluido Administrador) en <strong className="text-cyan-300">$ 0</strong>.
                  </p>
                </div>
              </div>

              {/* Checkbox 2: Clear Sales Orders */}
              <div
                onClick={() => setClearSalesOrders(!clearSalesOrders)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                  clearSalesOrders
                    ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {clearSalesOrders ? (
                    <CheckSquare className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block">2. Borrar Historial de Ventas y Pedidos</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Elimina los {orders.length} pedidos registrados actualmente para iniciar el historial de ventas totalmente limpio.
                  </p>
                </div>
              </div>

              {/* Checkbox 3: Clear Withdrawals History */}
              <div
                onClick={() => setClearWithdrawalsHistory(!clearWithdrawalsHistory)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                  clearWithdrawalsHistory
                    ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {clearWithdrawalsHistory ? (
                    <CheckSquare className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block">3. Vaciar Historial de Retiros y Billeteras</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Elimina las {withdrawals.length} solicitudes de retiro (en cola, pendientes y comprobantes pagados) de la Billetera.
                  </p>
                </div>
              </div>

              {/* Checkbox 4: Clear Products Catalog */}
              <div
                onClick={() => setClearProductsCatalog(!clearProductsCatalog)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                  clearProductsCatalog
                    ? 'bg-amber-500/10 border-amber-500/50 text-white'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {clearProductsCatalog ? (
                    <CheckSquare className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block">4. Vaciar Catálogo de Productos</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Elimina los {products.length} productos actuales del catálogo si vas a ingresar un catálogo totalmente nuevo para otro negocio.
                  </p>
                </div>
              </div>

              {/* Checkbox 5: Reset Sellers Network */}
              <div
                onClick={() => setResetSellersNetwork(!resetSellersNetwork)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                  resetSellersNetwork
                    ? 'bg-rose-500/10 border-rose-500/50 text-white'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  {resetSellersNetwork ? (
                    <CheckSquare className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div>
                  <span className="font-bold text-sm block">5. Reiniciar Red de Vendedores (Dejar solo al Administrador)</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Desvinculará a los {members.filter(m => m.level > 0).length} vendedores de prueba y dejará la plataforma lista únicamente con la cuenta principal del Administrador.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => {
                  setResetErrorMsg('');
                  setConfirmSecurityCode('');
                  setConfirmResetModalOpen(true);
                }}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-extrabold text-xs shadow-xl active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Ejecutar Limpieza Seleccionada</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Reportes view content */
        <>
          {/* Print-only formal header for physical control */}
          <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  DigyGo — {isSalesManagementView ? 'Reporte de Gestión en Ventas por Vendedor' : 'Reporte General de Red y Comisiones'}
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Control físico de auditoría y seguimiento comercial
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-700">
                <div><strong>Generado por:</strong> {currentMember.name}</div>
                <div><strong>Fecha:</strong> {new Date().toLocaleString('es-CO')}</div>
                <div>
                  <strong>Filtro:</strong>{' '}
                  {isSalesManagementView
                    ? 'Gestión en Ventas'
                    : selectedLevelFilter === 'todos'
                    ? 'Todos los niveles'
                    : selectedLevelFilter === 'retirados'
                    ? 'Retirados'
                    : `Nivel ${selectedLevelFilter}`}
                </div>
              </div>
            </div>
          </div>

          {/* Main Header */}
          <div className="print:hidden p-5 sm:p-7 rounded-3xl bg-[#101217] border border-slate-800 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
                <span>Reportes</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {isAdmin
                  ? 'Ventas, gestión comercial por vendedor, comisiones y afiliados (3 niveles activos)'
                  : `Ventas, comisiones y miembros ingresados en tu red (${currentMember.name})`}
              </p>
            </div>

            {/* Action Export & Print Buttons */}
            <div className="flex items-center gap-2.5 flex-wrap self-stretch sm:self-auto justify-end">
              <button
                onClick={handleExportExcel}
                className="group px-4 py-3 rounded-2xl bg-[#151820] hover:bg-slate-800/80 border border-slate-700/80 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg hover:border-emerald-500/50"
                title="Exportar a Microsoft Excel"
              >
                <div className="p-1 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] text-slate-400 uppercase font-mono">Exportar</span>
                  <span className="text-xs font-black text-slate-100">Excel</span>
                </div>
              </button>

              <button
                onClick={handleExportPDF}
                className="group px-4 py-3 rounded-2xl bg-[#151820] hover:bg-slate-800/80 border border-slate-700/80 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg hover:border-cyan-500/50"
                title="Imprimir en físico o guardar como PDF"
              >
                <div className="p-1 rounded-lg bg-cyan-500/10 text-cyan-400 group-hover:scale-110 transition-transform">
                  <Printer className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] text-slate-400 uppercase font-mono">Físico / PDF</span>
                  <span className="text-xs font-black text-slate-100">Imprimir</span>
                </div>
              </button>

              <button
                onClick={handleExportCSV}
                className="group px-4 py-3 rounded-2xl bg-[#151820] hover:bg-slate-800/80 border border-slate-700/80 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg hover:border-indigo-500/50"
                title="Exportar a archivo CSV plano"
              >
                <div className="p-1 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform">
                  <Download className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] text-slate-400 uppercase font-mono">Descargar</span>
                  <span className="text-xs font-black text-slate-100">CSV</span>
                </div>
              </button>
            </div>
          </div>

      {/* Role-specific explanation banner */}
      <div className={`print:hidden p-4 rounded-2xl border flex items-start gap-3 ${
        isAdmin
          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200'
          : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-200'
      }`}>
        <Info className="w-5 h-5 shrink-0 mt-0.5 text-cyan-400" />
        <div className="text-xs leading-relaxed">
          {isAdmin ? (
            <div>
              <span className="font-bold text-white block mb-0.5">Panel de Administración General (3 Niveles Activos + Gestión en Ventas):</span>
              Visualiza los afiliados por nivel (1, 2 y 3), revisa la pestaña <strong className="text-emerald-300">Gestión en Ventas</strong> para auditar los pedidos de cada vendedor, o usa <strong className="text-cyan-300">Imprimir</strong> para tener el soporte en físico.
            </div>
          ) : (
            <div>
              <span className="font-bold text-white block mb-0.5">Reporte Exclusivo de Tu Red de Afiliados:</span>
              Aquí ves únicamente a los vendedores que han ingresado debajo de ti: tus <strong className="text-white">referidos directos (Nivel 1 - te otorgan el {profitRates.level1}%)</strong> y los <strong className="text-white">invitados de ellos (Nivel 2 - te otorgan el {profitRates.level2}%)</strong>.
            </div>
          )}
        </div>
      </div>

      {/* Quick Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {isSalesManagementView ? (
          <>
            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                Vendedores Evaluados
              </span>
              <div className="text-2xl sm:text-3xl font-black text-white print:text-slate-900 font-mono">
                {salesManagementRows.length}
              </div>
              <span className="text-[10px] sm:text-xs text-cyan-400 print:text-slate-600 mt-1 block">
                En niveles 1, 2 y 3
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                Pedidos Válidos
              </span>
              <div className="text-2xl sm:text-3xl font-black text-cyan-400 print:text-slate-900 font-mono">
                {salesTotals.ordersCount}
              </div>
              <span className="text-[10px] sm:text-xs text-emerald-400 print:text-slate-600 mt-1 block">
                {salesTotals.completedCount} Entregados • {salesTotals.pendingCount} En proc.
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                Volumen Vendido
              </span>
              <div className="text-xl sm:text-2xl font-black text-white print:text-slate-900 font-mono">
                {formatCurrency(salesTotals.totalVolumeSold)}
              </div>
              <span className="text-[10px] sm:text-xs text-slate-400 print:text-slate-600 mt-1 block">
                Total ventas válidas
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                Comisiones Vendedores
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 print:text-slate-900 font-mono">
                {formatCurrency(salesTotals.directCommission)}
              </div>
              <span className="text-[10px] sm:text-xs text-slate-400 print:text-slate-600 mt-1 block">
                Por ventas directas
              </span>
            </div>
          </>
        ) : (
          <>
            {isAdmin ? (
              <>
                <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-cyan-500/30 print:border-slate-300 shadow-xl print:shadow-none relative overflow-hidden">
                  <div className="print:hidden absolute -right-3 -bottom-3 text-cyan-500/10">
                    <UserPlus className="w-20 h-20" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-cyan-300 print:text-slate-600 uppercase tracking-wider block mb-1">
                    Afiliados Ingresados Hoy
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-white print:text-slate-900 font-mono">
                    {afiliadosHoyCount}
                  </div>
                  <span className="text-[10px] sm:text-xs text-cyan-400 print:text-slate-600 mt-1 block">
                    Nuevos registros en la fecha
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none relative overflow-hidden">
                  <div className="print:hidden absolute -right-3 -bottom-3 text-slate-500/10">
                    <Users className="w-20 h-20" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                    Afiliados Acumulados
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-white print:text-slate-900 font-mono">
                    {afiliadosAcumuladosCount}
                  </div>
                  <span className="text-[10px] sm:text-xs text-emerald-400 print:text-slate-600 mt-1 block">
                    {activeCount} Activos • {retiredCount} Retirados
                  </span>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
                <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                  Vendedores en tu Red
                </span>
                <div className="text-2xl sm:text-3xl font-black text-white print:text-slate-900 font-mono">
                  {filteredRows.length}
                </div>
                <span className="text-[10px] sm:text-xs text-emerald-400 print:text-slate-600 mt-1 block">
                  {activeCount} Activos • {retiredCount} Retirados
                </span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                Ventas Registradas
              </span>
              <div className="text-2xl sm:text-3xl font-black text-cyan-400 print:text-slate-900 font-mono">
                {totalSalesCount}
              </div>
              <span className="text-[10px] sm:text-xs text-slate-400 print:text-slate-600 mt-1 block">
                Pedidos concretados
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#101217] print:bg-white border border-slate-800 print:border-slate-300 shadow-xl print:shadow-none">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 print:text-slate-600 uppercase tracking-wider block mb-1">
                {isAdmin ? `Tu Ganancia Admin (${profitRates.admin}%)` : `Generado Para Ti (${profitRates.level1}% / ${profitRates.level2}%)`}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 print:text-slate-900 font-mono">
                {formatCurrency(totalCommissionsForViewer)}
              </div>
              <span className="text-[10px] sm:text-xs text-slate-400 print:text-slate-600 mt-1 block">
                {isAdmin ? 'Por supervisión y titularidad' : 'Comisión de red acreditada'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="print:hidden p-4 sm:p-5 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Level & Sales Management Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              <span>Vista:</span>
            </span>

            <button
              onClick={() => setSelectedLevelFilter('todos')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedLevelFilter === 'todos'
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-md'
                  : 'bg-[#151820] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              Todos ({reportRows.length})
            </button>

            <button
              onClick={() => setSelectedLevelFilter('1')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedLevelFilter === '1'
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-md'
                  : 'bg-[#151820] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {isAdmin ? 'Nivel 1' : 'Nivel 1 (Directos)'}
            </button>

            <button
              onClick={() => setSelectedLevelFilter('2')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedLevelFilter === '2'
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-md'
                  : 'bg-[#151820] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {isAdmin ? 'Nivel 2' : 'Nivel 2 (Segunda Línea)'}
            </button>

            {isAdmin && (
              <>
                <button
                  onClick={() => setSelectedLevelFilter('3')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedLevelFilter === '3'
                      ? 'bg-cyan-500 text-slate-950 font-black shadow-md'
                      : 'bg-[#151820] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  Nivel 3
                </button>

                <button
                  onClick={() => setSelectedLevelFilter('gestion-ventas')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    selectedLevelFilter === 'gestion-ventas'
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                      : 'bg-[#151820] text-emerald-300 hover:text-white hover:bg-emerald-500/20 border border-emerald-500/30'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Gestión en Ventas</span>
                </button>
              </>
            )}

            <button
              onClick={() => setSelectedLevelFilter('retirados')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedLevelFilter === 'retirados'
                  ? 'bg-rose-500 text-white font-black shadow-md'
                  : 'bg-[#151820] text-rose-300 hover:text-white hover:bg-rose-500/20 border border-rose-500/30'
              }`}
            >
              Retirados ({reportRows.filter(r => r.status === 'RETIRADO').length})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar vendedor o código..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#151820] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Main Report Table: Either Sales Management Report OR Network Levels Table */}
      {isSalesManagementView ? (
        <div className="rounded-3xl bg-[#101217] print:bg-white border border-slate-800/90 print:border-slate-300 shadow-2xl print:shadow-none overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-800 print:border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#151820] print:bg-slate-100">
            <div>
              <h2 className="text-sm sm:text-base font-black text-white print:text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400 print:text-slate-800" />
                <span>Reporte de Gestión en Ventas por Vendedor</span>
              </h2>
              <p className="text-[11px] text-slate-400 print:text-slate-600 mt-0.5">
                Resumen individual de pedidos realizados, estados de entrega, volumen vendido y comisiones para control físico.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportPDF}
              className="print:hidden px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer self-start sm:self-auto"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Reporte en Físico</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/90 print:border-slate-300 text-[11px] font-black uppercase tracking-wider text-slate-400 print:text-slate-700">
                  <th className="py-3.5 px-4 text-left">VENDEDOR</th>
                  <th className="py-3.5 px-4 text-left">NIVEL / ESTADO</th>
                  <th className="py-3.5 px-4 text-center">PEDIDOS VÁLIDOS</th>
                  <th className="py-3.5 px-4 text-center">DESGLOSE GESTIÓN</th>
                  <th className="py-3.5 px-4 text-right">VOLUMEN VENDIDO</th>
                  <th className="py-3.5 px-4 text-right">COMISIÓN VENTAS</th>
                  <th className="py-3.5 px-4 text-left">ÚLTIMA VENTA</th>
                  <th className="print:hidden py-3.5 px-4 text-center">DETALLE</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/70 print:divide-slate-200 text-xs">
                {salesManagementRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 print:text-slate-600">
                      <Users className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                      <p className="font-bold text-slate-300 print:text-slate-800">
                        No se encontraron vendedores para este filtro
                      </p>
                    </td>
                  </tr>
                ) : (
                  salesManagementRows.map(row => {
                    const isExpanded = expandedSellerId === row.member.id;
                    return (
                      <React.Fragment key={row.member.id}>
                        <tr className="hover:bg-[#151820]/80 print:hover:bg-transparent transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white print:text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                              <span>{row.displayName}</span>
                              <span className="text-[10px] font-mono text-cyan-400 print:text-slate-700 font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 print:bg-slate-100">
                                {row.code}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 print:text-slate-600 mt-0.5">
                              {row.member.phone} • Patrocinador: {row.sponsorInfo}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-200 print:text-slate-900 block">
                              {row.levelLabel}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                row.status === 'ACTIVO'
                                  ? 'text-emerald-400 print:text-emerald-700'
                                  : row.status === 'RETIRADO'
                                  ? 'text-rose-400 print:text-rose-700'
                                  : 'text-amber-400 print:text-amber-700'
                              }`}
                            >
                              • {row.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="text-base font-black text-white print:text-slate-900 font-mono">
                              {row.ordersCount}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] font-mono">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 print:text-emerald-800 print:bg-emerald-50 border border-emerald-500/30">
                                ✓ {row.completedCount} Entreg.
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 print:text-amber-800 print:bg-amber-50 border border-amber-500/30">
                                ⏳ {row.pendingCount} Proc.
                              </span>
                              {row.cancelledCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 print:text-rose-800 print:bg-rose-50 border border-rose-500/30">
                                  ✕ {row.cancelledCount} Anul.
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-black text-white print:text-slate-900">
                            {formatCurrency(row.totalVolumeSold)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <span className="font-mono font-black text-emerald-400 print:text-slate-900 block">
                              {formatCurrency(row.directCommission)}
                            </span>
                            <span className="text-[10px] text-slate-500 print:text-slate-600">
                              Acum. red: {formatCurrency(row.totalEarned)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-[11px] text-slate-300 print:text-slate-700 font-mono">
                            {row.lastSaleDate
                              ? new Date(row.lastSaleDate).toLocaleDateString('es-CO', {
                                  year: '2-digit',
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : 'Sin ventas'}
                          </td>

                          <td className="print:hidden py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSellerId(isExpanded ? null : row.member.id)
                              }
                              disabled={row.sellerOrders.length === 0}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <span>{isExpanded ? 'Ocultar' : `Pedidos (${row.sellerOrders.length})`}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {isExpanded && row.sellerOrders.length > 0 && (
                          <tr className="bg-[#0c0e13] print:bg-slate-50">
                            <td colSpan={8} className="px-6 py-3">
                              <div className="space-y-1.5 text-[11px]">
                                <div className="font-bold text-cyan-300 print:text-slate-800 uppercase tracking-wider text-[10px]">
                                  Detalle de pedidos realizados por {row.displayName}:
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {row.sellerOrders.map(ord => (
                                    <div
                                      key={ord.id}
                                      className="p-2.5 rounded-xl bg-[#151820] print:bg-white border border-slate-800 print:border-slate-300 flex items-center justify-between gap-2"
                                    >
                                      <div className="min-w-0">
                                        <span className="font-mono font-bold text-cyan-400 print:text-slate-900">
                                          #{ord.id}
                                        </span>{' '}
                                        <span className="text-white print:text-slate-800 font-semibold">
                                          • {ord.clientName}
                                        </span>
                                        <div className="text-[10px] text-slate-400 print:text-slate-600 truncate">
                                          {new Date(ord.date).toLocaleDateString('es-CO')} ·{' '}
                                          {ord.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                                        </div>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="font-mono font-bold text-white print:text-slate-900 block">
                                          {formatCurrency(ord.totalAmount)}
                                        </span>
                                        <span className="text-[10px] text-slate-400 print:text-slate-600">
                                          {ord.status}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>

              {salesManagementRows.length > 0 && (
                <tfoot>
                  <tr className="bg-[#151820] print:bg-slate-100 border-t-2 border-slate-700 print:border-slate-400 text-xs font-black text-white print:text-slate-900">
                    <td className="py-3.5 px-4" colSpan={2}>
                      TOTALES GENERALES ({salesManagementRows.length} vendedores)
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">{salesTotals.ordersCount}</td>
                    <td className="py-3.5 px-4 text-center font-mono text-[11px]">
                      ✓ {salesTotals.completedCount} • ⏳ {salesTotals.pendingCount} • ✕ {salesTotals.cancelledCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-cyan-400 print:text-slate-900">
                      {formatCurrency(salesTotals.totalVolumeSold)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-400 print:text-slate-900">
                      {formatCurrency(salesTotals.directCommission)}
                    </td>
                    <td className="py-3.5 px-4" colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-[#101217] print:bg-white border border-slate-800/90 print:border-slate-300 shadow-2xl print:shadow-none overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/90 print:border-slate-300 text-[11px] font-black uppercase tracking-wider text-slate-400 print:text-slate-700">
                  <th className="py-4 px-6 text-left">VENDEDOR</th>
                  <th className="py-4 px-6 text-left">ESTADO</th>
                  <th className="py-4 px-6 text-left">NIVEL</th>
                  <th className="py-4 px-6 text-left">VENTAS</th>
                  <th className="py-4 px-6 text-right">
                    {isAdmin ? 'GANADO' : 'GANADO TOTAL'}
                  </th>
                  {!isAdmin && (
                    <th className="py-4 px-6 text-right">
                      GENERADO PARA TI
                    </th>
                  )}
                  <th className="print:hidden py-4 px-6 text-center">GESTIÓN / CANECA</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/70 print:divide-slate-200 text-xs">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 print:text-slate-600">
                      <Users className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                      <p className="font-bold text-slate-300 print:text-slate-800">No se encontraron vendedores</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Prueba ajustando los filtros de nivel o el término de búsqueda.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(row => {
                    const isRetired = row.status === 'RETIRADO';
                    const isSuspended = row.status === 'SUSPENDIDO';

                    return (
                      <tr
                        key={row.member.id}
                        className={`transition-colors ${
                          isRetired
                            ? 'bg-rose-500/[0.03] hover:bg-rose-500/[0.08]'
                            : 'hover:bg-[#151820]/80'
                        }`}
                      >
                        {/* VENDEDOR */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className={`print:hidden w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                              isRetired
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            }`}>
                              {row.displayName
                                .split(' ')
                                .map(w => w[0])
                                .slice(0, 2)
                                .join('')}
                            </div>

                            <div>
                              <div className="font-black text-white print:text-slate-900 text-sm tracking-tight flex items-center gap-2">
                                <span>{row.displayName}</span>
                                {row.code && (
                                  <span className="text-[10px] font-mono text-cyan-400 print:text-slate-700 font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 print:bg-slate-100">
                                    {row.code}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 print:text-slate-600 mt-0.5 flex items-center gap-2">
                                <span>{row.email}</span>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-400 print:text-slate-600 font-mono">{row.phone}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 print:text-slate-600 mt-0.5">
                                Patrocinador: <span className="text-slate-300 print:text-slate-800 font-semibold">{row.sponsorInfo}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* ESTADO */}
                        <td className="py-4 px-6">
                          {isRetired ? (
                            <div className="inline-flex flex-col items-start">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500/20 text-rose-300 print:text-rose-800 border border-rose-500/40">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                <span>• RETIRADO</span>
                              </span>
                              {row.retiredByName && (
                                <span className="text-[10px] text-rose-400/80 mt-1 font-sans">
                                  Desvinculado por: {row.retiredByName}
                                </span>
                              )}
                            </div>
                          ) : isSuspended ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 print:text-amber-800 border border-amber-500/40">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>• SUSPENDIDO</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-400 print:text-emerald-800 border border-emerald-500/40">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>• ACTIVO</span>
                            </span>
                          )}
                        </td>

                        {/* NIVEL */}
                        <td className="py-4 px-6">
                          <span className="text-sm font-semibold text-slate-300 print:text-slate-900">
                            {row.displayLevel}
                          </span>
                          {!isAdmin && (
                            <span className="block text-[10px] text-cyan-400 print:text-slate-700 font-medium">
                              {row.rateForViewerLabel}
                            </span>
                          )}
                        </td>

                        {/* VENTAS */}
                        <td className="py-4 px-6">
                          <span className="text-base font-black text-white print:text-slate-900 font-mono">
                            {row.salesCount}
                          </span>
                          <span className="block text-[10px] text-slate-500 print:text-slate-600">
                            pedidos
                          </span>
                        </td>

                        {/* GANADO */}
                        <td className="py-4 px-6 text-right">
                          <span className="text-base font-black text-white print:text-slate-900 font-mono">
                            {formatCurrency(row.earnedByMember)}
                          </span>
                          <span className="block text-[10px] text-slate-500 print:text-slate-600">
                            comisión acumulada
                          </span>
                        </td>

                        {/* GENERADO PARA TI (For Seller) */}
                        {!isAdmin && (
                          <td className="py-4 px-6 text-right">
                            <span className={`text-base font-black font-mono ${
                              isRetired ? 'text-slate-500' : 'text-emerald-400 print:text-slate-900'
                            }`}>
                              {formatCurrency(row.commissionForViewer)}
                            </span>
                            <span className="block text-[10px] text-slate-400 print:text-slate-600">
                              {isRetired ? 'Sin comisiones activas' : row.rateForViewerLabel}
                            </span>
                          </td>
                        )}

                        {/* GESTIÓN / BOTÓN DE ELIMINAR (CANECA) O REACTIVAR */}
                        <td className="print:hidden py-4 px-6 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {isRetired && isAdmin && (
                              <button
                                onClick={() => {
                                  const res = reactivateMember(row.member.id);
                                  if (res.success) {
                                    showNotification(`Vendedor ${row.displayName} reactivado con éxito`);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Reactivar en la red"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reactivar</span>
                              </button>
                            )}

                            <button
                              onClick={() => setMemberToRetire(row.member)}
                              className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all cursor-pointer shadow-md group"
                              title="Retirar o borrar afiliado (Caneca)"
                            >
                              <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer Summary */}
          <div className="p-4 bg-[#151820] print:bg-slate-100 border-t border-slate-800 print:border-slate-300 text-xs text-slate-400 print:text-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>
              Mostrando <strong className="text-white print:text-slate-900">{filteredRows.length}</strong> de <strong className="text-white print:text-slate-900">{reportRows.length}</strong> afiliados en total
            </span>

            <div className="flex items-center gap-4 text-xs font-mono">
              <span>
                Total Ventas: <strong className="text-cyan-400 print:text-slate-900 font-bold">{totalSalesCount}</strong>
              </span>
              <span>
                Comisiones: <strong className="text-emerald-400 print:text-slate-900 font-bold">{formatCurrency(totalEarnedOverall)}</strong>
              </span>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
