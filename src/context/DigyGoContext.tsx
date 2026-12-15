import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, setDoc, updateDoc, doc, writeBatch, deleteDoc, getDocFromServer, getDocs } from 'firebase/firestore';
import {
  Member,
  ProductItem,
  ProductCategory,
  ProductCatalog,
  CartItem,
  Order,
  WithdrawalRequest,
  ProfitDistribution,
  ProfitRatesConfig,
  CommissionPlan,
  HierarchyLevel,
  NavTab,
} from '../types';
import {
  INITIAL_MEMBERS,
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_WITHDRAWALS,
} from '../data/initialData';
import { roundTo50 } from '../utils/currency';

export const DEFAULT_PROFIT_RATES: ProfitRatesConfig = {
  directSeller: 10,
  level1: 6,
  level2: 3,
  admin: 3,
  shippingTransfer: 3,
};

export const DEFAULT_COMMISSION_PLANS: CommissionPlan[] = [
  {
    id: 'plan-1',
    name: 'Plan 1',
    description: 'Mercancía estándar (25% distribuible)',
    rates: {
      directSeller: 10,
      level1: 6,
      level2: 3,
      admin: 3,
      shippingTransfer: 3,
    },
  },
  {
    id: 'plan-2',
    name: 'Plan 2',
    description: 'Mercancía margen reducido (15% distribuible)',
    rates: {
      directSeller: 6,
      level1: 3,
      level2: 2,
      admin: 2,
      shippingTransfer: 2,
    },
  },
];

export const DEFAULT_MAX_REFERRALS_PER_SELLER = 2;

const sanitizeForFirestore = <T,>(data: T): T => JSON.parse(JSON.stringify(data));

interface DigyGoContextType {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  isAuthenticated: boolean;
  members: Member[];
  currentMember: Member;
  authenticatedMember: Member;
  isAdmin: boolean;
  isImpersonating: boolean;
  returnToAdmin: () => void;
  products: ProductItem[];
  categories: ProductCategory[];
  catalogs: ProductCatalog[];
  cart: CartItem[];
  orders: Order[];
  withdrawals: WithdrawalRequest[];
  profitRates: ProfitRatesConfig;
  updateProfitRates: (newRates: ProfitRatesConfig) => { success: boolean; message: string };
  resetProfitRates: () => { success: boolean; message: string };
  commissionPlans: CommissionPlan[];
  getPlanById: (planId?: string) => CommissionPlan;
  saveCommissionPlan: (plan: CommissionPlan) => { success: boolean; message: string };
  deleteCommissionPlan: (planId: string) => { success: boolean; message: string };
  resetCommissionPlans: () => { success: boolean; message: string };
  maxReferralsPerSeller: number | null;
  updateMaxReferralsPerSeller: (limit: number | null) => { success: boolean; message: string };
  getActiveDirectReferralsCount: (memberId: string) => number;
  // Actions
  login: (emailOrNumber: string, password?: string) => { success: boolean; error?: string };
  logout: () => void;
  switchMember: (memberId: string) => void;
  addToCart: (product: ProductItem, quantity?: number, purchaseType?: 'public' | 'wholesale') => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  calculateProfitPreview: (amount: number, sellerId?: string, items?: CartItem[]) => ProfitDistribution;
  checkoutCart: (params: {
    clientName: string;
    clientPhone: string;
    clientAddress?: string;
    notes?: string;
    paymentMethod?: 'Transferencia Bancaria' | 'Pago de Contado Contraentrega' | string;
    sellerId?: string;
    shippingFee?: number;
    shippingReason?: string;
    shippingFeePayer?: 'cliente' | 'vendedor';
    shippingStatus?: Order['shippingStatus'];
  }) => Order;
  requestShippingFee: (params: {
    orderId: string;
    shippingFee: number;
    shippingReason: string;
    shippingFeePayer?: 'cliente' | 'vendedor';
  }) => { success: boolean; error?: string };
  respondShippingFee: (params: {
    orderId: string;
    authorized: boolean;
    reason?: string;
    responderName?: string;
  }) => { success: boolean; error?: string };
  notifyTransferProof: (orderId: string) => { success: boolean; error?: string };
  createDemoOrder: (params?: { withShippingFee?: boolean; customClient?: string }) => Order;
  requestWithdrawal: (
    amount: number,
    bankInfo: string,
    targetMemberId?: string,
    category?: 'Ganancias del Día' | 'Saldo Acumulado' | string
  ) => { success: boolean; error?: string; withdrawalId?: string };
  promoteWithdrawalToFormal: (withdrawalId: string) => { success: boolean; error?: string };
  promoteAllWaitingToFormal: () => { success: boolean; count: number };
  approveWithdrawal: (withdrawalId: string, referenceNumber?: string) => { success: boolean; error?: string };
  rejectWithdrawal: (withdrawalId: string, reason?: string) => { success: boolean; error?: string };
  deleteWithdrawal: (
    withdrawalId: string,
    options?: { refundBalance?: boolean }
  ) => { success: boolean; error?: string };
  deleteWithdrawalsBatch: (withdrawalIds: string[]) => { success: boolean; count: number };
  updateOrderStatus: (
    orderId: string,
    status: Order['status'],
    message?: string,
    courierCompany?: string,
    trackingNumber?: string
  ) => void;
  deleteOrder: (orderId: string) => void;
  clearOrdersByTimeframe: (timeframe: 'day' | 'week' | 'all') => number;
  toggleMemberStatus: (memberId: string) => void;
  deleteMemberFromNetwork: (
    memberId: string,
    details?: { retiredByMemberId?: string; retiredByMemberName?: string; reason?: string }
  ) => { success: boolean; error?: string };
  reactivateMember: (
    memberId: string,
    newSponsorId?: string
  ) => { success: boolean; error?: string };
  purgeMemberFromDatabase: (memberId: string) => { success: boolean; error?: string };
  registerMemberWithNumber: (params: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    documentId?: string;
    recoveryParentName?: string;
    sponsorCodeOrNumber?: string;
  }) => { success: boolean; member?: Member; error?: string };
  findSponsorByCodeOrNumber: (input: string) => Member | null;
  findMemberByIdentifier: (input: string) => Member | null;
  resetMemberPassword: (
    identifier: string,
    newPassword: string
  ) => { success: boolean; message?: string; error?: string; member?: Member };
  getVisibleTreeForMember: (memberId: string) => {
    admin: Member | null;
    level1: Member[];
    level2: Member[];
    level3: Member[];
    isFullTree: boolean;
  };
  getDownlineMemberIds: (memberId: string) => string[];
  // Product management actions
  addProduct: (product: Omit<ProductItem, 'id'>) => ProductItem;
  updateProduct: (id: string, updated: Partial<ProductItem>) => void;
  deleteProduct: (id: string) => void;
  importProducts: (products: (Omit<ProductItem, 'id'> | ProductItem)[]) => number;
  resetProducts: () => void;
  // Category & Catalog management actions
  addCategory: (name: string, description?: string) => { success: boolean; error?: string; category?: ProductCategory };
  updateCategory: (id: string, name: string, description?: string) => { success: boolean; error?: string };
  deleteCategory: (id: string) => { success: boolean; error?: string };
  addCatalog: (categoryName: string, name: string, description?: string) => { success: boolean; error?: string; catalog?: ProductCatalog };
  updateCatalog: (id: string, name: string, description?: string) => { success: boolean; error?: string };
  deleteCatalog: (id: string) => { success: boolean; error?: string };
  updateProfile: (updated: Partial<Member>) => void;
  resetToDemo: () => void;
  selectiveResetData: (options: {
    resetMoneyBalances?: boolean;
    clearSalesOrders?: boolean;
    clearWithdrawalsHistory?: boolean;
    clearProductsCatalog?: boolean;
    resetSellersNetwork?: boolean;
  }) => Promise<{ success: boolean; message: string }>;
  restoreFromBackupJSON: (payload: unknown) => Promise<{
    success: boolean;
    message: string;
    counts?: {
      products: number;
      categories: number;
      catalogs?: number;
      members: number;
      orders: number;
      withdrawals: number;
      profitRates: boolean;
    };
  }>;
}

const DigyGoContext = createContext<DigyGoContextType | undefined>(undefined);

const STORAGE_KEY = 'digygo_portal_v6';

export const DigyGoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('inicio');

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_isAuth`) === 'true';
  });

  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_members`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map((m: Member) => {
          if (m.level === 0 || m.id === 'member-admin') {
            return {
              ...m,
              phone: '+57 312 524 1200',
              bankInfo: {
                ...m.bankInfo,
                accountNumberOrEmail: '312 524 1200',
                accountNumber: '3125241200',
              },
            };
          }
          // Normalize any previously saved ELIMINADO or Pedro Salas to RETIRADO with former sponsor metadata
          if (m.id === 'member-l2-pedro-salas') {
            return {
              ...m,
              status: 'RETIRADO' as const,
              formerSponsorId: m.formerSponsorId || 'member-l1-carlos',
              formerSponsorName: m.formerSponsorName || 'Carlos Ramírez (Nivel 1)',
              formerSponsorNumber: m.formerSponsorNumber || '2001',
              retiredAt: m.retiredAt || '2026-03-28T16:20:00Z',
              retiredByMemberId: m.retiredByMemberId || 'member-l1-carlos',
              retiredByMemberName: m.retiredByMemberName || 'Carlos Ramírez',
              retiredReason: m.retiredReason || 'Desvinculado por su patrocinador de primera línea Carlos Ramírez',
            };
          }
          if (m.status === 'ELIMINADO') {
            return {
              ...m,
              status: 'RETIRADO' as const,
              retiredAt: m.retiredAt || new Date().toISOString(),
              retiredByMemberName: m.retiredByMemberName || 'Patrocinador',
              retiredReason: m.retiredReason || 'Desvinculado de la red',
            };
          }
          return m;
        });
      }
      return INITIAL_MEMBERS;
    } catch {
      return INITIAL_MEMBERS;
    }
  });

  const [products, setProducts] = useState<ProductItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_products`);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure wholesale prices exist for demo products
        return parsed.map((p: ProductItem) => ({
          ...p,
          wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
        }));
      }
      return INITIAL_PRODUCTS.map(p => ({
        ...p,
        wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
      }));
    } catch {
      return INITIAL_PRODUCTS.map(p => ({
        ...p,
        wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
      }));
    }
  });

  const [categories, setCategories] = useState<ProductCategory[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_categories`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      return INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  const [catalogs, setCatalogs] = useState<ProductCatalog[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_catalogs`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_cart`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_orders`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (o: Order) =>
              !['PED-2026-101', 'PED-2026-102', 'PED-2026-103'].includes(o.id) &&
              o.clientName !== 'Andrés Mendoza (Cliente Demo)'
          );
        }
      }
      return INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_withdrawals`);
      return saved ? JSON.parse(saved) : INITIAL_WITHDRAWALS;
    } catch {
      return INITIAL_WITHDRAWALS;
    }
  });

  // Keep localStorage in sync with withdrawals
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_withdrawals`, JSON.stringify(withdrawals));
  }, [withdrawals]);

  // Real-time Firestore sync for withdrawals
  useEffect(() => {
    let isInitial = true;
    const unsub = onSnapshot(collection(db, 'withdrawals'), (snapshot) => {
      if (!snapshot.empty) {
        const firestoreList = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        }) as WithdrawalRequest);
        setWithdrawals(
          firestoreList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        );
      } else if (isInitial) {
        isInitial = false;
        console.log('Seeding initial demo withdrawals to Firestore...');
        INITIAL_WITHDRAWALS.forEach(w => {
          setDoc(doc(db, 'withdrawals', w.id), sanitizeForFirestore(w)).catch(() => {});
        });
      } else {
        setWithdrawals([]);
      }
    }, (error) => {
      console.warn('Firestore real-time sync notification:', error);
    });

    return () => unsub();
  }, []);

  // Real-time Firestore sync for orders (no demo auto-seeding)
  useEffect(() => {
    const DEMO_ORDER_IDS = new Set(['PED-2026-101', 'PED-2026-102', 'PED-2026-103']);
    const unsub = onSnapshot(
      collection(db, 'orders'),
      snapshot => {
        if (!snapshot.empty) {
          const alreadyPurged = localStorage.getItem(`${STORAGE_KEY}_demo_orders_purged_v1`) === 'true';
          const firestoreList = snapshot.docs.map(
            docSnap =>
              ({
                ...docSnap.data(),
                id: docSnap.id,
              } as Order)
          );

          const isDemoDoc = (o: Order) =>
            DEMO_ORDER_IDS.has(o.id) || o.clientName === 'Andrés Mendoza (Cliente Demo)';

          if (!alreadyPurged) {
            const demoDocs = firestoreList.filter(isDemoDoc);
            demoDocs.forEach(demoDoc => {
              deleteDoc(doc(db, 'orders', demoDoc.id)).catch(() => {});
            });
            localStorage.setItem(`${STORAGE_KEY}_demo_orders_purged_v1`, 'true');
            const realOrders = firestoreList.filter(o => !isDemoDoc(o));
            setOrders(
              realOrders.sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
              )
            );
          } else {
            setOrders(
              firestoreList.sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
              )
            );
          }
        } else {
          localStorage.setItem(`${STORAGE_KEY}_demo_orders_purged_v1`, 'true');
          setOrders([]);
        }
      },
      error => {
        console.warn('Firestore orders sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  // Real-time Firestore sync for products
  useEffect(() => {
    let isInitial = true;
    const unsub = onSnapshot(
      collection(db, 'products'),
      snapshot => {
        if (!snapshot.empty) {
          isInitial = false;
          const firestoreList = snapshot.docs.map(
            doc =>
              ({
                ...doc.data(),
                id: doc.id,
              } as ProductItem)
          );
          setProducts(firestoreList);
        } else if (isInitial) {
          isInitial = false;
          INITIAL_PRODUCTS.forEach(p => {
            const prodToSave = {
              ...p,
              wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
            };
            setDoc(doc(db, 'products', p.id), prodToSave).catch(() => {});
          });
        } else {
          setProducts([]);
        }
      },
      error => {
        console.warn('Firestore products sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  // Startup Firestore connectivity verification
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error('Please check your Firebase configuration.');
        }
      }
    }
    testConnection();
  }, []);

  // Real-time Firestore sync for product categories
  useEffect(() => {
    let isInitial = true;
    const unsub = onSnapshot(
      collection(db, 'categories'),
      snapshot => {
        if (!snapshot.empty) {
          isInitial = false;
          const firestoreCats = snapshot.docs.map(
            docItem =>
              ({
                ...docItem.data(),
                id: docItem.id,
              } as ProductCategory)
          );
          setCategories(
            firestoreCats.sort((a, b) => a.name.localeCompare(b.name, 'es'))
          );
        } else if (isInitial) {
          isInitial = false;
          INITIAL_CATEGORIES.forEach(cat => {
            setDoc(doc(db, 'categories', cat.id), sanitizeForFirestore(cat)).catch(() => {});
          });
        } else {
          setCategories([]);
        }
      },
      error => {
        console.warn('Firestore categories sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  // Real-time Firestore sync for product catalogs (sub-divisions inside general categories)
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'catalogs'),
      snapshot => {
        if (!snapshot.empty) {
          const firestoreCatalogs = snapshot.docs.map(
            docItem =>
              ({
                ...docItem.data(),
                id: docItem.id,
              } as ProductCatalog)
          );
          setCatalogs(
            firestoreCatalogs.sort((a, b) => a.name.localeCompare(b.name, 'es'))
          );
        } else {
          setCatalogs([]);
        }
      },
      error => {
        console.warn('Firestore catalogs sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  // Real-time Firestore sync for members
  useEffect(() => {
    let isInitial = true;
    const unsub = onSnapshot(
      collection(db, 'members'),
      snapshot => {
        if (!snapshot.empty) {
          const firestoreMembers = snapshot.docs.map(
            doc =>
              ({
                ...doc.data(),
                id: doc.id,
              } as Member)
          );
          // Guarantee that the Administrator (Jairo Ramos, level 0) is always present
          const hasAdmin = firestoreMembers.some(
            m => m.level === 0 || m.id === 'member-admin' || m.email?.toLowerCase() === 'jairoramospa68@gmail.com'
          );
          if (!hasAdmin) {
            firestoreMembers.unshift(INITIAL_MEMBERS[0]);
          }
          setMembers(firestoreMembers);
        } else if (isInitial) {
          isInitial = false;
          INITIAL_MEMBERS.forEach(m => {
            const clean = JSON.parse(JSON.stringify(m));
            setDoc(doc(db, 'members', m.id), clean).catch(() => {});
          });
        }
      },
      error => {
        console.warn('Firestore members sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  const [authenticatedMemberId, setAuthenticatedMemberId] = useState<string>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_authId`) || 'member-admin';
  });

  const [currentMemberId, setCurrentMemberId] = useState<string>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_currentId`) || 'member-admin';
  });

  const [profitRates, setProfitRates] = useState<ProfitRatesConfig>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_profitRates`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          directSeller: typeof parsed.directSeller === 'number' ? parsed.directSeller : DEFAULT_PROFIT_RATES.directSeller,
          level1: typeof parsed.level1 === 'number' ? parsed.level1 : DEFAULT_PROFIT_RATES.level1,
          level2: typeof parsed.level2 === 'number' ? parsed.level2 : DEFAULT_PROFIT_RATES.level2,
          admin: typeof parsed.admin === 'number' ? parsed.admin : DEFAULT_PROFIT_RATES.admin,
          shippingTransfer: typeof parsed.shippingTransfer === 'number' ? parsed.shippingTransfer : DEFAULT_PROFIT_RATES.shippingTransfer,
        };
      }
    } catch {}
    return DEFAULT_PROFIT_RATES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_profitRates`, JSON.stringify(profitRates));
    } catch {}
  }, [profitRates]);

  // Real-time Firestore sync for profitRates (settings/profitRates)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'profitRates'),
      snapshot => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setProfitRates({
            directSeller: typeof data.directSeller === 'number' ? data.directSeller : DEFAULT_PROFIT_RATES.directSeller,
            level1: typeof data.level1 === 'number' ? data.level1 : DEFAULT_PROFIT_RATES.level1,
            level2: typeof data.level2 === 'number' ? data.level2 : DEFAULT_PROFIT_RATES.level2,
            admin: typeof data.admin === 'number' ? data.admin : DEFAULT_PROFIT_RATES.admin,
            shippingTransfer: typeof data.shippingTransfer === 'number' ? data.shippingTransfer : DEFAULT_PROFIT_RATES.shippingTransfer,
          });
        }
      },
      error => {
        console.warn('Firestore profitRates sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  const [commissionPlans, setCommissionPlans] = useState<CommissionPlan[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_commissionPlans`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return [
      {
        ...DEFAULT_COMMISSION_PLANS[0],
        rates: profitRates,
      },
      DEFAULT_COMMISSION_PLANS[1],
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(commissionPlans));
    } catch {}
  }, [commissionPlans]);

  // Real-time Firestore sync for commissionPlans (settings/commissionPlans)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'commissionPlans'),
      snapshot => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (Array.isArray(data.plans) && data.plans.length > 0) {
            setCommissionPlans(data.plans as CommissionPlan[]);
            const firstPlan = data.plans.find((p: CommissionPlan) => p.id === 'plan-1') || data.plans[0];
            if (firstPlan?.rates) {
              setProfitRates(firstPlan.rates);
            }
          }
        }
      },
      error => {
        console.warn('Firestore commissionPlans sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  const [maxReferralsPerSeller, setMaxReferralsPerSeller] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_maxReferralsPerSeller`);
      if (saved === 'null') return null;
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed >= 1) return parsed;
      }
    } catch {}
    return DEFAULT_MAX_REFERRALS_PER_SELLER;
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_KEY}_maxReferralsPerSeller`,
        maxReferralsPerSeller === null ? 'null' : String(maxReferralsPerSeller)
      );
    } catch {}
  }, [maxReferralsPerSeller]);

  // Real-time Firestore sync for referralControl (settings/referralControl)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'referralControl'),
      snapshot => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.maxReferralsPerSeller === null) {
            setMaxReferralsPerSeller(null);
          } else if (
            typeof data.maxReferralsPerSeller === 'number' &&
            Number.isFinite(data.maxReferralsPerSeller) &&
            data.maxReferralsPerSeller >= 1
          ) {
            setMaxReferralsPerSeller(Math.floor(data.maxReferralsPerSeller));
          }
        }
      },
      error => {
        console.warn('Firestore referralControl sync notification:', error);
      }
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_isAuth`, isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_members`, JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_categories`, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_catalogs`, JSON.stringify(catalogs));
  }, [catalogs]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_cart`, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_authId`, authenticatedMemberId);
  }, [authenticatedMemberId]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_currentId`, currentMemberId);
  }, [currentMemberId]);

  const authenticatedMember =
    members.find(m => m.id === authenticatedMemberId) ||
    members.find(m => m.level === 0) ||
    members.find(m => m.id === 'member-admin') ||
    INITIAL_MEMBERS[0];

  const currentMember =
    members.find(m => m.id === currentMemberId) ||
    authenticatedMember;

  const isAdmin =
    authenticatedMember.level === 0 ||
    authenticatedMember.id === 'member-admin' ||
    authenticatedMember.email?.toLowerCase() === 'jairoramospa68@gmail.com';

  const isImpersonating = isAdmin && currentMember.id !== authenticatedMember.id;

  const returnToAdmin = () => {
    setCurrentMemberId(authenticatedMember.id);
  };

  const findSponsorByCodeOrNumber = (input: string): Member | null => {
    const clean = input.trim().toUpperCase();
    if (!clean) return null;
    return (
      members.find(
        m =>
          m.affiliateNumber === clean ||
          m.inviteCode.toUpperCase() === clean ||
          m.email.toLowerCase() === input.trim().toLowerCase()
      ) || null
    );
  };

  const findMemberByIdentifier = (input: string): Member | null => {
    const clean = input.trim().toLowerCase();
    if (!clean) return null;
    const cleanUpper = input.trim().toUpperCase();
    const cleanDigits = input.replace(/\D/g, '');

    return (
      members.find(m => {
        if (m.id.toLowerCase() === clean) return true;
        if (m.email.toLowerCase() === clean) return true;
        if (m.affiliateNumber.toLowerCase() === clean) return true;
        if (m.inviteCode.toUpperCase() === cleanUpper) return true;
        if (cleanDigits && m.phone && m.phone.replace(/\D/g, '').includes(cleanDigits)) return true;
        return false;
      }) || null
    );
  };

  const resetMemberPassword = (
    identifier: string,
    newPassword: string
  ): { success: boolean; message?: string; error?: string; member?: Member } => {
    const found = findMemberByIdentifier(identifier);
    if (!found) {
      return {
        success: false,
        error: `No se encontró ningún vendedor registrado con "${identifier}". Verifica el correo o número de afiliado.`,
      };
    }

    if (!newPassword || newPassword.trim().length < 4) {
      return {
        success: false,
        error: 'La contraseña debe contener al menos 4 caracteres.',
      };
    }

    const updatedPassword = newPassword.trim();

    setMembers(prev =>
      prev.map(m => (m.id === found.id ? { ...m, password: updatedPassword } : m))
    );

    const updatedMember = { ...found, password: updatedPassword };

    // Sync to Firestore
    setDoc(doc(db, 'members', found.id), sanitizeForFirestore(updatedMember)).catch(err => {
      console.warn('Firestore member password update warning:', err);
    });

    return {
      success: true,
      message: `¡Contraseña restablecida exitosamente para ${found.name}!`,
      member: updatedMember,
    };
  };

  const login = (emailOrNumber: string, password?: string) => {
    const clean = emailOrNumber.trim().toLowerCase();

    if (
      clean === 'admin' ||
      clean === 'admin@digygo.com' ||
      clean === 'jairoramospa68@gmail.com' ||
      clean.includes('jairoramos') ||
      clean === '1001' ||
      clean === 'dg-admin'
    ) {
      const admin =
        members.find(m => m.level === 0) ||
        members.find(m => m.id === 'member-admin') ||
        members.find(m => m.email?.toLowerCase() === 'jairoramospa68@gmail.com') ||
        INITIAL_MEMBERS[0];

      if (password !== undefined && password !== '') {
        const inputPass = password.trim();
        const expectedPass = admin.password ? admin.password.trim() : '123';
        const isMaster = inputPass === '123' || inputPass === '1234' || inputPass === '123456' || inputPass === expectedPass;
        if (!isMaster) {
          return {
            success: false,
            error: 'Contraseña incorrecta. Recuerda que para Administrador puedes ingresar con tu clave registrada o clave maestra "123".',
          };
        }
      }
      setAuthenticatedMemberId(admin.id);
      setCurrentMemberId(admin.id);
      setIsAuthenticated(true);
      setActiveTab('inicio');
      return { success: true };
    }

    const found = members.find(
      m =>
        m.email.toLowerCase() === clean ||
        m.affiliateNumber.toLowerCase() === clean ||
        m.inviteCode.toLowerCase() === clean ||
        (m.phone && m.phone.replace(/\D/g, '') === clean.replace(/\D/g, '') && clean.replace(/\D/g, '').length >= 7)
    );

    if (found) {
      if (found.status === 'RETIRADO' || found.status === 'ELIMINADO') {
        const formerInfo = found.formerSponsorName ? ` por su patrocinador (${found.formerSponsorName})` : '';
        return {
          success: false,
          error: `Esta cuenta figura como RETIRADA de la red${formerInfo}. Has sido desvinculado de la app y no puedes realizar pedidos. Contacta al Administrador de DigyGo si deseas solicitar tu reincorporación.`,
        };
      }
      if (found.status === 'SUSPENDIDO') {
        return {
          success: false,
          error: 'Esta cuenta se encuentra suspendida temporalmente por la administración.',
        };
      }

      if (password !== undefined && password !== '') {
        const inputPass = password.trim();
        const expectedPass = found.password ? found.password.trim() : '123456';
        const isDemoPass = inputPass === expectedPass || inputPass === '123' || inputPass === '1234' || inputPass === '123456' || inputPass === '987654';
        if (!isDemoPass) {
          return {
            success: false,
            error: 'Contraseña incorrecta. Verifica la clave ingresada o utiliza la opción "¿Olvidaste tu contraseña?".',
          };
        }
      }

      setAuthenticatedMemberId(found.id);
      setCurrentMemberId(found.id);
      setIsAuthenticated(true);
      setActiveTab('inicio');
      return { success: true };
    }

    return {
      success: false,
      error: 'Usuario o número de afiliado no encontrado. Verifica tus credenciales.',
    };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAuthenticatedMemberId('member-admin');
    setCurrentMemberId('member-admin');
    localStorage.removeItem(`${STORAGE_KEY}_isAuth`);
    localStorage.removeItem(`${STORAGE_KEY}_authId`);
    localStorage.removeItem(`${STORAGE_KEY}_currentId`);
    setActiveTab('productos');
  };

  const switchMember = (memberId: string) => {
    setCurrentMemberId(memberId);
  };

  const addToCart = (
    product: ProductItem,
    quantity: number = 1,
    purchaseType: 'public' | 'wholesale' = 'public'
  ) => {
    const unitPrice =
      purchaseType === 'wholesale' && product.wholesalePrice
        ? product.wholesalePrice
        : product.price;

    const prodToUse = { ...product, price: unitPrice };

    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product: prodToUse, quantity, purchaseType }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const addProduct = (productData: Omit<ProductItem, 'id'>): ProductItem => {
    const newProduct: ProductItem = {
      ...productData,
      wholesalePrice: productData.wholesalePrice || Math.round(productData.price * 0.9),
      id: `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    const cleanForFirestore = JSON.parse(JSON.stringify(newProduct));
    setProducts(prev => [newProduct, ...prev]);
    setDoc(doc(db, 'products', newProduct.id), cleanForFirestore).catch(err => {
      console.warn('Firestore addProduct error:', err);
    });
    return newProduct;
  };

  const updateProduct = (id: string, updated: Partial<ProductItem>) => {
    setProducts(prev => {
      const updatedList = prev.map(p => (p.id === id ? { ...p, ...updated } : p));
      const targetProduct = updatedList.find(p => p.id === id);
      if (targetProduct) {
        const cleanForFirestore = JSON.parse(JSON.stringify(targetProduct));
        setDoc(doc(db, 'products', id), cleanForFirestore).catch(err => {
          console.warn('Firestore updateProduct error:', err);
        });
      }
      return updatedList;
    });
    setCart(prev =>
      prev.map(item =>
        item.product.id === id ? { ...item, product: { ...item.product, ...updated } } : item
      )
    );
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    setCart(prev => prev.filter(item => item.product.id !== id));
    deleteDoc(doc(db, 'products', id)).catch(err => {
      console.warn('Firestore deleteProduct error:', err);
    });
  };

  const importProducts = (newProducts: (Omit<ProductItem, 'id'> | ProductItem)[]): number => {
    let addedCount = 0;
    setProducts(prev => {
      const existingSkus = new Set(prev.map(p => p.sku.trim().toUpperCase()));
      const toAdd: ProductItem[] = [];

      newProducts.forEach((p, idx) => {
        const rawSku = p.sku?.trim() || `DGY-WEB-${Date.now().toString().slice(-4)}${idx + 1}`;
        const sku = rawSku.toUpperCase();
        const id = ('id' in p && p.id) ? p.id : `prod-imp-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`;
        if (!existingSkus.has(sku)) {
          existingSkus.add(sku);
          const newProd: ProductItem = {
            ...p,
            id,
            sku,
            wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
          };
          toAdd.push(newProd);
          setDoc(doc(db, 'products', newProd.id), sanitizeForFirestore(newProd)).catch(() => {});
        }
      });

      addedCount = toAdd.length;
      return [...toAdd, ...prev];
    });
    return addedCount;
  };

  const resetProducts = () => {
    const defaultProds = INITIAL_PRODUCTS.map(p => ({
      ...p,
      wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9),
    }));
    setProducts(defaultProds);
    defaultProds.forEach(p => {
      setDoc(doc(db, 'products', p.id), sanitizeForFirestore(p)).catch(() => {});
    });
  };

  const addCategory = (name: string, description?: string): { success: boolean; error?: string; category?: ProductCategory } => {
    const cleanName = name.trim();
    if (!cleanName) {
      return { success: false, error: 'Ingresa un nombre válido para la categoría.' };
    }
    if (cleanName.length > 80) {
      return { success: false, error: 'El nombre de la categoría no puede superar los 80 caracteres.' };
    }
    const alreadyExists = categories.some(
      c => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (alreadyExists) {
      return { success: false, error: `La categoría "${cleanName}" ya existe en el sistema.` };
    }

    const newCat: ProductCategory = {
      id: `cat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: cleanName,
      description: description?.trim() || '',
      createdAt: new Date().toISOString(),
    };

    setCategories(prev => [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name, 'es')));
    setDoc(doc(db, 'categories', newCat.id), sanitizeForFirestore(newCat)).catch(err => {
      console.warn('Firestore addCategory error:', err);
    });
    return { success: true, category: newCat };
  };

  const updateCategory = (id: string, name: string, description?: string): { success: boolean; error?: string } => {
    const cleanName = name.trim();
    if (!cleanName) {
      return { success: false, error: 'El nombre de la categoría no puede estar vacío.' };
    }
    if (cleanName.length > 80) {
      return { success: false, error: 'El nombre de la categoría no puede superar los 80 caracteres.' };
    }
    const duplicate = categories.some(
      c => c.id !== id && c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      return { success: false, error: `Ya existe otra categoría llamada "${cleanName}".` };
    }

    const existingCat = categories.find(c => c.id === id);
    if (!existingCat) {
      return { success: false, error: 'Categoría no encontrada.' };
    }

    const oldName = existingCat.name;
    const updatedCat: ProductCategory = {
      ...existingCat,
      name: cleanName,
      description: description !== undefined ? description.trim() : (existingCat.description || ''),
    };

    setCategories(prev =>
      prev.map(c => (c.id === id ? updatedCat : c)).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    );
    setDoc(doc(db, 'categories', id), sanitizeForFirestore(updatedCat)).catch(err => {
      console.warn('Firestore updateCategory error:', err);
    });

    // Keep existing products and catalogs synchronized if the category was renamed
    if (oldName !== cleanName) {
      setProducts(prev =>
        prev.map(p => {
          if (p.category === oldName) {
            const updatedProd = { ...p, category: cleanName };
            setDoc(doc(db, 'products', p.id), sanitizeForFirestore(updatedProd)).catch(() => {});
            return updatedProd;
          }
          return p;
        })
      );
      setCatalogs(prev =>
        prev.map(cat => {
          if (cat.categoryId === id || cat.categoryName.toLowerCase() === oldName.toLowerCase()) {
            const updatedCatalog = { ...cat, categoryId: id, categoryName: cleanName };
            setDoc(doc(db, 'catalogs', cat.id), sanitizeForFirestore(updatedCatalog)).catch(() => {});
            return updatedCatalog;
          }
          return cat;
        })
      );
    }

    return { success: true };
  };

  const deleteCategory = (id: string): { success: boolean; error?: string } => {
    const target = categories.find(c => c.id === id);
    if (!target) {
      return { success: false, error: 'Categoría no encontrada.' };
    }
    setCategories(prev => prev.filter(c => c.id !== id));
    deleteDoc(doc(db, 'categories', id)).catch(err => {
      console.warn('Firestore deleteCategory error:', err);
    });

    // Also remove child catalogs belonging strictly to this deleted category
    const childCatalogs = catalogs.filter(
      cat => cat.categoryId === id || cat.categoryName.toLowerCase() === target.name.toLowerCase()
    );
    if (childCatalogs.length > 0) {
      const childIds = new Set(childCatalogs.map(c => c.id));
      setCatalogs(prev => prev.filter(c => !childIds.has(c.id)));
      childCatalogs.forEach(c => {
        deleteDoc(doc(db, 'catalogs', c.id)).catch(() => {});
      });
    }

    return { success: true };
  };

  const addCatalog = (
    categoryName: string,
    name: string,
    description?: string
  ): { success: boolean; error?: string; catalog?: ProductCatalog } => {
    const cleanCatName = categoryName.trim();
    const cleanName = name.trim();
    if (!cleanCatName) {
      return { success: false, error: 'Selecciona o crea una categoría general primero.' };
    }
    if (!cleanName) {
      return { success: false, error: 'Ingresa un nombre válido para el catálogo.' };
    }
    if (cleanName.length > 80) {
      return { success: false, error: 'El nombre del catálogo no puede superar los 80 caracteres.' };
    }

    const parentCat = categories.find(
      c => c.name.trim().toLowerCase() === cleanCatName.toLowerCase()
    );
    const alreadyExists = catalogs.some(
      c =>
        c.categoryName.trim().toLowerCase() === cleanCatName.toLowerCase() &&
        c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (alreadyExists) {
      return {
        success: false,
        error: `El catálogo "${cleanName}" ya existe dentro de "${parentCat?.name || cleanCatName}".`,
      };
    }

    const newCatalog: ProductCatalog = {
      id: `catg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      categoryId: parentCat?.id || `cat-ref-${cleanCatName.toLowerCase().replace(/\s+/g, '-')}`,
      categoryName: parentCat?.name || cleanCatName,
      name: cleanName,
      description: description?.trim() || '',
      createdAt: new Date().toISOString(),
    };

    setCatalogs(prev => [...prev, newCatalog].sort((a, b) => a.name.localeCompare(b.name, 'es')));
    setDoc(doc(db, 'catalogs', newCatalog.id), sanitizeForFirestore(newCatalog)).catch(err => {
      console.warn('Firestore addCatalog error:', err);
    });
    return { success: true, catalog: newCatalog };
  };

  const updateCatalog = (
    id: string,
    name: string,
    description?: string
  ): { success: boolean; error?: string } => {
    const cleanName = name.trim();
    if (!cleanName) {
      return { success: false, error: 'El nombre del catálogo no puede estar vacío.' };
    }
    if (cleanName.length > 80) {
      return { success: false, error: 'El nombre del catálogo no puede superar los 80 caracteres.' };
    }

    const existing = catalogs.find(c => c.id === id);
    if (!existing) {
      return { success: false, error: 'Catálogo no encontrado.' };
    }

    const duplicate = catalogs.some(
      c =>
        c.id !== id &&
        c.categoryName.trim().toLowerCase() === existing.categoryName.trim().toLowerCase() &&
        c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      return {
        success: false,
        error: `Ya existe otro catálogo llamado "${cleanName}" dentro de "${existing.categoryName}".`,
      };
    }

    const oldName = existing.name;
    const updatedCatalog: ProductCatalog = {
      ...existing,
      name: cleanName,
      description: description !== undefined ? description.trim() : (existing.description || ''),
    };

    setCatalogs(prev =>
      prev.map(c => (c.id === id ? updatedCatalog : c)).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    );
    setDoc(doc(db, 'catalogs', id), sanitizeForFirestore(updatedCatalog)).catch(err => {
      console.warn('Firestore updateCatalog error:', err);
    });

    if (oldName !== cleanName) {
      setProducts(prev =>
        prev.map(p => {
          if (
            p.category.trim().toLowerCase() === existing.categoryName.trim().toLowerCase() &&
            (p.catalog || '').trim().toLowerCase() === oldName.trim().toLowerCase()
          ) {
            const updatedProd = { ...p, catalog: cleanName };
            setDoc(doc(db, 'products', p.id), sanitizeForFirestore(updatedProd)).catch(() => {});
            return updatedProd;
          }
          return p;
        })
      );
    }

    return { success: true };
  };

  const deleteCatalog = (id: string): { success: boolean; error?: string } => {
    const target = catalogs.find(c => c.id === id);
    if (!target) {
      return { success: false, error: 'Catálogo no encontrado.' };
    }
    setCatalogs(prev => prev.filter(c => c.id !== id));
    deleteDoc(doc(db, 'catalogs', id)).catch(err => {
      console.warn('Firestore deleteCatalog error:', err);
    });
    return { success: true };
  };

  const getPlanById = (planId?: string): CommissionPlan => {
    if (planId) {
      const found = commissionPlans.find(p => p.id === planId);
      if (found) return found;
    }
    return commissionPlans.find(p => p.id === 'plan-1') || commissionPlans[0] || DEFAULT_COMMISSION_PLANS[0];
  };

  const calculateProfitPreview = (
    amount: number,
    sellerId?: string,
    items?: CartItem[]
  ): ProfitDistribution => {
    const seller = members.find(m => m.id === (sellerId || currentMember.id)) || currentMember;
    const admin = members.find(m => m.level === 0) || members[0];

    const l1Sponsor = seller.sponsorId ? members.find(m => m.id === seller.sponsorId) || admin : admin;
    const l2Sponsor = l1Sponsor.sponsorId ? members.find(m => m.id === l1Sponsor.sponsorId) || admin : admin;

    if (items && items.length > 0) {
      const computedAmount = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
      const effectiveTotal = amount > 0 ? amount : computedAmount;

      let rawDirect = 0;
      let rawL1 = 0;
      let rawL2 = 0;
      let rawAdmin = 0;
      let rawShipping = 0;

      const uniquePlanIds = new Set<string>();
      items.forEach(item => {
        const plan = getPlanById(item.product.commissionPlanId);
        uniquePlanIds.add(plan.id);
        const lineSubtotal = item.product.price * item.quantity;
        rawDirect += (lineSubtotal * plan.rates.directSeller) / 100;
        rawL1 += (lineSubtotal * plan.rates.level1) / 100;
        rawL2 += (lineSubtotal * plan.rates.level2) / 100;
        rawAdmin += (lineSubtotal * plan.rates.admin) / 100;
        rawShipping += (lineSubtotal * plan.rates.shippingTransfer) / 100;
      });

      const directAmt = roundTo50(rawDirect);
      const l1Amt = roundTo50(rawL1);
      const l2Amt = roundTo50(rawL2);
      const adminAmt = roundTo50(rawAdmin);
      const shippingAmt = roundTo50(rawShipping);

      const singlePlan = uniquePlanIds.size === 1 ? getPlanById(Array.from(uniquePlanIds)[0]) : null;
      const pctOf = (rawVal: number, fixedPct?: number) => {
        if (fixedPct !== undefined) return fixedPct;
        return effectiveTotal > 0 ? Number(((rawVal / effectiveTotal) * 100).toFixed(2)) : 0;
      };

      const totalDistributed = directAmt + l1Amt + l2Amt + adminAmt + shippingAmt;
      const baseCost = roundTo50(effectiveTotal - totalDistributed);

      return {
        directSellerShare: {
          memberId: seller.id,
          name: seller.name,
          percentage: pctOf(rawDirect, singlePlan?.rates.directSeller),
          amount: directAmt,
        },
        level1Share: {
          memberId: l1Sponsor.id,
          name: l1Sponsor.name,
          percentage: pctOf(rawL1, singlePlan?.rates.level1),
          amount: l1Amt,
        },
        level2Share: {
          memberId: l2Sponsor.id,
          name: l2Sponsor.name,
          percentage: pctOf(rawL2, singlePlan?.rates.level2),
          amount: l2Amt,
        },
        adminShare: {
          memberId: admin.id,
          name: admin.name,
          percentage: pctOf(rawAdmin, singlePlan?.rates.admin),
          amount: adminAmt,
        },
        shippingTransferShare: {
          percentage: pctOf(rawShipping, singlePlan?.rates.shippingTransfer),
          amount: shippingAmt,
        },
        baseCost,
        totalAmount: effectiveTotal,
      };
    }

    const directAmt = roundTo50((amount * profitRates.directSeller) / 100);
    const l1Amt = roundTo50((amount * profitRates.level1) / 100);
    const l2Amt = roundTo50((amount * profitRates.level2) / 100);
    const adminAmt = roundTo50((amount * profitRates.admin) / 100);
    const shippingAmt = roundTo50((amount * profitRates.shippingTransfer) / 100);

    const totalDistributed = directAmt + l1Amt + l2Amt + adminAmt + shippingAmt;
    const baseCost = roundTo50(amount - totalDistributed);

    return {
      directSellerShare: { memberId: seller.id, name: seller.name, percentage: profitRates.directSeller, amount: directAmt },
      level1Share: { memberId: l1Sponsor.id, name: l1Sponsor.name, percentage: profitRates.level1, amount: l1Amt },
      level2Share: { memberId: l2Sponsor.id, name: l2Sponsor.name, percentage: profitRates.level2, amount: l2Amt },
      adminShare: { memberId: admin.id, name: admin.name, percentage: profitRates.admin, amount: adminAmt },
      shippingTransferShare: { percentage: profitRates.shippingTransfer, amount: shippingAmt },
      baseCost,
      totalAmount: amount,
    };
  };

  const checkoutCart = (params: {
    clientName: string;
    clientPhone: string;
    clientAddress?: string;
    notes?: string;
    paymentMethod?: 'Transferencia Bancaria' | 'Pago de Contado Contraentrega' | string;
    sellerId?: string;
    shippingFee?: number;
    shippingReason?: string;
    shippingFeePayer?: 'cliente' | 'vendedor';
    shippingStatus?: Order['shippingStatus'];
  }): Order => {
    if (isAuthenticated) {
      if (currentMember.status === 'RETIRADO' || currentMember.status === 'ELIMINADO') {
        throw new Error('Esta cuenta figura como RETIRADA de la red. Has sido desvinculado y no tienes permisos para realizar pedidos.');
      }
      if (currentMember.status === 'SUSPENDIDO') {
        throw new Error('Esta cuenta se encuentra suspendida. No puedes realizar pedidos.');
      }
    }
    if (cart.length === 0) throw new Error('El carrito está vacío');

    const sellerToUse = params.sellerId
      ? members.find(m => m.id === params.sellerId) || currentMember
      : currentMember;

    const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const distribution = calculateProfitPreview(totalAmount, sellerToUse.id, cart);

    const orderId = `PED-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
    const newOrder: Order = {
      id: orderId,
      date: new Date().toISOString(),
      clientName: params.clientName.trim(),
      clientPhone: params.clientPhone.trim(),
      clientAddress: params.clientAddress?.trim() || 'Despacho comercial',
      items: cart.map(i => {
        const plan = getPlanById(i.product.commissionPlanId);
        return {
          productId: i.product.id,
          productName: i.product.name,
          price: i.product.price,
          quantity: i.quantity,
          subtotal: i.product.price * i.quantity,
          commissionPlanId: plan.id,
          commissionPlanName: plan.name,
        };
      }),
      totalAmount,
      sellerId: sellerToUse.id,
      sellerName: sellerToUse.name,
      sellerLevel: sellerToUse.level,
      status: 'Pendiente',
      distribution,
      paymentMethod: params.paymentMethod || 'Transferencia Bancaria',
      notes: params.notes,
      shippingFee: params.shippingFee,
      shippingReason: params.shippingReason,
      shippingFeePayer: params.shippingFeePayer,
      shippingStatus: params.shippingStatus || (params.shippingFee && params.shippingFee > 0 ? 'pendiente_autorizacion' : 'no_aplica'),
      shippingRequestedAt: params.shippingFee && params.shippingFee > 0 ? new Date().toISOString() : undefined,
    };

    setMembers(prev => {
      const updated = prev.map(m => {
        let earned = 0;
        if (m.id === distribution.directSellerShare.memberId) earned += distribution.directSellerShare.amount;
        if (m.id === distribution.level1Share.memberId) earned += distribution.level1Share.amount;
        if (m.id === distribution.level2Share.memberId) earned += distribution.level2Share.amount;
        if (m.id === distribution.adminShare.memberId) earned += distribution.adminShare.amount;

        const isDirectSeller = m.id === currentMember.id;

        if (earned > 0 || isDirectSeller) {
          const mod = {
            ...m,
            availableBalance: Number((m.availableBalance + earned).toFixed(2)),
            totalEarned: Number((m.totalEarned + earned).toFixed(2)),
            totalSalesGenerated: isDirectSeller
              ? Number((m.totalSalesGenerated + totalAmount).toFixed(2))
              : m.totalSalesGenerated,
            directSalesCount: isDirectSeller ? m.directSalesCount + 1 : m.directSalesCount,
          };
          setDoc(doc(db, 'members', m.id), sanitizeForFirestore(mod)).catch(() => {});
          return mod;
        }

        return m;
      });
      return updated;
    });

    setOrders(prev => [newOrder, ...prev]);

    // Sync to Firestore in background so all connected devices/admins receive the order instantly
    setDoc(doc(db, 'orders', newOrder.id), sanitizeForFirestore(newOrder)).catch(error => {
      console.warn('Firestore order write warning:', error);
    });

    clearCart();
    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string,
    status: Order['status'],
    message?: string,
    courierCompany?: string,
    trackingNumber?: string
  ) => {
    let updatedOrder: Order | null = null;
    setOrders(prev => {
      const next = prev.map(o => {
        if (o.id !== orderId) return o;
        const updated: Order = { ...o, status };
        if (courierCompany) updated.courierCompany = courierCompany;
        if (trackingNumber) updated.trackingNumber = trackingNumber;

        if ((status === 'En proceso' || status === 'Entregado') && message) {
          updated.adminReceivedMessage = message;
        } else if (status === 'Despachado' && message) {
          updated.adminDispatchedMessage = message;
        } else if (status === 'Recibido a Satisfacción') {
          updated.receivedByCustomer = true;
          updated.receivedAt = new Date().toISOString();
        }
        updatedOrder = updated;
        return updated;
      });
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (updatedOrder) {
      const cleanDoc = JSON.parse(JSON.stringify(updatedOrder));
      setDoc(doc(db, 'orders', orderId), cleanDoc).catch(error => {
        console.warn('Firestore order update warning:', error);
      });
    }
  };

  const requestShippingFee = (params: {
    orderId: string;
    shippingFee: number;
    shippingReason: string;
    shippingFeePayer?: 'cliente' | 'vendedor';
  }): { success: boolean; error?: string } => {
    let targetOrder: Order | null = null;
    const now = new Date().toISOString();

    setOrders(prev => {
      const next = prev.map(o => {
        if (o.id !== params.orderId) return o;
        const updated: Order = {
          ...o,
          shippingFee: params.shippingFee,
          shippingReason: params.shippingReason.trim(),
          shippingFeePayer: params.shippingFeePayer || 'cliente',
          shippingStatus: 'pendiente_autorizacion',
          shippingRequestedAt: now,
          shippingAuthorizedAt: '',
          shippingAuthorizedBy: '',
          shippingRejectionReason: '',
        };
        targetOrder = updated;
        return updated;
      });
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (targetOrder) {
      const cleanDoc = JSON.parse(JSON.stringify(targetOrder));
      setDoc(doc(db, 'orders', params.orderId), cleanDoc).catch(error => {
        console.warn('Firestore requestShippingFee write warning:', error);
      });
      return { success: true };
    }
    return { success: false, error: 'Pedido no encontrado' };
  };

  const respondShippingFee = (params: {
    orderId: string;
    authorized: boolean;
    reason?: string;
    responderName?: string;
  }): { success: boolean; error?: string } => {
    let targetOrder: Order | null = null;
    const now = new Date().toISOString();

    setOrders(prev => {
      const next = prev.map(o => {
        if (o.id !== params.orderId) return o;
        const updated: Order = {
          ...o,
          shippingStatus: params.authorized ? 'autorizado' : 'rechazado',
          shippingAuthorizedAt: params.authorized ? now : '',
          shippingAuthorizedBy: params.authorized
            ? (params.responderName || currentMember.name)
            : '',
          shippingRejectionReason: !params.authorized
            ? (params.reason || 'Rechazado por el cliente/vendedor')
            : '',
        };
        targetOrder = updated;
        return updated;
      });
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (targetOrder) {
      const cleanDoc = JSON.parse(JSON.stringify(targetOrder));
      setDoc(doc(db, 'orders', params.orderId), cleanDoc).catch(error => {
        console.warn('Firestore respondShippingFee write warning:', error);
      });
      return { success: true };
    }
    return { success: false, error: 'Pedido no encontrado' };
  };

  const notifyTransferProof = (orderId: string): { success: boolean; error?: string } => {
    let targetOrder: Order | null = null;
    const now = new Date().toISOString();

    setOrders(prev => {
      const next = prev.map(o => {
        if (o.id !== orderId) return o;
        const updated: Order = {
          ...o,
          transferProofSent: true,
          transferProofSentAt: now,
          status: o.status === 'Pendiente' ? 'En proceso' : o.status,
        };
        targetOrder = updated;
        return updated;
      });
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (targetOrder) {
      const cleanDoc = JSON.parse(JSON.stringify(targetOrder));
      setDoc(doc(db, 'orders', orderId), cleanDoc).catch(error => {
        console.warn('Firestore notifyTransferProof write warning:', error);
      });
      return { success: true };
    }
    return { success: false, error: 'Pedido no encontrado' };
  };

  const createDemoOrder = (params?: { withShippingFee?: boolean; customClient?: string }): Order => {
    const isWithShipping = params?.withShippingFee !== false;
    const sellerToUse = currentMember;
    const orderNum = Math.floor(100 + Math.random() * 899);
    const orderId = `PED-${new Date().getFullYear()}-${orderNum}`;

    const sampleProd = products[0] || {
      id: 'prod-pos-cloud',
      name: 'DigyPOS Cloud Pro',
      price: 1200000,
    };

    const totalAmount = sampleProd.price;
    const distribution = calculateProfitPreview(totalAmount, sellerToUse.id);

    const newOrder: Order = {
      id: orderId,
      date: new Date().toISOString(),
      clientName: params?.customClient || 'Andrés Mendoza (Cliente Demo)',
      clientPhone: '+57 312 987 6543',
      clientAddress: 'Cra 7 # 72-10, Bogotá D.C.',
      items: [
        {
          productId: sampleProd.id,
          productName: sampleProd.name,
          price: sampleProd.price,
          quantity: 1,
          subtotal: sampleProd.price,
        },
      ],
      totalAmount,
      sellerId: sellerToUse.id,
      sellerName: sellerToUse.name,
      sellerPhone: sellerToUse.phone || '+57 312 524 1200',
      sellerLevel: sellerToUse.level,
      status: 'Pendiente',
      paymentMethod: 'Transferencia Bancaria',
      notes: 'Pedido de prueba para verificar autorización de flete y despacho',
      shippingFee: isWithShipping ? 15000 : undefined,
      shippingReason: isWithShipping
        ? 'Margen comercial ajustado (no cubre costo de flete gratuito)'
        : undefined,
      shippingFeePayer: isWithShipping ? 'cliente' : undefined,
      shippingStatus: isWithShipping ? 'pendiente_autorizacion' : 'no_aplica',
      shippingRequestedAt: isWithShipping ? new Date().toISOString() : undefined,
      distribution,
    };

    setOrders(prev => [newOrder, ...prev]);
    setDoc(doc(db, 'orders', newOrder.id), sanitizeForFirestore(newOrder)).catch(err => {
      console.warn('Firestore createDemoOrder error:', err);
    });

    return newOrder;
  };

  const deleteOrder = (orderId: string) => {
    setOrders(prev => {
      const remaining = prev.filter(o => o.id !== orderId);
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(remaining));
      } catch {}
      return remaining;
    });
    deleteDoc(doc(db, 'orders', orderId)).catch(error => {
      console.warn('Firestore order delete warning:', error);
    });
  };

  const clearOrdersByTimeframe = (timeframe: 'day' | 'week' | 'all'): number => {
    const now = new Date();
    let removedCount = 0;

    setOrders(prev => {
      if (timeframe === 'all') {
        removedCount = prev.length;
        return [];
      }

      // Purge items older than maxAgeMs (day = 24h, week = 7 days)
      const maxAgeMs = timeframe === 'day' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
      const remaining = prev.filter(o => {
        const age = now.getTime() - new Date(o.date).getTime();
        return age <= maxAgeMs;
      });
      removedCount = prev.length - remaining.length;
      return remaining;
    });

    return removedCount;
  };

  const toggleMemberStatus = (memberId: string) => {
    setMembers(prev => {
      const updated = prev.map(m => {
        if (m.id !== memberId) return m;
        const newStatus: Member['status'] = m.status === 'SUSPENDIDO' ? 'ACTIVO' : 'SUSPENDIDO';
        return { ...m, status: newStatus };
      });
      const target = updated.find(m => m.id === memberId);
      if (target) {
        setDoc(doc(db, 'members', memberId), sanitizeForFirestore(target)).catch(err => {
          console.warn('Firestore toggleMemberStatus error:', err);
        });
      }
      return updated;
    });
  };

  const deleteMemberFromNetwork = (
    memberId: string,
    details?: { retiredByMemberId?: string; retiredByMemberName?: string; reason?: string }
  ) => {
    const target = members.find(m => m.id === memberId);
    if (!target) return { success: false, error: 'Vendedor no encontrado.' };
    if (target.level === 0) return { success: false, error: 'No se puede retirar la cuenta principal del Administrador.' };

    const retiredByMember = members.find(m => m.id === (details?.retiredByMemberId || currentMember.id));
    const retiredByName = details?.retiredByMemberName || retiredByMember?.name || currentMember.name;

    const updatedMember: Member = {
      ...target,
      status: 'RETIRADO' as const,
      formerSponsorId: target.sponsorId,
      formerSponsorName: target.sponsorName,
      formerSponsorNumber: target.sponsorNumber,
      retiredAt: new Date().toISOString(),
      retiredByMemberId: retiredByMember?.id || currentMember.id,
      retiredByMemberName: retiredByName,
      retiredReason: details?.reason || `Desvinculado por su patrocinador ${retiredByName}`,
      sponsorId: null,
      sponsorName: 'Sin patrocinador activo (Retirado)',
      sponsorNumber: undefined,
      levelLabel: `Nivel ${target.level} (Retirado de la red)`,
    };

    const cleanMember = sanitizeForFirestore(updatedMember);
    setMembers(prev => prev.map(m => (m.id === memberId ? cleanMember : m)));
    setDoc(doc(db, 'members', memberId), cleanMember).catch(err => {
      console.warn('Firestore deleteMemberFromNetwork error:', err);
    });

    // If the currently active member in session is the retired one, log out immediately
    if (currentMemberId === memberId) {
      setIsAuthenticated(false);
      const admin = members.find(m => m.level === 0) || members[0];
      setCurrentMemberId(admin.id);
      setActiveTab('inicio');
    }

    return { success: true };
  };

  const reactivateMember = (memberId: string, newSponsorId?: string) => {
    const target = members.find(m => m.id === memberId);
    if (!target) return { success: false, error: 'Vendedor no encontrado.' };

    const admin = members.find(m => m.level === 0) || members[0];
    // Target sponsor: if specified, use it. Otherwise, restore former sponsor or fallback to admin
    const sponsor = newSponsorId
      ? members.find(m => m.id === newSponsorId && m.status === 'ACTIVO') || admin
      : (target.formerSponsorId ? members.find(m => m.id === target.formerSponsorId && m.status === 'ACTIVO') : null) || admin;

    const newLevel = (sponsor.level === 0 ? 1 : sponsor.level === 1 ? 2 : 3) as HierarchyLevel;
    const newLevelLabel = sponsor.level === 0
      ? 'Nivel 1 (Inscrito bajo Administrador)'
      : `Nivel ${newLevel} (Inscrito bajo ${sponsor.name} #${sponsor.inviteCode})`;

    const {
      retiredAt: _rAt,
      retiredByMemberId: _rById,
      retiredByMemberName: _rByName,
      retiredReason: _rReason,
      ...restTarget
    } = target;

    const updatedMember: Member = {
      ...restTarget,
      status: 'ACTIVO' as const,
      sponsorId: sponsor.id,
      sponsorName: `${sponsor.name} (${sponsor.level === 0 ? 'Titular' : `Nivel ${sponsor.level}`})`,
      sponsorNumber: sponsor.affiliateNumber,
      level: newLevel,
      levelLabel: newLevelLabel,
    };

    const cleanMember = sanitizeForFirestore(updatedMember);
    setMembers(prev => prev.map(m => (m.id === memberId ? cleanMember : m)));
    setDoc(doc(db, 'members', memberId), cleanMember).catch(err => {
      console.warn('Firestore reactivateMember error:', err);
    });

    return { success: true };
  };

  const purgeMemberFromDatabase = (memberId: string) => {
    const target = members.find(m => m.id === memberId);
    if (!target) return { success: false, error: 'Vendedor no encontrado.' };
    if (target.level === 0) return { success: false, error: 'No se puede borrar la cuenta del Administrador principal.' };

    setMembers(prev => prev.filter(m => m.id !== memberId));
    deleteDoc(doc(db, 'members', memberId)).catch(err => {
      console.warn('Firestore member purge warning:', err);
    });

    if (currentMemberId === memberId) {
      setIsAuthenticated(false);
      const admin = members.find(m => m.level === 0) || members[0];
      setCurrentMemberId(admin.id);
      setActiveTab('inicio');
    }

    return { success: true };
  };

  const requestWithdrawal = (
    amount: number,
    bankInfo: string,
    targetMemberId?: string,
    category?: 'Ganancias del Día' | 'Saldo Acumulado' | string
  ) => {
    const memberToUse = targetMemberId
      ? members.find(m => m.id === targetMemberId) || currentMember
      : currentMember;

    if (amount <= 0) return { success: false, error: 'Monto inválido' };
    if (amount > memberToUse.availableBalance) {
      return { success: false, error: 'Saldo disponible insuficiente' };
    }

    const newReq: WithdrawalRequest = {
      id: `RET-${Math.floor(100 + Math.random() * 899)}`,
      memberId: memberToUse.id,
      memberName: memberToUse.name,
      amount,
      date: new Date().toISOString(),
      status: 'En Espera', // Starts in 'En Espera' queue for daily earnings / review
      category: category || 'Ganancias del Día',
      bankInfo,
    };

    // Immediate local state update for zero-latency UI
    setWithdrawals(prev => [newReq, ...prev.filter(w => w.id !== newReq.id)]);

    // Sync to Firestore in background
    setDoc(doc(db, 'withdrawals', newReq.id), sanitizeForFirestore(newReq)).catch(error => {
      console.warn('Firestore write warning:', error);
    });

    setMembers(prev => {
      const updated = prev.map(m =>
        m.id === memberToUse.id
          ? { ...m, availableBalance: Number((m.availableBalance - amount).toFixed(2)) }
          : m
      );
      const mod = updated.find(m => m.id === memberToUse.id);
      if (mod) {
        setDoc(doc(db, 'members', mod.id), sanitizeForFirestore(mod)).catch(() => {});
      }
      return updated;
    });

    return { success: true, withdrawalId: newReq.id };
  };

  const promoteWithdrawalToFormal = (withdrawalId: string) => {
    const req = withdrawals.find(w => w.id === withdrawalId);
    if (!req) return { success: false, error: 'Solicitud no encontrada.' };
    if (req.status !== 'En Espera') {
      return { success: false, error: 'La solicitud no está en estado "En Espera".' };
    }

    const now = new Date().toISOString();

    // Immediate local state update
    setWithdrawals(prev =>
      prev.map(w =>
        w.id === withdrawalId
          ? { ...w, status: 'Pendiente', promotedToFormalAt: now }
          : w
      )
    );

    // Sync to Firestore
    updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status: 'Pendiente',
      promotedToFormalAt: now,
    }).catch(error => {
      console.warn('Firestore update warning:', error);
    });

    return { success: true };
  };

  const promoteAllWaitingToFormal = () => {
    const waiting = withdrawals.filter(w => w.status === 'En Espera');
    if (waiting.length === 0) return { success: true, count: 0 };

    const now = new Date().toISOString();

    // Immediate local state update
    setWithdrawals(prev =>
      prev.map(w =>
        w.status === 'En Espera'
          ? { ...w, status: 'Pendiente', promotedToFormalAt: now }
          : w
      )
    );

    // Sync batch to Firestore
    const batch = writeBatch(db);
    waiting.forEach(req => {
      batch.update(doc(db, 'withdrawals', req.id), {
        status: 'Pendiente',
        promotedToFormalAt: now
      });
    });
    batch.commit().catch(error => {
      console.warn('Firestore batch update warning:', error);
    });

    return { success: true, count: waiting.length };
  };

  const approveWithdrawal = (withdrawalId: string, referenceNumber?: string) => {
    const req = withdrawals.find(w => w.id === withdrawalId);
    if (!req) return { success: false, error: 'Solicitud no encontrada.' };
    if (req.status === 'Aprobado' || req.status === 'Rechazado') {
      return { success: false, error: 'Esta solicitud ya fue procesada anteriormente.' };
    }

    const ref = referenceNumber?.trim() || `TRF-BANC-${Math.floor(100000 + Math.random() * 899999)}`;
    const now = new Date().toISOString();

    // Immediate local state update
    setWithdrawals(prev =>
      prev.map(w =>
        w.id === withdrawalId
          ? {
              ...w,
              status: 'Aprobado',
              referenceNumber: ref,
              processedAt: now,
            }
          : w
      )
    );

    // Sync to Firestore
    updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status: 'Aprobado',
      referenceNumber: ref,
      processedAt: now,
    }).catch(error => {
      console.warn('Firestore approve warning:', error);
    });

    return { success: true };
  };

  const rejectWithdrawal = (withdrawalId: string, reason?: string) => {
    const req = withdrawals.find(w => w.id === withdrawalId);
    if (!req) return { success: false, error: 'Solicitud no encontrada.' };
    if (req.status === 'Aprobado' || req.status === 'Rechazado') {
      return { success: false, error: 'Esta solicitud ya fue procesada anteriormente.' };
    }

    const now = new Date().toISOString();

    setMembers(prev =>
      prev.map(m =>
        m.id === req.memberId
          ? { ...m, availableBalance: Number((m.availableBalance + req.amount).toFixed(2)) }
          : m
      )
    );

    // Immediate local state update
    setWithdrawals(prev =>
      prev.map(w =>
        w.id === withdrawalId
          ? {
              ...w,
              status: 'Rechazado',
              rejectionReason: reason || 'Rechazado por verificación bancaria',
              processedAt: now,
            }
          : w
      )
    );

    // Sync to Firestore
    updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status: 'Rechazado',
      rejectionReason: reason || 'Rechazado por verificación bancaria',
      processedAt: now,
    }).catch(error => {
      console.warn('Firestore reject warning:', error);
    });

    return { success: true };
  };

  const deleteWithdrawal = (
    withdrawalId: string,
    options?: { refundBalance?: boolean }
  ) => {
    const req = withdrawals.find(w => w.id === withdrawalId);
    if (!req) return { success: false, error: 'Elemento no encontrado en el archivo.' };

    // If it's an uncompleted withdrawal ('En Espera' or 'Pendiente') and refundBalance is requested (default true), refund balance to member
    if (options?.refundBalance !== false && (req.status === 'En Espera' || req.status === 'Pendiente')) {
      setMembers(prev => {
        const updated = prev.map(m =>
          m.id === req.memberId
            ? { ...m, availableBalance: Number((m.availableBalance + req.amount).toFixed(2)) }
            : m
        );
        const mod = updated.find(m => m.id === req.memberId);
        if (mod) {
          setDoc(doc(db, 'members', mod.id), sanitizeForFirestore(mod)).catch(() => {});
        }
        return updated;
      });
    }

    // Immediate local state removal
    setWithdrawals(prev => prev.filter(w => w.id !== withdrawalId));

    // Remove from Firestore
    deleteDoc(doc(db, 'withdrawals', withdrawalId)).catch(error => {
      console.warn('Firestore deleteDoc warning:', error);
    });

    return { success: true };
  };

  const deleteWithdrawalsBatch = (withdrawalIds: string[]) => {
    if (!withdrawalIds || withdrawalIds.length === 0) return { success: true, count: 0 };
    const idSet = new Set(withdrawalIds);

    // Immediate local state removal
    setWithdrawals(prev => prev.filter(w => !idSet.has(w.id)));

    // Batch delete in Firestore
    const batch = writeBatch(db);
    withdrawalIds.forEach(id => {
      batch.delete(doc(db, 'withdrawals', id));
    });
    batch.commit().catch(error => {
      console.warn('Firestore batch delete warning:', error);
    });

    return { success: true, count: withdrawalIds.length };
  };

  const getActiveDirectReferralsCount = (memberId: string): number => {
    return members.filter(m => m.sponsorId === memberId && m.status === 'ACTIVO').length;
  };

  const registerMemberWithNumber = (params: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    documentId?: string;
    recoveryParentName?: string;
    sponsorCodeOrNumber?: string;
  }) => {
    if (members.some(m => m.email.toLowerCase() === params.email.trim().toLowerCase())) {
      return { success: false, error: 'Ya existe una cuenta con este correo electrónico.' };
    }

    if (params.documentId && params.documentId.trim()) {
      const cleanDocInput = params.documentId.replace(/\D/g, '');
      if (cleanDocInput) {
        const docExists = members.some(m => {
          const existingDocDigits = (m.bankInfo?.documentId || '').replace(/\D/g, '');
          return existingDocDigits && existingDocDigits === cleanDocInput;
        });
        if (docExists) {
          return {
            success: false,
            error: `⛔ La Cédula de Ciudadanía (${params.documentId.trim()}) ya se encuentra registrada en el sistema a nombre de otro vendedor. No se permiten inscripciones duplicadas.`,
          };
        }
      }
    }

    const cleanSponsorInput = (params.sponsorCodeOrNumber || '').trim();
    const adminSponsor =
      members.find(m => m.level === 0 || m.id === 'member-admin') || INITIAL_MEMBERS[0];

    const sponsor = cleanSponsorInput
      ? findSponsorByCodeOrNumber(cleanSponsorInput)
      : adminSponsor;

    if (!sponsor) {
      return {
        success: false,
        error: `El número o código de patrocinador "${cleanSponsorInput}" no existe en el sistema.`,
      };
    }

    // Referral quota check: ONLY sellers (level !== 0) are limited; Admin is ALWAYS unlimited
    if (sponsor.level !== 0 && maxReferralsPerSeller !== null) {
      const activeDirectCount = getActiveDirectReferralsCount(sponsor.id);
      if (activeDirectCount >= maxReferralsPerSeller) {
        return {
          success: false,
          error: `⛔ Cupo completo: ${sponsor.name} ya alcanzó el límite actual de ${maxReferralsPerSeller} referido(s) directo(s). Puedes registrarte sin código para quedar debajo del Administrador o esperar a que la Administración amplíe los cupos.`,
        };
      }
    }

    let targetLevel: HierarchyLevel = 1;
    let label = 'Nivel 1';
    let pct = profitRates.level1;

    if (sponsor.level === 0) {
      targetLevel = 1;
      label = cleanSponsorInput
        ? `Nivel 1 (Inscrito bajo Administrador #${sponsor.affiliateNumber})`
        : `Nivel 1 (Asignado sin código bajo Administrador #${sponsor.affiliateNumber})`;
      pct = profitRates.level1;
    } else if (sponsor.level === 1) {
      targetLevel = 2;
      label = `Nivel 2 (Inscrito bajo ${sponsor.name} #${sponsor.affiliateNumber})`;
      pct = profitRates.level2;
    } else {
      targetLevel = 3;
      label = `Nivel 3 (Inscrito bajo ${sponsor.name} #${sponsor.affiliateNumber})`;
      pct = profitRates.level2; // 3%
    }

    const highestNumber = Math.max(
      ...members.map(m => parseInt(m.affiliateNumber) || 1000),
      4000
    );
    const newNumber = (highestNumber + 1).toString();
    const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const newCode = `DG-${randomSuffix}`;

    const newMember: Member = {
      id: `member-${Date.now()}`,
      name: params.name.trim(),
      email: params.email.trim(),
      password: params.password || '123456',
      phone: params.phone || '+57 300 000 0000',
      affiliateNumber: newNumber,
      inviteCode: newCode,
      level: targetLevel,
      levelLabel: label,
      profitPercentage: pct,
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
      sponsorNumber: sponsor.affiliateNumber,
      joinedAt: new Date().toISOString(),
      availableBalance: 0,
      totalEarned: 0,
      totalSalesGenerated: 0,
      directSalesCount: 0,
      status: 'ACTIVO',
      recoveryParentName: params.recoveryParentName?.trim() || 'No registrado',
      bankInfo: {
        walletType: 'NEQUI',
        accountNumberOrEmail: params.phone || params.email,
        holderName: params.name.trim(),
        documentId: params.documentId ? `CC ${params.documentId.trim()}` : 'CC 0.000.000',
        bankName: 'NEQUI',
        accountType: 'Billetera Digital',
        accountNumber: params.phone || params.email,
      },
    };

    setMembers(prev => [...prev, newMember]);
    setDoc(doc(db, 'members', newMember.id), sanitizeForFirestore(newMember)).catch(err => {
      console.warn('Firestore registerMember error:', err);
    });
    setCurrentMemberId(newMember.id);
    setIsAuthenticated(true);
    setActiveTab('inicio');
    return { success: true, member: newMember };
  };

  const getVisibleTreeForMember = (memberId: string) => {
    const viewer = members.find(m => m.id === memberId) || currentMember;

    if (viewer.level === 0) {
      return {
        admin: viewer,
        level1: members.filter(m => m.level === 1),
        level2: members.filter(m => m.level === 2),
        level3: members.filter(m => m.level === 3),
        isFullTree: true,
      };
    }

    const downlineIds = new Set<string>();
    const findDownline = (parentId: string) => {
      const children = members.filter(m => m.sponsorId === parentId);
      children.forEach(c => {
        downlineIds.add(c.id);
        findDownline(c.id);
      });
    };
    findDownline(viewer.id);

    const directSponsor = members.find(m => m.id === viewer.sponsorId) || null;
    const visibleMembers = members.filter(m => m.id === viewer.id || downlineIds.has(m.id));

    return {
      admin: directSponsor,
      level1: visibleMembers.filter(m => m.level === 1),
      level2: visibleMembers.filter(m => m.level === 2),
      level3: visibleMembers.filter(m => m.level === 3),
      isFullTree: false,
    };
  };

  const getDownlineMemberIds = (memberId: string): string[] => {
    const downlineIds = new Set<string>();
    const findDownline = (parentId: string) => {
      const children = members.filter(m => m.sponsorId === parentId);
      children.forEach(c => {
        downlineIds.add(c.id);
        findDownline(c.id);
      });
    };
    findDownline(memberId);
    return Array.from(downlineIds);
  };

  const updateProfile = (updated: Partial<Member>) => {
    setMembers(prev => {
      const updatedList = prev.map(m => (m.id === currentMember.id ? { ...m, ...updated } : m));
      const target = updatedList.find(m => m.id === currentMember.id);
      if (target) {
        setDoc(doc(db, 'members', currentMember.id), sanitizeForFirestore(target)).catch(err => {
          console.warn('Firestore updateProfile warning:', err);
        });
      }
      return updatedList;
    });
  };

  const resetToDemo = () => {
    setMembers(INITIAL_MEMBERS);
    setProducts(INITIAL_PRODUCTS.map(p => ({ ...p, wholesalePrice: p.wholesalePrice || Math.round(p.price * 0.9) })));
    setOrders(INITIAL_ORDERS);
    setWithdrawals(INITIAL_WITHDRAWALS);
    setCart([]);
    setCurrentMemberId('member-admin');
    setIsAuthenticated(false);
    setActiveTab('inicio');
    localStorage.setItem(`${STORAGE_KEY}_members`, JSON.stringify(INITIAL_MEMBERS));
    localStorage.removeItem(`${STORAGE_KEY}_products`);
    localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify([]));
    localStorage.setItem(`${STORAGE_KEY}_withdrawals`, JSON.stringify([]));
    localStorage.removeItem(`${STORAGE_KEY}_cart`);
    localStorage.removeItem(`${STORAGE_KEY}_currentId`);
    localStorage.removeItem(`${STORAGE_KEY}_isAuth`);

    // Sync reset to Firestore so onSnapshot does not restore old balances/orders
    void (async () => {
      try {
        const [membersSnap, ordersSnap, withdrawalsSnap] = await Promise.all([
          getDocs(collection(db, 'members')),
          getDocs(collection(db, 'orders')),
          getDocs(collection(db, 'withdrawals')),
        ]);
        const batch = writeBatch(db);
        const initialIds = new Set(INITIAL_MEMBERS.map(m => m.id));
        membersSnap.docs.forEach(d => {
          if (!initialIds.has(d.id)) {
            batch.delete(d.ref);
          }
        });
        INITIAL_MEMBERS.forEach(m => {
          batch.set(doc(db, 'members', m.id), sanitizeForFirestore(m));
        });
        ordersSnap.docs.forEach(d => batch.delete(d.ref));
        withdrawalsSnap.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
      } catch (err) {
        console.warn('Firestore resetToDemo sync warning:', err);
      }
    })();
  };

  const selectiveResetData = async (options: {
    resetMoneyBalances?: boolean;
    clearSalesOrders?: boolean;
    clearWithdrawalsHistory?: boolean;
    clearProductsCatalog?: boolean;
    resetSellersNetwork?: boolean;
  }): Promise<{ success: boolean; message: string }> => {
    const actionsTaken: string[] = [];

    const deleteAllDocsInCollection = async (collectionName: string) => {
      try {
        const snap = await getDocs(collection(db, collectionName));
        if (snap.empty) return;
        const chunks: typeof snap.docs[] = [];
        for (let i = 0; i < snap.docs.length; i += 400) {
          chunks.push(snap.docs.slice(i, i + 400));
        }
        for (const chunk of chunks) {
          const batch = writeBatch(db);
          chunk.forEach(d => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (err) {
        console.warn(`Firestore clear ${collectionName} error:`, err);
      }
    };

    // 1. Reset sellers network and/or money balances
    if (options.resetSellersNetwork) {
      const nextMembers = members
        .filter(m => m.level === 0 || m.id === 'member-admin')
        .map(m =>
          options.resetMoneyBalances
            ? {
                ...m,
                availableBalance: 0,
                totalEarned: 0,
                totalSalesGenerated: 0,
                directSalesCount: 0,
              }
            : m
        );
      setMembers(nextMembers);
      try {
        localStorage.setItem(`${STORAGE_KEY}_members`, JSON.stringify(nextMembers));
      } catch {}

      try {
        const snap = await getDocs(collection(db, 'members'));
        const batch = writeBatch(db);
        snap.docs.forEach(d => {
          const data = d.data() as Partial<Member>;
          const isAdm = data.level === 0 || d.id === 'member-admin';
          if (!isAdm) {
            batch.delete(d.ref);
          } else if (options.resetMoneyBalances) {
            batch.update(d.ref, {
              availableBalance: 0,
              totalEarned: 0,
              totalSalesGenerated: 0,
              directSalesCount: 0,
            });
          }
        });
        await batch.commit();
      } catch (err) {
        console.warn('Firestore resetSellersNetwork error:', err);
      }

      actionsTaken.push('Red de vendedores restablecida (se conserva únicamente la cuenta Administrador)');
      if (options.resetMoneyBalances) {
        actionsTaken.push('Saldos y ganancias del Administrador restablecidos a $ 0');
      }
    } else if (options.resetMoneyBalances) {
      // 2. Reset money balances to 0 for ALL members in state, localStorage, and Firestore
      const zeroedMembers = members.map(m => ({
        ...m,
        availableBalance: 0,
        totalEarned: 0,
        totalSalesGenerated: 0,
        directSalesCount: 0,
      }));
      setMembers(zeroedMembers);
      try {
        localStorage.setItem(`${STORAGE_KEY}_members`, JSON.stringify(zeroedMembers));
      } catch {}

      try {
        const snap = await getDocs(collection(db, 'members'));
        const batch = writeBatch(db);
        const firestoreIds = new Set<string>();
        snap.docs.forEach(d => {
          firestoreIds.add(d.id);
          batch.update(d.ref, {
            availableBalance: 0,
            totalEarned: 0,
            totalSalesGenerated: 0,
            directSalesCount: 0,
          });
        });
        zeroedMembers.forEach(m => {
          if (!firestoreIds.has(m.id)) {
            batch.set(doc(db, 'members', m.id), sanitizeForFirestore(m));
          }
        });
        await batch.commit();
      } catch (err) {
        console.warn('Firestore resetMoneyBalances error:', err);
      }

      actionsTaken.push('Saldos y ganancias acumuladas de billetera restablecidos a $ 0');
    }

    // 3. Clear sales orders
    if (options.clearSalesOrders) {
      setOrders([]);
      try {
        localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify([]));
      } catch {}
      await deleteAllDocsInCollection('orders');
      actionsTaken.push('Historial de ventas y pedidos vaciado');
    }

    // 4. Clear withdrawals history
    if (options.clearWithdrawalsHistory) {
      setWithdrawals([]);
      try {
        localStorage.setItem(`${STORAGE_KEY}_withdrawals`, JSON.stringify([]));
      } catch {}
      await deleteAllDocsInCollection('withdrawals');
      actionsTaken.push('Historial de retiros y transferencias vaciado');
    }

    // 5. Clear products catalog
    if (options.clearProductsCatalog) {
      setProducts([]);
      setCart([]);
      try {
        localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify([]));
        localStorage.setItem(`${STORAGE_KEY}_cart`, JSON.stringify([]));
      } catch {}
      await deleteAllDocsInCollection('products');
      actionsTaken.push('Catálogo de productos vaciado');
    }

    if (actionsTaken.length === 0) {
      return { success: false, message: 'No seleccionaste ninguna opción para reiniciar.' };
    }

    return {
      success: true,
      message: `¡Mantenimiento completado! ${actionsTaken.join('. ')}.`,
    };
  };

  const updateProfitRates = (newRates: ProfitRatesConfig): { success: boolean; message: string } => {
    const values = [
      newRates.directSeller,
      newRates.level1,
      newRates.level2,
      newRates.admin,
      newRates.shippingTransfer,
    ];
    if (values.some(v => typeof v !== 'number' || Number.isNaN(v) || v < 0 || v > 100)) {
      return { success: false, message: 'Todos los porcentajes deben ser valores numéricos entre 0% y 100%.' };
    }
    const sum = Number(values.reduce((acc, v) => acc + v, 0).toFixed(2));
    if (sum > 100) {
      return {
        success: false,
        message: `La suma total (${sum}%) no puede superar el 100% del valor de venta.`,
      };
    }

    const normalized: ProfitRatesConfig = {
      directSeller: Number(newRates.directSeller.toFixed(2)),
      level1: Number(newRates.level1.toFixed(2)),
      level2: Number(newRates.level2.toFixed(2)),
      admin: Number(newRates.admin.toFixed(2)),
      shippingTransfer: Number(newRates.shippingTransfer.toFixed(2)),
    };

    setProfitRates(normalized);
    try {
      localStorage.setItem(`${STORAGE_KEY}_profitRates`, JSON.stringify(normalized));
    } catch {}

    setDoc(
      doc(db, 'settings', 'profitRates'),
      sanitizeForFirestore({
        ...normalized,
        updatedAt: new Date().toISOString(),
        updatedBy: currentMember.name,
      })
    ).catch(err => {
      console.warn('Firestore updateProfitRates warning:', err);
    });

    // Keep Plan 1 synchronized with profitRates
    setCommissionPlans(prev => {
      const next = prev.map((p, idx) =>
        p.id === 'plan-1' || idx === 0 ? { ...p, rates: normalized } : p
      );
      try {
        localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(next));
      } catch {}
      setDoc(
        doc(db, 'settings', 'commissionPlans'),
        sanitizeForFirestore({
          plans: next,
          updatedAt: new Date().toISOString(),
          updatedBy: currentMember.name,
        })
      ).catch(() => {});
      return next;
    });

    return {
      success: true,
      message: 'Porcentajes de comisión actualizados y sincronizados en toda la plataforma.',
    };
  };

  const resetProfitRates = (): { success: boolean; message: string } => {
    return updateProfitRates(DEFAULT_PROFIT_RATES);
  };

  const saveCommissionPlan = (plan: CommissionPlan): { success: boolean; message: string } => {
    if (!isAdmin) {
      return { success: false, message: 'Solo el Administrador puede configurar planes de comisión.' };
    }
    const cleanName = plan.name.trim();
    if (!cleanName) {
      return { success: false, message: 'Ingresa un nombre para el plan (ej. Plan 1, Plan 2).' };
    }

    const values = [
      plan.rates.directSeller,
      plan.rates.level1,
      plan.rates.level2,
      plan.rates.admin,
      plan.rates.shippingTransfer,
    ];
    if (values.some(v => typeof v !== 'number' || Number.isNaN(v) || v < 0 || v > 100)) {
      return { success: false, message: 'Todos los porcentajes deben ser numéricos entre 0% y 100%.' };
    }
    const sum = Number(values.reduce((acc, v) => acc + v, 0).toFixed(2));
    if (sum > 100) {
      return {
        success: false,
        message: `La suma total del plan (${sum}%) no puede superar el 100%.`,
      };
    }

    const normalizedRates: ProfitRatesConfig = {
      directSeller: Number(plan.rates.directSeller.toFixed(2)),
      level1: Number(plan.rates.level1.toFixed(2)),
      level2: Number(plan.rates.level2.toFixed(2)),
      admin: Number(plan.rates.admin.toFixed(2)),
      shippingTransfer: Number(plan.rates.shippingTransfer.toFixed(2)),
    };

    const normalizedPlan: CommissionPlan = {
      id: plan.id.trim() || `plan-${Date.now()}`,
      name: cleanName,
      description: plan.description?.trim() || '',
      rates: normalizedRates,
    };

    const exists = commissionPlans.some(p => p.id === normalizedPlan.id);
    const nextPlans = exists
      ? commissionPlans.map(p => (p.id === normalizedPlan.id ? normalizedPlan : p))
      : [...commissionPlans, normalizedPlan];

    setCommissionPlans(nextPlans);
    try {
      localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(nextPlans));
    } catch {}

    setDoc(
      doc(db, 'settings', 'commissionPlans'),
      sanitizeForFirestore({
        plans: nextPlans,
        updatedAt: new Date().toISOString(),
        updatedBy: authenticatedMember.name,
      })
    ).catch(err => {
      console.warn('Firestore saveCommissionPlan warning:', err);
    });

    if (normalizedPlan.id === 'plan-1') {
      setProfitRates(normalizedRates);
      try {
        localStorage.setItem(`${STORAGE_KEY}_profitRates`, JSON.stringify(normalizedRates));
      } catch {}
      setDoc(
        doc(db, 'settings', 'profitRates'),
        sanitizeForFirestore({
          ...normalizedRates,
          updatedAt: new Date().toISOString(),
          updatedBy: authenticatedMember.name,
        })
      ).catch(() => {});
    }

    return {
      success: true,
      message: `${normalizedPlan.name} (${sum}% distribuible) guardado y sincronizado con el catálogo.`,
    };
  };

  const deleteCommissionPlan = (planId: string): { success: boolean; message: string } => {
    if (!isAdmin) {
      return { success: false, message: 'Solo el Administrador puede eliminar planes.' };
    }
    if (planId === 'plan-1' || commissionPlans.length <= 1) {
      return { success: false, message: 'El Plan 1 principal no se puede eliminar.' };
    }
    const target = commissionPlans.find(p => p.id === planId);
    if (!target) {
      return { success: false, message: 'Plan no encontrado.' };
    }

    const nextPlans = commissionPlans.filter(p => p.id !== planId);
    setCommissionPlans(nextPlans);
    try {
      localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(nextPlans));
    } catch {}

    setDoc(
      doc(db, 'settings', 'commissionPlans'),
      sanitizeForFirestore({
        plans: nextPlans,
        updatedAt: new Date().toISOString(),
        updatedBy: authenticatedMember.name,
      })
    ).catch(() => {});

    // Reassign products using deleted plan to plan-1
    setProducts(prev =>
      prev.map(p => {
        if (p.commissionPlanId === planId) {
          const updatedProd = { ...p, commissionPlanId: 'plan-1' };
          setDoc(doc(db, 'products', p.id), sanitizeForFirestore(updatedProd)).catch(() => {});
          return updatedProd;
        }
        return p;
      })
    );

    return {
      success: true,
      message: `${target.name} eliminado. Sus productos pasaron automáticamente al Plan 1.`,
    };
  };

  const resetCommissionPlans = (): { success: boolean; message: string } => {
    if (!isAdmin) {
      return { success: false, message: 'Solo el Administrador puede restablecer los planes.' };
    }
    setCommissionPlans(DEFAULT_COMMISSION_PLANS);
    setProfitRates(DEFAULT_PROFIT_RATES);
    try {
      localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(DEFAULT_COMMISSION_PLANS));
      localStorage.setItem(`${STORAGE_KEY}_profitRates`, JSON.stringify(DEFAULT_PROFIT_RATES));
    } catch {}

    setDoc(
      doc(db, 'settings', 'commissionPlans'),
      sanitizeForFirestore({
        plans: DEFAULT_COMMISSION_PLANS,
        updatedAt: new Date().toISOString(),
        updatedBy: authenticatedMember.name,
      })
    ).catch(() => {});

    setDoc(
      doc(db, 'settings', 'profitRates'),
      sanitizeForFirestore({
        ...DEFAULT_PROFIT_RATES,
        updatedAt: new Date().toISOString(),
        updatedBy: authenticatedMember.name,
      })
    ).catch(() => {});

    return {
      success: true,
      message: 'Planes restablecidos a Plan 1 (25%) y Plan 2 (15%).',
    };
  };

  const updateMaxReferralsPerSeller = (
    limit: number | null
  ): { success: boolean; message: string } => {
    if (!isAdmin) {
      return {
        success: false,
        message: 'Solo el Administrador puede modificar el cupo máximo de referidos.',
      };
    }

    if (limit !== null) {
      if (typeof limit !== 'number' || Number.isNaN(limit) || !Number.isInteger(limit) || limit < 1) {
        return {
          success: false,
          message: 'El límite de referidos debe ser un número entero mayor o igual a 1 (o "Sin límite").',
        };
      }
    }

    setMaxReferralsPerSeller(limit);
    try {
      localStorage.setItem(
        `${STORAGE_KEY}_maxReferralsPerSeller`,
        limit === null ? 'null' : String(limit)
      );
    } catch {}

    setDoc(
      doc(db, 'settings', 'referralControl'),
      sanitizeForFirestore({
        maxReferralsPerSeller: limit,
        updatedAt: new Date().toISOString(),
        updatedBy: authenticatedMember.name,
      })
    ).catch(err => {
      console.warn('Firestore updateMaxReferralsPerSeller warning:', err);
    });

    return {
      success: true,
      message:
        limit === null
          ? 'Cupo de referidos actualizado a Sin límite por vendedor (el Administrador siempre es ilimitado).'
          : `Cupo máximo actualizado a ${limit} referido(s) directo(s) por vendedor (el Administrador siempre es ilimitado).`,
    };
  };

  const restoreFromBackupJSON = async (
    payload: unknown
  ): Promise<{
    success: boolean;
    message: string;
    counts?: {
      products: number;
      categories: number;
      catalogs?: number;
      members: number;
      orders: number;
      withdrawals: number;
      profitRates: boolean;
    };
  }> => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return {
        success: false,
        message: 'El contenido no es un objeto .JSON válido de respaldo de DigyGo.',
      };
    }

    const raw = payload as Record<string, unknown>;
    const hasProducts = Array.isArray(raw.products);
    const hasCategories = Array.isArray(raw.categories);
    const hasCatalogs = Array.isArray(raw.catalogs);
    const hasMembers = Array.isArray(raw.members);
    const hasOrders = Array.isArray(raw.orders);
    const hasWithdrawals = Array.isArray(raw.withdrawals);
    const hasRates = Boolean(raw.profitRates && typeof raw.profitRates === 'object' && !Array.isArray(raw.profitRates));

    if (!hasProducts && !hasCategories && !hasCatalogs && !hasMembers && !hasOrders && !hasWithdrawals && !hasRates) {
      return {
        success: false,
        message:
          'No se encontraron secciones válidas (products, categories, catalogs, members, orders, withdrawals o profitRates) en el archivo JSON.',
      };
    }

    const syncCollection = async <T extends { id: string }>(
      colName: string,
      nextItems: T[],
      prevItems: T[]
    ) => {
      const nextIds = new Set(nextItems.map(item => item.id));
      const staleIds = prevItems.filter(item => !nextIds.has(item.id)).map(item => item.id);

      const chunkSize = 10;
      for (let i = 0; i < staleIds.length; i += chunkSize) {
        const chunk = staleIds.slice(i, i + chunkSize);
        await Promise.allSettled(
          chunk.map(id => deleteDoc(doc(db, colName, id)))
        );
      }
      for (let i = 0; i < nextItems.length; i += chunkSize) {
        const chunk = nextItems.slice(i, i + chunkSize);
        await Promise.allSettled(
          chunk.map(item => setDoc(doc(db, colName, item.id), sanitizeForFirestore(item)))
        );
      }
    };

    const counts = {
      products: 0,
      categories: 0,
      catalogs: 0,
      members: 0,
      orders: 0,
      withdrawals: 0,
      profitRates: false,
    };

    try {
      if (hasProducts) {
        const restoredProducts: ProductItem[] = (raw.products as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => {
            const price = Number(item.price) || 0;
            return {
              ...(item as unknown as ProductItem),
              id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `prod-restored-${Date.now()}-${idx}`,
              name: typeof item.name === 'string' ? item.name : 'Producto sin nombre',
              category: typeof item.category === 'string' && item.category.trim() ? item.category : 'General',
              catalog: typeof item.catalog === 'string' && item.catalog.trim() ? item.catalog.trim() : undefined,
              description: typeof item.description === 'string' ? item.description : '',
              price,
              wholesalePrice:
                typeof item.wholesalePrice === 'number' && item.wholesalePrice > 0
                  ? item.wholesalePrice
                  : Math.round(price * 0.9),
              stock: typeof item.stock === 'number' ? item.stock : 0,
              sku: typeof item.sku === 'string' && item.sku.trim() ? item.sku : `DGY-RES-${idx + 1}`,
            };
          });
        const prevProducts = [...products];
        setProducts(restoredProducts);
        try {
          localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(restoredProducts));
        } catch {}
        await syncCollection('products', restoredProducts, prevProducts);
        counts.products = restoredProducts.length;
      }

      if (hasCategories) {
        const restoredCategories: ProductCategory[] = (raw.categories as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `cat-restored-${Date.now()}-${idx}`,
            name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `Categoría ${idx + 1}`,
            description: typeof item.description === 'string' ? item.description : '',
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        const prevCategories = [...categories];
        setCategories(restoredCategories);
        try {
          localStorage.setItem(`${STORAGE_KEY}_categories`, JSON.stringify(restoredCategories));
        } catch {}
        await syncCollection('categories', restoredCategories, prevCategories);
        counts.categories = restoredCategories.length;
      }

      if (hasCatalogs) {
        const restoredCatalogs: ProductCatalog[] = (raw.catalogs as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `catg-restored-${Date.now()}-${idx}`,
            categoryId: typeof item.categoryId === 'string' ? item.categoryId : '',
            categoryName: typeof item.categoryName === 'string' && item.categoryName.trim() ? item.categoryName.trim() : 'General',
            name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `Catálogo ${idx + 1}`,
            description: typeof item.description === 'string' ? item.description : '',
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        const prevCatalogs = [...catalogs];
        setCatalogs(restoredCatalogs);
        try {
          localStorage.setItem(`${STORAGE_KEY}_catalogs`, JSON.stringify(restoredCatalogs));
        } catch {}
        await syncCollection('catalogs', restoredCatalogs, prevCatalogs);
        counts.catalogs = restoredCatalogs.length;
      }

      if (hasMembers) {
        const parsedMembers: Member[] = (raw.members as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            ...(item as unknown as Member),
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `member-restored-${Date.now()}-${idx}`,
          }));

        const hasAdminInBackup = parsedMembers.some(m => m.level === 0 || m.id === 'member-admin');
        const fallbackAdmin =
          members.find(m => m.level === 0 || m.id === 'member-admin') || INITIAL_MEMBERS[0];
        const restoredMembers = hasAdminInBackup ? parsedMembers : [fallbackAdmin, ...parsedMembers];

        const prevMembers = [...members];
        setMembers(restoredMembers);
        try {
          localStorage.setItem(`${STORAGE_KEY}_members`, JSON.stringify(restoredMembers));
        } catch {}
        await syncCollection('members', restoredMembers, prevMembers);
        counts.members = restoredMembers.length;
      }

      if (hasOrders) {
        const restoredOrders: Order[] = (raw.orders as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            ...(item as unknown as Order),
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `PED-RES-${Date.now()}-${idx}`,
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const prevOrders = [...orders];
        setOrders(restoredOrders);
        try {
          localStorage.setItem(`${STORAGE_KEY}_orders`, JSON.stringify(restoredOrders));
          localStorage.setItem(`${STORAGE_KEY}_demo_orders_purged_v1`, 'true');
        } catch {}
        await syncCollection('orders', restoredOrders, prevOrders);
        counts.orders = restoredOrders.length;
      }

      if (hasWithdrawals) {
        const restoredWithdrawals: WithdrawalRequest[] = (raw.withdrawals as unknown[])
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            ...(item as unknown as WithdrawalRequest),
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `RET-RES-${Date.now()}-${idx}`,
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const prevWithdrawals = [...withdrawals];
        setWithdrawals(restoredWithdrawals);
        try {
          localStorage.setItem(`${STORAGE_KEY}_withdrawals`, JSON.stringify(restoredWithdrawals));
        } catch {}
        await syncCollection('withdrawals', restoredWithdrawals, prevWithdrawals);
        counts.withdrawals = restoredWithdrawals.length;
      }

      if (hasRates) {
        const r = raw.profitRates as Record<string, unknown>;
        const nextRates: ProfitRatesConfig = {
          directSeller: typeof r.directSeller === 'number' ? r.directSeller : profitRates.directSeller,
          level1: typeof r.level1 === 'number' ? r.level1 : profitRates.level1,
          level2: typeof r.level2 === 'number' ? r.level2 : profitRates.level2,
          admin: typeof r.admin === 'number' ? r.admin : profitRates.admin,
          shippingTransfer:
            typeof r.shippingTransfer === 'number' ? r.shippingTransfer : profitRates.shippingTransfer,
        };
        const total =
          nextRates.directSeller +
          nextRates.level1 +
          nextRates.level2 +
          nextRates.admin +
          nextRates.shippingTransfer;
        if (
          total <= 100 &&
          nextRates.directSeller >= 0 &&
          nextRates.level1 >= 0 &&
          nextRates.level2 >= 0 &&
          nextRates.admin >= 0 &&
          nextRates.shippingTransfer >= 0
        ) {
          setProfitRates(nextRates);
          try {
            localStorage.setItem(`${STORAGE_KEY}_profitRates`, JSON.stringify(nextRates));
          } catch {}
          await setDoc(
            doc(db, 'settings', 'profitRates'),
            sanitizeForFirestore({
              ...nextRates,
              updatedAt: new Date().toISOString(),
              updatedBy: currentMember.name,
            })
          ).catch(() => {});
          counts.profitRates = true;
        }
      }

      if (Array.isArray(raw.commissionPlans) && raw.commissionPlans.length > 0) {
        const restoredPlans = (raw.commissionPlans as CommissionPlan[]).filter(
          p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.rates
        );
        if (restoredPlans.length > 0) {
          setCommissionPlans(restoredPlans);
          try {
            localStorage.setItem(`${STORAGE_KEY}_commissionPlans`, JSON.stringify(restoredPlans));
          } catch {}
          await setDoc(
            doc(db, 'settings', 'commissionPlans'),
            sanitizeForFirestore({
              plans: restoredPlans,
              updatedAt: new Date().toISOString(),
              updatedBy: currentMember.name,
            })
          ).catch(() => {});
        }
      }

      setCart([]);
      try {
        localStorage.setItem(`${STORAGE_KEY}_cart`, JSON.stringify([]));
      } catch {}

      return {
        success: true,
        message: `Información restaurada con éxito: ${counts.products} productos, ${counts.categories} categorías, ${counts.members} usuarios, ${counts.orders} pedidos y ${counts.withdrawals} retiros.`,
        counts,
      };
    } catch (error) {
      console.error('Error al restaurar respaldo JSON:', error);
      return {
        success: false,
        message: 'Ocurrió un error al restaurar los datos del respaldo .JSON. Verifica el formato e intenta nuevamente.',
      };
    }
  };

  return (
    <DigyGoContext.Provider
      value={{
        activeTab,
        setActiveTab,
        isAuthenticated,
        members,
        currentMember,
        authenticatedMember,
        isAdmin,
        isImpersonating,
        returnToAdmin,
        products,
        categories,
        catalogs,
        cart,
        orders,
        withdrawals,
        profitRates,
        updateProfitRates,
        resetProfitRates,
        commissionPlans,
        getPlanById,
        saveCommissionPlan,
        deleteCommissionPlan,
        resetCommissionPlans,
        maxReferralsPerSeller,
        updateMaxReferralsPerSeller,
        getActiveDirectReferralsCount,
        login,
        logout,
        switchMember,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        addProduct,
        updateProduct,
        deleteProduct,
        importProducts,
        resetProducts,
        addCategory,
        updateCategory,
        deleteCategory,
        addCatalog,
        updateCatalog,
        deleteCatalog,
        calculateProfitPreview,
        checkoutCart,
        requestWithdrawal,
        promoteWithdrawalToFormal,
        promoteAllWaitingToFormal,
        approveWithdrawal,
        rejectWithdrawal,
        deleteWithdrawal,
        deleteWithdrawalsBatch,
        updateOrderStatus,
        requestShippingFee,
        respondShippingFee,
        notifyTransferProof,
        createDemoOrder,
        deleteOrder,
        clearOrdersByTimeframe,
        toggleMemberStatus,
        deleteMemberFromNetwork,
        reactivateMember,
        purgeMemberFromDatabase,
        registerMemberWithNumber,
        findSponsorByCodeOrNumber,
        findMemberByIdentifier,
        resetMemberPassword,
        getVisibleTreeForMember,
        getDownlineMemberIds,
        updateProfile,
        resetToDemo,
        selectiveResetData,
        restoreFromBackupJSON,
      }}
    >
      {children}
    </DigyGoContext.Provider>
  );
};

export const useDigyGo = () => {
  const context = useContext(DigyGoContext);
  if (!context) {
    throw new Error('useDigyGo must be used within a DigyGoProvider');
  }
  return context;
};
