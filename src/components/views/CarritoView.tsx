import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import { getCleanWhatsAppPhone } from '../../utils/phone';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Send,
  Building2,
  Phone,
  ShieldCheck,
  Package,
  MapPin,
  User,
  CreditCard,
  Truck,
  Sparkles,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const CarritoView: React.FC = () => {
  const {
    cart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    checkoutCart,
    calculateProfitPreview,
    getPlanById,
    currentMember,
    members,
    isAuthenticated,
    setActiveTab,
  } = useDigyGo();

  const isAdmin = isAuthenticated && currentMember.level === 0;

  // Guest or logged-in seller choice
  const [hasSponsor, setHasSponsor] = useState<boolean>(true);
  const [sellerInput, setSellerInput] = useState<string>('DG-L627Q'); // Default demo sponsor Luisa Gómez
  const [selectedSellerId, setSelectedSellerId] = useState<string>(
    isAuthenticated ? currentMember.id : 'member-l1-luisa'
  );

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Transferencia Bancaria' | 'Pago de Contado Contraentrega'>('Transferencia Bancaria');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);

  // Opcional: Solicitud de Flete / Envío por margen o causa fortuita
  const [needsShippingFee, setNeedsShippingFee] = useState(false);
  const [cartShippingFee, setCartShippingFee] = useState(12000);
  const [cartShippingReason, setCartShippingReason] = useState('Margen ajustado del producto (no cubre costo de domicilio)');
  const [cartShippingPayer, setCartShippingPayer] = useState<'cliente' | 'vendedor'>('cliente');

  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Resolve assigned seller for guest or logged in user
  const resolvedSeller = (() => {
    if (isAuthenticated) {
      return members.find(m => m.id === selectedSellerId) || currentMember;
    }
    if (!hasSponsor) {
      return members.find(m => m.level === 0) || members[0];
    }
    const found = members.find(
      m =>
        m.id === selectedSellerId ||
        m.affiliateNumber === sellerInput.trim() ||
        m.inviteCode.toUpperCase() === sellerInput.trim().toUpperCase() ||
        m.email.toLowerCase() === sellerInput.trim().toLowerCase()
    );
    return found || members.find(m => m.level === 0) || members[0];
  })();

  const preview = calculateProfitPreview(totalAmount, resolvedSeller.id, cart);

  const handleSellerSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedSellerId(val);
    const m = members.find(mem => mem.id === val);
    if (m) {
      setSellerInput(m.inviteCode);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('El carrito está vacío. Agrega productos desde el catálogo.');
      return;
    }

    if (!clientName.trim() || !clientPhone.trim()) {
      setErrorMsg('Por favor ingresa tu nombre y número de teléfono o WhatsApp.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newOrder = checkoutCart({
        clientName,
        clientPhone,
        clientAddress,
        notes,
        paymentMethod,
        sellerId: resolvedSeller.id,
        shippingFee: needsShippingFee ? cartShippingFee : undefined,
        shippingReason: needsShippingFee ? cartShippingReason : undefined,
        shippingFeePayer: needsShippingFee ? cartShippingPayer : undefined,
        shippingStatus: needsShippingFee ? 'pendiente_autorizacion' : 'no_aplica',
      });

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#f1f3f6', '#10b981', '#d64552', '#a855f7'],
        });
      } catch {
        // fallback
      }

      setCompletedOrder(newOrder);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al procesar el pedido.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (completedOrder) {
    const sellerPhoneClean = getCleanWhatsAppPhone(resolvedSeller.phone);
    const itemsText = completedOrder.items
      .map((i: any) => `• ${i.quantity}x ${i.productName} (${formatCOP(i.subtotal)})`)
      .join('%0A');

    const paymentDetailText =
      completedOrder.paymentMethod === 'Pago de Contado Contraentrega'
        ? `💵 *Forma de Pago:* Pago de Contado Contraentrega (Efectivo al recibir).`
        : `💳 *Forma de Pago:* Transferencia Bancaria (Vía Nequi / Daviplata / Banco).`;

    const shippingDetailText =
      completedOrder.shippingFee && completedOrder.shippingFee > 0
        ? `%0A🚚 *Cobro de Envío:* ${formatCOP(completedOrder.shippingFee)} (Pendiente de Autorización - ${completedOrder.shippingReason || 'Margen no cubre flete'})`
        : '';

    const whatsappText =
      `*NUEVO PEDIDO DE CLIENTE - ${completedOrder.id}*%0A%0A` +
      `👤 *Cliente:* ${completedOrder.clientName}%0A` +
      `📞 *Teléfono Cliente:* ${completedOrder.clientPhone}%0A` +
      `📍 *Dirección Envío:* ${completedOrder.clientAddress || 'Por coordinar con Asesor'}%0A%0A` +
      `🏷️ *Asesor Asignado:* ${resolvedSeller.name} (#${resolvedSeller.inviteCode})%0A%0A` +
      `🛍️ *Detalle del Pedido:*%0A${itemsText}%0A%0A` +
      `💰 *Total Productos:* ${formatCOP(completedOrder.totalAmount)}%0A` +
      `${paymentDetailText}${shippingDetailText}`;

    const whatsappUrl = `https://wa.me/${sellerPhoneClean}?text=${whatsappText}`;

    return (
      <div className="max-w-xl mx-auto p-6 sm:p-8 rounded-3xl bg-[#101217] border border-cyan-500/40 text-center space-y-6 shadow-2xl animate-in zoom-in-95">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 inline-block">
            ¡PEDIDO REGISTRADO EXITOSAMENTE!
          </span>
          <h2 className="text-2xl font-black text-white">Orden #{completedOrder.id}</h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
            Tu pedido ha sido asignado a tu asesor <strong className="text-cyan-300 font-bold">{resolvedSeller.name}</strong>. Presiona el botón a continuación para enviar la orden directamente a su WhatsApp y coordinar el envío o pago.
          </p>
        </div>

        <div className="p-4.5 rounded-2xl bg-[#151820] border border-slate-800 text-left text-xs space-y-2.5 shadow-inner">
          <div className="flex justify-between items-center text-slate-400 border-b border-slate-800/80 pb-2">
            <span>Cliente:</span>
            <span className="text-white font-bold">{completedOrder.clientName}</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 border-b border-slate-800/80 pb-2">
            <span>Asesor Comercial:</span>
            <span className="text-cyan-300 font-bold">{resolvedSeller.name} (#{resolvedSeller.inviteCode})</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 border-b border-slate-800/80 pb-2">
            <span>Total Productos:</span>
            <span className="text-emerald-400 font-mono font-bold text-sm">{formatCOP(completedOrder.totalAmount)}</span>
          </div>
          {completedOrder.shippingFee && completedOrder.shippingFee > 0 && (
            <div className="flex justify-between items-center text-amber-300 border-b border-slate-800/80 pb-2">
              <span>Envío / Flete:</span>
              <span className="font-mono font-bold text-xs">
                +{formatCOP(completedOrder.shippingFee)} (Pendiente Autorización)
              </span>
            </div>
          )}
          <div className="flex justify-between items-center text-slate-400">
            <span>Forma de Pago:</span>
            <span className="text-white font-semibold">{completedOrder.paymentMethod}</span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 px-6 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 transition-all cursor-pointer transform hover:scale-[1.01] active:scale-95"
          >
            <MessageSquare className="w-5 h-5 fill-current" />
            <span>Enviar Pedido por WhatsApp a {resolvedSeller.name}</span>
          </a>

          <button
            onClick={() => {
              setCompletedOrder(null);
              if (isAuthenticated) {
                setActiveTab('pedidos');
              } else {
                setActiveTab('productos');
              }
            }}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer border border-slate-700"
          >
            Volver al Catálogo de Productos
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="p-10 sm:p-14 text-center rounded-3xl bg-[#101217] border border-slate-800/80 space-y-5 max-w-md mx-auto shadow-2xl">
        <div className="w-20 h-20 rounded-3xl bg-slate-800/80 border border-slate-700 text-slate-400 mx-auto flex items-center justify-center shadow-inner">
          <ShoppingCart className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">Tu Carrito de Compras está Vacío</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Explora nuestro catálogo público para elegir los productos o soluciones tecnológicas que deseas adquirir.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('productos')}
          className="w-full py-3.5 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-white/10 cursor-pointer"
        >
          <span>Ver Catálogo de Productos</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quick return button to catalog */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTab('productos')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151820] hover:bg-slate-800 border border-slate-700/80 hover:border-cyan-500/50 text-slate-200 hover:text-white font-extrabold text-xs transition-all shadow-md active:scale-95 cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400 group-hover:-translate-x-0.5 transition-transform" />
          <span>← Seguir Comprando (Volver al Catálogo)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Items List & Guarantee or Internal Commissions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#101217] border border-slate-800 shadow-md">
            <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Productos Seleccionados</h2>
              <p className="text-[11px] text-slate-400">{cart.length} {cart.length === 1 ? 'ítem en el carrito' : 'ítems en el carrito'}</p>
            </div>
          </div>
          <button
            onClick={clearCart}
            className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Vaciar Carrito</span>
          </button>
        </div>

        {/* Cart items list */}
        <div className="space-y-3">
          {cart.map(item => (
            <div
              key={item.product.id}
              className="p-3.5 sm:p-4 rounded-2xl bg-[#101217] border border-slate-800 flex items-center justify-between gap-3 sm:gap-4 shadow-sm hover:border-slate-700 transition-all"
            >
              {/* Product Thumbnail */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#151820] border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center">
                {item.product.image ? (
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="w-7 h-7 text-slate-500" />
                )}
              </div>

              {/* Title & info */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30">
                    {item.product.category}{item.product.catalog ? ` · ${item.product.catalog}` : ''}
                  </span>
                  {isAuthenticated && (
                    <span
                      className="inline-block text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                      title="Plan de utilidades asignado a este producto"
                    >
                      {getPlanById(item.product.commissionPlanId).name}
                    </span>
                  )}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white truncate" title={item.product.name}>
                  {item.product.name}
                </h3>
                <div className="text-[11px] font-mono text-slate-400">
                  {formatCOP(item.product.price)} c/u
                </div>
              </div>

              {/* Quantity Stepper & Subtotal */}
              <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                <div className="flex items-center gap-1 p-1 bg-[#151820] rounded-xl border border-slate-800">
                  <button
                    onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Disminuir"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 sm:w-6 text-center text-xs font-mono font-bold text-white">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Aumentar"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right w-20 sm:w-24">
                  <div className="font-mono font-black text-cyan-400 text-xs sm:text-sm">
                    {formatCOP(item.product.price * item.quantity)}
                  </div>
                </div>

                <button
                  onClick={() => removeFromCart(item.product.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Eliminar producto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* TRUST & GUARANTEES CARD FOR GUEST VISITORS (Hidden for internal sellers/admins) */}
        {!isAuthenticated && (
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[#14171f] to-[#0f1117] border border-slate-800/90 space-y-3.5 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Garantía & Atencion Personalizada
                </h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Tu pedido es recibido directamente por tu asesor comercial asignado. Coordinaremos contigo a través de WhatsApp la fecha de envío, método de pago y soporte técnico post-venta.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400 font-semibold">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Despacho Asegurado</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Atención WhatsApp</span>
              </div>
              <div className="flex items-center gap-1.5 col-span-2 sm:col-span-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Garantía Directa</span>
              </div>
            </div>
          </div>
        )}

        {/* LIVE MULTI-LEVEL DISTRIBUTION CARD - ONLY VISIBLE TO LOGGED-IN SELLERS OR ADMIN */}
        {isAuthenticated && (
          <div className="p-5 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-3 shadow-xl">
            <div className="text-xs uppercase font-bold text-cyan-400 tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Reparto Interno de Ganancias (Vista Negocio):</span>
              </span>
              <span className="text-white font-mono bg-slate-900 px-2 py-0.5 rounded text-[11px]">
                {resolvedSeller.name}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {/* Vendedor Directo */}
              <div className="p-2.5 rounded-xl bg-[#0c0e13] border border-cyan-500/30 space-y-0.5">
                <span className="text-cyan-400 block text-[10px] font-bold uppercase truncate" title={preview.directSellerShare.name}>
                  {preview.directSellerShare.name} ({preview.directSellerShare.percentage}%)
                </span>
                <span className="text-[10px] text-slate-400 block">Vendedor Directo</span>
                <span className="font-mono font-bold text-cyan-300 text-sm">
                  +{formatCOP(preview.directSellerShare.amount)}
                </span>
              </div>

              {/* Patrocinador Nivel 1 */}
              <div className="p-2.5 rounded-xl bg-[#0c0e13] border border-emerald-500/30 space-y-0.5">
                <span className="text-emerald-400 block text-[10px] font-bold uppercase truncate" title={preview.level1Share.name}>
                  {preview.level1Share.name} ({preview.level1Share.percentage}%)
                </span>
                <span className="text-[10px] text-slate-400 block">Patrocinador N1</span>
                <span className="font-mono font-bold text-emerald-300 text-sm">
                  +{formatCOP(preview.level1Share.amount)}
                </span>
              </div>

              {/* Patrocinador Nivel 2 */}
              <div className="p-2.5 rounded-xl bg-[#0c0e13] border border-purple-500/30 space-y-0.5">
                <span className="text-purple-400 block text-[10px] font-bold uppercase truncate" title={preview.level2Share.name}>
                  {preview.level2Share.name} ({preview.level2Share.percentage}%)
                </span>
                <span className="text-[10px] text-slate-400 block">Patrocinador N2</span>
                <span className="font-mono font-bold text-purple-300 text-sm">
                  +{formatCOP(preview.level2Share.amount)}
                </span>
              </div>

              {/* Titular / Administrador - Se muestra únicamente al Admin Titular */}
              {currentMember.level === 0 && (
                <div className="p-2.5 rounded-xl bg-[#0c0e13] border border-amber-500/30 space-y-0.5">
                  <span className="text-amber-400 block text-[10px] font-bold uppercase truncate" title={preview.adminShare.name}>
                    {preview.adminShare.name} ({preview.adminShare.percentage}%)
                  </span>
                  <span className="text-[10px] text-slate-400 block">Titular Admin</span>
                  <span className="font-mono font-bold text-amber-300 text-sm">
                    +{formatCOP(preview.adminShare.amount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Checkout Form */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 rounded-3xl bg-[#101217] border border-cyan-500/30 space-y-4 shadow-2xl sticky top-20"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-cyan-400" />
              <span>Finalizar Pedido</span>
            </h2>
            <span className="text-[10px] font-mono bg-cyan-500/10 text-cyan-300 px-2.5 py-1 rounded-full border border-cyan-500/30 font-bold">
              Asesor: {resolvedSeller.name}
            </span>
          </div>

          {/* ASESOR SELECTION SECTION FOR PUBLIC GUEST OR LOGGED IN ADMIN */}
          {!isAuthenticated ? (
            <div className="p-3.5 rounded-2xl bg-[#151820] border border-cyan-500/40 space-y-3">
              <label className="block text-xs font-bold text-cyan-300">
                🤝 ¿Tienes un Asesor / Vendedor de confianza?
              </label>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-200 hover:text-white">
                  <input
                    type="radio"
                    name="hasSponsorRadio"
                    checked={hasSponsor}
                    onChange={() => setHasSponsor(true)}
                    className="accent-cyan-400 w-4 h-4 cursor-pointer"
                  />
                  <span>Sí, seleccionar mi Asesor de confianza</span>
                </label>

                {hasSponsor && (
                  <div className="pl-6 space-y-2 pt-1">
                    <select
                      value={selectedSellerId}
                      onChange={handleSellerSelect}
                      className="w-full px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 font-semibold"
                    >
                      {members
                        .filter(m => m.status === 'ACTIVO')
                        .map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.inviteCode}) — {m.level === 0 ? 'Admin Tienda Principal' : `Asesor Nivel ${m.level}`}
                          </option>
                        ))}
                    </select>

                    {resolvedSeller && (
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Asesor seleccionado: {resolvedSeller.name} (#{resolvedSeller.inviteCode})</span>
                      </div>
                    )}
                  </div>
                )}

                <label className="flex items-center gap-2.5 cursor-pointer text-slate-200 hover:text-white">
                  <input
                    type="radio"
                    name="hasSponsorRadio"
                    checked={!hasSponsor}
                    onChange={() => {
                      setHasSponsor(false);
                      const admin = members.find(m => m.level === 0) || members[0];
                      setSelectedSellerId(admin.id);
                    }}
                    className="accent-cyan-400 w-4 h-4 cursor-pointer"
                  />
                  <span>No tengo asesor (Asignar Tienda Principal automáticamente)</span>
                </label>
              </div>
            </div>
          ) : isAdmin ? (
            <div className="p-3.5 rounded-2xl bg-[#151820] border border-cyan-500/40 space-y-2">
              <label className="block text-xs font-bold text-cyan-300 flex items-center justify-between">
                <span>👤 Vendedor de la Venta (Asignación Admin):</span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  {resolvedSeller.name} ({resolvedSeller.level === 0 ? 'Titular' : `Nivel ${resolvedSeller.level}`})
                </span>
              </label>
              <select
                value={selectedSellerId}
                onChange={handleSellerSelect}
                className="w-full px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 font-bold"
              >
                {members
                  .filter(m => m.status === 'ACTIVO')
                  .map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.level === 0 ? 'Titular Admin' : `Nivel ${m.level} - #${m.affiliateNumber}`})
                    </option>
                  ))}
              </select>
            </div>
          ) : null}

          {/* Form Inputs */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Nombre Completo / Empresa *</span>
            </label>
            <input
              type="text"
              required
              value={clientName}
              onChange={e => setClientName(e.target.value)}
              placeholder="Ej. María Rodríguez"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-cyan-400" />
              <span>Teléfono / WhatsApp de Contacto *</span>
            </label>
            <input
              type="tel"
              required
              value={clientPhone}
              onChange={e => setClientPhone(e.target.value)}
              placeholder="+57 312 000 0000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>Dirección de Envío y Ciudad</span>
            </label>
            <input
              type="text"
              value={clientAddress}
              onChange={e => setClientAddress(e.target.value)}
              placeholder="Cra 10 # 20-30, Ciudad"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
            />
          </div>

          {/* OPCIONAL: Cobro de Envío / Flete por Margen Ajustado o Causa Fortuita */}
          <div className="p-3.5 rounded-2xl bg-[#151820] border border-slate-800 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={needsShippingFee}
                onChange={e => setNeedsShippingFee(e.target.checked)}
                className="accent-amber-400 w-4 h-4 mt-0.5 cursor-pointer rounded"
              />
              <div>
                <span className="font-bold text-slate-200 hover:text-white flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-amber-400" />
                  <span>¿Requiere cobro de envío / flete por margen ajustado?</span>
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  Marca esta opción si el producto no da el margen para cubrir el domicilio gratuito o requiere flete especial.
                </span>
              </div>
            </label>

            {needsShippingFee && (
              <div className="pt-2.5 border-t border-slate-800 space-y-2 pl-6 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Valor estimado de envío / flete ($ COP)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono font-bold text-xs">$</span>
                    <input
                      type="number"
                      min="1000"
                      step="500"
                      value={cartShippingFee}
                      onChange={e => setCartShippingFee(Number(e.target.value))}
                      className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-[#0c0e13] border border-slate-700 text-white font-mono text-xs outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Motivo o justificación:
                  </label>
                  <select
                    value={cartShippingReason}
                    onChange={e => setCartShippingReason(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-slate-700 text-white text-xs outline-none focus:border-amber-400"
                  >
                    <option value="Margen ajustado del producto (no cubre costo de domicilio)">
                      Margen ajustado del producto (no cubre costo de domicilio)
                    </option>
                    <option value="Destino fuera de la zona de cobertura local estándar">
                      Destino fuera de la zona de cobertura local estándar
                    </option>
                    <option value="Envío por transportadora nacional con costo obligatorio">
                      Envío por transportadora nacional con costo obligatorio
                    </option>
                    <option value="Causa fortuita / flete especial">
                      Causa fortuita / flete especial
                    </option>
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                  ℹ️ El pedido se registrará con estado <strong>"Pendiente de Autorización de Envío"</strong> para ser aprobado antes de despacharlo.
                </div>
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
              <span>Forma de Pago Preferida *</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPaymentMethod('Transferencia Bancaria')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  paymentMethod === 'Transferencia Bancaria'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-md shadow-white/5 font-bold'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span>💳 Transferencia</span>
                </div>
                <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                  Nequi, Daviplata o Banco
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('Pago de Contado Contraentrega')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  paymentMethod === 'Pago de Contado Contraentrega'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md shadow-amber-500/10 font-bold'
                    : 'bg-[#151820] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span>💵 Contraentrega</span>
                </div>
                <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                  Efectivo al recibir
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Notas u Observaciones
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Indicaciones especiales para la entrega..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#151820] border border-slate-700 text-white text-xs outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-1.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Subtotal & Total Summary */}
          <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span>Subtotal del Pedido:</span>
              <span className="font-mono text-white">{formatCOP(totalAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Envío:</span>
              </span>
              {needsShippingFee ? (
                <span className="text-amber-300 font-mono font-semibold">
                  +{formatCOP(cartShippingFee)} (Por Autorizar)
                </span>
              ) : (
                <span className="text-cyan-300">A coordinar con Asesor</span>
              )}
            </div>
            <div className="flex items-center justify-between text-base font-black text-white pt-2 border-t border-slate-800/80">
              <span>Total a Pagar:</span>
              <span className="text-cyan-400 font-mono text-lg">{formatCOP(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 px-6 rounded-xl bg-[#b42b38] hover:bg-[#c83543] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-xs uppercase tracking-wider transition-all shadow-xl shadow-[#b42b38]/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer transform hover:scale-[1.01]"
          >
            <Send className="w-4 h-4 text-white" />
            <span>Confirmar Pedido y Enviar</span>
          </button>
        </form>
      </div>
    </div>
  </div>
  );
};

