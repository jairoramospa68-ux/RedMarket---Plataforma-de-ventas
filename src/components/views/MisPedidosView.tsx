import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import { getCleanWhatsAppPhone } from '../../utils/phone';
import {
  Package,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  User,
  Phone,
  MapPin,
  MessageSquare,
  Send,
  Truck,
  ShieldCheck,
  Check,
  Trash2,
  CreditCard,
  Building2,
  AlertCircle,
  DollarSign,
  X,
} from 'lucide-react';

export const MisPedidosView: React.FC = () => {
  const {
    orders,
    currentMember,
    updateOrderStatus,
    deleteOrder,
    getDownlineMemberIds,
    requestShippingFee,
    respondShippingFee,
    notifyTransferProof,
    setActiveTab,
  } = useDigyGo();
  const [filterMode, setFilterMode] = useState<'today' | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Admin management modal state
  const [adminModalOrder, setAdminModalOrder] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'received' | 'dispatched'>('received');
  const [deliveryType, setDeliveryType] = useState<'local' | 'national'>('local');
  const [messageInput, setMessageInput] = useState('');
  const [courierCompany, setCourierCompany] = useState('Servientrega');
  const [trackingNumber, setTrackingNumber] = useState('');

  // Shipping fee authorization modal state
  const [shippingModalOrder, setShippingModalOrder] = useState<any | null>(null);
  const [shippingFeeInput, setShippingFeeInput] = useState<number>(12000);
  const [shippingReasonInput, setShippingReasonInput] = useState<string>('Margen ajustado del producto (no cubre flete gratuito)');
  const [shippingPayerInput, setShippingPayerInput] = useState<'cliente' | 'vendedor'>('cliente');
  const [shippingMessageInput, setShippingMessageInput] = useState<string>('');

  // Anular / Borrar confirmation in-app modal state
  const [orderToAction, setOrderToAction] = useState<any | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string>('');

  // Reject shipping fee in-app modal state (100% in-app, zero window.prompt)
  const [rejectModalOrder, setRejectModalOrder] = useState<any | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('Cliente no acepta recargo adicional de flete');
  const [notifyWhatsAppOnReject, setNotifyWhatsAppOnReject] = useState<boolean>(true);

  const isAdmin = currentMember.level === 0;
  const downlineIds = new Set(getDownlineMemberIds(currentMember.id));

  // Admin sees all orders; Sellers see strictly ONLY their own direct orders for privacy
  const displayedOrders = orders.filter(o => {
    const oDate = new Date(o.date);
    const now = new Date();
    const isSameCalendarDay =
      oDate.getFullYear() === now.getFullYear() &&
      oDate.getMonth() === now.getMonth() &&
      oDate.getDate() === now.getDate();
    const isWithin24Hours = Math.abs(now.getTime() - oDate.getTime()) <= 24 * 60 * 60 * 1000;
    const isToday = isSameCalendarDay || isWithin24Hours;

    const matchesFilter = filterMode === 'all' || isToday;
    const matchesSearch =
      o.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.sellerName.toLowerCase().includes(searchQuery.toLowerCase());

    if (isAdmin) return matchesFilter && matchesSearch;

    // Strict privacy: regular sellers can ONLY see orders where they are the direct seller
    const isDirectSeller = o.sellerId === currentMember.id;
    return matchesFilter && matchesSearch && isDirectSeller;
  });

  // Calculate accumulated profit for current user (excluding cancelled orders)
  const accumulatedProfit = displayedOrders.reduce((sum, o) => {
    if (o.status === 'Anulado') return sum;
    if (currentMember.level === 0) return sum + o.distribution.adminShare.amount;
    let earned = 0;
    if (o.sellerId === currentMember.id) earned += o.distribution.directSellerShare.amount;
    if (o.distribution.level1Share.memberId === currentMember.id) earned += o.distribution.level1Share.amount;
    if (o.distribution.level2Share.memberId === currentMember.id) earned += o.distribution.level2Share.amount;
    return sum + earned;
  }, 0);

  const totalVolume = displayedOrders
    .filter(o => o.status !== 'Anulado')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  // Admin phone for direct WhatsApp messages from Sellers
  const adminPhone = getCleanWhatsAppPhone(currentMember.phone || '3125241200');

  // Paso 2 (Vendedor): Responder con transferencia o notificar pago contraentrega al Admin
  const handleSellerSendTransferProof = (order: any) => {
    notifyTransferProof(order.id);
    setActionFeedback(`¡Notificación de transferencia registrada para el pedido #${order.id}!`);
    setTimeout(() => setActionFeedback(''), 4000);

    const isCOD = order.paymentMethod === 'Pago de Contado Contraentrega';
    const text = isCOD
      ? `💵 *CONFIRMACIÓN PAGO CONTRAENTREGA*\n` +
        `*ID Pedido:* #${order.id}\n` +
        `*Vendedor:* ${order.sellerName}\n` +
        `*Cliente:* ${order.clientName}\n` +
        `*Monto Pedido:* ${formatCOP(order.totalAmount)}\n\n` +
        `Hola Administrador, le confirmo que el pedido #${order.id} se pagará *de contado contraentrega* (cobro en efectivo al entregar). Favor proceder con el alistamiento y despacho.`
      : `💸 *COMPROBANTE DE TRANSFERENCIA ENVIADO*\n` +
        `*ID Pedido:* #${order.id}\n` +
        `*Vendedor:* ${order.sellerName}\n` +
        `*Cliente:* ${order.clientName}\n` +
        `*Monto Pedido:* ${formatCOP(order.totalAmount)}\n\n` +
        `Hola Administrador, adjunto la foto/captura de la transferencia realizada para el pedido #${order.id}. Quedo atento a la confirmación de despacho.`;

    window.open(`https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Paso 4 (Vendedor EXCLUSIVO): Confirmar recibido a satisfacción y notificar al Admin
  const handleSellerConfirmSatisfaction = (order: any) => {
    updateOrderStatus(order.id, 'Recibido a Satisfacción');

    const text = `💚 *CONFIRMACIÓN DE RECIBIDO A SATISFACCIÓN*\n` +
      `*ID Pedido:* #${order.id}\n` +
      `*Vendedor:* ${order.sellerName}\n` +
      `*Cliente:* ${order.clientName}\n\n` +
      `Hola Administrador, le confirmo que el pedido #${order.id} ha sido *recibido a entera satisfacción* por el cliente. ¡Muchas gracias por la gestión!`;

    window.open(`https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Admin Modal Trigger (Paso 1: Recepción / Paso 3: Despacho)
  const handleOpenAdminModal = (order: any, type: 'received' | 'dispatched') => {
    setAdminModalOrder(order);
    setActionType(type);
    const generatedTracking = order.trackingNumber || `GUIA-${Math.floor(10000000 + Math.random() * 89999999)}`;
    setTrackingNumber(generatedTracking);
    setCourierCompany(order.courierCompany || 'Servientrega');
    setDeliveryType('local');

    if (type === 'received') {
      const isCOD = order.paymentMethod === 'Pago de Contado Contraentrega';
      setMessageInput(
        isCOD
          ? `Estimado/a ${order.sellerName}, hemos *recibido su pedido #${order.id}* (${order.clientName}). Modalidad: *Pago de Contado Contraentrega*. Procedemos al alistamiento para despacho y cobro en efectivo al entregar.`
          : `Estimado/a ${order.sellerName}, hemos *recibido su pedido #${order.id}* (${order.clientName}). Modalidad: *Transferencia Bancaria*. Estamos a la espera del envío del comprobante de transferencia por WhatsApp.`
      );
    } else {
      // Local city delivery default message (no transportadora)
      setMessageInput(
        `¡Buenas noticias ${order.clientName}! Su pedido #${order.id} de DigyGo ha sido *despachado satisfactoriamente*. Gracias por su compra.`
      );
    }
  };

  const handleSendAdminMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminModalOrder) return;

    if (actionType === 'received') {
      updateOrderStatus(adminModalOrder.id, 'En proceso', messageInput);
    } else {
      const companyToSave = deliveryType === 'national' ? courierCompany : 'Entrega Local / Domicilio';
      const trackingToSave = deliveryType === 'national' ? trackingNumber : 'Entrega Ciudad';
      updateOrderStatus(adminModalOrder.id, 'Despachado', messageInput, companyToSave, trackingToSave);
    }

    // Open WhatsApp to client/seller with the message
    const targetPhone = adminModalOrder.clientPhone || adminModalOrder.sellerPhone || adminPhone;
    const cleanPhone = targetPhone.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageInput)}`;
    window.open(whatsappUrl, '_blank');

    setAdminModalOrder(null);
  };

  // Open Shipping Modal
  const handleOpenShippingModal = (order: any) => {
    setShippingModalOrder(order);
    const fee = order.shippingFee || 12000;
    const reason = order.shippingReason || 'Margen ajustado del producto (no cubre costo de domicilio)';
    const payer = order.shippingFeePayer || 'cliente';
    setShippingFeeInput(fee);
    setShippingReasonInput(reason);
    setShippingPayerInput(payer);

    const generatedMsg =
      `Hola ${order.clientName}, respecto a su pedido #${order.id} en DigyGo, le informamos que debido a que el producto cuenta con un margen ajustado (${reason}), se requiere un valor adicional de envío/flete por ${formatCOP(fee)} a cargo del ${payer}. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`;
    setShippingMessageInput(generatedMsg);
  };

  const handleSaveShippingFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingModalOrder) return;

    requestShippingFee({
      orderId: shippingModalOrder.id,
      shippingFee: Number(shippingFeeInput),
      shippingReason: shippingReasonInput,
      shippingFeePayer: shippingPayerInput,
    });

    // Notify client or seller on WhatsApp
    const targetPhone = shippingModalOrder.clientPhone || shippingModalOrder.sellerPhone || adminPhone;
    const cleanPhone = targetPhone.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(shippingMessageInput)}`;
    window.open(whatsappUrl, '_blank');

    setShippingModalOrder(null);
  };

  const handleAuthorizeShipping = (order: any) => {
    respondShippingFee({
      orderId: order.id,
      authorized: true,
      responderName: currentMember.name,
    });

    setActionFeedback(`¡Flete de ${formatCOP(order.shippingFee || 0)} AUTORIZADO exitosamente para el pedido #${order.id}!`);
    setTimeout(() => setActionFeedback(''), 4000);

    const feeText = formatCOP(order.shippingFee || 0);
    const text = `✅ *AUTORIZACIÓN DE COBRO DE ENVÍO*\n` +
      `*ID Pedido:* #${order.id}\n` +
      `*Cliente:* ${order.clientName}\n` +
      `*Valor Envío Aprobado:* ${feeText}\n` +
      `*Autorizado por:* ${currentMember.name} (${currentMember.level === 0 ? 'Admin' : 'Vendedor'})\n\n` +
      `Hola Administrador, le confirmo que ha quedado *AUTORIZADO el cobro de envío por ${feeText}* para el pedido #${order.id}. Favor proceder con el alistamiento y despacho.`;

    try {
      window.open(`https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`, '_blank');
    } catch {}
  };

  const handleRejectShipping = (order: any) => {
    setRejectModalOrder(order);
    setRejectReasonInput('Cliente no acepta recargo adicional de flete');
    setNotifyWhatsAppOnReject(true);
  };

  // Helper to determine active step (1 to 4)
  const getOrderStep = (status: string) => {
    if (status === 'Anulado') return 0;
    if (status === 'Recibido a Satisfacción') return 4;
    if (status === 'Despachado') return 3;
    if (status === 'En proceso' || status === 'Entregado') return 2;
    return 1; // 'Pendiente'
  };

  return (
    <div className="space-y-6 pb-16 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Action feedback toast */}
      {actionFeedback && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-between shadow-xl animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
          <button
            onClick={() => setActionFeedback('')}
            className="p-1 rounded-lg hover:bg-emerald-500/20 text-emerald-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dynamic Workflow Guide Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-[#101217] to-emerald-950/40 border border-cyan-500/40 shadow-xl space-y-2">
        <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
          <Truck className="w-5 h-5 text-cyan-400" />
          <span>Gestión de Pedidos: Administrador ↔ Vendedores</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Flujo Integrado:</strong> El pedido llega al Administrador ➔ 
          <strong className="text-cyan-300"> Admin confirma recepción y solicita transferencia</strong> ➔ 
          <strong className="text-amber-300"> Vendedor responde con comprobante por WA</strong> ➔ 
          <strong className="text-blue-300"> Admin notifica despacho (Local o Transportadora)</strong> ➔ 
          <strong className="text-emerald-300"> Vendedor confirma recibido a satisfacción</strong>.
        </p>
      </div>

      {/* Top Banner with Today's Accumulated Profits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/40 shadow-xl relative overflow-hidden">
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">
            Ganancias Acumuladas en Esta Vista
          </div>
          <div className="text-3xl font-black text-cyan-400 font-mono tracking-tight tabular-nums">
            {formatCOP(accumulatedProfit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Utilidad acreditada a tu cuenta ({currentMember.profitPercentage}%)
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">
            Volumen Total Facturado
          </div>
          <div className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {formatCOP(totalVolume)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">Total bruto vendido a clientes</div>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl">
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">
            Cantidad de Pedidos
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
            {displayedOrders.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            {filterMode === 'today' ? 'Pedidos del día de hoy' : 'Historial completo'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#101217] border border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setFilterMode('today')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                filterMode === 'today'
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Pedidos del Día (Hoy)
            </button>
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Todos los Pedidos ({orders.length})
            </button>
          </div>
        </div>

        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar por cliente, ID o vendedor..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#151820] border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
          <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-400" />
        </div>
      </div>

      {/* Shipping Feature Info Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/40 via-[#151820] to-cyan-950/30 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-300">
        <Truck className="w-4 h-4 text-amber-400 shrink-0" />
        <span className="leading-relaxed">
          <strong className="text-white">Opción de Cobro de Envío (Flete):</strong> Disponible directamente en cada tarjeta de pedido para solicitar o autorizar flete por causa fortuita o margen ajustado del producto.
        </span>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {displayedOrders.length === 0 ? (
          <div className="p-8 sm:p-12 text-center rounded-2xl bg-[#101217] border border-slate-800 space-y-4 shadow-xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Package className="w-8 h-8 text-cyan-400" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="text-base sm:text-lg font-bold text-white">
                No hay pedidos visibles en esta cuenta o período
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentMember.level === 0
                  ? 'Actualmente no hay pedidos registrados para el filtro seleccionado. Cuando tú o tus vendedores realicen un pedido desde el catálogo o carrito, aparecerá aquí en tiempo real.'
                  : `Aún no tienes pedidos registrados a tu nombre${filterMode === 'today' ? ' en el día de hoy' : ''}. Cuando realices una venta desde el catálogo o carrito, aparecerá aquí en tiempo real.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setActiveTab('productos')}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-white/10 cursor-pointer"
              >
                <span>🛒 Ir al Catálogo / Productos</span>
              </button>
            </div>
          </div>
        ) : (
          displayedOrders.map(order => {
            let userCut = 0;
            if (currentMember.level === 0) {
              userCut = order.distribution.adminShare.amount;
            } else {
              if (order.sellerId === currentMember.id) userCut += order.distribution.directSellerShare.amount;
              if (order.distribution.level1Share.memberId === currentMember.id) userCut += order.distribution.level1Share.amount;
              if (order.distribution.level2Share.memberId === currentMember.id) userCut += order.distribution.level2Share.amount;
            }

            const currentStep = getOrderStep(order.status);

            const isFleteRequested = !!(order.shippingFee && order.shippingFee > 0);
            const isFletePending = order.shippingStatus === 'pendiente_autorizacion';
            const isFleteAuthorized = order.shippingStatus === 'autorizado';
            const isFleteRejected = order.shippingStatus === 'rechazado';

            const isStep1Done = order.status !== 'Pendiente' || !!order.adminReceivedMessage;
            const isStep2Done = !!order.transferProofSent || currentStep >= 3;
            const isStep3Done = order.status === 'Despachado' || order.status === 'Recibido a Satisfacción';
            const isStep4Done = order.status === 'Recibido a Satisfacción';

            return (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-[#101217] border border-slate-800 hover:border-cyan-500/40 transition-all space-y-4 shadow-xl relative"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-sm font-black text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/30">
                      {order.id}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      {new Date(order.date).toLocaleDateString('es-CO', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        order.status === 'Anulado'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : order.status === 'Recibido a Satisfacción'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : order.status === 'Despachado'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : order.status === 'En proceso' || order.status === 'Entregado'
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {order.status === 'Pendiente' ? 'Pendiente de Confirmación' : order.status}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        order.paymentMethod === 'Pago de Contado Contraentrega'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      }`}
                    >
                      {order.paymentMethod === 'Pago de Contado Contraentrega'
                        ? '💵 Contado Contraentrega'
                        : '💳 Transferencia Bancaria'}
                    </span>

                    {/* Shipping authorization status badge in header */}
                    {isFleteRequested && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                          isFletePending
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 animate-pulse'
                            : isFleteAuthorized
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                        }`}
                      >
                        <Truck className="w-3 h-3" />
                        {isFletePending && `Flete Pendiente: ${formatCOP(order.shippingFee || 0)}`}
                        {isFleteAuthorized && `Flete Autorizado: +${formatCOP(order.shippingFee || 0)}`}
                        {isFleteRejected && `Flete Rechazado`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        {isFleteAuthorized && order.shippingFee
                          ? 'Total Pedido (con Envío)'
                          : 'Total Pedido'}
                      </span>
                      <span className="text-base font-black font-mono text-white">
                        {formatCOP(
                          order.totalAmount +
                            (isFleteAuthorized && order.shippingFee ? order.shippingFee : 0)
                        )}
                      </span>
                      {isFleteAuthorized && order.shippingFee && (
                        <span className="text-[10px] text-emerald-400 block font-mono">
                          (Prod: {formatCOP(order.totalAmount)} + Flete: {formatCOP(order.shippingFee)})
                        </span>
                      )}
                    </div>

                    <div className="text-right pl-4 border-l border-slate-800">
                      <span className="text-[10px] uppercase font-semibold text-emerald-400 block">
                        Tu Ganancia
                      </span>
                      <span className="text-base font-black font-mono text-emerald-400">
                        {order.status === 'Anulado' ? (
                          <span className="text-slate-500 line-through">0 (Anulado)</span>
                        ) : (
                          `+${formatCOP(userCut)}`
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOrderToAction(order)}
                      title="Anular o Borrar Pedido"
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/30 text-xs font-bold transition-all ml-2 cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>Anular / Borrar</span>
                    </button>
                  </div>
                </div>

                {/* VISUAL 4-STEP WORKFLOW STEPPER */}
                <div className="p-3.5 rounded-xl bg-[#151820] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center justify-between">
                    <span>Flujo Coordinado de Gestión del Pedido:</span>
                    <span className="font-mono text-cyan-400">Vendedor: {order.sellerName}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {/* Step 1: Recepción & Solicitud Transferencia (Admin) */}
                    <div
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        isStep1Done
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
                          : 'bg-slate-900/50 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-center gap-1">
                        {isStep1Done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : '1.'}
                        <span>Recibido Admin</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {isStep1Done ? '✓ Recepción Lista' : 'Esperando Recepción'}
                      </div>
                    </div>

                    {/* Step 2: Envío de Transferencia (Vendedor) */}
                    <div
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        isStep2Done
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                          : isStep1Done
                          ? 'bg-amber-500/5 border-amber-500/20 text-slate-400'
                          : 'bg-slate-900/50 border-slate-800 text-slate-600'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-center gap-1">
                        {isStep2Done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : '2.'}
                        <span>Transferencia WA</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {isStep2Done ? '✓ Comprobante Notificado' : 'Vendedor ➔ Admin'}
                      </div>
                    </div>

                    {/* Step 3: Despacho (Admin) */}
                    <div
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        isStep3Done
                          ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                          : isStep2Done
                          ? 'bg-blue-500/5 border-blue-500/20 text-slate-400'
                          : 'bg-slate-900/50 border-slate-800 text-slate-600'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-center gap-1">
                        {isStep3Done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : '3.'}
                        <span>Despachado</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {isStep3Done ? (order.courierCompany || '✓ Despacho Realizado') : 'Local o Transportadora'}
                      </div>
                    </div>

                    {/* Step 4: Recibido a Satisfacción (Exclusivo Vendedor) */}
                    <div
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        isStep4Done
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold'
                          : isStep3Done
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400/80 animate-pulse'
                          : 'bg-slate-900/50 border-slate-800 text-slate-600'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-center gap-1">
                        {isStep4Done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : '4.'}
                        <span>Recibido Cliente</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {isStep4Done ? '✓ Recibido a Satisfacción' : 'Confirmación Final'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* PROMINENT SHIPPING STATUS ALERT & ACTIONS (SINGLE UNIFIED CARD) */}
                {isFleteRequested && (
                  <div
                    className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                      isFletePending
                        ? 'bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-500/20 border-2 border-amber-500/60 text-amber-200 shadow-lg shadow-amber-500/10'
                        : isFleteAuthorized
                        ? 'bg-emerald-950/30 border border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/30 border border-rose-500/40 text-rose-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <div className="flex items-center gap-2">
                        <Truck
                          className={`w-5 h-5 shrink-0 ${
                            isFletePending
                              ? 'text-amber-400 animate-bounce'
                              : isFleteAuthorized
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        />
                        <div>
                          <span className="font-black text-sm tracking-wide">
                            {isFletePending && '⚠️ REQUIERE AUTORIZACIÓN DE COBRO DE ENVÍO / FLETE'}
                            {isFleteAuthorized && '✅ COBRO DE ENVÍO AUTORIZADO'}
                            {isFleteRejected && '❌ COBRO DE ENVÍO RECHAZADO'}
                          </span>
                          <span className="ml-2 font-mono font-black text-white text-sm bg-black/40 px-2 py-0.5 rounded border border-white/20">
                            +{formatCOP(order.shippingFee || 0)}
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/10 text-white border border-white/20 text-[11px] font-bold">
                        A cargo del: {order.shippingFeePayer === 'vendedor' ? 'Vendedor' : 'Cliente'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-0.5">
                      <div className="text-[11px] leading-relaxed">
                        <p>
                          <strong>Motivo / Causa:</strong> {order.shippingReason || 'Margen comercial ajustado del producto / causa fortuita (no cubre flete gratuito)'}
                        </p>
                        {isFleteAuthorized && (
                          <p className="text-emerald-400 font-bold mt-1">
                            ✓ Autorizado por {order.shippingAuthorizedBy || 'Comprador'}. Total con Flete:{' '}
                            <span className="font-mono text-white">{formatCOP(order.totalAmount + (order.shippingFee || 0))}</span>
                          </p>
                        )}
                        {isFleteRejected && (
                          <p className="text-rose-300 font-bold mt-1">
                            Motivo rechazo: {order.shippingRejectionReason || 'No aceptado por el cliente'}
                          </p>
                        )}
                      </div>

                      {/* COORDINATED BUTTONS: OPACATE WHEN USED */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isFletePending ? (
                          <>
                            <button
                              onClick={() => handleAuthorizeShipping(order)}
                              title="Aprobar cobro de envío y notificar al Administrador por WhatsApp"
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/25 cursor-pointer active:scale-95 transition-all"
                            >
                              <Check className="w-4 h-4" />
                              <span>✅ Autorizar Flete (+{formatCOP(order.shippingFee || 0)})</span>
                            </button>

                            <button
                              onClick={() => handleRejectShipping(order)}
                              title="Rechazar el cobro adicional de flete"
                              className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>❌ Rechazar</span>
                            </button>

                            {isAdmin && (
                              <button
                                onClick={() => handleOpenShippingModal(order)}
                                title="Cambiar valor o motivo del cobro de envío"
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                              >
                                <span>✏️ Modificar</span>
                              </button>
                            )}
                          </>
                        ) : isFleteAuthorized ? (
                          <>
                            {/* OPACO / COMPLETADO: Cannot be clicked again */}
                            <button
                              disabled
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300/80 font-bold text-xs opacity-50 cursor-not-allowed flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span>✓ Flete Ya Autorizado (+{formatCOP(order.shippingFee || 0)})</span>
                            </button>

                            {isAdmin && (
                              <button
                                onClick={() => handleOpenShippingModal(order)}
                                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold underline cursor-pointer ml-1"
                              >
                                Reconfigurar
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            {/* OPACO / RECHAZADO */}
                            <button
                              disabled
                              className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300/80 font-bold text-xs opacity-50 cursor-not-allowed flex items-center gap-1.5"
                            >
                              <X className="w-3.5 h-3.5 text-rose-400" />
                              <span>✓ Flete Rechazado</span>
                            </button>

                            {isAdmin && (
                              <button
                                onClick={() => handleOpenShippingModal(order)}
                                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold underline cursor-pointer ml-1"
                              >
                                Reintentar
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Details & Items */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Client info */}
                  <div className="space-y-1.5 p-3 rounded-xl bg-[#151820] border border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        <User className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{order.clientName}</span>
                      </div>
                      <a
                        href={`https://wa.me/${getCleanWhatsAppPhone(order.clientPhone)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20"
                      >
                        <MessageSquare className="w-3 h-3" /> WhatsApp Cliente
                      </a>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{order.clientPhone}</span>
                    </div>
                    {order.clientAddress && (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{order.clientAddress}</span>
                      </div>
                    )}
                  </div>

                  {/* Items purchased */}
                  <div className="space-y-1 p-3 rounded-xl bg-[#151820] border border-slate-800/80">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      Productos en este pedido:
                    </span>
                    <ul className="space-y-1 pt-1">
                      {order.items.map((item: any, idx: number) => (
                        <li key={idx} className="flex items-center justify-between text-slate-300">
                          <span>
                            {item.quantity}x {item.productName}
                          </span>
                          <span className="font-mono font-semibold text-white">
                            {formatCOP(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Log of Communications & Tracking */}
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-300 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-cyan-400" />
                      <span>Historial del Pedido:</span>
                    </div>

                    {order.courierCompany && (
                      <div className="p-2 rounded-lg bg-[#151820] border border-cyan-500/30 text-cyan-300 font-mono text-[11px] flex items-center gap-2">
                        <span className="font-bold text-white">{order.courierCompany}:</span>
                        <span>{order.trackingNumber || 'Despacho local sin guía'}</span>
                      </div>
                    )}

                    {order.adminReceivedMessage && (
                      <p className="text-[11px] text-slate-300 bg-slate-950/60 p-2 rounded border border-slate-800">
                        <strong className="text-cyan-300">Respuesta Admin (Recepción):</strong>{' '}
                        {order.adminReceivedMessage}
                      </p>
                    )}
                    {order.transferProofSent && (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/30 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                        <span>Comprobante de pago o notificación contraentrega enviada al Administrador por WhatsApp.</span>
                      </p>
                    )}
                    {order.adminDispatchedMessage && (
                      <p className="text-[11px] text-slate-300 bg-slate-950/60 p-2 rounded border border-slate-800">
                        <strong className="text-blue-300">Respuesta Admin (Despacho):</strong>{' '}
                        {order.adminDispatchedMessage}
                      </p>
                    )}
                    {order.receivedByCustomer && (
                      <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-500/10 p-2 rounded border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Confirmado por el vendedor como recibido a satisfacción.</span>
                      </p>
                    )}
                  </div>

                  {/* Role-Specific Coordinated Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* UNIVERSAL: Cobro de Envío / Flete Button */}
                    {isFleteAuthorized ? (
                      <button
                        disabled
                        className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400/80 font-bold text-xs opacity-60 cursor-not-allowed flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>✓ Flete Autorizado (+{formatCOP(order.shippingFee || 0)})</span>
                      </button>
                    ) : isFleteRejected ? (
                      <button
                        disabled
                        className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400/80 font-bold text-xs opacity-60 cursor-not-allowed flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5 text-rose-400" />
                        <span>✓ Flete Rechazado</span>
                      </button>
                    ) : isFletePending ? (
                      <button
                        onClick={() => handleOpenShippingModal(order)}
                        title="Ver o editar propuesta de cobro de envío"
                        className="px-3 py-2 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-500/60 font-bold text-xs flex items-center gap-1.5 cursor-pointer animate-pulse"
                      >
                        <Truck className="w-3.5 h-3.5 text-amber-400" />
                        <span>⚠️ Flete Pendiente ({formatCOP(order.shippingFee || 0)})</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenShippingModal(order)}
                        title="Solicitar cobro de envío / flete por margen ajustado o causa fortuita"
                        className="px-3 py-2 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border border-amber-500/50 hover:border-amber-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Truck className="w-3.5 h-3.5 text-amber-400" />
                        <span>🚚 Cobro de Envío (Flete)</span>
                      </button>
                    )}

                    {/* ADMIN ACTIONS: COORDINATED BUTTONS (OPAQUE WHEN DONE) */}
                    {isAdmin && (
                      <>
                        {isStep1Done ? (
                          <button
                            disabled
                            title="La recepción de este pedido ya ha sido confirmada por el Administrador"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs opacity-40 cursor-not-allowed flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500/60" />
                            <span>✓ 1. Recepción Confirmada</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenAdminModal(order, 'received')}
                            title="Recibido su pedido y esperamos la transferencia"
                            className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-xs border border-cyan-500/40 transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-white/5 active:scale-95"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>1. Confirmar Recepción (Esperar Transferencia)</span>
                          </button>
                        )}

                        {isStep3Done ? (
                          <button
                            disabled
                            title="El despacho de este pedido ya fue registrado"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs opacity-40 cursor-not-allowed flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-500/60" />
                            <span>✓ 3. Despachado ({order.courierCompany || 'Local'})</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenAdminModal(order, 'dispatched')}
                            title="Registrar Despacho (Local o Transportadora)"
                            className={`px-3 py-2 rounded-lg font-bold text-xs border transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 ${
                              isStep1Done
                                ? 'bg-blue-500/25 hover:bg-blue-500/35 text-blue-200 border-blue-500/50 shadow-blue-500/10'
                                : 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/30'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>3. Registrar Despacho</span>
                          </button>
                        )}
                      </>
                    )}

                    {/* SELLER ACTIONS: COORDINATED BUTTONS (OPAQUE WHEN DONE) */}
                    {!isAdmin && (
                      <>
                        {isStep2Done ? (
                          <button
                            disabled
                            title="La notificación de transferencia ya fue enviada al Administrador"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs opacity-40 cursor-not-allowed flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-500/60" />
                            <span>✓ 2. Notificación Enviada al Admin</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSellerSendTransferProof(order)}
                            title={
                              order.paymentMethod === 'Pago de Contado Contraentrega'
                                ? 'Notificar pago contraentrega al Administrador'
                                : 'Enviar comprobante de transferencia por WhatsApp al Administrador'
                            }
                            className={`px-3 py-2 rounded-lg font-bold text-xs border transition-colors flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 ${
                              order.paymentMethod === 'Pago de Contado Contraentrega'
                                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
                                : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border-cyan-500/40'
                            }`}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {order.paymentMethod === 'Pago de Contado Contraentrega'
                                ? '2. Notificar Pago Contraentrega (WA)'
                                : '2. Responder Transferencia (WA)'}
                            </span>
                          </button>
                        )}

                        {/* STEP 4: CONFIRMAR RECIBIDO A SATISFACCIÓN */}
                        {isStep4Done ? (
                          <button
                            disabled
                            title="Pedido finalizado exitosamente con recibido a satisfacción"
                            className="px-3 py-2 rounded-lg bg-emerald-950/20 border border-emerald-500/20 text-emerald-500/70 font-bold text-xs opacity-40 cursor-not-allowed flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>✓ 4. Recibido a Satisfacción</span>
                          </button>
                        ) : !isStep3Done ? (
                          <button
                            disabled
                            title="Este botón se habilitará una vez el Administrador despache el pedido"
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs opacity-40 cursor-not-allowed flex items-center gap-1.5"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <span>4. Esperando Despacho</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSellerConfirmSatisfaction(order)}
                            title="Confirmar que el cliente recibió a satisfacción y notificar al Admin"
                            className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 animate-pulse"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            <span>4. Confirmar Recibido a Satisfacción</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Order commission footer - Private to user */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="text-slate-400">Reparto de Utilidad:</span>
                    <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/30">
                      {order.distribution.directSellerShare.name} ({order.distribution.directSellerShare.percentage}% Venta Directa): +{formatCOP(order.distribution.directSellerShare.amount)}
                    </span>
                    {order.distribution.level1Share.amount > 0 && (
                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 text-[10px] border border-purple-500/20">
                        {order.distribution.level1Share.name} ({order.distribution.level1Share.percentage}% Patrocinador L1): +{formatCOP(order.distribution.level1Share.amount)}
                      </span>
                    )}
                    {isAdmin && (
                      <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 text-[10px] border border-cyan-500/20">
                        {order.distribution.adminShare.name} ({order.distribution.adminShare.percentage}% Titular): +{formatCOP(order.distribution.adminShare.amount)}
                      </span>
                    )}
                  </div>
                  <span className="text-slate-500 text-[10px]">Vendedor de la orden: {order.sellerName}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL: Admin Dispatch / Received Message Builder          */}
      {/* ========================================================= */}
      {adminModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#101217] border border-cyan-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              {actionType === 'received'
                ? `1. Confirmar Recepción de Pedido (#${adminModalOrder.id})`
                : `3. Notificar Despacho (#${adminModalOrder.id})`}
            </h3>
            <p className="text-xs text-slate-400">
              Se enviará este mensaje al vendedor/cliente <strong className="text-white">{adminModalOrder.clientName}</strong> ({adminModalOrder.clientPhone || 'WhatsApp'}) por WhatsApp.
            </p>

            <form onSubmit={handleSendAdminMessage} className="space-y-4 text-xs">
              {actionType === 'dispatched' && (
                <div className="space-y-3 p-3 rounded-xl bg-[#151820] border border-cyan-500/30">
                  <div className="font-bold text-slate-300 mb-1">Tipo de Despacho:</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label
                      onClick={() => {
                        setDeliveryType('local');
                        setMessageInput(
                          `¡Buenas noticias ${adminModalOrder.clientName}! Su pedido #${adminModalOrder.id} de DigyGo ha sido *despachado satisfactoriamente*. Gracias por su compra.`
                        );
                      }}
                      className={`p-2.5 rounded-lg border text-center cursor-pointer font-semibold transition-all ${
                        deliveryType === 'local'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      🛵 Entrega Local / Ciudad
                    </label>

                    <label
                      onClick={() => {
                        setDeliveryType('national');
                        setMessageInput(
                          `¡Buenas noticias ${adminModalOrder.clientName}! Su pedido #${adminModalOrder.id} de DigyGo ha sido *despachado satisfactoriamente* por la empresa *${courierCompany}* con la guía de rastreo: *${trackingNumber}*. Gracias por su compra.`
                        );
                      }}
                      className={`p-2.5 rounded-lg border text-center cursor-pointer font-semibold transition-all ${
                        deliveryType === 'national'
                          ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      🚚 Transportadora Nacional
                    </label>
                  </div>

                  {deliveryType === 'national' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="block text-slate-300 font-semibold mb-1">Empresa de Envío</label>
                        <select
                          value={courierCompany}
                          onChange={e => {
                            setCourierCompany(e.target.value);
                            setMessageInput(
                              `¡Buenas noticias ${adminModalOrder.clientName}! Su pedido #${adminModalOrder.id} de DigyGo ha sido *despachado satisfactoriamente* por la empresa *${e.target.value}* con la guía de rastreo: *${trackingNumber}*. Gracias por su compra.`
                            );
                          }}
                          className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-slate-700 text-white outline-none focus:border-cyan-400"
                        >
                          <option value="Servientrega">Servientrega</option>
                          <option value="Interrapidísimo">Interrapidísimo</option>
                          <option value="Envía">Envía</option>
                          <option value="Coordinadora">Coordinadora</option>
                          <option value="DHL / Express">DHL / Express</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 font-semibold mb-1">Número de Guía</label>
                        <input
                          type="text"
                          required
                          value={trackingNumber}
                          onChange={e => {
                            setTrackingNumber(e.target.value);
                            setMessageInput(
                              `¡Buenas noticias ${adminModalOrder.clientName}! Su pedido #${adminModalOrder.id} de DigyGo ha sido *despachado satisfactoriamente* por la empresa *${courierCompany}* con la guía de rastreo: *${e.target.value}*. Gracias por su compra.`
                            );
                          }}
                          className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-slate-700 text-white font-mono outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-medium mb-1">Mensaje para Enviar:</label>
                <textarea
                  rows={4}
                  required
                  value={messageInput}
                  onChange={e => setMessageInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setAdminModalOrder(null)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Guardar y Enviar por WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Solicitar Cobro de Envío / Flete (Margen / Fortuito)*/}
      {/* ========================================================= */}
      {shippingModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#101217] border border-amber-500/50 rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-400" />
                <span>Solicitar Cobro de Envío / Flete Adicional</span>
              </h3>
              <button
                type="button"
                onClick={() => setShippingModalOrder(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Pedido #{shippingModalOrder.id} — {shippingModalOrder.clientName}</span>
              </p>
              <p className="text-[11px] opacity-90 leading-relaxed">
                Usa esta opción cuando el producto tenga un margen muy ajustado que no permita asumir el costo del domicilio, o por causas fortuitas (distancia, transportadora, peso especial). El cliente o vendedor podrá <strong>autorizar</strong> o <strong>rechazar</strong> este cobro.
              </p>
            </div>

            <form onSubmit={handleSaveShippingFee} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Valor del Envío / Flete a Solicitar ($ COP) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-mono font-bold">$</span>
                  <input
                    type="number"
                    required
                    min="1000"
                    step="500"
                    value={shippingFeeInput}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setShippingFeeInput(val);
                      setShippingMessageInput(
                        `Hola ${shippingModalOrder.clientName}, respecto a su pedido #${shippingModalOrder.id} en DigyGo, le informamos que debido a que el producto cuenta con un margen ajustado (${shippingReasonInput}), se requiere un valor adicional de envío/flete por ${formatCOP(val)} a cargo del ${shippingPayerInput}. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`
                      );
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white font-mono font-bold text-sm outline-none focus:border-amber-400"
                  />
                </div>
                {/* Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  <span className="text-[10px] text-slate-400">Valores rápidos:</span>
                  {[8000, 10000, 12000, 15000, 20000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setShippingFeeInput(amt);
                        setShippingMessageInput(
                          `Hola ${shippingModalOrder.clientName}, respecto a su pedido #${shippingModalOrder.id} en DigyGo, le informamos que debido a que el producto cuenta con un margen ajustado (${shippingReasonInput}), se requiere un valor adicional de envío/flete por ${formatCOP(amt)} a cargo del ${shippingPayerInput}. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`
                        );
                      }}
                      className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px] cursor-pointer"
                    >
                      {formatCOP(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Motivo o Causa del Cobro *
                </label>
                <select
                  value={shippingReasonInput}
                  onChange={e => {
                    const r = e.target.value;
                    setShippingReasonInput(r);
                    setShippingMessageInput(
                      `Hola ${shippingModalOrder.clientName}, respecto a su pedido #${shippingModalOrder.id} en DigyGo, le informamos que debido a (${r}), se requiere un valor adicional de envío/flete por ${formatCOP(shippingFeeInput)} a cargo del ${shippingPayerInput}. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`
                    );
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white outline-none focus:border-amber-400 text-xs mb-2"
                >
                  <option value="Margen ajustado del producto (no cubre costo de domicilio)">
                    Margen ajustado del producto (no cubre costo de domicilio)
                  </option>
                  <option value="Dirección fuera de la zona de cobertura local estándar">
                    Dirección fuera de la zona de cobertura local estándar
                  </option>
                  <option value="Envío por transportadora nacional con costo obligatorio">
                    Envío por transportadora nacional con costo obligatorio
                  </option>
                  <option value="Causa fortuita / flete adicional por peso o volumen especial">
                    Causa fortuita / flete adicional por peso o volumen especial
                  </option>
                  <option value="Causa fortuita / tarifa imprevista de envío">
                    Causa fortuita / tarifa imprevista de envío
                  </option>
                </select>
                <input
                  type="text"
                  placeholder="O describe un motivo personalizado..."
                  value={shippingReasonInput}
                  onChange={e => {
                    const r = e.target.value;
                    setShippingReasonInput(r);
                    setShippingMessageInput(
                      `Hola ${shippingModalOrder.clientName}, respecto a su pedido #${shippingModalOrder.id} en DigyGo, le informamos que debido a (${r}), se requiere un valor adicional de envío/flete por ${formatCOP(shippingFeeInput)} a cargo del ${shippingPayerInput}. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`
                    );
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0c0e13] border border-slate-800 text-slate-200 text-xs outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  ¿Quién asumirá el cobro del envío?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    onClick={() => {
                      setShippingPayerInput('cliente');
                      setShippingMessageInput(
                        `Hola ${shippingModalOrder.clientName}, respecto a su pedido #${shippingModalOrder.id} en DigyGo, le informamos que debido a (${shippingReasonInput}), se requiere un valor adicional de envío/flete por ${formatCOP(shippingFeeInput)} a cargo del cliente. ¿Nos autoriza este cobro para proceder con el alistamiento y despacho? Quedamos atentos a su confirmación.`
                      );
                    }}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer font-semibold transition-all ${
                      shippingPayerInput === 'cliente'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    👤 Cliente (Añadir a la cuenta)
                  </label>

                  <label
                    onClick={() => {
                      setShippingPayerInput('vendedor');
                      setShippingMessageInput(
                        `Estimado asesor ${shippingModalOrder.sellerName}, respecto al pedido #${shippingModalOrder.id} (${shippingModalOrder.clientName}), debido a (${shippingReasonInput}), se solicita que el vendedor asuma un flete de ${formatCOP(shippingFeeInput)}. ¿Autoriza el cobro para proceder con el despacho?`
                      );
                    }}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer font-semibold transition-all ${
                      shippingPayerInput === 'vendedor'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🤝 Asesor / Vendedor
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Mensaje de Notificación para WhatsApp:
                </label>
                <textarea
                  rows={4}
                  required
                  value={shippingMessageInput}
                  onChange={e => setShippingMessageInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShippingModalOrder(null)}
                  className="px-4 py-2 text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Guardar y Enviar por WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP MODAL: ANULAR O BORRAR PEDIDO (Zero reliance on window.confirm) */}
      {orderToAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg my-auto bg-[#101217] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-5 animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                  <Trash2 className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Gestión de Pedido #{orderToAction.id}</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Selecciona si deseas anular el pedido o eliminarlo por completo de la base de datos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOrderToAction(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Details Preview Box */}
            <div className="p-4 rounded-xl bg-[#151820] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Cliente:</span>
                <span className="text-white font-bold">{orderToAction.clientName} ({orderToAction.clientPhone})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Vendedor Asignado:</span>
                <span className="text-cyan-300 font-bold font-mono">{orderToAction.sellerName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total del Pedido:</span>
                <span className="text-emerald-400 font-mono font-bold text-sm">
                  {formatCOP(
                    orderToAction.totalAmount +
                      (orderToAction.shippingStatus === 'autorizado' && orderToAction.shippingFee
                        ? orderToAction.shippingFee
                        : 0)
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Estado Actual:</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700">
                  {orderToAction.status}
                </span>
              </div>
            </div>

            {/* Two Action Choice Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Option 1: Anular Pedido (Keep record, cancel commissions) */}
              <button
                type="button"
                onClick={() => {
                  updateOrderStatus(orderToAction.id, 'Anulado', 'Pedido anulado a solicitud');
                  setActionFeedback(`¡Pedido #${orderToAction.id} marcado como ANULADO exitosamente!`);
                  setOrderToAction(null);
                  setTimeout(() => setActionFeedback(''), 4000);
                }}
                className="p-4 rounded-xl bg-[#151820] hover:bg-[#1c1f28] border border-amber-500/40 text-left transition-all cursor-pointer group flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>1. Marcar como Anulado</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Conserva el pedido en el historial para auditoría, cambia su estado a <strong className="text-amber-200">Anulado</strong> y desactiva las comisiones asociadas.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-800 text-right">
                  <span className="text-xs font-bold text-amber-400 group-hover:underline flex items-center justify-end gap-1">
                    <span>Anular Pedido</span> ➔
                  </span>
                </div>
              </button>

              {/* Option 2: Borrar Definitivamente */}
              <button
                type="button"
                onClick={() => {
                  const targetId = orderToAction.id;
                  deleteOrder(targetId);
                  setActionFeedback(`¡Pedido #${targetId} ELIMINADO definitivamente de la base de datos!`);
                  setOrderToAction(null);
                  setTimeout(() => setActionFeedback(''), 4000);
                }}
                className="p-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/40 text-left transition-all cursor-pointer group flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>2. Borrar Definitivamente</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Elimina completamente el pedido de la base de datos Firestore y de todos los registros de la plataforma.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-800 text-right">
                  <span className="text-xs font-bold text-rose-400 group-hover:underline flex items-center justify-end gap-1">
                    <span>Eliminar Registro</span> ➔
                  </span>
                </div>
              </button>
            </div>

            {/* Cancel Footer */}
            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOrderToAction(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar y no modificar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-APP MODAL: RECHAZAR COBRO DE FLETE (Zero reliance on window.prompt) */}
      {rejectModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg my-auto bg-[#101217] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-5 animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                  <X className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Rechazar Cobro de Flete #{rejectModalOrder.id}</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Indica el motivo por el cual no se autoriza el costo adicional de envío.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalOrder(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Details Preview Box */}
            <div className="p-4 rounded-xl bg-[#151820] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Cliente:</span>
                <span className="text-white font-bold">{rejectModalOrder.clientName} ({rejectModalOrder.clientPhone})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Flete Solicitado:</span>
                <span className="text-rose-400 font-mono font-bold text-sm">
                  {formatCOP(rejectModalOrder.shippingFee || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Motivo de Solicitud:</span>
                <span className="text-slate-300 italic">{rejectModalOrder.shippingReason || 'Margen ajustado'}</span>
              </div>
            </div>

            {/* Quick Reason Pills */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase text-slate-400">
                Seleccionar motivo rápido:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Cliente no acepta recargo adicional de flete',
                  'Margen comercial insuficiente para asumir flete',
                  'Se acordó entrega en punto físico sin transportadora',
                  'Costo de flete excede el valor esperado',
                ].map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectReasonInput(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      rejectReasonInput === preset
                        ? 'bg-rose-500/25 border border-rose-400 text-rose-300'
                        : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Reason Textarea */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-300">
                Detalle del motivo de rechazo:
              </label>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={e => setRejectReasonInput(e.target.value)}
                placeholder="Escribe la razón aquí..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 focus:border-rose-400 text-white text-xs outline-none transition-all"
              />
            </div>

            {/* WhatsApp Notification Checkbox */}
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer p-2.5 rounded-xl bg-[#151820] border border-slate-800 hover:border-slate-700">
              <input
                type="checkbox"
                checked={notifyWhatsAppOnReject}
                onChange={e => setNotifyWhatsAppOnReject(e.target.checked)}
                className="rounded accent-rose-500 w-4 h-4 cursor-pointer"
              />
              <span>Notificar rechazo de flete al Administrador por WhatsApp</span>
            </label>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectModalOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetOrder = rejectModalOrder;
                  const reason = rejectReasonInput.trim() || 'Cliente no acepta recargo adicional de flete';

                  respondShippingFee({
                    orderId: targetOrder.id,
                    authorized: false,
                    reason,
                    responderName: currentMember.name,
                  });

                  setActionFeedback(`¡Cobro de flete del pedido #${targetOrder.id} RECHAZADO con éxito!`);
                  setRejectModalOrder(null);
                  setTimeout(() => setActionFeedback(''), 4000);

                  if (notifyWhatsAppOnReject) {
                    const feeText = formatCOP(targetOrder.shippingFee || 0);
                    const text = `❌ *RECHAZO DE COBRO DE ENVÍO*\n` +
                      `*ID Pedido:* #${targetOrder.id}\n` +
                      `*Cliente:* ${targetOrder.clientName}\n` +
                      `*Valor Envío:* ${feeText}\n` +
                      `*Motivo Rechazo:* ${reason}\n\n` +
                      `Hola Administrador, le informo que *NO se autorizó el costo de flete* para el pedido #${targetOrder.id}. Favor revisar si se anula el pedido o se acuerda otra alternativa con el cliente.`;
                    try {
                      window.open(`https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`, '_blank');
                    } catch {}
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs shadow-lg shadow-rose-500/25 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
                <span>Confirmar Rechazo de Flete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
