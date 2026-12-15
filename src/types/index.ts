export type HierarchyLevel = 0 | 1 | 2 | 3 | 4;
// 0 = Dueño / Administrador Titular de la App (3% comisión administrador propietario)
// 1 = Vendedor Nivel 1 (6% sobre ventas de su primera línea)
// 2 = Vendedor Nivel 2 (3% sobre ventas de su segunda línea)
// Ventas Directas = 10% de utilidad por venta propia
// Gastos de Envío y Costos de Transferencia = 3%

export type NavTab =
  | 'inicio'
  | 'arbol'
  | 'productos'
  | 'carrito'
  | 'pedidos'
  | 'ingresos'
  | 'billetera'
  | 'reportes'
  | 'invitar'
  | 'perfil';

export type WalletType = 'NEQUI' | 'DAVIPLATA' | 'BRE-B';

export interface BankAccountDetails {
  walletType: WalletType;
  accountNumberOrEmail: string; // Número de celular o correo electrónico registrado
  holderName: string;
  documentId?: string;
  bankName?: string;
  accountType?: string;
  accountNumber?: string;
}

export type MemberStatus = 'ACTIVO' | 'SUSPENDIDO' | 'RETIRADO' | 'ELIMINADO';

export interface Member {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  affiliateNumber: string; // Número único numérico (ej. 1001, 2001, 3001)
  inviteCode: string; // Código alfanumérico (ej. DG-1001)
  level: HierarchyLevel;
  levelLabel: string;
  profitPercentage: number; // 10% ventas directas, 6% L1, 3% L2, 3% Admin
  sponsorId: string | null;
  sponsorName: string;
  sponsorNumber?: string;
  joinedAt: string;
  availableBalance: number;
  totalEarned: number;
  totalSalesGenerated: number;
  directSalesCount: number;
  status: MemberStatus;
  bankInfo: BankAccountDetails;
  // Campos de coordinación administrativa y auditoría de desvinculación
  formerSponsorId?: string | null;
  formerSponsorName?: string;
  formerSponsorNumber?: string;
  retiredAt?: string;
  retiredByMemberId?: string;
  retiredByMemberName?: string;
  retiredReason?: string;
  recoveryParentName?: string; // Nombre del padre o madre para recuperación de clave
}

export interface ProfitDistribution {
  directSellerShare: { memberId: string; name: string; percentage: number; amount: number }; // 10%
  level1Share: { memberId: string; name: string; percentage: number; amount: number }; // 6%
  level2Share: { memberId: string; name: string; percentage: number; amount: number }; // 3%
  adminShare: { memberId: string; name: string; percentage: number; amount: number }; // 3%
  shippingTransferShare: { percentage: number; amount: number }; // 3%
  baseCost: number; // 75%
  totalAmount: number;
}

export interface ProfitRatesConfig {
  directSeller: number;
  level1: number;
  level2: number;
  admin: number;
  shippingTransfer: number;
}

export interface CommissionPlan {
  id: string;
  name: string;
  description?: string;
  rates: ProfitRatesConfig;
}

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface ProductCatalog {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: 'Software POS' | 'Facturación' | 'Hardware' | 'Cloud' | 'Servicios' | string;
  catalog?: string; // Catálogo / línea específica dentro de la categoría (ej. 'Lociones Caballero', 'Lociones Dama')
  description: string;
  price: number; // Precio Público de Venta
  wholesalePrice?: number; // Precio Especial para Afiliados / Consumo Propio (Descuento Vendedor)
  stock: number;
  image?: string;
  sku: string;
  sourceUrl?: string;
  features?: string[];
  commissionPlanId?: string; // Plan de utilidades asignado al producto (ej. 'plan-1', 'plan-2')
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
  purchaseType?: 'public' | 'wholesale'; // Indica si es venta a público o consumo propio de vendedor
}

export interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
  commissionPlanId?: string;
  commissionPlanName?: string;
}

export type ShippingFeeStatus = 'no_aplica' | 'pendiente_autorizacion' | 'autorizado' | 'rechazado';

export interface Order {
  id: string;
  date: string;
  clientName: string;
  clientPhone: string;
  clientAddress?: string;
  items: OrderItem[];
  totalAmount: number;
  sellerId: string;
  sellerName: string;
  sellerPhone?: string;
  sellerLevel: HierarchyLevel;
  status: 'Entregado' | 'En proceso' | 'Pendiente' | 'Despachado' | 'Recibido a Satisfacción' | 'Anulado';
  distribution: ProfitDistribution;
  notes?: string;
  paymentMethod?: 'Transferencia Bancaria' | 'Pago de Contado Contraentrega' | string;
  adminReceivedMessage?: string;
  adminDispatchedMessage?: string;
  courierCompany?: string; // Ej. Servientrega, Interrapidísimo, Envía, DHL, etc.
  trackingNumber?: string; // Número de guía de despacho registrado por el administrador
  receivedByCustomer?: boolean;
  receivedAt?: string;

  // Notificación de Transferencia / Comprobante
  transferProofSent?: boolean;
  transferProofSentAt?: string;

  // Gestión de Envío / Flete Adicional por Margen o Causa Fortuita
  shippingFee?: number; // Costo adicional de envío/flete
  shippingReason?: string; // Motivo o justificación del cobro
  shippingFeePayer?: 'cliente' | 'vendedor'; // Quien asume el flete
  shippingStatus?: ShippingFeeStatus; // Estado de autorización
  shippingRequestedAt?: string;
  shippingAuthorizedAt?: string;
  shippingAuthorizedBy?: string;
  shippingRejectionReason?: string;
}

export type WithdrawalStatus = 'En Espera' | 'Pendiente' | 'Aprobado' | 'Rechazado';

export interface WithdrawalRequest {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;
  date: string;
  status: WithdrawalStatus;
  bankInfo: string;
  category?: 'Ganancias del Día' | 'Saldo Acumulado' | string;
  referenceNumber?: string;
  processedAt?: string;
  rejectionReason?: string;
  promotedToFormalAt?: string;
}
