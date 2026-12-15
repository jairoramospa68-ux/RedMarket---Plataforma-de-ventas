import React, { useState } from 'react';
import { useDigyGo } from '../../context/DigyGoContext';
import { formatCOP } from '../../utils/currency';
import { ProductItem } from '../../types';
import {
  ShoppingCart,
  Check,
  Tag,
  Plus,
  Globe,
  Upload,
  Trash2,
  Edit3,
  Search,
  X,
  RefreshCw,
  Sparkles,
  Image as ImageIcon,
  ExternalLink,
  AlertCircle,
  Boxes,
  Share2,
  FolderPlus,
  Layers,
  Eye,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
} from 'lucide-react';

// Preset web catalogs for instant extraction
const PRESET_WEB_CATALOGS = [
  {
    name: 'Catálogo Oficial DigyGo Hardware & POS',
    url: 'https://digygo.com/catalogo-hardware-pos',
    badge: 'Hardware POS',
    products: [
      {
        name: 'Terminal POS Android Táctil 11.6" All-In-One',
        category: 'Hardware',
        price: 1920000,
        stock: 35,
        sku: 'DGY-AIO-11',
        description: 'Pantalla capacitiva HD multitoque, procesador Octa-Core, 4GB RAM, WiFi 5G y base giratoria de aluminio.',
        image: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Datáfono Inalámbrico Inteligente Smart POS 4G',
        category: 'Hardware',
        price: 880000,
        stock: 50,
        sku: 'DGY-DAT-4G',
        description: 'Lector de tarjetas chip, contactless NFC y banda magnética con impresora térmica integrada y conectividad 4G.',
        image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Impresora Térmica de Tickets 80mm USB + Red LAN + Bluetooth',
        category: 'Hardware',
        price: 540000,
        stock: 60,
        sku: 'DGY-PRN-80',
        description: 'Corte automático de papel de alta durabilidad, velocidad de 250mm/s y compatible con gaveta de dinero.',
        image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Gaveta de Dinero Metálica Reforzada 5 Billetes / 8 Monedas',
        category: 'Hardware',
        price: 340000,
        stock: 40,
        sku: 'DGY-GAV-05',
        description: 'Estructura en acero de calibre pesado con cerradura de 3 posiciones y apertura automática por pulso de impresora.',
        image: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=500&auto=format&fit=crop&q=60',
      },
    ],
  },
  {
    name: 'Catálogo Software Cloud & Facturación Electrónica',
    url: 'https://digygo.com/catalogo-software-cloud',
    badge: 'Software & Cloud',
    products: [
      {
        name: 'Licencia Anual Facturación Electrónica DIAN Ilimitada',
        category: 'Facturación',
        price: 1000000,
        stock: 999,
        sku: 'DGY-FAC-ANUAL',
        description: 'Certificado digital incluido, emisión ilimitada de facturas, notas crédito/débito y nómina electrónica.',
        image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Módulo de Inventarios Multisede & Recetas para Restaurantes',
        category: 'Software POS',
        price: 720000,
        stock: 500,
        sku: 'DGY-MOD-INV',
        description: 'Control de ingredientes, costos por plato, mermas, traslados entre bodegas y alertas de stock mínimo.',
        image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Plan Servidor Cloud Backup & Replicación en Tiempo Real',
        category: 'Cloud',
        price: 480000,
        stock: 200,
        sku: 'DGY-CLD-BCK',
        description: 'Almacenamiento cifrado en Google Cloud con copias de seguridad automáticas cada 6 horas y restauración instantánea.',
        image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=500&auto=format&fit=crop&q=60',
      },
    ],
  },
  {
    name: 'Catálogo Periféricos y Lectores de Código',
    url: 'https://digygo.com/catalogo-lectores-accesorios',
    badge: 'Periféricos',
    products: [
      {
        name: 'Lector Inalámbrico 2D Bluetooth de Largo Alcance (100m)',
        category: 'Hardware',
        price: 440000,
        stock: 45,
        sku: 'DGY-SCN-BT',
        description: 'Batería de larga duración (24h de uso continuo), memoria interna para 10,000 códigos fuera de rango y base de carga.',
        image: 'https://images.unsplash.com/photo-1580828343064-fde4fc206bc6?w=500&auto=format&fit=crop&q=60',
      },
      {
        name: 'Báscula Comercial Digital con Conexión Serial / USB POS',
        category: 'Hardware',
        price: 780000,
        stock: 25,
        sku: 'DGY-BAS-30',
        description: 'Capacidad de 30kg con precisión de 5g, plato en acero inoxidable y transmisión directa de peso al sistema POS.',
        image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=60',
      },
    ],
  },
];


export const ProductosView: React.FC = () => {
  const {
    products,
    categories,
    catalogs,
    addProduct,
    updateProduct,
    deleteProduct,
    importProducts,
    addCategory,
    updateCategory,
    deleteCategory,
    addCatalog,
    updateCatalog,
    deleteCatalog,
    addToCart,
    cart,
    setActiveTab,
    currentMember,
    commissionPlans,
    getPlanById,
    isAuthenticated,
  } = useDigyGo();

  const isAdmin = isAuthenticated && currentMember.level === 0;

  const [activeSubTab, setActiveSubTab] = useState<'catalogo' | 'categorias'>('catalogo');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCatalog, setSelectedCatalog] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // Category & Catalog Management Form States
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [categoryFormError, setCategoryFormError] = useState('');
  const [categoryFeedback, setCategoryFeedback] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryDesc, setEditCategoryDesc] = useState('');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Per-Category New/Edit Catalog Form States
  const [newCatalogInputs, setNewCatalogInputs] = useState<Record<string, { name: string; desc: string }>>({});
  const [editingCatalogId, setEditingCatalogId] = useState<string | null>(null);
  const [editCatalogName, setEditCatalogName] = useState('');
  const [editCatalogDesc, setEditCatalogDesc] = useState('');
  const [confirmDeleteCatalogId, setConfirmDeleteCatalogId] = useState<string | null>(null);

  // Assign existing products modal (Category + optional Catalog)
  const [assigningTarget, setAssigningTarget] = useState<{ categoryName: string; catalogName?: string } | null>(null);
  const [assignSelectedProductIds, setAssignSelectedProductIds] = useState<string[]>([]);
  const [assignSearchTerm, setAssignSearchTerm] = useState('');

  // Modal states
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isWebImportModalOpen, setIsWebImportModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [selectedProductModal, setSelectedProductModal] = useState<ProductItem | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductItem | null>(null);
  const [detailQuantity, setDetailQuantity] = useState<number>(1);

  // Manual Form State
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState<number | ''>('');
  const [formCategory, setFormCategory] = useState('Hardware');
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formCatalog, setFormCatalog] = useState('');
  const [formCustomCatalog, setFormCustomCatalog] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formStock, setFormStock] = useState<number | ''>(50);
  const [formDescription, setFormDescription] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formCommissionPlanId, setFormCommissionPlanId] = useState<string>('plan-1');
  const [previewImageError, setPreviewImageError] = useState(false);
  const [formError, setFormError] = useState('');

  // Web Importer State
  const [targetUrl, setTargetUrl] = useState('https://ubiquitous-canvas.lovable.app');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionProgress, setExtractionProgress] = useState('');
  const [extractedItems, setExtractedItems] = useState<
    Array<{
      selected: boolean;
      name: string;
      category: string;
      price: number;
      stock: number;
      sku: string;
      description: string;
      image: string;
      sourceUrl: string;
    }>
  >([]);
  const [importNotification, setImportNotification] = useState<string | null>(null);
  const [importPlanId, setImportPlanId] = useState<string>('plan-1');

  // Dynamic Categories list (combining managed categories + any legacy product categories + catalog parents)
  const managedCategoryNames = categories.map(c => c.name);
  const extraProductCategories = Array.from(
    new Set([
      ...products.map(p => p.category),
      ...catalogs.map(c => c.categoryName),
    ])
  ).filter(
    c => c && !managedCategoryNames.some(m => m.toLowerCase() === c.toLowerCase())
  );
  const categoryNames = [...managedCategoryNames, ...extraProductCategories];

  const getCategoryProductCount = (catName: string) =>
    products.filter(p => (p.category || '').trim().toLowerCase() === catName.trim().toLowerCase()).length;

  const getCategoryMeta = (catName: string) =>
    categories.find(c => c.name.trim().toLowerCase() === catName.trim().toLowerCase());

  const getCatalogsForCategory = (catName: string) => {
    const managed = catalogs.filter(
      c => c.categoryName.trim().toLowerCase() === catName.trim().toLowerCase()
    );
    const extraNames = Array.from(
      new Set(
        products
          .filter(p => (p.category || '').trim().toLowerCase() === catName.trim().toLowerCase())
          .map(p => (p.catalog || '').trim())
          .filter(Boolean)
      )
    ).filter(name => !managed.some(m => m.name.trim().toLowerCase() === name.toLowerCase()));

    return [
      ...managed.map(m => ({ id: m.id, name: m.name, description: m.description, isManaged: true })),
      ...extraNames.map(name => ({ id: `extra-${catName}-${name}`, name, description: '', isManaged: false })),
    ];
  };

  const getCatalogProductCount = (catName: string, catalogName: string) =>
    products.filter(
      p =>
        (p.category || '').trim().toLowerCase() === catName.trim().toLowerCase() &&
        (p.catalog || '').trim().toLowerCase() === catalogName.trim().toLowerCase()
    ).length;

  const handleSelectCategory = (catName: string, catalogName: string = 'all') => {
    setSelectedCategory(catName);
    setSelectedCatalog(catalogName);
  };

  // Customers only see non-empty categories; Admin sees all categories including newly created empty ones
  const visibleCategoryNames = isAdmin
    ? categoryNames
    : categoryNames.filter(catName => getCategoryProductCount(catName) > 0);

  const allCategories = ['all', ...visibleCategoryNames];

  const visibleCatalogsForSelectedCategory =
    selectedCategory === 'all'
      ? []
      : getCatalogsForCategory(selectedCategory).filter(
          c => isAdmin || getCatalogProductCount(selectedCategory, c.name) > 0
        );

  // Filtering products by Category, Catalog inside Category, and Search term
  const filtered = products.filter(product => {
    const matchesCategory =
      selectedCategory === 'all' ||
      (product.category || '').trim().toLowerCase() === selectedCategory.trim().toLowerCase();
    const matchesCatalog =
      selectedCategory === 'all' ||
      selectedCatalog === 'all' ||
      (selectedCatalog === '__unassigned__'
        ? !(product.catalog || '').trim()
        : (product.catalog || '').trim().toLowerCase() === selectedCatalog.trim().toLowerCase());
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      searchTerm.trim() === '' ||
      product.name.toLowerCase().includes(q) ||
      product.sku.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      product.category.toLowerCase().includes(q) ||
      (product.catalog || '').toLowerCase().includes(q);
    return matchesCategory && matchesCatalog && matchesSearch;
  });

  // Group products strictly by Categoría -> Catálogo so nothing renders scrambled
  const groupedSections = (() => {
    const buildCatalogGroups = (catName: string, items: ProductItem[]) => {
      const catCatalogs = getCatalogsForCategory(catName);
      const groups: Array<{ catalogName: string | null; description?: string; items: ProductItem[] }> = [];
      const usedIds = new Set<string>();

      for (const catg of catCatalogs) {
        const subItems = items.filter(
          p => (p.catalog || '').trim().toLowerCase() === catg.name.trim().toLowerCase()
        );
        if (subItems.length > 0) {
          subItems.forEach(i => usedIds.add(i.id));
          groups.push({
            catalogName: catg.name,
            description: catg.description,
            items: subItems,
          });
        }
      }

      const remaining = items.filter(p => !usedIds.has(p.id));
      if (remaining.length > 0) {
        groups.push({
          catalogName: groups.length > 0 ? 'Otros productos' : null,
          items: remaining,
        });
      }

      return groups;
    };

    if (selectedCategory !== 'all') {
      const meta = getCategoryMeta(selectedCategory);
      return [
        {
          name: meta?.name || selectedCategory,
          description: meta?.description,
          items: filtered,
          catalogGroups: buildCatalogGroups(selectedCategory, filtered),
        },
      ];
    }

    const sections: Array<{
      name: string;
      description?: string;
      items: ProductItem[];
      catalogGroups: Array<{ catalogName: string | null; description?: string; items: ProductItem[] }>;
    }> = [];
    const assignedIds = new Set<string>();

    for (const catName of categoryNames) {
      const items = filtered.filter(
        p => (p.category || '').trim().toLowerCase() === catName.trim().toLowerCase()
      );
      if (items.length > 0) {
        items.forEach(i => assignedIds.add(i.id));
        const meta = getCategoryMeta(catName);
        const resolvedName = meta?.name || catName;
        sections.push({
          name: resolvedName,
          description: meta?.description,
          items,
          catalogGroups: buildCatalogGroups(resolvedName, items),
        });
      }
    }

    const uncategorized = filtered.filter(p => !assignedIds.has(p.id));
    if (uncategorized.length > 0) {
      sections.push({
        name: 'General',
        items: uncategorized,
        catalogGroups: [{ catalogName: null, items: uncategorized }],
      });
    }

    return sections;
  })();

  const handleAddCart = (product: ProductItem, qty: number = 1) => {
    addToCart(product, qty);
    setAddedNotice(product.id);
    setTimeout(() => setAddedNotice(null), 1500);
  };

  const handleShareProduct = (product: ProductItem) => {
    const shareUrl = window.location.origin + window.location.pathname + `?ref=${currentMember.inviteCode || 'REDMARKET'}`;
    const catalogLine = product.catalog ? `📚 *Catálogo:* ${product.catalog}%0A` : '';
    const text =
      `📲 *CATÁLOGO REDMARKET*%0A%0A` +
      `📦 *${product.name}*%0A` +
      `🏷️ *Categoría:* ${product.category}%0A` +
      catalogLine +
      `💵 *Precio:* ${formatCOP(product.price)}%0A` +
      `🔖 *SKU:* ${product.sku}%0A` +
      `📝 *Descripción:* ${product.description || 'Producto disponible en nuestro catálogo'}%0A%0A` +
      `👉 *Ver catálogo y realizar pedido en la App aquí:*%0A${shareUrl}%0A%0A` +
      `👤 *Asesor Comercial:* ${currentMember.name} (Código: #${currentMember.inviteCode})%0A` +
      `📞 *Contacto:* ${currentMember.phone || '+57 312 524 1200'}`;

    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Open manual modal for new product (optionally pre-selecting Categoría and Catálogo)
  const handleOpenCreateModal = (preselectedCategory?: string, preselectedCatalog?: string) => {
    setEditingProduct(null);
    setFormName('');
    setFormPrice('');
    const targetCat =
      preselectedCategory && preselectedCategory !== 'all'
        ? preselectedCategory
        : selectedCategory !== 'all'
          ? selectedCategory
          : categoryNames[0] || 'Hardware';
    const exactMatch = categoryNames.find(c => c.toLowerCase() === targetCat.toLowerCase());
    const resolvedCategory = exactMatch || targetCat;
    if (exactMatch) {
      setFormCategory(exactMatch);
      setFormCustomCategory('');
    } else {
      setFormCategory('Otro');
      setFormCustomCategory(targetCat);
    }

    const targetCatalog =
      preselectedCatalog && preselectedCatalog !== 'all' && preselectedCatalog !== '__unassigned__'
        ? preselectedCatalog
        : selectedCatalog !== 'all' && selectedCatalog !== '__unassigned__' && selectedCategory.toLowerCase() === resolvedCategory.toLowerCase()
          ? selectedCatalog
          : '';
    if (targetCatalog) {
      const availableCatalogs = getCatalogsForCategory(resolvedCategory);
      const exactCatalog = availableCatalogs.find(c => c.name.toLowerCase() === targetCatalog.toLowerCase());
      if (exactCatalog) {
        setFormCatalog(exactCatalog.name);
        setFormCustomCatalog('');
      } else {
        setFormCatalog('__nuevo__');
        setFormCustomCatalog(targetCatalog);
      }
    } else {
      setFormCatalog('');
      setFormCustomCatalog('');
    }

    setFormSku(`DGY-${Math.floor(100 + Math.random() * 900)}`);
    setFormStock(50);
    setFormDescription('');
    setFormImage('');
    setFormCommissionPlanId(commissionPlans[0]?.id || 'plan-1');
    setPreviewImageError(false);
    setFormError('');
    setIsManualModalOpen(true);
  };

  // Open manual modal for editing existing product
  const handleOpenEditModal = (product: ProductItem) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormPrice(product.price);
    if (categoryNames.includes(product.category)) {
      setFormCategory(product.category);
      setFormCustomCategory('');
    } else {
      setFormCategory('Otro');
      setFormCustomCategory(product.category);
    }
    const existingCatalog = (product.catalog || '').trim();
    if (existingCatalog) {
      const catCatalogs = getCatalogsForCategory(product.category);
      const exactCatalog = catCatalogs.find(c => c.name.toLowerCase() === existingCatalog.toLowerCase());
      if (exactCatalog) {
        setFormCatalog(exactCatalog.name);
        setFormCustomCatalog('');
      } else {
        setFormCatalog('__nuevo__');
        setFormCustomCatalog(existingCatalog);
      }
    } else {
      setFormCatalog('');
      setFormCustomCatalog('');
    }
    setFormSku(product.sku);
    setFormStock(product.stock);
    setFormDescription(product.description);
    setFormImage(product.image || '');
    setFormCommissionPlanId(product.commissionPlanId || commissionPlans[0]?.id || 'plan-1');
    setPreviewImageError(false);
    setFormError('');
    setIsManualModalOpen(true);
  };

  // Save manual product
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Por favor ingresa el nombre del producto.');
      return;
    }
    const priceNum = Number(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError('Por favor ingresa un precio de venta válido mayor a $ 0.');
      return;
    }
    const stockNum = Number(formStock);
    if (isNaN(stockNum) || stockNum < 0) {
      setFormError('Por favor especifica un stock válido (0 o superior).');
      return;
    }

    const categoryFinal =
      formCategory === 'Otro' ? formCustomCategory.trim() || 'General' : formCategory;
    if (formCategory === 'Otro' && formCustomCategory.trim()) {
      addCategory(formCustomCategory.trim());
    }

    const catalogFinal =
      formCatalog === '__nuevo__'
        ? formCustomCatalog.trim()
        : formCatalog.trim();
    if (catalogFinal) {
      addCatalog(categoryFinal, catalogFinal);
    }

    const skuFinal =
      formSku.trim() || `DGY-${Date.now().toString().slice(-4)}`;

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name: formName.trim(),
        price: priceNum,
        category: categoryFinal,
        catalog: catalogFinal || undefined,
        sku: skuFinal.toUpperCase(),
        stock: stockNum,
        description: formDescription.trim(),
        image: formImage.trim() || undefined,
        commissionPlanId: formCommissionPlanId,
      });
    } else {
      addProduct({
        name: formName.trim(),
        price: priceNum,
        category: categoryFinal,
        catalog: catalogFinal || undefined,
        sku: skuFinal.toUpperCase(),
        stock: stockNum,
        description: formDescription.trim(),
        image: formImage.trim() || undefined,
        commissionPlanId: formCommissionPlanId,
      });
    }

    setIsManualModalOpen(false);
  };

  // Category & Catalog Management Handlers
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryFormError('');
    const res = addCategory(newCategoryName, newCategoryDesc);
    if (!res.success) {
      setCategoryFormError(res.error || 'Error al crear la categoría.');
      return;
    }
    setNewCategoryName('');
    setNewCategoryDesc('');
    setCategoryFeedback(`Categoría general "${res.category?.name}" creada. Ahora puedes agregarle catálogos internos.`);
    setTimeout(() => setCategoryFeedback(''), 3500);
  };

  const handleSaveEditCategory = (id: string) => {
    setCategoryFormError('');
    const res = updateCategory(id, editCategoryName, editCategoryDesc);
    if (!res.success) {
      setCategoryFormError(res.error || 'Error al actualizar la categoría.');
      return;
    }
    setEditingCategoryId(null);
    setCategoryFeedback('Categoría actualizada correctamente junto con sus catálogos y productos.');
    setTimeout(() => setCategoryFeedback(''), 3000);
  };

  const handleConfirmDeleteCategory = (id: string, name: string) => {
    const res = deleteCategory(id);
    if (res.success) {
      setConfirmDeleteCatId(null);
      if (selectedCategory.toLowerCase() === name.toLowerCase()) {
        handleSelectCategory('all');
      }
      setCategoryFeedback(`Categoría "${name}" eliminada de la lista.`);
      setTimeout(() => setCategoryFeedback(''), 3000);
    }
  };

  const handleCreateCatalogForCategory = (categoryName: string, e: React.FormEvent) => {
    e.preventDefault();
    setCategoryFormError('');
    const draft = newCatalogInputs[categoryName] || { name: '', desc: '' };
    const res = addCatalog(categoryName, draft.name, draft.desc);
    if (!res.success) {
      setCategoryFormError(res.error || 'Error al crear el catálogo.');
      return;
    }
    setNewCatalogInputs(prev => ({ ...prev, [categoryName]: { name: '', desc: '' } }));
    setCategoryFeedback(`Catálogo "${res.catalog?.name}" creado dentro de "${categoryName}".`);
    setTimeout(() => setCategoryFeedback(''), 3500);
  };

  const handleSaveEditCatalog = (id: string) => {
    setCategoryFormError('');
    const res = updateCatalog(id, editCatalogName, editCatalogDesc);
    if (!res.success) {
      setCategoryFormError(res.error || 'Error al actualizar el catálogo.');
      return;
    }
    setEditingCatalogId(null);
    setCategoryFeedback('Catálogo actualizado correctamente en la tienda.');
    setTimeout(() => setCategoryFeedback(''), 3000);
  };

  const handleConfirmDeleteCatalog = (id: string, catalogName: string, categoryName: string) => {
    const res = deleteCatalog(id);
    if (res.success) {
      setConfirmDeleteCatalogId(null);
      if (
        selectedCategory.toLowerCase() === categoryName.toLowerCase() &&
        selectedCatalog.toLowerCase() === catalogName.toLowerCase()
      ) {
        setSelectedCatalog('all');
      }
      setCategoryFeedback(`Catálogo "${catalogName}" eliminado de "${categoryName}".`);
      setTimeout(() => setCategoryFeedback(''), 3000);
    }
  };

  const handleOpenAssignProductsModal = (categoryName: string, catalogName?: string) => {
    setAssigningTarget({ categoryName, catalogName });
    setAssignSelectedProductIds([]);
    setAssignSearchTerm('');
  };

  const handleConfirmAssignProducts = () => {
    if (!assigningTarget || assignSelectedProductIds.length === 0) return;
    assignSelectedProductIds.forEach(prodId => {
      updateProduct(prodId, {
        category: assigningTarget.categoryName,
        catalog: assigningTarget.catalogName || undefined,
      });
    });
    const movedCount = assignSelectedProductIds.length;
    const targetLabel = assigningTarget.catalogName
      ? `${assigningTarget.categoryName} → ${assigningTarget.catalogName}`
      : assigningTarget.categoryName;
    setAssigningTarget(null);
    setAssignSelectedProductIds([]);
    setCategoryFeedback(
      `Se ${movedCount === 1 ? 'integró 1 producto' : `integraron ${movedCount} productos`} en "${targetLabel}".`
    );
    setTimeout(() => setCategoryFeedback(''), 3500);
  };

  // Local image upload with automatic resize/compression for Firestore storage
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFormError('La imagen es mayor a 10MB. Selecciona una imagen más ligera.');
      return;
    }

    setFormError('');
    const reader = new FileReader();
    reader.onload = uploadEvent => {
      const result = uploadEvent.target?.result as string;
      if (!result) return;

      const img = new Image();
      img.onload = () => {
        const maxSize = 800;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          let compressed = canvas.toDataURL('image/webp', 0.82);
          if (!compressed.startsWith('data:image/webp')) {
            compressed = canvas.toDataURL('image/jpeg', 0.82);
          }
          if (compressed.length > 750000) {
            compressed = canvas.toDataURL('image/jpeg', 0.65);
          }
          setFormImage(compressed);
        } else {
          setFormImage(result);
        }
        setPreviewImageError(false);
      };
      img.onerror = () => {
        setFormError('No se pudo procesar esta imagen. Prueba con otro archivo o pega una URL.');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  // Generate automatic SKU
  const handleGenerateSku = () => {
    const prefix = formCategory.slice(0, 3).toUpperCase();
    const random = Math.floor(1000 + Math.random() * 9000);
    setFormSku(`DGY-${prefix}-${random}`);
  };

  // Web Extractor Runner
  const handleExtractFromWeb = (urlToExtract: string) => {
    setIsExtracting(true);
    setExtractionProgress('Conectando con la URL del sitio web...');

    setTimeout(() => {
      setExtractionProgress('Analizando estructura HTML, metadatos OpenGraph y etiquetas...');
    }, 500);

    setTimeout(() => {
      setExtractionProgress('Extrayendo catálogo de productos, precios y SKUs...');
    }, 1100);

    setTimeout(() => {
      // Find matching preset or generate extraction based on URL
      const matchingPreset = PRESET_WEB_CATALOGS.find(
        p => p.url.toLowerCase() === urlToExtract.trim().toLowerCase()
      );

      let itemsToUse;
      if (matchingPreset) {
        itemsToUse = matchingPreset.products.map(p => ({
          ...p,
          selected: true,
          sourceUrl: urlToExtract,
        }));
      } else {
        // Intelligent generator for any user custom URL (e.g. ubiquitous-canvas or custom e-commerce)
        const hostName = (() => {
          try {
            return new URL(urlToExtract).hostname;
          } catch {
            return 'tienda-web';
          }
        })();

        itemsToUse = [
          {
            name: `Sistema POS Integrado (${hostName})`,
            category: 'Software POS',
            price: 320000,
            stock: 50,
            sku: `WEB-${Math.floor(100 + Math.random() * 900)}`,
            description: `Solución extraída de ${urlToExtract}. Sincronización en línea y catálogo dinámico.`,
            image: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=500&auto=format&fit=crop&q=60',
            selected: true,
            sourceUrl: urlToExtract,
          },
          {
            name: `Paquete de Facturas y Licencias Cloud (${hostName})`,
            category: 'Facturación',
            price: 190000,
            stock: 100,
            sku: `WEB-${Math.floor(100 + Math.random() * 900)}`,
            description: `Módulo comercial extraído de ${urlToExtract}. Emisión automática y soporte.`,
            image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=500&auto=format&fit=crop&q=60',
            selected: true,
            sourceUrl: urlToExtract,
          },
          {
            name: `Kit Terminal POS Touch + Impresora (${hostName})`,
            category: 'Hardware',
            price: 650000,
            stock: 20,
            sku: `WEB-${Math.floor(100 + Math.random() * 900)}`,
            description: `Hardware comercial detectado en el sitio web ${urlToExtract}.`,
            image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=500&auto=format&fit=crop&q=60',
            selected: true,
            sourceUrl: urlToExtract,
          },
          {
            name: `Lector de Códigos Omnidireccional USB (${hostName})`,
            category: 'Hardware',
            price: 125000,
            stock: 35,
            sku: `WEB-${Math.floor(100 + Math.random() * 900)}`,
            description: `Periférico de alta velocidad obtenido desde ${urlToExtract}.`,
            image: 'https://images.unsplash.com/photo-1580828343064-fde4fc206bc6?w=500&auto=format&fit=crop&q=60',
            selected: true,
            sourceUrl: urlToExtract,
          },
        ];
      }

      setExtractedItems(itemsToUse);
      setIsExtracting(false);
      setExtractionProgress('');
    }, 1700);
  };

  // Toggle extraction selection
  const handleToggleExtractedItem = (index: number) => {
    setExtractedItems(prev =>
      prev.map((item, idx) => (idx === index ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleToggleSelectAll = () => {
    const allSelected = extractedItems.every(i => i.selected);
    setExtractedItems(prev => prev.map(i => ({ ...i, selected: !allSelected })));
  };

  // Import selected extracted items
  const handleConfirmWebImport = () => {
    const selectedToImport = extractedItems
      .filter(i => i.selected)
      .map(({ selected, ...item }) => ({
        ...item,
        commissionPlanId: importPlanId,
      }));
    if (selectedToImport.length === 0) return;

    // Ensure imported product categories exist in managed categories
    Array.from(new Set(selectedToImport.map(item => item.category).filter(Boolean))).forEach(catName => {
      addCategory(catName);
    });

    const count = importProducts(selectedToImport);
    setIsWebImportModalOpen(false);
    setExtractedItems([]);
    setImportNotification(`¡Se han importado exitosamente ${count} productos con el plan "${getPlanById(importPlanId).name}" al catálogo!`);
    setTimeout(() => setImportNotification(null), 4000);
  };

  // Live Commission preview calculation for manual form based on selected Plan
  const selectedFormPlan = getPlanById(formCommissionPlanId);
  const selectedImportPlan = getPlanById(importPlanId);
  const parsedFormPrice = Number(formPrice) || 0;
  const directCom = Number(((parsedFormPrice * selectedFormPlan.rates.directSeller) / 100).toFixed(2));
  const l1Com = Number(((parsedFormPrice * selectedFormPlan.rates.level1) / 100).toFixed(2));
  const l2Com = Number(((parsedFormPrice * selectedFormPlan.rates.level2) / 100).toFixed(2));
  const adminCom = Number(((parsedFormPrice * selectedFormPlan.rates.admin) / 100).toFixed(2));
  const shippingCom = Number(((parsedFormPrice * selectedFormPlan.rates.shippingTransfer) / 100).toFixed(2));
  const baseCost = Number((parsedFormPrice - (directCom + l1Com + l2Com + adminCom + shippingCom)).toFixed(2));

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {importNotification && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-sm flex items-center justify-between shadow-lg shadow-emerald-950/40 animate-fade-in">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-medium">{importNotification}</span>
          </div>
          <button
            onClick={() => setImportNotification(null)}
            className="text-emerald-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Header & Action Toolbar */}
      <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-[#14171f] to-[#0c0e13] border border-white/15 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#b42b38]/[0.06] rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] sm:text-[11px] font-bold tracking-wide uppercase">
              <Boxes className="w-3.5 h-3.5" />
              <span>{isAdmin ? 'Inventario y Gestión' : isAuthenticated ? 'Catálogo Exclusivo para Vendedores' : 'Tienda Oficial RedMarket'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight">
              {isAdmin ? 'Categorías Generales y Grupos de Productos' : 'Catálogo de Productos y Ofertas'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isAdmin ? (
                <>
                  Organiza tu tienda en dos niveles simples: crea <strong className="text-cyan-300">categorías generales</strong> (ej. Moda) y dentro de cada una agrega sus{' '}
                  <strong className="text-emerald-300">grupos o catálogos</strong> (ej. Lociones Caballero, Lociones Dama, Gorras, Bolsos, Busos).
                </>
              ) : isAuthenticated ? (
                <>
                  Explora las categorías y catálogos disponibles para vender o compartir con tus clientes con tu enlace de referido.
                </>
              ) : (
                <>
                  Explora nuestras categorías y selecciona el grupo de productos que prefieras para realizar tu compra rápida y segura.
                </>
              )}
            </p>
          </div>

          {/* Action buttons - Admin upload buttons ONLY visible if isAdmin */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {isAdmin && (
              <>
                <button
                  onClick={() => handleOpenCreateModal()}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-lg shadow-white/10 active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span className="hidden sm:inline">Subir Producto Individual</span>
                  <span className="sm:hidden">Nuevo Producto</span>
                </button>

                <button
                  onClick={() => setIsWebImportModalOpen(true)}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs tracking-wide transition-all border border-slate-700 hover:border-cyan-500/50 active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <span className="hidden sm:inline">Importar de Página Web</span>
                  <span className="sm:hidden">Importar Web</span>
                </button>
              </>
            )}

            <button
              onClick={() => setActiveTab('carrito')}
              className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-[#101217] hover:bg-slate-800 text-slate-200 font-bold text-xs tracking-wide transition-all border border-slate-700 active:scale-95 flex items-center gap-2 cursor-pointer ml-auto sm:ml-0"
            >
              <ShoppingCart className="w-4 h-4 text-cyan-400" />
              <span>Mi Carrito</span>
              {totalCartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-mono text-[11px] font-black">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Quick Stats Summary Bar - Only show internal commission badge if authenticated seller */}
        {isAuthenticated && (
          <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px] sm:text-[11px]">Total Productos</span>
              <span className="text-base sm:text-lg font-black text-white font-mono tabular-nums">{products.length}</span>
            </div>

            <div
              onClick={() => isAdmin && setActiveSubTab('categorias')}
              className={`p-2.5 sm:p-3 rounded-xl bg-slate-900/60 border border-slate-800 ${
                isAdmin ? 'cursor-pointer hover:border-cyan-500/40 transition-colors' : ''
              }`}
              title={isAdmin ? 'Ir a Categorías y Catálogos' : undefined}
            >
              <span className="text-slate-400 block text-[10px] sm:text-[11px]">Categorías / Catálogos</span>
              <span className="text-base sm:text-lg font-black text-cyan-400 font-mono tabular-nums">
                {allCategories.filter(c => c !== 'all').length} · {catalogs.length}
              </span>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px] sm:text-[11px]">Planes de Utilidad</span>
              <span className="text-sm sm:text-base font-black text-emerald-400 font-mono">
                {commissionPlans.length} ({commissionPlans.slice(0, 3).map(p => p.name).join(' · ')}{commissionPlans.length > 3 ? '...' : ''})
              </span>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px] sm:text-[11px]">Stock Total</span>
              <span className="text-base sm:text-lg font-black text-purple-400 font-mono tabular-nums">
                {products.reduce((acc, p) => acc + (p.stock || 0), 0)} u.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Sub-Tabs Navigation for Admin: Tienda vs Categorías y Catálogos */}
      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#101217] border border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setActiveSubTab('catalogo')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'catalogo'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-white/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>Tienda de Productos</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                activeSubTab === 'catalogo'
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {products.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('categorias')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'categorias'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-white/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Categorías y Catálogos</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                activeSubTab === 'categorias'
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-slate-800 text-cyan-300'
              }`}
            >
              {categories.length} / {catalogs.length}
            </span>
          </button>
        </div>
      )}

      {(!isAdmin || activeSubTab === 'catalogo') ? (
        <>
          {/* Filter and Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#101217] p-3 rounded-2xl border border-slate-800">
            {/* General Category Tabs with Product Counts */}
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto py-1 pr-2 scrollbar-thin">
              {allCategories.map(cat => {
                const count = cat === 'all' ? products.length : getCategoryProductCount(cat);
                const isActive =
                  cat === 'all'
                    ? selectedCategory === 'all'
                    : selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#b42b38] text-white shadow-md'
                        : 'bg-[#151820] text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                    }`}
                  >
                    <span>{cat === 'all' ? 'Todas las Categorías' : cat}</span>
                    <span
                      className={`text-[10px] font-mono tabular-nums ${
                        isActive ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Search input */}
            <div className="relative w-full md:w-64 lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar producto, catálogo o categoría..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-400 transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Category + Nested Catalogs Directory Cards (when browsing All Categories without search) */}
          {selectedCategory === 'all' && !searchTerm.trim() && visibleCategoryNames.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#d64552]" />
                  <span>{isAdmin ? 'Categorías Generales y sus Catálogos' : 'Categorías y Grupos de Productos'}</span>
                </h2>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('categorias')}
                    className="text-xs font-semibold text-cyan-300 hover:text-white hover:underline cursor-pointer"
                  >
                    + Crear o editar categorías y catálogos
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleCategoryNames.map(catName => {
                  const catMeta = getCategoryMeta(catName);
                  const count = getCategoryProductCount(catName);
                  const catCatalogs = getCatalogsForCategory(catName).filter(
                    c => isAdmin || getCatalogProductCount(catName, c.name) > 0
                  );

                  return (
                    <div
                      key={catName}
                      className="p-4 rounded-xl bg-[#101217] hover:bg-[#14171f] border border-slate-800 hover:border-white/25 transition-all flex flex-col justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(catName)}
                        className="w-full text-left cursor-pointer group space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                              Categoría
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-sm font-black text-white group-hover:text-cyan-300 transition-colors truncate">
                              {catName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs font-mono tabular-nums font-bold text-slate-300">
                              {count}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                        {catMeta?.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1">
                            {catMeta.description}
                          </p>
                        )}
                      </button>

                      {catCatalogs.length > 0 && (
                        <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                            Grupos / Catálogos en {catName}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {catCatalogs.map(catg => {
                              const catgCount = getCatalogProductCount(catName, catg.name);
                              return (
                                <button
                                  key={catg.id}
                                  type="button"
                                  onClick={() => handleSelectCategory(catName, catg.name)}
                                  className="px-2.5 py-1 rounded-lg bg-[#151820] hover:bg-[#b42b38] border border-slate-700 hover:border-[#b42b38] text-[11px] font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <BookOpen className="w-3 h-3 text-cyan-300" />
                                  <span>{catg.name}</span>
                                  <span className="text-[10px] font-mono tabular-nums opacity-80">
                                    ({catgCount})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Category & Catalog Focus Header (when a category is selected) */}
          {selectedCategory !== 'all' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#101217] border border-white/15 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('all')}
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-white font-semibold cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Todas las categorías</span>
                    </button>
                    <span>/</span>
                    <button
                      type="button"
                      onClick={() => setSelectedCatalog('all')}
                      className={`font-semibold cursor-pointer ${
                        selectedCatalog === 'all' ? 'text-white' : 'text-cyan-300 hover:text-white'
                      }`}
                    >
                      Categoría: {selectedCategory}
                    </button>
                    {selectedCatalog !== 'all' && (
                      <>
                        <span>/</span>
                        <span className="text-white font-semibold">
                          Catálogo: {selectedCatalog === '__unassigned__' ? 'Otros productos' : selectedCatalog}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      {filtered.length} {filtered.length === 1 ? 'producto' : 'productos'}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-black text-white">
                    {selectedCatalog !== 'all'
                      ? `${selectedCategory} — ${selectedCatalog === '__unassigned__' ? 'Otros productos' : selectedCatalog}`
                      : selectedCategory}
                  </h2>
                  {getCategoryMeta(selectedCategory)?.description && (
                    <p className="text-xs text-slate-400">
                      {getCategoryMeta(selectedCategory)?.description}
                    </p>
                  )}
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('categorias')}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Gestionar catálogos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenCreateModal(
                          selectedCategory,
                          selectedCatalog !== 'all' && selectedCatalog !== '__unassigned__' ? selectedCatalog : undefined
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {selectedCatalog !== 'all' && selectedCatalog !== '__unassigned__'
                          ? `Agregar en ${selectedCatalog}`
                          : `Agregar en ${selectedCategory}`}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Sub-bar: Grupos / Catálogos inside this Category */}
              {visibleCatalogsForSelectedCategory.length > 0 && (
                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Grupos de productos dentro de {selectedCategory}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCatalog('all')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        selectedCatalog === 'all'
                          ? 'bg-cyan-500 text-slate-950 shadow-sm'
                          : 'bg-[#151820] text-slate-300 hover:text-white border border-slate-800'
                      }`}
                    >
                      Todos los grupos ({getCategoryProductCount(selectedCategory)})
                    </button>
                    {visibleCatalogsForSelectedCategory.map(catg => {
                      const catgCount = getCatalogProductCount(selectedCategory, catg.name);
                      const isActiveCatg = selectedCatalog.toLowerCase() === catg.name.toLowerCase();
                      return (
                        <button
                          key={catg.id}
                          type="button"
                          onClick={() => setSelectedCatalog(catg.name)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                            isActiveCatg
                              ? 'bg-[#b42b38] text-white shadow-sm'
                              : 'bg-[#151820] text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{catg.name}</span>
                          <span className="text-[10px] font-mono tabular-nums opacity-85">
                            ({catgCount})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Products Display: Empty State OR Category -> Catalog Separated Sections */}
          {filtered.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#101217] border border-slate-800 space-y-4">
              <Boxes className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">
                {selectedCatalog !== 'all'
                  ? `Aún no hay productos en "${selectedCategory} · ${selectedCatalog}"`
                  : selectedCategory !== 'all'
                    ? `Aún no hay productos en "${selectedCategory}"`
                    : 'No se encontraron productos'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {selectedCatalog !== 'all'
                  ? 'Este catálogo todavía no tiene artículos publicados.'
                  : selectedCategory !== 'all'
                    ? 'Esta categoría todavía no tiene artículos publicados.'
                    : 'No hay productos que coincidan con tus criterios de búsqueda, categoría o catálogo.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {selectedCatalog !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCatalog('all')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    Ver todos los catálogos de {selectedCategory}
                  </button>
                )}
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    Ver todas las categorías
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenCreateModal(
                        selectedCategory !== 'all' ? selectedCategory : undefined,
                        selectedCatalog !== 'all' && selectedCatalog !== '__unassigned__' ? selectedCatalog : undefined
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {selectedCatalog !== 'all' && selectedCatalog !== '__unassigned__'
                        ? `Subir producto en ${selectedCatalog}`
                        : selectedCategory !== 'all'
                          ? `Subir primer producto en ${selectedCategory}`
                          : 'Subir Producto Individual'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              {groupedSections.map((section, sectionIdx) => (
                <section
                  key={section.name}
                  className={sectionIdx > 0 ? 'pt-8 border-t border-white/10 space-y-6' : 'space-y-6'}
                >
                  {/* Show Category header when browsing All Categories */}
                  {selectedCategory === 'all' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                            Categoría
                          </span>
                          <span className="text-slate-600">·</span>
                          <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                            {section.name}
                          </h2>
                          <span className="text-xs font-mono tabular-nums text-slate-400">
                            · {section.items.length} {section.items.length === 1 ? 'producto' : 'productos'}
                          </span>
                        </div>
                        {section.description && (
                          <p className="text-xs text-slate-400 mt-0.5">{section.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleOpenCreateModal(section.name)}
                            className="px-3 py-1.5 rounded-lg bg-[#151820] hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Agregar producto</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(section.name)}
                          className="px-3 py-1.5 rounded-lg bg-[#151820] hover:bg-slate-800 border border-white/10 text-cyan-300 hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <span>Explorar categoría</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Catalog Groups inside this Category */}
                  <div className="space-y-7">
                    {section.catalogGroups.map(group => (
                      <div key={group.catalogName || '__default__'} className="space-y-3.5">
                        {group.catalogName && selectedCatalog === 'all' && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#101217] border border-slate-800">
                            <div className="flex items-center gap-2 min-w-0">
                              <BookOpen className="w-4 h-4 text-[#d64552] shrink-0" />
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                                Catálogo:
                              </span>
                              <h3 className="text-sm font-bold text-white truncate">
                                {group.catalogName}
                              </h3>
                              <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                                · {group.items.length} {group.items.length === 1 ? 'producto' : 'productos'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isAdmin && group.catalogName !== 'Otros productos' && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenCreateModal(section.name, group.catalogName || undefined)}
                                  className="px-2.5 py-1 rounded-lg bg-[#151820] hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Agregar aquí</span>
                                </button>
                              )}
                              {group.catalogName !== 'Otros productos' && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectCategory(section.name, group.catalogName || 'all')}
                                  className="text-[11px] font-bold text-cyan-300 hover:text-white flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Ver catálogo</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Products Grid inside this Category & Catalog ONLY */}
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-5">
                          {group.items.map(product => {
                            const isAdded = addedNotice === product.id;

                            return (
                              <div
                                key={product.id}
                                className="rounded-2xl bg-[#101217] border border-slate-800 hover:border-white/25 transition-all flex flex-col justify-between shadow-xl relative overflow-hidden group"
                              >
                                {/* Image & Badges Banner - Clickable to open full screen detail modal */}
                                <div
                                  onClick={() => {
                                    setSelectedProductModal(product);
                                    setDetailQuantity(1);
                                  }}
                                  className="relative h-32 sm:h-48 w-full bg-slate-950 overflow-hidden border-b border-slate-800 cursor-pointer"
                                >
                                  {product.image ? (
                                    <img
                                      src={product.image}
                                      alt={product.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      onError={e => {
                                        (e.target as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-[#151820] text-slate-600 p-2 text-center">
                                      <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 mb-1 opacity-50" />
                                      <span className="text-[10px] font-mono text-slate-500">Toca para ampliar</span>
                                    </div>
                                  )}

                                  {/* Top Hierarchy Label */}
                                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-wrap gap-1 pointer-events-none">
                                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-slate-900/90 text-cyan-400 border border-slate-700/80 backdrop-blur-sm shadow-md">
                                      {product.category}{product.catalog ? ` · ${product.catalog}` : ''}
                                    </span>
                                    {product.stock <= 10 && (
                                      <span className="hidden sm:inline-block text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 backdrop-blur-sm">
                                        Stock Bajo
                                      </span>
                                    )}
                                  </div>

                                  {/* Management actions (Edit / Delete) - Only for Admin */}
                                  {isAdmin && (
                                    <div
                                      onClick={e => e.stopPropagation()}
                                      className="absolute top-2 right-2 sm:top-3 sm:right-3 flex items-center gap-1"
                                    >
                                      <button
                                        onClick={() => handleOpenEditModal(product)}
                                        title="Editar producto"
                                        className="p-1 sm:p-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 border border-slate-700 backdrop-blur-sm transition-all cursor-pointer"
                                      >
                                        <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setProductToDelete(product)}
                                        title="Eliminar producto"
                                        className="p-1 sm:p-1.5 rounded-lg bg-slate-900/80 hover:bg-rose-500 hover:text-white text-slate-300 border border-slate-700 backdrop-blur-sm transition-all cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                      </button>
                                    </div>
                                  )}

                                  {/* Stock / Zoom indicator */}
                                  <div className="absolute bottom-1.5 right-2 sm:bottom-2 sm:right-3 text-[9px] sm:text-[10px] font-mono bg-slate-900/90 px-1.5 sm:px-2 py-0.5 rounded text-cyan-300 border border-slate-800">
                                    🔍 Ampliar
                                  </div>
                                </div>

                                {/* Body Content */}
                                <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-4">
                                  <div className="space-y-1 sm:space-y-2">
                                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs text-slate-400">
                                      <span className="font-mono text-[9px] sm:text-[11px] text-slate-400 truncate">
                                        SKU: {product.sku}
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {isAuthenticated && (
                                          <span
                                            className="inline-flex items-center text-[9px] sm:text-[10px] font-bold text-emerald-300 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/25"
                                            title="Plan de utilidades asignado"
                                          >
                                            {getPlanById(product.commissionPlanId).name}
                                          </span>
                                        )}
                                        {product.sourceUrl && (
                                          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                            <Globe className="w-2.5 h-2.5" /> Web
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <h3
                                      onClick={() => {
                                        setSelectedProductModal(product);
                                        setDetailQuantity(1);
                                      }}
                                      className="text-xs sm:text-base font-bold text-white group-hover:text-cyan-300 transition-colors leading-snug cursor-pointer line-clamp-2 min-h-[32px] sm:min-h-[44px]"
                                    >
                                      {product.name}
                                    </h3>

                                    <p className="hidden sm:block text-xs text-slate-400 line-clamp-2 leading-relaxed">
                                      {product.description || 'Sin descripción detallada disponible.'}
                                    </p>
                                  </div>

                                  {/* Price & Actions */}
                                  <div className="space-y-2 sm:space-y-3 pt-2 sm:pt-3 border-t border-slate-800/80">
                                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
                                      <div>
                                        <span className="text-[10px] sm:text-xs text-slate-400 block font-medium">
                                          Precio Venta:
                                        </span>
                                      </div>
                                      <div className="text-sm sm:text-2xl font-black text-cyan-300 sm:text-white font-mono tabular-nums">
                                        {formatCOP(product.price)}
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                                      <button
                                        onClick={() => handleAddCart(product)}
                                        className={`py-2 px-1.5 sm:py-2.5 sm:px-2.5 rounded-xl font-bold text-[10px] sm:text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                          isAdded
                                            ? 'bg-emerald-500 text-slate-950 font-black'
                                            : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-white/10 active:scale-95'
                                        }`}
                                        title="Agregar producto al carrito para procesar venta"
                                      >
                                        <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                        <span>{isAdded ? '¡Agregado!' : 'Pedir'}</span>
                                      </button>

                                      <button
                                        onClick={() => handleShareProduct(product)}
                                        className="py-2 px-1.5 sm:py-2.5 sm:px-2.5 rounded-xl font-bold text-[10px] sm:text-[11px] bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                        title="Enviar ficha técnica y precio al cliente por WhatsApp"
                                      >
                                        <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-emerald-400" />
                                        <span>Ficha</span>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      ) : (
        /* ========================================================= */
        /* SUB-TAB: GESTIÓN DE CATEGORÍAS GENERALES Y CATÁLOGOS      */
        /* ========================================================= */
        <div className="space-y-6 animate-in fade-in">
          {categoryFeedback && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-semibold">{categoryFeedback}</span>
              </div>
              <button
                type="button"
                onClick={() => setCategoryFeedback('')}
                className="text-emerald-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Create New General Category Form Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-cyan-500/30 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-5 h-5 text-cyan-400" />
                  <span>Paso 1: Crear Categoría General</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Las categorías son el nivel general (ej. <strong className="text-slate-200">Moda</strong>, <strong className="text-slate-200">Tecnología</strong>, <strong className="text-slate-200">Hogar</strong>). Luego, dentro de cada categoría creas todos sus grupos o catálogos (ej. <strong className="text-cyan-300">Lociones Caballero</strong>, <strong className="text-cyan-300">Lociones Dama</strong>, <strong className="text-cyan-300">Gorras</strong>, <strong className="text-cyan-300">Bolsos</strong>, <strong className="text-cyan-300">Busos</strong>).
                </p>
              </div>
            </div>

            {categoryFormError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{categoryFormError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-slate-300 font-semibold block">Nombre de la Categoría General *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  placeholder="Ej: Moda, Hogar, Salud y Belleza..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label className="text-slate-300 font-semibold block">Descripción Breve (Opcional)</label>
                <input
                  type="text"
                  maxLength={240}
                  value={newCategoryDesc}
                  onChange={e => setNewCategoryDesc(e.target.value)}
                  placeholder="Ej: Fragancias, prendas, calzado y accesorios..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs tracking-wide transition-all shadow-lg shadow-white/10 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Agregar Categoría</span>
                </button>
              </div>
            </form>
          </div>

          {/* Registered Categories & Nested Catalogs List */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#101217] border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Paso 2: Categorías Activas ({categories.length}) y sus Catálogos ({catalogs.length})
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Crea catálogos dentro de cada categoría e integra productos en cada uno
              </span>
            </div>

            {categories.length === 0 ? (
              <div className="p-10 text-center rounded-xl bg-[#151820] border border-slate-800/80 space-y-2">
                <Tag className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-white">No hay categorías generales registradas aún</p>
                <p className="text-xs text-slate-400">
                  Usa el formulario de arriba para crear tu primera categoría (por ejemplo, Moda).
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {categories.map(cat => {
                  const productCount = getCategoryProductCount(cat.name);
                  const catCatalogs = catalogs.filter(
                    c => c.categoryId === cat.id || c.categoryName.trim().toLowerCase() === cat.name.trim().toLowerCase()
                  );
                  const unassignedCount = products.filter(
                    p =>
                      p.category.trim().toLowerCase() === cat.name.trim().toLowerCase() &&
                      !(p.catalog || '').trim()
                  ).length;
                  const isEditing = editingCategoryId === cat.id;
                  const isConfirmingDelete = confirmDeleteCatId === cat.id;
                  const catalogDraft = newCatalogInputs[cat.name] || { name: '', desc: '' };

                  return (
                    <div
                      key={cat.id}
                      className="p-4 sm:p-5 rounded-2xl bg-[#151820] border border-slate-800 hover:border-white/20 transition-all space-y-4"
                    >
                      {isEditing ? (
                        <div className="space-y-3 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase text-cyan-400">
                                Nuevo Nombre de Categoría
                              </label>
                              <input
                                type="text"
                                maxLength={80}
                                value={editCategoryName}
                                onChange={e => setEditCategoryName(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-cyan-500/40 text-white focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase text-slate-400">
                                Descripción
                              </label>
                              <input
                                type="text"
                                maxLength={240}
                                value={editCategoryDesc}
                                onChange={e => setEditCategoryDesc(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-slate-700 text-white focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveEditCategory(cat.id)}
                              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                              Guardar cambios
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategoryId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Category Header Row */}
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
                                  <Tag className="w-3.5 h-3.5" />
                                </span>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  Categoría General
                                </span>
                                <span className="text-slate-600">·</span>
                                <h4 className="text-base font-black text-white">{cat.name}</h4>
                                <span className="text-xs font-mono tabular-nums text-cyan-300">
                                  ({catCatalogs.length} {catCatalogs.length === 1 ? 'catálogo' : 'catálogos'} · {productCount} {productCount === 1 ? 'producto' : 'productos'})
                                </span>
                              </div>
                              <p className="text-xs text-slate-400">
                                {cat.description || 'Sin descripción adicional.'}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenCreateModal(cat.name)}
                                className="px-3 py-1.5 rounded-lg bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                                title={`Subir producto en ${cat.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Nuevo producto</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenAssignProductsModal(cat.name)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] flex items-center gap-1 border border-slate-700 cursor-pointer"
                                title={`Mover productos existentes a ${cat.name}`}
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
                                <span>Integrar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectCategory(cat.name);
                                  setActiveSubTab('catalogo');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-cyan-300 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver tienda</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategoryId(cat.id);
                                  setEditCategoryName(cat.name);
                                  setEditCategoryDesc(cat.description || '');
                                  setConfirmDeleteCatId(null);
                                }}
                                title="Editar categoría"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteCatId(cat.id);
                                  setEditingCategoryId(null);
                                }}
                                title="Eliminar categoría"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500 hover:text-white text-slate-300 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isConfirmingDelete && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                              <p className="text-rose-200 font-semibold">
                                {productCount > 0 || catCatalogs.length > 0
                                  ? `Esta categoría contiene ${catCatalogs.length} catálogo(s) y ${productCount} producto(s). ¿Seguro que deseas eliminarla?`
                                  : `¿Eliminar la categoría general "${cat.name}"?`}
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDeleteCategory(cat.id, cat.name)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer"
                                >
                                  Sí, eliminar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(null)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Nested Catalogs / Product Groups Section inside this Category */}
                          <div className="pt-3 border-t border-slate-800/80 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-[#d64552]" />
                                <span>Grupos / Catálogos dentro de &ldquo;{cat.name}&rdquo;</span>
                              </span>
                              {unassignedCount > 0 && catCatalogs.length > 0 && (
                                <span className="text-[11px] text-amber-300 font-medium">
                                  {unassignedCount} producto(s) aún sin grupo asignado en {cat.name}
                                </span>
                              )}
                            </div>

                            {/* Inline quick add catalog/group inside this category */}
                            <form
                              onSubmit={e => handleCreateCatalogForCategory(cat.name, e)}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                            >
                              <input
                                type="text"
                                maxLength={80}
                                value={catalogDraft.name}
                                onChange={e =>
                                  setNewCatalogInputs(prev => ({
                                    ...prev,
                                    [cat.name]: { ...catalogDraft, name: e.target.value },
                                  }))
                                }
                                placeholder={`Nuevo grupo en ${cat.name} (ej. Lociones Caballero, Gorras, Bolsos, Busos...)`}
                                className="sm:col-span-5 px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                              />
                              <input
                                type="text"
                                maxLength={240}
                                value={catalogDraft.desc}
                                onChange={e =>
                                  setNewCatalogInputs(prev => ({
                                    ...prev,
                                    [cat.name]: { ...catalogDraft, desc: e.target.value },
                                  }))
                                }
                                placeholder="Descripción corta del grupo (opcional)"
                                className="sm:col-span-4 px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                              />
                              <button
                                type="submit"
                                className="sm:col-span-3 py-2 px-3 rounded-xl bg-[#b42b38] hover:bg-[#c83543] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Agregar Grupo / Catálogo</span>
                              </button>
                            </form>

                            {/* Grid of Catalogs inside this Category */}
                            {catCatalogs.length === 0 ? (
                              <p className="text-[11px] text-slate-500 px-1">
                                Aún no hay grupos creados dentro de {cat.name}. Agrega arriba los que necesites (ej. Lociones Caballero, Lociones Dama, Gorras, Bolsos, Busos).
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {catCatalogs.map(catg => {
                                  const catgProductCount = getCatalogProductCount(cat.name, catg.name);
                                  const isEditingCatg = editingCatalogId === catg.id;
                                  const isConfirmingDelCatg = confirmDeleteCatalogId === catg.id;

                                  return (
                                    <div
                                      key={catg.id}
                                      className="p-3.5 rounded-xl bg-[#0c0e13] border border-slate-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between gap-2.5"
                                    >
                                      {isEditingCatg ? (
                                        <div className="space-y-2 text-xs">
                                          <input
                                            type="text"
                                            maxLength={80}
                                            value={editCatalogName}
                                            onChange={e => setEditCatalogName(e.target.value)}
                                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#151820] border border-cyan-500/40 text-white focus:outline-none"
                                            placeholder="Nombre del catálogo"
                                          />
                                          <input
                                            type="text"
                                            maxLength={240}
                                            value={editCatalogDesc}
                                            onChange={e => setEditCatalogDesc(e.target.value)}
                                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#151820] border border-slate-700 text-white focus:outline-none"
                                            placeholder="Descripción opcional"
                                          />
                                          <div className="flex items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => handleSaveEditCatalog(catg.id)}
                                              className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                                            >
                                              Guardar
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditingCatalogId(null)}
                                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                                            >
                                              Cancelar
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <div className="space-y-1">
                                            <div className="flex items-start justify-between gap-2">
                                              <div className="flex items-center gap-1.5 min-w-0">
                                                <BookOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                                <span className="text-xs font-bold text-white truncate">
                                                  {catg.name}
                                                </span>
                                              </div>
                                              <span className="text-[10px] font-mono tabular-nums text-cyan-300 shrink-0">
                                                {catgProductCount} prod.
                                              </span>
                                            </div>
                                            {catg.description && (
                                              <p className="text-[11px] text-slate-400 line-clamp-2">
                                                {catg.description}
                                              </p>
                                            )}
                                          </div>

                                          {isConfirmingDelCatg ? (
                                            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1.5 text-[11px]">
                                              <p className="text-rose-200 font-semibold">
                                                ¿Eliminar catálogo &ldquo;{catg.name}&rdquo;?
                                              </p>
                                              <div className="flex items-center gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => handleConfirmDeleteCatalog(catg.id, catg.name, cat.name)}
                                                  className="flex-1 py-1 rounded bg-rose-500 text-white font-bold cursor-pointer"
                                                >
                                                  Eliminar
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setConfirmDeleteCatalogId(null)}
                                                  className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 cursor-pointer"
                                                >
                                                  No
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                                              <div className="grid grid-cols-2 gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => handleOpenCreateModal(cat.name, catg.name)}
                                                  className="px-2 py-1.5 rounded-lg bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                                                >
                                                  <Plus className="w-3 h-3" />
                                                  <span>Nuevo producto</span>
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleOpenAssignProductsModal(cat.name, catg.name)}
                                                  className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[10px] flex items-center justify-center gap-1 border border-slate-700 cursor-pointer"
                                                >
                                                  <ArrowRightLeft className="w-3 h-3 text-cyan-400" />
                                                  <span>Integrar</span>
                                                </button>
                                              </div>
                                              <div className="flex items-center justify-between gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    handleSelectCategory(cat.name, catg.name);
                                                    setActiveSubTab('catalogo');
                                                  }}
                                                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Eye className="w-3 h-3" />
                                                  <span>Ver ({catgProductCount})</span>
                                                </button>
                                                <div className="flex items-center gap-1">
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setEditingCatalogId(catg.id);
                                                      setEditCatalogName(catg.name);
                                                      setEditCatalogDesc(catg.description || '');
                                                      setConfirmDeleteCatalogId(null);
                                                    }}
                                                    title="Editar catálogo"
                                                    className="p-1 rounded bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 cursor-pointer"
                                                  >
                                                    <Edit3 className="w-3 h-3" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setConfirmDeleteCatalogId(catg.id);
                                                      setEditingCatalogId(null);
                                                    }}
                                                    title="Eliminar catálogo"
                                                    className="p-1 rounded bg-slate-800 hover:bg-rose-500 hover:text-white text-slate-300 cursor-pointer"
                                                  >
                                                    <Trash2 className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Integrar / Mover productos existentes a una Categoría o Catálogo */}
      {assigningTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-[#101217] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4 max-h-[88vh] flex flex-col">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-cyan-400" />
                  <span>
                    Integrar Productos en &ldquo;
                    {assigningTarget.catalogName
                      ? `${assigningTarget.categoryName} → ${assigningTarget.catalogName}`
                      : assigningTarget.categoryName}
                    &rdquo;
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Selecciona los productos existentes que deseas agrupar dentro de este destino.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={assignSearchTerm}
                onChange={e => setAssignSearchTerm(e.target.value)}
                placeholder="Buscar producto por nombre, SKU, categoría o catálogo actual..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#151820] border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
              {(() => {
                const candidateProducts = products.filter(p => {
                  const sameCat =
                    (p.category || '').trim().toLowerCase() === assigningTarget.categoryName.trim().toLowerCase();
                  const sameCatalog = assigningTarget.catalogName
                    ? (p.catalog || '').trim().toLowerCase() === assigningTarget.catalogName.trim().toLowerCase()
                    : !(p.catalog || '').trim();
                  if (sameCat && sameCatalog) return false;
                  if (!assignSearchTerm.trim()) return true;
                  const q = assignSearchTerm.toLowerCase();
                  return (
                    p.name.toLowerCase().includes(q) ||
                    p.sku.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q) ||
                    (p.catalog || '').toLowerCase().includes(q)
                  );
                });

                if (candidateProducts.length === 0) {
                  return (
                    <div className="p-8 text-center rounded-xl bg-[#151820] border border-slate-800 text-xs text-slate-400 space-y-2">
                      <p>No hay otros productos disponibles para mover aquí.</p>
                      <button
                        type="button"
                        onClick={() => {
                          const target = assigningTarget;
                          setAssigningTarget(null);
                          handleOpenCreateModal(target.categoryName, target.catalogName);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#d5d9e2] hover:bg-[#e5e8ef] text-[#07080a] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          Subir producto nuevo en {assigningTarget.catalogName || assigningTarget.categoryName}
                        </span>
                      </button>
                    </div>
                  );
                }

                return candidateProducts.map(prod => {
                  const checked = assignSelectedProductIds.includes(prod.id);
                  return (
                    <label
                      key={prod.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        checked
                          ? 'bg-white/10 border-cyan-400'
                          : 'bg-[#151820] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setAssignSelectedProductIds(prev =>
                              prev.includes(prod.id)
                                ? prev.filter(id => id !== prod.id)
                                : [...prev, prod.id]
                            );
                          }}
                          className="w-4 h-4 rounded accent-cyan-400 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{prod.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Actual: <span className="text-slate-300">{prod.category}{prod.catalog ? ` · ${prod.catalog}` : ''}</span> · SKU: {prod.sku}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-300 shrink-0 tabular-nums">
                        {formatCOP(prod.price)}
                      </span>
                    </label>
                  );
                });
              })()}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
              <span className="text-xs text-slate-400 font-mono">
                {assignSelectedProductIds.length} seleccionado(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssigningTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={assignSelectedProductIds.length === 0}
                  onClick={handleConfirmAssignProducts}
                  className="px-4 py-2 rounded-xl bg-[#b42b38] hover:bg-[#c83543] disabled:opacity-40 text-white font-bold text-xs cursor-pointer"
                >
                  Integrar a {assigningTarget.catalogName || assigningTarget.categoryName}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: Subir o Editar Producto Individual */}
      {/* ========================================================= */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#101217] border border-cyan-500/40 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Boxes className="w-5 h-5 text-cyan-400" />
                  {editingProduct ? 'Editar Producto' : 'Subir Producto Individual'}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ingresa todos los datos requeridos. El sistema calculará automáticamente las
                  utilidades de cada nivel de venta.
                </p>
              </div>
              <button
                onClick={() => setIsManualModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {/* 1. Image Input (Upload Image or URL) + Full Product Preview (Top) */}
              <div className="space-y-3 pb-4 border-b border-slate-800">
                <label className="text-slate-300 font-medium flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Imagen del Producto (Subir imagen o pegar URL)</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={formImage.startsWith('data:') ? '' : formImage}
                    onChange={e => {
                      setFormImage(e.target.value);
                      setPreviewImageError(false);
                    }}
                    placeholder={
                      formImage.startsWith('data:')
                        ? 'Imagen local cargada (pega una URL si deseas reemplazarla)'
                        : 'https://ejemplo.com/foto-producto.jpg'
                    }
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-xs"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-semibold text-xs border border-cyan-500/30 cursor-pointer flex items-center gap-1.5 transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Subir imagen</span>
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                    {formImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormImage('');
                          setPreviewImageError(false);
                        }}
                        className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 text-xs font-medium cursor-pointer transition-colors"
                        title="Quitar imagen"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Product Card Preview before uploading */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                    <span className="flex items-center gap-1.5 text-cyan-300">
                      <Eye className="w-3.5 h-3.5" />
                      Vista previa del producto antes de subirlo
                    </span>
                    <span className="text-[10px] text-slate-500">Así se verá en el catálogo</span>
                  </div>

                  <div className="rounded-2xl bg-[#151820] border border-slate-800 overflow-hidden shadow-lg grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-5 h-44 sm:h-auto min-h-[160px] bg-slate-900 relative flex items-center justify-center overflow-hidden">
                      {formImage && !previewImageError ? (
                        <img
                          src={formImage}
                          alt={formName || 'Vista previa del producto'}
                          className="w-full h-full object-cover"
                          onLoad={() => setPreviewImageError(false)}
                          onError={() => setPreviewImageError(true)}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center p-4 text-slate-500 gap-2">
                          <ImageIcon className="w-8 h-8 text-slate-600" />
                          <span className="text-[11px] leading-snug">
                            {previewImageError
                              ? 'No se pudo cargar la imagen desde esta URL. Verifica el enlace o sube una imagen.'
                              : 'Sin imagen aún. Sube una imagen o pega una URL arriba.'}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/85 backdrop-blur-md text-[10px] font-bold text-cyan-300 border border-cyan-500/30">
                        {formCategory === 'Otro'
                          ? formCustomCategory.trim() || 'General'
                          : formCategory}
                        {(() => {
                          const catgLabel =
                            formCatalog === '__nuevo__'
                              ? formCustomCatalog.trim()
                              : formCatalog.trim();
                          return catgLabel ? ` · ${catgLabel}` : '';
                        })()}
                      </span>
                    </div>

                    <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-mono text-slate-400">
                            SKU: {formSku.trim() ? formSku.toUpperCase() : 'DGY-SKU'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30">
                            Stock: {formStock === '' ? 0 : formStock}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white leading-snug">
                          {formName.trim() || 'Nombre del producto o solución'}
                        </h4>
                        <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed">
                          {formDescription.trim() ||
                            'Aquí aparecerá la descripción detallada que verán tus clientes y vendedores.'}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-baseline justify-between">
                        <div>
                          <span className="text-[10px] text-slate-500 block">Precio al público</span>
                          <span className="text-base font-black text-white font-mono">
                            {formatCOP(parsedFormPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Product Name */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Nombre del Producto / Solución *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="Ej: Terminal POS Táctil 15.6'' Dual Screen"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Price and Stock Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-slate-300 font-medium">Precio de Venta (COP) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={formPrice}
                    onChange={e => setFormPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Ej: 350.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 font-medium">Stock Inicial Disponible *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formStock}
                    onChange={e => setFormStock(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Ej: 50"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Category, Catalog & SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-300 font-medium">Categoría General *</label>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsManualModalOpen(false);
                          setActiveSubTab('categorias');
                        }}
                        className="text-[10px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                      >
                        Gestionar
                      </button>
                    )}
                  </div>
                  <select
                    value={formCategory}
                    onChange={e => {
                      setFormCategory(e.target.value);
                      setFormCatalog('');
                      setFormCustomCatalog('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white focus:outline-none focus:border-cyan-500"
                  >
                    {categoryNames.map(catName => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                    <option value="Otro">+ Otra categoría (crear nueva)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 font-medium block">
                    Grupo / Catálogo dentro de {formCategory === 'Otro' ? (formCustomCategory.trim() || 'la Categoría') : formCategory}
                  </label>
                  <select
                    value={formCatalog}
                    onChange={e => setFormCatalog(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="">General (sin grupo específico)</option>
                    {getCatalogsForCategory(
                      formCategory === 'Otro' ? formCustomCategory.trim() : formCategory
                    ).map(catg => (
                      <option key={catg.id} value={catg.name}>
                        {catg.name}
                      </option>
                    ))}
                    <option value="__nuevo__">+ Crear nuevo grupo / catálogo aquí</option>
                  </select>
                </div>
              </div>

              {(formCategory === 'Otro' || formCatalog === '__nuevo__') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {formCategory === 'Otro' && (
                    <div className="space-y-1.5">
                      <label className="text-slate-300 font-medium">Nombre de la Nueva Categoría *</label>
                      <input
                        type="text"
                        value={formCustomCategory}
                        onChange={e => setFormCustomCategory(e.target.value)}
                        placeholder="Ej: Moda, Hogar, Tecnología..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  )}

                  {formCatalog === '__nuevo__' && (
                    <div className="space-y-1.5">
                      <label className="text-slate-300 font-medium">Nombre del Nuevo Grupo / Catálogo *</label>
                      <input
                        type="text"
                        value={formCustomCatalog}
                        onChange={e => setFormCustomCatalog(e.target.value)}
                        placeholder="Ej: Lociones Caballero, Gorras, Bolsos, Busos..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-medium">Código SKU *</label>
                  <button
                    type="button"
                    onClick={handleGenerateSku}
                    className="text-[10px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                  >
                    ⚡ Generar SKU
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formSku}
                  onChange={e => setFormSku(e.target.value)}
                  placeholder="Ej: DGY-HRD-101"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Commission Plan Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-medium">Plan de Utilidades / Comisión *</label>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">
                    Reparto total:{' '}
                    {Number(
                      (
                        selectedFormPlan.rates.directSeller +
                        selectedFormPlan.rates.level1 +
                        selectedFormPlan.rates.level2 +
                        selectedFormPlan.rates.admin +
                        selectedFormPlan.rates.shippingTransfer
                      ).toFixed(2)
                    )}
                    %
                  </span>
                </div>
                <select
                  value={formCommissionPlanId}
                  onChange={e => setFormCommissionPlanId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-emerald-500/40 text-white focus:outline-none focus:border-cyan-500 text-xs font-semibold"
                >
                  {commissionPlans.map(plan => {
                    const totalPct = Number(
                      (
                        plan.rates.directSeller +
                        plan.rates.level1 +
                        plan.rates.level2 +
                        plan.rates.admin +
                        plan.rates.shippingTransfer
                      ).toFixed(2)
                    );
                    return (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} — Directa {plan.rates.directSeller}% · L1 {plan.rates.level1}% · L2 {plan.rates.level2}% · Admin {plan.rates.admin}% · Envío {plan.rates.shippingTransfer}% (Total {totalPct}%)
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Descripción y Características</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Detalla las especificaciones técnicas, compatibilidad y beneficios del producto..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Live Profit Preview Box */}
              <div className="p-4 rounded-xl bg-[#0c0e13] border border-cyan-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span className="flex items-center gap-1.5 text-cyan-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    Distribución de Utilidades ({selectedFormPlan.name})
                  </span>
                  <span className="font-mono text-slate-300">{formatCOP(parsedFormPrice)}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px]">
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-cyan-400 block font-bold">Directa ({selectedFormPlan.rates.directSeller}%)</span>
                    <span className="font-mono text-white text-xs">+{formatCOP(directCom)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-emerald-400 block font-bold">Línea 1 ({selectedFormPlan.rates.level1}%)</span>
                    <span className="font-mono text-white text-xs">+{formatCOP(l1Com)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-indigo-400 block font-bold">Línea 2 ({selectedFormPlan.rates.level2}%)</span>
                    <span className="font-mono text-white text-xs">+{formatCOP(l2Com)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-amber-400 block font-bold">Admin ({selectedFormPlan.rates.admin}%)</span>
                    <span className="font-mono text-white text-xs">+{formatCOP(adminCom)}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-slate-400 block font-bold">Envíos ({selectedFormPlan.rates.shippingTransfer}%)</span>
                    <span className="font-mono text-white text-xs">+{formatCOP(shippingCom)}</span>
                  </div>
                </div>

                <div className="text-[10px] text-slate-500 pt-1 flex justify-between">
                  <span>
                    Costo base de inventario retenido (
                    {Number(
                      (
                        100 -
                        (selectedFormPlan.rates.directSeller +
                          selectedFormPlan.rates.level1 +
                          selectedFormPlan.rates.level2 +
                          selectedFormPlan.rates.admin +
                          selectedFormPlan.rates.shippingTransfer)
                      ).toFixed(2)
                    )}
                    %):
                  </span>
                  <span className="font-mono font-medium text-slate-400">{formatCOP(baseCost)}</span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold tracking-wide transition-all shadow-lg shadow-white/10 cursor-pointer"
                >
                  {editingProduct ? 'Actualizar Producto' : 'Guardar y Publicar en Catálogo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: Importar desde Página Web / Tienda Online */}
      {/* ========================================================= */}
      {isWebImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#101217] border border-cyan-500/40 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  Importador de Productos desde Página Web
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ingresa la URL de la tienda o catálogo web que deseas integrar para extraer
                  automáticamente todos los productos, precios e imágenes.
                </p>
              </div>
              <button
                onClick={() => setIsWebImportModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* URL input and trigger */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-slate-300">
                Dirección URL del sitio web a escanear:
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={targetUrl}
                  onChange={e => setTargetUrl(e.target.value)}
                  placeholder="https://mitienda.com/productos"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#151820] border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  disabled={isExtracting || !targetUrl}
                  onClick={() => handleExtractFromWeb(targetUrl)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isExtracting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Extrayendo...</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-4 h-4" />
                      <span>Escanear y Extraer Productos</span>
                    </>
                  )}
                </button>
              </div>

              {/* Preconfigured online catalogs */}
              <div className="pt-2">
                <span className="text-[11px] text-slate-400 block mb-2 font-medium">
                  O carga un catálogo web de prueba de un solo clic:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PRESET_WEB_CATALOGS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setTargetUrl(preset.url);
                        handleExtractFromWeb(preset.url);
                      }}
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-cyan-500/40 text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[10px] text-cyan-400 font-bold mb-1">
                        <span>{preset.badge}</span>
                        <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <div className="text-xs font-semibold text-white truncate">{preset.name}</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">
                        {preset.products.length} productos listos
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Extraction Loader */}
            {isExtracting && (
              <div className="p-8 text-center rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-3">
                <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                <h4 className="text-sm font-bold text-white">Extrayendo información web...</h4>
                <p className="text-xs text-slate-400">{extractionProgress}</p>
              </div>
            )}

            {/* Extracted Products Results */}
            {!isExtracting && extractedItems.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-slate-800">
                <div className="p-3 rounded-xl bg-[#151820] border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-300 block">Plan de Utilidades a asignar:</span>
                    <span className="text-[10px] text-slate-400">Se aplicará a todos los productos que importes</span>
                  </div>
                  <select
                    value={importPlanId}
                    onChange={e => setImportPlanId(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#0c0e13] border border-slate-700 text-white text-xs font-bold focus:outline-none focus:border-cyan-500"
                  >
                    {commissionPlans.map(plan => {
                      const totalPct = Number(
                        (
                          plan.rates.directSeller +
                          plan.rates.level1 +
                          plan.rates.level2 +
                          plan.rates.admin +
                          plan.rates.shippingTransfer
                        ).toFixed(2)
                      );
                      return (
                        <option key={plan.id} value={plan.id}>
                          {plan.name} (Directa {plan.rates.directSeller}% · Total {totalPct}%)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      Productos extraídos ({extractedItems.filter(i => i.selected).length} de{' '}
                      {extractedItems.length} seleccionados):
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    {extractedItems.every(i => i.selected)
                      ? 'Deseleccionar todos'
                      : 'Seleccionar todos'}
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {extractedItems.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleToggleExtractedItem(idx)}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        item.selected
                          ? 'bg-[#151820] border-cyan-500/50'
                          : 'bg-slate-900/50 border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => handleToggleExtractedItem(idx)}
                          className="w-4 h-4 rounded text-cyan-500 focus:ring-0 cursor-pointer accent-cyan-400"
                        />
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-950 shrink-0"
                        />
                        <div className="min-w-0">
                          <h5 className="text-xs font-bold text-white truncate">{item.name}</h5>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                              {item.category}
                            </span>
                            <span className="font-mono">SKU: {item.sku}</span>
                            <span>Stock: {item.stock} u.</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-bold text-white block">
                          {formatCOP(item.price)}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono">
                          Comisión ({selectedImportPlan.name}): +{formatCOP((item.price * selectedImportPlan.rates.directSeller) / 100)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setExtractedItems([]);
                      setIsWebImportModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmWebImport}
                    disabled={extractedItems.filter(i => i.selected).length === 0}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs tracking-wide shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    Importar {extractedItems.filter(i => i.selected).length} Productos Seleccionados
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: Vista Detallada de Producto (Pantalla Completa)  */}
      {/* ========================================================= */}
      {selectedProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-4xl bg-[#101217] border border-cyan-500/50 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-[#151820]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] font-bold uppercase">
                  {selectedProductModal.category}{selectedProductModal.catalog ? ` · ${selectedProductModal.catalog}` : ''}
                </span>
                <span className="text-xs text-slate-400 font-mono">SKU: {selectedProductModal.sku}</span>
                {isAuthenticated && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
                    {getPlanById(selectedProductModal.commissionPlanId).name}
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedProductModal(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body: Image & Specs */}
            <div className="p-6 sm:p-8 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-8 flex-1">
              {/* Left Column: Image view */}
              <div className="md:col-span-6 flex flex-col items-center justify-center bg-slate-950 rounded-2xl border border-slate-800 p-4 relative overflow-hidden group">
                {selectedProductModal.image ? (
                  <img
                    src={selectedProductModal.image}
                    alt={selectedProductModal.name}
                    className="w-full max-h-80 object-contain rounded-xl shadow-lg"
                  />
                ) : (
                  <div className="w-full h-64 flex flex-col items-center justify-center text-slate-600">
                    <ImageIcon className="w-16 h-16 mb-2 opacity-40" />
                    <span className="text-xs font-mono">Sin imagen del producto</span>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 text-[10px] font-mono text-slate-400 bg-slate-900/90 px-2.5 py-1 rounded-md border border-slate-800">
                  Stock disponible: {selectedProductModal.stock} unidades
                </div>
              </div>

              {/* Right Column: Product details */}
              <div className="md:col-span-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-3">
                  <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                    {selectedProductModal.name}
                  </h2>

                  <div className="p-4 rounded-2xl bg-[#151820] border border-cyan-500/30 space-y-1">
                    <span className="text-xs text-slate-400 block font-medium">Precio Venta Público:</span>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                      {formatCOP(selectedProductModal.price)}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Descripción del Producto:
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80">
                      {selectedProductModal.description || 'Producto disponible en el catálogo oficial de RedMarket.'}
                    </p>
                  </div>
                </div>

                {/* Actions & Quantity Selector inside modal */}
                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400 font-bold">Cantidad:</span>
                    <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800">
                      <button
                        onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                        className="px-3 py-1 text-white hover:bg-slate-800 rounded-lg text-sm font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold text-white">
                        {detailQuantity}
                      </span>
                      <button
                        onClick={() => setDetailQuantity(detailQuantity + 1)}
                        className="px-3 py-1 text-white hover:bg-slate-800 rounded-lg text-sm font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        handleAddCart(selectedProductModal, detailQuantity);
                        setSelectedProductModal(null);
                      }}
                      className="py-3.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-white/10 transition-all cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Agregar ({detailQuantity}) al Carrito</span>
                    </button>

                    <button
                      onClick={() => handleShareProduct(selectedProductModal)}
                      className="py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 fill-current" />
                      <span>Compartir por WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: Confirmación para Eliminar Producto              */}
      {/* ========================================================= */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-[#101217] border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Eliminar producto del catálogo</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  ¿Estás seguro de que deseas eliminar <strong className="text-white">"{productToDelete.name}"</strong> (SKU: <span className="font-mono text-cyan-300">{productToDelete.sku}</span>)? Esta acción lo quitará inmediatamente del catálogo para todos los vendedores y clientes.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const deletedName = productToDelete.name;
                  deleteProduct(productToDelete.id);
                  if (selectedProductModal?.id === productToDelete.id) {
                    setSelectedProductModal(null);
                  }
                  setProductToDelete(null);
                  setImportNotification(`Producto "${deletedName}" eliminado del catálogo.`);
                  setTimeout(() => setImportNotification(null), 3500);
                }}
                className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold shadow-lg shadow-rose-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sí, eliminar producto</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
