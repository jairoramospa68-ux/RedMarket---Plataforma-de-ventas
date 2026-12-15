import { Member, ProductItem, ProductCategory, Order, WithdrawalRequest } from '../types';

export const INITIAL_CATEGORIES: ProductCategory[] = [
  {
    id: 'cat-moda',
    name: 'Moda',
    description: 'Ropa, calzado y accesorios de moda.',
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'cat-hogar',
    name: 'Hogar',
    description: 'Artículos para el hogar y decoración.',
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'cat-tecnologia',
    name: 'Tecnología',
    description: 'Gadgets, accesorios y dispositivos.',
    createdAt: '2026-01-01T00:00:00Z',
  },
];

export const INITIAL_PRODUCTS: ProductItem[] = [];

export const INITIAL_MEMBERS: Member[] = [
  {
    id: 'member-admin',
    name: 'Titular',
    email: 'jairoramospa68@gmail.com',
    password: '123',
    phone: '+57 312 524 1200',
    affiliateNumber: '1001',
    inviteCode: 'DG-ADMIN',
    level: 0,
    levelLabel: 'Titular',
    profitPercentage: 3,
    sponsorId: null,
    sponsorName: 'Propietario de la Plataforma',
    sponsorNumber: null as any,
    joinedAt: '2026-01-01T00:00:00Z',
    availableBalance: 0,
    totalEarned: 0,
    totalSalesGenerated: 0,
    directSalesCount: 0,
    status: 'ACTIVO',
    bankInfo: {
      walletType: 'NEQUI',
      accountNumberOrEmail: '312 524 1200',
      holderName: 'Administrador Titular',
      documentId: 'CC 79.482.910',
      bankName: 'NEQUI',
      accountType: 'Billetera Digital',
      accountNumber: '3125241200',
    },
  },
];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_WITHDRAWALS: WithdrawalRequest[] = [];
