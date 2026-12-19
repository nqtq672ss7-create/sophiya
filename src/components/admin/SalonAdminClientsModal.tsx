import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Users, MessageCircle, Phone, Search, Award, Package, Plus, Trash2,
  Image as ImageIcon, Check, Star, RotateCcw, Lock, RefreshCw, Pencil,
  ShoppingBag, Camera, SlidersHorizontal, LayoutGrid, LogOut, Bell, ChevronRight,
  Clock, MapPin
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useReviews } from '../../context/ReviewsContext';
import { calculateLoyaltyTier } from '../../types/customer';
import { Bouquet, BouquetColor, EDITABLE_CATEGORIES, EDITABLE_COLORS } from '../../types/figma-app';
import { getApiUrl } from '../../config/api';

interface SalonAdminClientsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AdminTab = 'catalog'|'orders'|'reviews'|'clients'|'more';
type StaffRole = 'Админ'|'Флорист'|'Курьер';
type SortMode = 'default'|'price_asc'|'price_desc'|'stock_asc';

interface RecipeItem {
  name: string;
  qty: string;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerId?: string;
  createdAt: string;
  customerName: string;
  phone: string;
  deliveryType: 'delivery'|'pickup';
  address?: string;
  deliveryDate: string;
  items: Array<{ id?: string; title: string; quantity: number; price: number }>;
  totalAmount: number;
  paymentMethod: 'yookassa'|'cash'|'sbp'|'card'|'sberpay';
  paymentStatus: 'paid'|'pending'|'canceled';
  orderStatus: 'new'|'assembling'|'in_transit'|'delivered';
  postcardText?: string;
  comment?: string;
  recipientName?: string;
  recipientPhone?: string;
  clarifyAddressWithRecipient?: boolean;
  isAnonymous?: boolean;
  doNotCallRecipient?: boolean;
  photoReportUrl?: string;
}

interface AdminCallbackLead {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  comment?: string;
  status: 'new'|'done';
}

const DEFAULT_ORDERS: AdminOrder[] = [];

const ORDER_STATUS_META: Record<
  AdminOrder['orderStatus'],
  { label: string; next: AdminOrder['orderStatus']|null; nextLabel: string|null; badge: string }
> = {
  new: { label: 'Новый', next: 'assembling', nextLabel: 'В сборку', badge: 'bg-[#922E3D]/15 text-[#922E3D]' },
  assembling: { label: 'Сборка', next: 'in_transit', nextLabel: 'В путь', badge: 'bg-amber-100 text-amber-700' },
  in_transit: { label: 'В пути', next: 'delivered', nextLabel: 'Доставлен', badge: 'bg-sky-100 text-sky-700' },
  delivered: { label: 'Доставлен', next: null, nextLabel: null, badge: 'bg-emerald-100 text-emerald-700' },
};

const COLORS: BouquetColor[] = EDITABLE_COLORS;

const readJsonStorage = <T,>(key: string, fallback: T): T => {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const compressImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Не удалось прочитать файл'));
        return;
      }
      const raw = reader.result;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const maxDim = 720;
          let { width, height } = img;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height >= width && height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(raw);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          let out = canvas.toDataURL('image/webp', 0.75);
          if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', 0.72);
          if (out.length > 180000) out = canvas.toDataURL('image/jpeg', 0.64);
          resolve(out);
        } catch {
          resolve(raw);
        }
      };
      img.onerror = () => {
        if (raw.length > 2_500_000) {
          reject(new Error('Фото слишком тяжёлое или в неподдерживаемом формате. Попробуйте скриншот или JPG.'));
        } else {
          resolve(raw);
        }
      };
      img.src = raw;
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });

export const SalonAdminClientsModal: React.FC<SalonAdminClientsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { allCustomers, refreshCustomers } = useAuth();
  const {
    bouquets,
    addBouquet,
    updateBouquet,
    deleteBouquet,
    toggleStock,
    clearAllBouquets,
    resetToDefault,
    isSyncing,
    lastSyncedAt,
    syncCatalog,
    refreshCatalog,
  } = useCatalog();
  const {
    reviews,
    addReview,
    updateReview,
    deleteReview,
    togglePublished,
    moderateReview,
    refreshReviews,
    refreshPending,
  } = useReviews();

  // Auth state
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const isTokenExpired = (token: string|null): boolean => {
    if (!token) return true;
    try {
      const parts = token.split('.');
      if (parts.length !== 2) return true;
      const base64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      return Boolean(payload.exp && Date.now() > payload.exp);
    } catch {
      return true;
    }
  };

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      localStorage.removeItem('sophiya_admin_token_v1');
      localStorage.removeItem('sophiya_admin_orders_v1');
      const token = sessionStorage.getItem('sophiya_admin_token');
      if (!token || isTokenExpired(token)) {
        sessionStorage.removeItem('sophiya_admin_token');
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleExpired = () => {
      setIsUnlocked(false);
      setPinError('Время сессии истекло. Введите пароль снова.');
    };
    window.addEventListener('sophiya_admin_session_expired', handleExpired);
    return () => window.removeEventListener('sophiya_admin_session_expired', handleExpired);
  }, []);

  useEffect(() => {
    if (isUnlocked) {
      refreshCustomers();
      refreshReviews();
      refreshPending();
      const token = sessionStorage.getItem('sophiya_admin_token');
      if (token) {
        fetch(getApiUrl('/api/yookassa?action=orders'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.orders)) {
              setOrders(data.orders);
            }
          })
          .catch(() => {});

        fetch(getApiUrl('/api/callback'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.callbacks)) {
              setCallbacks(data.callbacks);
            }
          })
          .catch(() => {});
      }
    }
  }, [isUnlocked, refreshCustomers, refreshReviews, refreshPending]);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<AdminTab>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [chipFilter, setChipFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortMode>('default');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Bulk actions
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Role & Notifications
  const [role, setRole] = useState<StaffRole>(() =>
    readJsonStorage<StaffRole>('sophiya_admin_role_v1', 'Админ')
  );
  const [pushEnabled, setPushEnabled] = useState<boolean>(() =>
    readJsonStorage<boolean>('sophiya_admin_push_v1', true)
  );
  const [toast, setToast] = useState<{ type: 'ok'|'err'; text: string }|null>(null);

  const showToast = (type: 'ok'|'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast((prev) => (prev?.text === text ? null : prev)), 3500);
  };

  useEffect(() => {
    try {
      localStorage.setItem('sophiya_admin_role_v1', JSON.stringify(role));
    } catch {}
  }, [role]);

  useEffect(() => {
    try {
      localStorage.setItem('sophiya_admin_push_v1', JSON.stringify(pushEnabled));
    } catch {}
  }, [pushEnabled]);

  // Stock counts & Recipes stored locally per bouquet
  const [stockCounts, setStockCounts] = useState<Record<string, number>>(() =>
    readJsonStorage<Record<string, number>>('sophiya_admin_stock_v1', {})
  );
  const [recipesMap, setRecipesMap] = useState<Record<string, RecipeItem[]>>(() =>
    readJsonStorage<Record<string, RecipeItem[]>>('sophiya_admin_recipes_v1', {})
  );

  const getStockCount = (b: Bouquet) => {
    if (typeof stockCounts[b.id] === 'number') return stockCounts[b.id];
    return b.inStock ? 5 : 0;
  };

  const updateStockCount = (b: Bouquet, nextCount: number) => {
    const safe = Math.max(0, nextCount);
    const updated = { ...stockCounts, [b.id]: safe };
    setStockCounts(updated);
    try {
      localStorage.setItem('sophiya_admin_stock_v1', JSON.stringify(updated));
    } catch {}
    if ((safe === 0 && b.inStock) || (safe > 0 && !b.inStock)) {
      toggleStock(b.id);
    }
  };

  const [callbacks, setCallbacks] = useState<AdminCallbackLead[]>([]);

  const markCallbackDone = async (id: string) => {
    setCallbacks((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'done' } : c)));
    const token = sessionStorage.getItem('sophiya_admin_token');
    if (!token) return;
    try {
      await fetch(getApiUrl('/api/callback'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'done', id }),
      });
    } catch {}
  };

  // Orders (loaded strictly from authenticated server API, never persisted in localStorage)
  const [orders, setOrders] = useState<AdminOrder[]>([]);

  // Review replies
  const [reviewReplies, setReviewReplies] = useState<Record<string, string>>(() =>
    readJsonStorage<Record<string, string>>('sophiya_admin_review_replies_v1', {})
  );

  // Promos (Server-backed via /api/promos, 1 activation per user)
  const [promos, setPromos] = useState<
    Array<{
      code: string;
      discountType: 'percent'|'fixed';
      discountValue: number;
      minOrderAmount: number;
      maxUses: number;
      usedCount: number;
      description: string;
      active: boolean;
    }>
  >([]);
  const [isSavingPromo, setIsSavingPromo] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percent'|'fixed'>('percent');
  const [newPromoValue, setNewPromoValue] = useState('10');
  const [newPromoMinOrder, setNewPromoMinOrder] = useState('0');
  const [newPromoMaxUses, setNewPromoMaxUses] = useState('0');
  const [newPromoDesc, setNewPromoDesc] = useState('');

  const fetchAdminPromos = async () => {
    const token = sessionStorage.getItem('sophiya_admin_token');
    if (!token) return;
    try {
      const res = await fetch(getApiUrl('/api/promos'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.promos)) setPromos(data.promos);
    } catch {}
  };

  useEffect(() => {
    if (isUnlocked && isOpen) {
      fetchAdminPromos();
    }
  }, [isUnlocked, isOpen]);

  // Active Sheets / Modals
  const [catalogViewMode, setCatalogViewMode] = useState<'grid'|'list'>('grid');
  const [editingBouquet, setEditingBouquet] = useState<Bouquet|null>(null);
  const [isAddBouquetOpen, setIsAddBouquetOpen] = useState(false);
  const [isSavingBouquet, setIsSavingBouquet] = useState(false);

  // Draft form fields (shared for Add & Edit)
  const [formTitle, setFormTitle] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formOldPrice, setFormOldPrice] = useState('');
  const [formCategory, setFormCategory] = useState<string>(EDITABLE_CATEGORIES[0]);
  const [formColor, setFormColor] = useState<BouquetColor>('Розовый');
  const [formImages, setFormImages] = useState<string[]>(['/bouquet-1.jpg']);
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [formStock, setFormStock] = useState('5');
  const [formSize, setFormSize] = useState('50 см');
  const [formDescription, setFormDescription] = useState('');
  const [formComposition, setFormComposition] = useState('');

  const [photoOrderModal, setPhotoOrderModal] = useState<AdminOrder|null>(null);
  const [detailOrderModal, setDetailOrderModal] = useState<AdminOrder|null>(null);
  const [replyModalReviewId, setReplyModalReviewId] = useState<string|null>(null);
  const [draftReply, setDraftReply] = useState('');
  const [draftReviewDate, setDraftReviewDate] = useState('');
  const [clientHistoryModal, setClientHistoryModal] = useState<string|null>(null);
  const [moreSubSection, setMoreSubSection] = useState<'promos'|'loyalty'|'logistics'|'settings'|null>(null);
  const [dangerModal, setDangerModal] = useState<'clear'|'reset'|null>(null);
  const [dangerConfirmInput, setDangerConfirmInput] = useState('');
  const [isAddReviewOpen, setIsAddReviewOpen] = useState(false);
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevText, setNewRevText] = useState('');

  // Auth handlers
  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const pin = pinInput.trim();
    if (!pin) {
      setPinError('Введите пароль доступа');
      return;
    }
    setIsAuthenticating(true);
    setPinError('');
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
      const res = await fetch(getApiUrl('/api/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pin, honeypot: '' }),
        signal: controller?.signal,
      });
      if (timeoutId) clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        setIsUnlocked(true);
        setPinInput('');
        sessionStorage.setItem('sophiya_admin_token', data.token);
        localStorage.removeItem('sophiya_admin_token_v1');
        refreshCustomers();
        refreshReviews();
        refreshPending();
      } else {
        setPinError(data.error || 'Неверный пароль доступа');
        setPinInput('');
      }
    } catch {
      setPinError('Не удалось подключиться к серверу авторизации');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setPinInput('');
    setPinError('');
    try {
      sessionStorage.removeItem('sophiya_admin_token');
      localStorage.removeItem('sophiya_admin_token_v1');
    } catch {}
  };

  // Bouquet Add / Edit
  const openAddForm = () => {
    setEditingBouquet(null);
    setFormTitle('');
    setFormPrice('');
    setFormOldPrice('');
    setFormCategory(EDITABLE_CATEGORIES[0]);
    setFormColor('Розовый');
    setFormImages([]);
    setFormPhotoUrl('');
    setFormStock('5');
    setFormSize('50 см');
    setFormDescription('');
    setFormComposition('');
    setIsAddBouquetOpen(true);
  };

  const openEditForm = (b: Bouquet) => {
    setIsAddBouquetOpen(false);
    setEditingBouquet(b);
    setFormTitle(b.title);
    setFormPrice(String(b.price));
    setFormOldPrice(b.oldPrice ? String(b.oldPrice) : '');
    setFormCategory(b.category);
    setFormColor(b.color || 'Розовый');
    const existing = b.images && b.images.length > 0 ? b.images : b.image ? [b.image] : [];
    setFormImages(existing.filter(Boolean).slice(0, 3));
    setFormPhotoUrl('');
    setFormStock(String(getStockCount(b)));
    setFormSize(b.characteristics?.height || '50 см');
    setFormDescription(b.description || '');
    const savedRecipe = recipesMap[b.id];
    const fallbackFromRecipe =
      savedRecipe && savedRecipe.length > 0
        ? savedRecipe.map((r) => `${r.name}${r.qty ? ` — ${r.qty}` : ''}`).join(', ')
        : '';
    setFormComposition(b.characteristics?.flowersCount || fallbackFromRecipe);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 3 - formImages.length;
    if (remainingSlots <= 0) {
      showToast('err', 'Можно добавить максимум 3 фото');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    try {
      const compressedList = await Promise.all(filesToProcess.map((file) => compressImageFile(file)));
      setFormImages((prev) => [...prev, ...compressedList].slice(0, 3));
      if (files.length > remainingSlots) {
        showToast('ok', `Добавлено ${compressedList.length} фото (лимит — 3 фото на букет)`);
      } else {
        showToast('ok', compressedList.length > 1 ? `Добавлено ${compressedList.length} фото` : 'Фото сжато и добавлено');
      }
    } catch {
      showToast('err', 'Не удалось загрузить фото');
    }
  };

  const handleAddPhotoUrl = () => {
    const url = formPhotoUrl.trim();
    if (!url) return;
    if (formImages.length >= 3) {
      showToast('err', 'Можно добавить максимум 3 фото');
      return;
    }
    setFormImages((prev) => [...prev, url].slice(0, 3));
    setFormPhotoUrl('');
  };

  const handleRemovePhoto = (index: number) => {
    setFormImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMakePrimaryPhoto = (index: number) => {
    if (index === 0) return;
    setFormImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      if (picked) next.unshift(picked);
      return next;
    });
  };

  const handleSaveBouquet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formPrice || isSavingBouquet) return;
    setIsSavingBouquet(true);
    const parsedStock = Math.max(0, parseInt(formStock, 10) || 0);
    const cleanImages = formImages.map((img) => img.trim()).filter(Boolean).slice(0, 3);
    const finalImages = cleanImages.length > 0 ? cleanImages : ['/bouquet-1.jpg'];
    const primaryImage = finalImages[0];
    const recipeSummary = formComposition.trim();

    try {
      if (editingBouquet) {
        await updateBouquet(editingBouquet.id, {
          title: formTitle.trim(),
          price: Number(formPrice),
          oldPrice: formOldPrice && Number(formOldPrice) > Number(formPrice) ? Number(formOldPrice) : 0,
          category: formCategory,
          color: formColor,
          inStock: parsedStock > 0,
          image: primaryImage,
          images: finalImages,
          description: formDescription.trim() || 'Авторская флористическая композиция.',
          characteristics: {
            height: formSize.trim() || editingBouquet.characteristics?.height || '50 см',
            flowersCount: recipeSummary || 'Отборные сортовые цветы',
            durability: editingBouquet.characteristics?.durability || '10-14 дней',
            packaging: editingBouquet.characteristics?.packaging || 'Фирменная упаковка «София»',
          },
        });
        const nextStock = { ...stockCounts, [editingBouquet.id]: parsedStock };
        setStockCounts(nextStock);
        localStorage.setItem('sophiya_admin_stock_v1', JSON.stringify(nextStock));
        setEditingBouquet(null);
        showToast('ok', `Букет «${formTitle.trim()}» обновлён`);
      } else {
        await addBouquet({
          title: formTitle.trim(),
          price: Number(formPrice),
          ...(formOldPrice && Number(formOldPrice) > Number(formPrice) ? { oldPrice: Number(formOldPrice) } : {}),
          category: formCategory,
          color: formColor,
          inStock: parsedStock > 0,
          image: primaryImage,
          images: finalImages,
          hasRealPhoto: cleanImages.length > 0,
          description: formDescription.trim() || 'Авторская флористическая композиция.',
          characteristics: {
            height: formSize.trim() || '50 см',
            flowersCount: recipeSummary || 'Отборные сортовые цветы',
            durability: '10-14 дней',
            packaging: 'Фирменная упаковка «София»',
          },
        });
        setIsAddBouquetOpen(false);
        showToast('ok', 'Новый букет добавлен в каталог');
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setIsSavingBouquet(false);
    }
  };

  const applyBulk = async (action: 'hide'|'show'|'mono') => {
    if (!selectedIds.length) return;
    for (const id of selectedIds) {
      const b = bouquets.find((x) => x.id === id);
      if (!b) continue;
      if (action === 'hide' && b.inStock) await toggleStock(id);
      if (action === 'show' && !b.inStock) await toggleStock(id);
      if (action === 'mono') await updateBouquet(id, { category: 'Монобукеты' });
    }
    setBulkMode(false);
    setSelectedIds([]);
    showToast('ok', 'Массовое действие применено');
  };

  const syncOrderUpdate = async (orderId: string, patch: { orderStatus?: AdminOrder['orderStatus']; photoReportUrl?: string }) => {
    const token = sessionStorage.getItem('sophiya_admin_token');
    if (!token) return;
    try {
      await fetch(getApiUrl('/api/yookassa?action=updateOrderStatus'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId, ...patch }),
      });
    } catch {}
  };

  // Order photo report
  const handleOrderPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, orderId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, photoReportUrl: url } : o)));
      setPhotoOrderModal((prev) => (prev && prev.id === orderId ? { ...prev, photoReportUrl: url } : prev));
      await syncOrderUpdate(orderId, { photoReportUrl: url });
      showToast('ok', 'Фотоотчёт прикреплён к заказу');
    } catch {
      showToast('err', 'Ошибка загрузки фото');
    }
  };

  // Filtered lists
  const filteredBouquets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = bouquets.filter((b) => {
      if (q && !b.title.toLowerCase().includes(q) && !b.category.toLowerCase().includes(q)) return false;
      const cnt = getStockCount(b);
      if (chipFilter === 'inStock') return b.inStock && cnt > 0;
      if (chipFilter === 'low') return b.inStock && cnt > 0 && cnt <= 2;
      if (chipFilter === 'hidden') return !b.inStock || cnt === 0;
      if (EDITABLE_CATEGORIES.includes(chipFilter)) return b.category === chipFilter;
      return true;
    });
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'stock_asc') list = [...list].sort((a, b) => getStockCount(a) - getStockCount(b));
    return list;
  }, [bouquets, searchQuery, chipFilter, sortBy, stockCounts]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter(
      (o) => !q || o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter(
      (r) => !q || r.author.toLowerCase().includes(q) || r.comment.toLowerCase().includes(q)
    );
  }, [reviews, searchQuery]);

  const normalizePhone11 = (phone?: string): string => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('8')) return '7' + digits.slice(1);
    if (digits.length === 10) return '7' + digits;
    return digits;
  };

  const enrichedClients = useMemo(() => {
    const registeredPhones = new Set<string>();
    const list: Array<{
      id: string;
      firstName: string;
      lastName: string;
      phone: string;
      ordersCount: number;
      totalSpent: number;
      hasPassword?: boolean;
      isGuest: boolean;
      rawCustomer?: (typeof allCustomers)[number];
    }> = [];

    for (const c of allCustomers) {
      const phoneKey = normalizePhone11(c.phone);
      if (phoneKey) registeredPhones.add(phoneKey);
      const matching = orders.filter(
        (o) =>
          (o.customerId && o.customerId === c.id) ||
          (phoneKey.length === 11 && normalizePhone11(o.phone) === phoneKey)
      );
      const liveSpent = matching.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
      list.push({
        id: c.id,
        firstName: c.firstName || '',
        lastName: c.lastName || '',
        phone: c.phone || '',
        ordersCount: Math.max(Number(c.ordersCount || 0), matching.length),
        totalSpent: Math.max(Number(c.totalSpent || 0), liveSpent),
        hasPassword: c.hasPassword,
        isGuest: false,
        rawCustomer: c,
      });
    }

    const guestMap = new Map<
      string,
      { name: string; phone: string; ordersCount: number; totalSpent: number }
    >();
    for (const o of orders) {
      const phoneKey = normalizePhone11(o.phone);
      if (!phoneKey || registeredPhones.has(phoneKey)) continue;
      const prev = guestMap.get(phoneKey);
      if (prev) {
        prev.ordersCount += 1;
        prev.totalSpent += Number(o.totalAmount) || 0;
      } else {
        guestMap.set(phoneKey, {
          name: o.customerName || 'Гость',
          phone: o.phone || '',
          ordersCount: 1,
          totalSpent: Number(o.totalAmount) || 0,
        });
      }
    }

    for (const [phoneKey, g] of guestMap.entries()) {
      list.push({
        id: `guest_${phoneKey}`,
        firstName: g.name,
        lastName: '',
        phone: g.phone,
        ordersCount: g.ordersCount,
        totalSpent: g.totalSpent,
        hasPassword: false,
        isGuest: true,
      });
    }

    return list.sort((a, b) => b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount);
  }, [allCustomers, orders]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedClients.filter((c) => {
      const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
      return !q || fullName.includes(q) || c.phone.toLowerCase().includes(q);
    });
  }, [enrichedClients, searchQuery]);

  const newCallbacksCount = callbacks.filter((c) => c.status === 'new').length;
  const newOrdersCount = orders.filter((o) => o.orderStatus === 'new').length + newCallbacksCount;
  const pendingReviewsCount = reviews.filter((r) => !r.isPublished).length;

  const isOrderFromToday = (o: AdminOrder): boolean => {
    const now = new Date();
    const idMatch = (o.id || '').match(/^ord_(\d{13})_/);
    if (idMatch) {
      const d = new Date(Number(idMatch[1]));
      if (!Number.isNaN(d.getTime())) {
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }
    }
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    return String(o.createdAt || '').trim().startsWith(`${dd}.${mm}`);
  };

  const formatOrdersWord = (n: number): string => {
    const mod100 = Math.abs(n) % 100;
    const mod10 = mod100 % 10;
    if (mod100 >= 11 && mod100 <= 19) return 'заказов';
    if (mod10 === 1) return 'заказ';
    if (mod10 >= 2 && mod10 <= 4) return 'заказа';
    return 'заказов';
  };

  const totalRevenue = useMemo(
    () => orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0),
    [orders]
  );

  const todayOrders = useMemo(() => orders.filter(isOrderFromToday), [orders]);

  const todayRevenue = useMemo(
    () => todayOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0),
    [todayOrders]
  );

  if (!isOpen) return null;

  // ===========================================================================
  // LOCKED / LOGIN SCREEN
  // ===========================================================================
  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#FAF7F5] border border-[#E6DCDE] rounded-xl p-6 text-[#1C1215] shadow-2xl relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white border border-[#E6DCDE] flex items-center justify-center text-[#634F55] hover:text-[#1C1215]"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex flex-col items-center text-center gap-3 mt-2">
            <div className="w-12 h-12 rounded-xl bg-[#922E3D] flex items-center justify-center text-white font-bold text-xl">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold">Вход в админ-панель</h2>
            <p className="text-xs text-[#A8949A]">Салон цветов «София», Введите пароль сотрудника</p>
          </div>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Пароль доступа"
              autoFocus
              className="w-full h-11 px-4 rounded-xl bg-white border border-[#DFD2D5] text-sm text-[#1C1215] focus:outline-none focus:border-[#922E3D]"
            />
            {pinError && <div className="text-xs text-rose-400">{pinError}</div>}
            <button
              type="button"
              onClick={() => handleUnlock()}
              disabled={isAuthenticating}
              className="w-full h-11 rounded-xl bg-[#922E3D] hover:bg-[#a63647] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {isAuthenticating ? 'Проверка...' : 'Войти в панель'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; badge?: number; count?: number; icon: React.ReactNode }> = [
    { id: 'catalog', label: 'Каталог', count: bouquets.length, icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Заказы', badge: newOrdersCount, icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'reviews', label: 'Отзывы', badge: pendingReviewsCount, icon: <Star className="w-4 h-4" /> },
    { id: 'clients', label: 'Клиенты', icon: <Users className="w-4 h-4" /> },
    { id: 'more', label: 'Ещё', icon: <LayoutGrid className="w-4 h-4" /> },
  ];

  // ===========================================================================
  // MAIN RESPONSIVE SHELL (Fullscreen Desktop Sidebar + Mobile Bottom Tab Bar)
  // ===========================================================================
  return (
    <div className="fixed inset-0 z-50 bg-[#FAF7F5] flex">
      <div className="w-full h-full bg-[#FAF7F5] text-[#1C1215] flex flex-col lg:flex-row overflow-hidden relative">
        {/* Toast */}
        {toast && (
          <div
            className={`absolute top-4 right-4 left-4 lg:left-auto lg:w-96 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl ${
              toast.type === 'ok'
                ? 'bg-[#F3ECE9] border-emerald-500/50 text-emerald-700'
                : 'bg-rose-50 border-rose-500/60 text-rose-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:flex w-60 shrink-0 bg-white border-r border-[#E6DCDE] flex-col p-4 justify-between">
          <div>
            <div className="px-1.5 pb-4 border-b border-[#EFE7E3]">
              <img
                src="/logo.webp"
                alt="Салон цветов София"
                width={384}
                height={245}
                className="h-11 w-auto object-contain"
              />
              <div className="text-[11px] text-[#7B676E] mt-1.5">
                Панель администратора ({role})
              </div>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setBulkMode(false);
                    setSelectedIds([]);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#922E3D] text-white'
                      : 'text-[#4A383E] hover:bg-[#FAF7F5] hover:text-[#1C1215]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        activeTab === item.id
                          ? 'bg-white/20 text-white'
                          : 'bg-[#922E3D]/15 text-[#922E3D]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : item.count !== undefined ? (
                    <span className="text-xs opacity-75 tabular-nums">{item.count}</span>
                  ) : null}
                </button>
              ))}
            </nav>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#EFE7E3]">
            {role === 'Админ' && (
              <div className="p-3 rounded-xl bg-[#FAF7F5] border border-[#EFE7E3] space-y-0.5">
                <div className="text-[11px] text-[#7B676E]">Заказов сегодня</div>
                <div className="text-base font-extrabold text-[#1C1215] tabular-nums">
                  {todayRevenue.toLocaleString('ru-RU')} ₽
                </div>
                <div className="text-[11px] text-[#7B676E]">
                  Всего: {totalRevenue.toLocaleString('ru-RU')} ₽ ({orders.length} {formatOrdersWord(orders.length)})
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLock}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E6DCDE] text-[#922E3D] hover:bg-[#FAF7F5] cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Выйти из админки
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E6DCDE] text-[#634F55] hover:text-[#1C1215] hover:bg-[#FAF7F5] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
              Вернуться на сайт
            </button>
          </div>
        </aside>

        {/* MAIN AREA */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* TOP BAR */}
          <header className="px-4 lg:px-6 py-3 border-b border-[#E6DCDE] flex items-center justify-between gap-2 shrink-0 bg-white">
            <div className="flex items-center gap-2.5 lg:hidden">
              <img
                src="/logo.webp"
                alt="София"
                width={384}
                height={245}
                className="h-8 w-auto object-contain"
              />
              <span className="text-[11px] text-[#7B676E]">({role})</span>
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <h2 className="text-lg font-extrabold text-[#1C1215]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              {activeTab === 'catalog' && (
                <div className="inline-flex rounded-lg bg-[#FAF7F5] border border-[#E6DCDE] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setCatalogViewMode('grid')}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      catalogViewMode === 'grid'
                        ? 'bg-[#922E3D] text-white font-semibold'
                        : 'text-[#6E5A60] hover:text-[#1C1215]'
                    }`}
                  >
                    Плитка
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogViewMode('list')}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      catalogViewMode === 'list'
                        ? 'bg-[#922E3D] text-white font-semibold'
                        : 'text-[#6E5A60] hover:text-[#1C1215]'
                    }`}
                  >
                    Список
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'catalog' && (
                <>
                  <button
                    onClick={openAddForm}
                    className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#922E3D] hover:bg-[#a63647] text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Добавить букет
                  </button>
                  <button
                    onClick={() => {
                      setBulkMode(!bulkMode);
                      setSelectedIds([]);
                    }}
                    className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      bulkMode
                        ? 'bg-[#922E3D] border-[#B44253] text-white'
                        : 'bg-white border-[#E6DCDE] text-[#3B2A30]'
                    }`}
                  >
                    {bulkMode ? 'Готово' : 'Выбрать'}
                  </button>
                </>
              )}

              {activeTab === 'reviews' && (
                <button
                  onClick={() => setIsAddReviewOpen(true)}
                  className="h-9 px-3 rounded-xl bg-white border border-[#E6DCDE] text-xs font-semibold text-[#3B2A30] hover:border-[#922E3D]"
                >
                  + Отзыв
                </button>
              )}

              <button
                onClick={handleLock}
                title="Выйти из админ-панели"
                className="lg:hidden h-9 w-9 rounded-xl bg-white border border-[#E6DCDE] flex items-center justify-center text-[#922E3D]"
              >
                <LogOut className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                title="Закрыть"
                className="h-9 w-9 rounded-xl bg-white border border-[#E6DCDE] flex items-center justify-center text-[#634F55] hover:text-[#1C1215]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* SEARCH & CHIPS */}
          {activeTab !== 'more' && (
            <div className="px-4 lg:px-6 pt-3.5 pb-2 space-y-2.5 shrink-0 bg-[#FAF7F5]">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8C787F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Поиск..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#E2D6D9] text-sm text-[#1C1215] placeholder:text-[#8C787F] focus:outline-none focus:border-[#922E3D]"
                  />
                </div>
                {activeTab === 'catalog' && (
                  <button
                    onClick={() => setIsFilterOpen(true)}
                    className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                      sortBy !== 'default'
                        ? 'bg-[#922E3D]/12 border-[#922E3D] text-[#922E3D]'
                        : 'bg-white border-[#E2D6D9] text-[#3B2A30]'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" /> Фильтр
                  </button>
                )}
              </div>

              {activeTab === 'catalog' && (
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {[
                    ['all', 'Все'],
                    ['inStock', 'В наличии'],
                    ['low', 'Мало (≤2)'],
                    ['hidden', 'Скрытые / Стоп'],
                    ...EDITABLE_CATEGORIES.map((c) => [c, c]),
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setChipFilter(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                        chipFilter === id
                          ? 'bg-[#922E3D] border-[#B44253] text-white'
                          : 'bg-white border-[#E2D6D9] text-[#634F55]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SCROLLABLE BODY */}
          <div className="flex-1 overflow-y-auto px-4 lg:px-6 pb-24 lg:pb-6 pt-2">
            {/* CATALOG TAB */}
            {activeTab === 'catalog' && (
              catalogViewMode === 'list' ? (
                <div className="rounded-xl bg-white border border-[#E6DCDE] overflow-hidden shadow-sm">
                  <div className="hidden md:grid grid-cols-12 px-4 py-2.5 bg-[#F6EFEA] border-b border-[#E6DCDE] text-[11px] font-bold uppercase tracking-wider text-[#6E5A60]">
                    <div className="col-span-5">Букет</div>
                    <div className="col-span-2">Категория</div>
                    <div className="col-span-1">Цена</div>
                    <div className="col-span-2">Остаток</div>
                    <div className="col-span-1">Витрина</div>
                    <div className="col-span-1 text-right">Действие</div>
                  </div>
                  <div className="divide-y divide-[#EFE7E3]">
                    {filteredBouquets.map((b) => {
                      const cnt = getStockCount(b);
                      const isSel = selectedIds.includes(b.id);
                      return (
                        <div
                          key={b.id}
                          className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2.5 md:gap-2 px-4 py-3 text-sm transition-colors ${
                            isSel ? 'bg-[#FDF4F5]' : 'hover:bg-[#FAF7F5]'
                          } ${!b.inStock ? 'opacity-75' : ''}`}
                        >
                          <div
                            className="md:col-span-5 flex items-center gap-3 min-w-0 cursor-pointer"
                            onClick={() => {
                              if (bulkMode) {
                                setSelectedIds((prev) =>
                                  prev.includes(b.id) ? prev.filter((x) => x !== b.id) : [...prev, b.id]
                                );
                              } else {
                                openEditForm(b);
                              }
                            }}
                          >
                            {bulkMode && (
                              <div
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                                  isSel ? 'bg-[#922E3D] border-[#922E3D] text-white' : 'border-[#CFC0C4]'
                                }`}
                              >
                                {isSel && <Check className="w-3.5 h-3.5" />}
                              </div>
                            )}
                            <img
                              src={b.image || '/bouquet-1.jpg'}
                              alt={b.title}
                              className="w-12 h-12 rounded-lg object-cover border border-[#E6DCDE] shrink-0 bg-white"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#1C1215] leading-snug">{b.title}</div>
                              <div className="text-[11px] text-[#7B676E] md:hidden mt-0.5">
                                {b.category}, {b.color}
                              </div>
                            </div>
                          </div>
                          <div className="hidden md:block md:col-span-2 text-xs text-[#6E5A60]">
                            {b.category}, {b.color}
                          </div>
                          <div className="md:col-span-1 font-extrabold text-[#1C1215] tabular-nums">
                            {b.price.toLocaleString('ru-RU')} ₽
                          </div>
                          <div className="md:col-span-2">
                            <div className="inline-flex items-center gap-1.5 text-xs">
                              <button
                                type="button"
                                onClick={() => updateStockCount(b, cnt - 1)}
                                className="w-7 h-7 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] flex items-center justify-center font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-semibold w-11 text-center tabular-nums">{cnt} шт.</span>
                              <button
                                type="button"
                                onClick={() => updateStockCount(b, cnt + 1)}
                                className="w-7 h-7 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] flex items-center justify-center font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="md:col-span-1">
                            <button
                              type="button"
                              onClick={() => toggleStock(b.id)}
                              className={`w-10 h-5 rounded-lg p-0.5 flex items-center transition-colors cursor-pointer ${
                                b.inStock ? 'bg-[#922E3D] justify-end' : 'bg-[#D5C9CD] justify-start'
                              }`}
                              aria-label="Переключить наличие"
                            >
                              <span className="w-4 h-4 rounded-md bg-white shadow-sm block" />
                            </button>
                          </div>
                          <div className="md:col-span-1 md:text-right">
                            <button
                              type="button"
                              onClick={() => openEditForm(b)}
                              className="h-8 px-3 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] text-xs font-semibold cursor-pointer"
                            >
                              Изменить
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5">
                  {filteredBouquets.map((b) => {
                    const cnt = getStockCount(b);
                    const isSel = selectedIds.includes(b.id);
                    const isAvailable = b.inStock && cnt > 0;
                    return (
                      <div
                        key={b.id}
                        className={`rounded-xl p-4 border transition-colors shadow-sm flex flex-col justify-between gap-3 ${
                          isSel
                            ? 'bg-[#FDF4F5] border-[#922E3D]'
                            : 'bg-white border-[#E6DCDE]'
                        } ${!b.inStock ? 'opacity-80' : ''}`}
                      >
                        <div
                          className="flex items-start gap-3.5 cursor-pointer"
                          onClick={() => {
                            if (bulkMode) {
                              setSelectedIds((prev) =>
                                prev.includes(b.id) ? prev.filter((x) => x !== b.id) : [...prev, b.id]
                              );
                            } else {
                              openEditForm(b);
                            }
                          }}
                        >
                          {bulkMode && (
                            <div
                              className={`w-5 h-5 mt-1 rounded-md border-2 flex items-center justify-center shrink-0 ${
                                isSel ? 'bg-[#922E3D] border-[#922E3D] text-white' : 'border-[#CFC0C4]'
                              }`}
                            >
                              {isSel && <Check className="w-3.5 h-3.5" />}
                            </div>
                          )}
                          <img
                            src={b.image || '/bouquet-1.jpg'}
                            alt={b.title}
                            className="w-[76px] h-[76px] rounded-xl object-cover border border-[#EFE7E3] shrink-0 bg-white"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-sm font-bold text-[#1C1215] line-clamp-2 leading-snug">
                                {b.title}
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleStock(b.id);
                                }}
                                className={`w-10 h-5 rounded-lg p-0.5 flex items-center transition-colors shrink-0 cursor-pointer ${
                                  b.inStock ? 'bg-[#922E3D] justify-end' : 'bg-[#D5C9CD] justify-start'
                                }`}
                                aria-label="Переключить наличие"
                                title={b.inStock ? 'Скрыть с витрины' : 'Вернуть на витрину'}
                              >
                                <span className="w-4 h-4 rounded-md bg-white shadow-sm block" />
                              </button>
                            </div>
                            <div className="text-xs text-[#7B676E] truncate">
                              {b.category}, {b.color}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                              <span className="text-base font-extrabold text-[#1C1215] tabular-nums">
                                {b.price.toLocaleString('ru-RU')} ₽
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                  !isAvailable
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                    : cnt <= 2
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200/70'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                }`}
                              >
                                {!isAvailable ? 'Скрыт' : 'На витрине'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {!bulkMode && (
                          <div className="flex items-center justify-between pt-3 border-t border-[#EFE7E3] gap-2">
                            <div className="inline-flex items-center gap-1.5 text-xs shrink-0">
                              <button
                                type="button"
                                onClick={() => updateStockCount(b, cnt - 1)}
                                className="w-7 h-7 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] text-[#1C1215] font-bold flex items-center justify-center cursor-pointer transition-colors"
                              >
                                -
                              </button>
                              <span className="font-semibold min-w-[44px] text-center tabular-nums whitespace-nowrap">
                                {cnt} шт.
                              </span>
                              <button
                                type="button"
                                onClick={() => updateStockCount(b, cnt + 1)}
                                className="w-7 h-7 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] text-[#1C1215] font-bold flex items-center justify-center cursor-pointer transition-colors"
                              >
                                +
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditForm(b)}
                              className="h-8 px-3.5 rounded-lg bg-[#F5EFEA] hover:bg-[#EAE0D8] border border-[#E2D6D1] text-xs font-semibold text-[#1C1215] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" /> Изменить
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                {callbacks.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#6C1E26] uppercase tracking-wider">
                      Заявки на обратный звонок ({callbacks.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {callbacks.slice(0, 20).map((cb) => {
                        const cbDigits = cb.phone.replace(/\D/g, '');
                        return (
                          <div
                            key={cb.id}
                            className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <strong className="text-sm text-[#1C1215]">{cb.name}</strong>
                                <span className="text-[11px] text-[#7B676E]">{cb.createdAt}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                                    cb.status === 'done'
                                      ? 'bg-[#E9F5EE] text-[#1D6B43]'
                                      : 'bg-[#922E3D]/15 text-[#922E3D]'
                                  }`}
                                >
                                  {cb.status === 'done' ? 'Обработана' : 'Ждёт звонка'}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-[#6C1E26]">{cb.phone}</div>
                              {cb.comment && (
                                <div className="text-xs text-[#5C454C] leading-snug">{cb.comment}</div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={`tel:+${cbDigits}`}
                                className="h-8 px-2.5 rounded-lg bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold inline-flex items-center justify-center text-[#1C1215]"
                                title="Позвонить"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                              {cb.status === 'new' && (
                                <button
                                  type="button"
                                  onClick={() => markCallbackDone(cb.id)}
                                  className="h-8 px-2.5 rounded-lg bg-[#922E3D] text-white text-xs font-semibold"
                                >
                                  Готово
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredOrders.length === 0 ? (
                  <div className="col-span-full text-center py-12 px-4 rounded-xl bg-white border border-[#E6DCDE] space-y-1.5">
                    <ShoppingBag className="w-7 h-7 text-[#922E3D] mx-auto" />
                    <div className="text-sm font-bold">Заказов пока нет</div>
                    <div className="text-xs text-[#A8949A]">
                      Новые заказы, оформленные через корзину на сайте, будут появляться здесь.
                    </div>
                  </div>
                ) : (
                  filteredOrders.map((o) => {
                  const st = ORDER_STATUS_META[o.orderStatus];
                  const cleanPhone = o.phone.replace(/\D/g, '');
                  return (
                    <div key={o.id} className="rounded-xl p-4 bg-white border border-[#E6DCDE] shadow-sm flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-extrabold tracking-tight">{o.orderNumber}</span>
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${st.badge}`}>
                            {st.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              o.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                : 'bg-amber-50 text-amber-800 border border-amber-200/70'
                            }`}
                          >
                            {o.paymentStatus === 'paid' ? 'Оплачен онлайн' : 'Наличными'}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            o.photoReportUrl ? 'text-emerald-700 font-semibold' : 'text-[#8C777E]'
                          }`}
                        >
                          {o.photoReportUrl ? 'Фотоотчёт ✓' : 'Без фото'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {o.items.map((it, idx) => {
                          const matchedBouquet = bouquets.find(
                            (b) => (it.id && b.id === it.id) || b.title.trim() === it.title.trim()
                          );
                          const thumb = matchedBouquet?.image || matchedBouquet?.images?.[0];
                          return (
                            <button
                              key={`${o.id}_it_${idx}`}
                              type="button"
                              onClick={() => setDetailOrderModal(o)}
                              className="w-full flex gap-3 items-start text-left p-2.5 rounded-xl bg-[#FAF7F5] border border-[#EFE7E3] hover:border-[#922E3D]/35 transition-colors cursor-pointer"
                              title="Нажмите, чтобы посмотреть букет и детали заказа"
                            >
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={it.title}
                                  className="w-[72px] h-[72px] rounded-lg object-cover border border-[#E6DCDE] shrink-0"
                                />
                              ) : (
                                <div className="w-[72px] h-[72px] rounded-lg bg-[#F3ECE9] border border-[#E6DCDE] flex items-center justify-center text-[#922E3D] shrink-0">
                                  <ShoppingBag className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="text-xs font-semibold text-[#1C1215] line-clamp-2 leading-snug">
                                  {it.title}
                                </div>
                                <div className="text-[11px] text-[#7B676E]">
                                  {it.quantity} шт × {it.price.toLocaleString('ru-RU')} ₽
                                  {matchedBouquet?.category ? ` (${matchedBouquet.category})` : ''}
                                </div>
                                <div className="text-[11px] font-semibold text-[#922E3D] inline-flex items-center gap-0.5 pt-0.5">
                                  Открыть детали <ChevronRight className="w-3.5 h-3.5" />
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-[#1C1215]">{o.customerName}</div>
                        <div className="text-xs text-[#6E5A60] flex items-center gap-x-2.5 gap-y-0.5 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {o.deliveryType === 'delivery'
                              ? `Доставка${o.address ? `, ${o.address}` : ''}`
                              : 'Самовывоз'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#922E3D] font-medium">
                            <Clock className="w-3 h-3 shrink-0" />
                            {o.deliveryDate}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#EFE7E3] flex items-center justify-between gap-2">
                        <div className="text-base font-extrabold text-[#1C1215] tabular-nums shrink-0">
                          {o.totalAmount.toLocaleString('ru-RU')} ₽
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPhotoOrderModal(o)}
                            className="h-8 px-2.5 rounded-lg bg-[#F5EFEA] hover:bg-[#ECE3DD] border border-[#E2D6D1] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Camera className="w-3.5 h-3.5" /> Фото
                          </button>
                          <a
                            href={`tel:+${cleanPhone}`}
                            className="h-8 w-8 rounded-lg bg-[#F5EFEA] hover:bg-[#ECE3DD] border border-[#E2D6D1] inline-flex items-center justify-center transition-colors"
                            title="Позвонить"
                            aria-label="Позвонить"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          {st.next && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextStatus = st.next!;
                                setOrders((prev) =>
                                  prev.map((x) => (x.id === o.id ? { ...x, orderStatus: nextStatus } : x))
                                );
                                syncOrderUpdate(o.id, { orderStatus: nextStatus });
                              }}
                              className="h-8 px-3 rounded-lg bg-[#922E3D] hover:bg-[#7A2331] text-white text-xs font-semibold cursor-pointer transition-colors"
                            >
                              → {st.nextLabel}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
                )}
                </div>
              </div>
            )}

            {/* REVIEWS TAB */}
            {activeTab === 'reviews' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredReviews.map((r) => {
                  const replyText = reviewReplies[r.id];
                  return (
                    <div key={r.id} className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <strong className="text-sm">{r.author}</strong>
                          <span
                            className={`text-[11px] ml-2 ${
                              r.date === 'Сегодня' ? 'text-amber-700 font-semibold' : 'text-[#7B676E]'
                            }`}
                          >
                            {r.date}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            r.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {r.isPublished ? 'Опубликован' : 'Модерация'}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-[#4F3B42]'}`}
                          />
                        ))}
                      </div>
                      <p className="text-xs leading-relaxed text-[#3B2A30]">{r.comment}</p>
                      {replyText && (
                        <div className="p-2.5 rounded-xl bg-[#FAF7F5] border-l-2 border-[#922E3D] text-xs text-[#4A383E]">
                          <strong className="text-[#922E3D]">Ответ салона: </strong>
                          {replyText}
                        </div>
                      )}
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => {
                            setReplyModalReviewId(r.id);
                            setDraftReply(replyText || '');
                            setDraftReviewDate(r.date || '');
                          }}
                          className="flex-1 h-8 rounded-lg bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> {replyText ? 'Изменить ответ / дату' : 'Ответить / дата'}
                        </button>
                        <button
                          onClick={() => (r.isPublished ? togglePublished(r.id) : moderateReview(r.id, true))}
                          className="h-8 px-3 rounded-lg bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold"
                        >
                          {r.isPublished ? 'Скрыть' : 'Опубликовать'}
                        </button>
                        <button
                          onClick={() => deleteReview(r.id)}
                          className="h-8 w-8 rounded-lg bg-[#F3ECE9] border border-[#DFD2D5] flex items-center justify-center text-rose-700"
                          title="Удалить"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* CLIENTS TAB */}
            {activeTab === 'clients' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredClients.length === 0 ? (
                  <div className="col-span-full text-center py-12 text-sm text-[#A8949A]">
                    Клиенты пока не найдены
                  </div>
                ) : (
                  filteredClients.map((c) => {
                    const { tier } = calculateLoyaltyTier(c.totalSpent || 0);
                    const cleanPhone = (c.phone || '').replace(/\D/g, '');
                    const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Клиент';
                    return (
                      <div key={c.id} className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-bold">{fullName}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                                  c.isGuest
                                    ? 'bg-[#F3ECE9] text-[#6E5A60]'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                }`}
                              >
                                {c.isGuest ? 'Гость' : 'Кабинет'}
                              </span>
                            </div>
                            <div className="text-xs text-[#7B676E] mt-0.5">{c.phone}</div>
                            <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[#922E3D]/15 text-[#922E3D]">
                              <Award className="w-3 h-3" /> {tier.name}, скидка {tier.discountPercent}%
                            </span>
                          </div>
                          <a
                            href={`tel:+${cleanPhone}`}
                            className="w-9 h-9 rounded-xl bg-[#F3ECE9] border border-[#DFD2D5] flex items-center justify-center shrink-0"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#EFE7E3] text-xs">
                          <span>
                            Покупок: <strong>{c.ordersCount || 0}</strong> на{' '}
                            <strong>{(c.totalSpent || 0).toLocaleString('ru-RU')} ₽</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setClientHistoryModal(c.id)}
                            className="h-7 px-2.5 rounded-lg bg-[#F3ECE9] border border-[#DFD2D5] text-[11px] font-semibold cursor-pointer"
                          >
                            История →
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* MORE TAB */}
            {activeTab === 'more' && (
              <div className="max-w-3xl space-y-3">
                {role === 'Админ' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl p-3.5 bg-white border border-[#E6DCDE]">
                      <div className="text-[11px] text-[#B4A0A7]">Заказы сегодня</div>
                      <div className="text-xl font-extrabold mt-1">{todayRevenue.toLocaleString('ru-RU')} ₽</div>
                      <div className="text-[11px] text-emerald-700 mt-0.5">
                        {todayOrders.length} {formatOrdersWord(todayOrders.length)}
                      </div>
                      <div className="text-[11px] text-[#7B676E] mt-1">
                        Всего: {totalRevenue.toLocaleString('ru-RU')} ₽ ({orders.length} {formatOrdersWord(orders.length)})
                      </div>
                    </div>
                    <div className="rounded-xl p-3.5 bg-white border border-[#E6DCDE]">
                      <div className="text-[11px] text-[#B4A0A7]">Средний чек</div>
                      <div className="text-xl font-extrabold mt-1">
                        {orders.length ? Math.round(totalRevenue / orders.length).toLocaleString('ru-RU') : 0} ₽
                      </div>
                      <div className="text-[11px] text-[#7B676E] mt-0.5">За всё время</div>
                    </div>
                    <div className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] col-span-2 sm:col-span-1">
                      <div className="text-[11px] text-[#B4A0A7]">В каталоге</div>
                      <div className="text-xl font-extrabold mt-1">{bouquets.length} поз.</div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl p-3.5 bg-white border border-[#DFC8CD] text-xs text-[#4A383E]">
                    Режим роли <strong>{role}</strong>: финансовая аналитика скрыта правами доступа.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    ['promos', 'Промокоды', `Активных: ${promos.filter((p) => p.active).length} (1 активация на клиента)`],
                    ['loyalty', 'Клубные карты', 'Уровни скидок и бонусной программы'],
                    ['logistics', 'Логистика и зоны', 'Нижнекамск 0 ₽, пригород и промзона 400 ₽'],
                    ['settings', 'Настройки, роли и Push', `Роль: ${role}, Push: ${pushEnabled ? 'Вкл' : 'Выкл'}`],
                  ].map(([id, title, sub]) => (
                    <button
                      key={id}
                      onClick={() => setMoreSubSection(id as typeof moreSubSection)}
                      className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] flex items-center justify-between text-left hover:border-[#922E3D]"
                    >
                      <div>
                        <div className="text-sm font-bold">{title}</div>
                        <div className="text-xs text-[#A8949A] mt-0.5">{sub}</div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#A8949A]" />
                    </button>
                  ))}
                </div>

                {/* Sync & Catalog Maintenance */}
                <div className="rounded-xl p-3.5 bg-white border border-[#E6DCDE] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Облачная синхронизация каталога</span>
                    <span className="text-[#A8949A]">
                      {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString('ru-RU') : 'Локально'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => syncCatalog()}
                      disabled={isSyncing}
                      className="h-9 px-3 rounded-xl bg-[#922E3D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      Синхронизировать
                    </button>
                    <button
                      onClick={() => refreshCatalog()}
                      className="h-9 px-3 rounded-xl bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold"
                    >
                      Обновить с сервера
                    </button>
                    <button
                      onClick={() => {
                        setDangerConfirmInput('');
                        setDangerModal('reset');
                      }}
                      className="h-9 px-3 rounded-xl bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Сброс каталога
                    </button>
                    <button
                      onClick={() => {
                        setDangerConfirmInput('');
                        setDangerModal('clear');
                      }}
                      className="h-9 px-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-700 text-xs font-semibold"
                    >
                      Очистить всё...
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* BULK ACTION BAR */}
          {bulkMode && selectedIds.length > 0 && (
            <div className="mx-4 mb-2 p-3 rounded-xl bg-[#2E1D23] border border-[#922E3D] flex flex-wrap items-center justify-between gap-2 shadow-xl">
              <span className="text-xs font-bold">Выбрано: {selectedIds.length}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => applyBulk('hide')}
                  className="h-8 px-3 rounded-lg bg-white border border-[#DFD2D5] text-xs font-semibold"
                >
                  Скрыть
                </button>
                <button
                  onClick={() => applyBulk('show')}
                  className="h-8 px-3 rounded-lg bg-white border border-[#DFD2D5] text-xs font-semibold"
                >
                  В наличие
                </button>
                <button
                  onClick={() => applyBulk('mono')}
                  className="h-8 px-3 rounded-lg bg-[#922E3D] text-white text-xs font-semibold"
                >
                  В «Монобукеты»
                </button>
              </div>
            </div>
          )}

          {/* MOBILE FAB */}
          {activeTab === 'catalog' && !bulkMode && (
            <button
              onClick={openAddForm}
              className="lg:hidden fixed right-4 bottom-20 w-14 h-14 rounded-xl bg-[#922E3D] border border-[#B64556] text-white shadow-xl flex items-center justify-center z-20"
              aria-label="Добавить букет"
            >
              <Plus className="w-6 h-6" />
            </button>
          )}

          {/* MOBILE BOTTOM TAB BAR (5 TABS) */}
          <nav className="lg:hidden grid grid-cols-5 gap-1 px-1.5 pt-1.5 pb-2.5 bg-white border-t border-[#E8DFE1] shrink-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setBulkMode(false);
                  setSelectedIds([]);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10.5px] font-semibold ${
                  activeTab === item.id ? 'bg-[#922E3D]/12 text-[#922E3D]' : 'text-[#8F7C82]'
                }`}
              >
                {item.badge ? (
                  <span className="absolute top-0.5 right-3 min-w-[16px] h-4 px-1 rounded-lg bg-[#922E3D] text-white text-[10px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* ================================================================= */}
        {/* BOTTOM SHEETS (MOBILE) / MODALS (DESKTOP)                         */}
        {/* ================================================================= */}

        {/* Add / Edit Bouquet */}
        {(isAddBouquetOpen || editingBouquet) && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsAddBouquetOpen(false);
                setEditingBouquet(null);
              }
            }}
          >
            <form
              onSubmit={handleSaveBouquet}
              className="w-full lg:max-w-lg bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 max-h-[90vh] overflow-y-auto space-y-3"
            >
              <div className="w-10 h-1 rounded-lg bg-white/20 mx-auto lg:hidden" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {editingBouquet ? 'Редактировать букет' : 'Новый букет'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddBouquetOpen(false);
                    setEditingBouquet(null);
                  }}
                  className="text-[#634F55] hover:text-[#1C1215]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F3F1] border border-[#E6DCDE] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1C1215]">
                    Фото букета ({formImages.length}/3)
                  </span>
                  {formImages.length < 3 && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F3ECE9] hover:bg-[#EAE0DE] border border-[#DFD2D5] text-xs font-semibold cursor-pointer transition-colors">
                      <ImageIcon className="w-3.5 h-3.5" /> Выбрать фото (до 3)
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((slotIdx) => {
                    const photo = formImages[slotIdx];
                    if (photo) {
                      return (
                        <div
                          key={`${slotIdx}-${photo.slice(0, 24)}`}
                          className="relative aspect-square rounded-xl overflow-hidden border border-[#DFD2D5] bg-white"
                        >
                          <img
                            src={photo}
                            alt={`Фото ${slotIdx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(slotIdx)}
                            aria-label={`Удалить фото ${slotIdx + 1}`}
                            className="absolute top-1 right-1 w-6 h-6 rounded-lg bg-black/70 hover:bg-black text-white flex items-center justify-center transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          {slotIdx === 0 ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#922E3D] text-[10px] font-semibold text-white">
                              Главное
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMakePrimaryPhoto(slotIdx)}
                              className="absolute bottom-1 left-1 right-1 py-0.5 rounded bg-black/70 hover:bg-[#922E3D] text-[10px] font-medium text-white truncate px-1 transition-colors"
                            >
                              Сделать главным
                            </button>
                          )}
                        </div>
                      );
                    }
                    return (
                      <label
                        key={`empty-${slotIdx}`}
                        className="aspect-square rounded-xl border border-dashed border-[#D4C3C7] bg-[#F7F3F1] hover:border-[#922E3D] flex flex-col items-center justify-center gap-1 text-[#756168] hover:text-[#1C1215] cursor-pointer transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span className="text-[11px]">Фото {slotIdx + 1}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handlePhotoUpload}
                        />
                      </label>
                    );
                  })}
                </div>

                {formImages.length < 3 && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={formPhotoUrl}
                      onChange={(e) => setFormPhotoUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPhotoUrl();
                        }
                      }}
                      placeholder="или вставьте URL картинки"
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white border border-[#E2D6D9] text-xs text-[#1C1215]"
                    />
                    <button
                      type="button"
                      onClick={handleAddPhotoUrl}
                      className="h-8 px-2.5 rounded-lg bg-[#F3ECE9] hover:bg-[#EAE0DE] border border-[#DFD2D5] text-xs font-medium text-[#1C1215] shrink-0"
                    >
                      Добавить
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[#634F55] mb-1">Название</label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Например: Букет из пионов"
                  className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-[#634F55] mb-1">Цена (₽)</label>
                  <input
                    required
                    type="number"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#634F55] mb-1">Старая</label>
                  <input
                    type="number"
                    value={formOldPrice}
                    onChange={(e) => setFormOldPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#634F55] mb-1">Остаток</label>
                  <input
                    type="number"
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-[#634F55] mb-1">Категория</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                  >
                    {EDITABLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#634F55] mb-1">Оттенок</label>
                  <select
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value as BouquetColor)}
                    className="w-full h-10 px-2.5 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                  >
                    {COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs text-[#634F55]">Размеры букета (высота / диаметр)</label>
                  <div className="flex items-center gap-1">
                    {['40 см', '50 см', '60 см', '70 см'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFormSize(preset)}
                        className={`px-1.5 py-0.5 rounded-lg text-[10px] font-medium border transition-colors ${
                          formSize === preset
                            ? 'bg-[#922E3D] border-[#922E3D] text-white'
                            : 'bg-[#F7F3F1] border-[#DFD2D5] text-[#634F55] hover:text-[#1C1215]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={formSize}
                  onChange={(e) => setFormSize(e.target.value)}
                  placeholder="Например: 50 см или 55×40 см"
                  className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#634F55] mb-1">Описание</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#634F55] mb-1">
                  Состав / рецептура (можно скопировать и вставить целиком)
                </label>
                <textarea
                  rows={3}
                  value={formComposition}
                  onChange={(e) => setFormComposition(e.target.value)}
                  placeholder="Например: Роза Эквадор — 15 шт., эвкалипт, матовая упаковка"
                  className="w-full p-2.5 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215] resize-y"
                />
              </div>

              <div className="flex gap-2 pt-1">
                {editingBouquet && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteBouquet(editingBouquet.id);
                      setEditingBouquet(null);
                    }}
                    className="h-11 px-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveBouquet}
                  disabled={isSavingBouquet}
                  className="flex-1 h-11 rounded-xl bg-[#922E3D] text-white text-sm font-semibold"
                >
                  {isSavingBouquet ? 'Сохранение...' : 'Сохранить букет'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filter & Sort Sheet */}
        {isFilterOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setIsFilterOpen(false)}
          >
            <div className="w-full lg:max-w-sm bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3">
              <div className="w-10 h-1 rounded-lg bg-white/20 mx-auto lg:hidden" />
              <h3 className="text-base font-bold">Сортировка каталога</h3>
              <div className="space-y-2">
                {(
                  [
                    ['default', 'По умолчанию'],
                    ['price_asc', 'Сначала дешевле'],
                    ['price_desc', 'Сначала дороже'],
                    ['stock_asc', 'Сначала заканчиваются (остаток)'],
                  ] as Array<[SortMode, string]>
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    onClick={() => {
                      setSortBy(val);
                      setIsFilterOpen(false);
                    }}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                      sortBy === val
                        ? 'bg-[#922E3D]/12 border-[#922E3D] text-[#922E3D]'
                        : 'bg-[#F3ECE9] border-[#DFD2D5] text-[#D7C7CD]'
                    }`}
                  >
                    <span>{lbl}</span>
                    {sortBy === val && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setChipFilter('all');
                  setSortBy('default');
                  setIsFilterOpen(false);
                }}
                className="w-full h-10 rounded-xl bg-[#922E3D] text-white text-xs font-semibold"
              >
                Сбросить фильтры
              </button>
            </div>
          </div>
        )}

        {/* Order Bouquet & Details Sheet */}
        {detailOrderModal && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setDetailOrderModal(null)}
          >
            <div className="w-full lg:max-w-lg max-h-[90vh] overflow-y-auto bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1C1215]">
                    Заказ {detailOrderModal.orderNumber}
                  </h3>
                  <div className="text-xs text-[#6E5A60]">{detailOrderModal.createdAt}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOrderModal(null)}
                  className="w-8 h-8 rounded-lg bg-[#F3ECE9] flex items-center justify-center text-[#634F55]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6E5A60]">
                  Состав заказа
                </div>
                {detailOrderModal.items.map((it, idx) => {
                  const matchedBouquet = bouquets.find(
                    (b) => (it.id && b.id === it.id) || b.title.trim() === it.title.trim()
                  );
                  const photo = matchedBouquet?.image || matchedBouquet?.images?.[0];
                  return (
                    <div
                      key={`detail_${detailOrderModal.id}_${idx}`}
                      className="rounded-xl border border-[#E6DCDE] bg-[#FAF7F5] p-3 space-y-2.5"
                    >
                      <div className="flex gap-3">
                        {photo ? (
                          <img
                            src={photo}
                            alt={it.title}
                            className="w-20 h-20 rounded-xl object-cover border border-[#E6DCDE] shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-xl bg-[#F3ECE9] border border-[#E6DCDE] flex items-center justify-center text-[#922E3D] shrink-0">
                            <ShoppingBag className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          {matchedBouquet?.category && (
                            <span className="inline-block px-2 py-0.5 rounded-md bg-[#922E3D]/10 text-[#922E3D] text-[10px] font-semibold">
                              {matchedBouquet.category}
                            </span>
                          )}
                          <div className="text-sm font-bold text-[#1C1215] leading-snug">
                            {it.title}
                          </div>
                          <div className="text-xs text-[#5C454C] font-semibold">
                            {it.quantity} шт × {it.price.toLocaleString('ru-RU')} ₽ ={' '}
                            {(it.quantity * it.price).toLocaleString('ru-RU')} ₽
                          </div>
                        </div>
                      </div>
                      {matchedBouquet?.description && (
                        <p className="text-xs text-[#5C454C] leading-relaxed border-t border-[#E6DCDE] pt-2">
                          {matchedBouquet.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#E6DCDE] bg-white p-3.5 space-y-1.5 text-xs text-[#4A383E]">
                <div>
                  <strong>Покупатель:</strong> {detailOrderModal.customerName} ({detailOrderModal.phone})
                </div>
                {detailOrderModal.recipientName && (
                  <div>
                    <strong>Получатель:</strong> {detailOrderModal.recipientName}
                    {detailOrderModal.recipientPhone ? ` (${detailOrderModal.recipientPhone})` : ''}
                  </div>
                )}
                <div>
                  <strong>Способ получения:</strong>{' '}
                  {detailOrderModal.deliveryType === 'delivery'
                    ? `Доставка${detailOrderModal.address ? `, ${detailOrderModal.address}` : ''}`
                    : 'Самовывоз'}{' '}
                  ({detailOrderModal.deliveryDate})
                </div>
                {(detailOrderModal.clarifyAddressWithRecipient || detailOrderModal.isAnonymous || detailOrderModal.doNotCallRecipient) && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {detailOrderModal.clarifyAddressWithRecipient && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/70 text-[11px] font-semibold">
                        Уточнить адрес у получателя
                      </span>
                    )}
                    {detailOrderModal.isAnonymous && (
                      <span className="px-2 py-0.5 rounded-md bg-[#922E3D]/10 text-[#922E3D] text-[11px] font-semibold">
                        Анонимная доставка
                      </span>
                    )}
                    {detailOrderModal.doNotCallRecipient && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200/70 text-[11px] font-semibold">
                        Не звонить заранее (сюрприз)
                      </span>
                    )}
                  </div>
                )}
                {detailOrderModal.postcardText && (
                  <div>
                    <strong>Открытка:</strong> {detailOrderModal.postcardText}
                  </div>
                )}
                {detailOrderModal.comment && (
                  <div>
                    <strong>Комментарий:</strong> {detailOrderModal.comment}
                  </div>
                )}
                <div className="pt-1 border-t border-[#EFE7E3] flex items-center justify-between text-sm font-bold text-[#1C1215]">
                  <span>Итого ({detailOrderModal.paymentStatus === 'paid' ? 'Оплачен онлайн' : 'Наличными'})</span>
                  <span className="text-[#922E3D]">{detailOrderModal.totalAmount.toLocaleString('ru-RU')} ₽</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Photo Report Sheet */}
        {photoOrderModal && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setPhotoOrderModal(null)}
          >
            <div className="w-full lg:max-w-md bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3">
              <div className="w-10 h-1 rounded-lg bg-white/20 mx-auto lg:hidden" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Фотоотчёт, {photoOrderModal.orderNumber}</h3>
                <button onClick={() => setPhotoOrderModal(null)}>
                  <X className="w-5 h-5 text-[#634F55]" />
                </button>
              </div>
              {photoOrderModal.photoReportUrl ? (
                <img
                  src={photoOrderModal.photoReportUrl}
                  alt="Фотоотчёт"
                  className="w-full h-52 object-cover rounded-xl border border-[#DFD2D5]"
                />
              ) : (
                <div className="h-36 rounded-xl border border-dashed border-[#6B4752] bg-[#F7F3F1] flex flex-col items-center justify-center text-xs text-[#634F55] gap-2">
                  <Camera className="w-7 h-7 text-[#922E3D]" />
                  <span>Загрузите фото собранного букета</span>
                </div>
              )}
              <label className="w-full h-11 rounded-xl bg-[#922E3D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer">
                <Camera className="w-4 h-4" />
                {photoOrderModal.photoReportUrl ? 'Заменить фото' : 'Сделать / выбрать фото'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleOrderPhotoUpload(e, photoOrderModal.id)}
                />
              </label>
            </div>
          </div>
        )}

        {/* Review Reply Sheet */}
        {replyModalReviewId && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setReplyModalReviewId(null)}
          >
            <div className="w-full lg:max-w-md bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3">
              <div className="w-10 h-1 rounded-lg bg-white/20 mx-auto lg:hidden" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Ответ салона и дата отзыва</h3>
                <button onClick={() => setReplyModalReviewId(null)}>
                  <X className="w-5 h-5 text-[#634F55]" />
                </button>
              </div>
              <div>
                <label className="block text-xs text-[#634F55] mb-1">Дата отзыва</label>
                <input
                  value={draftReviewDate}
                  onChange={(e) => setDraftReviewDate(e.target.value)}
                  placeholder="Например: 6 ноября 2026"
                  className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#634F55] mb-1">Ответ салона</label>
                <textarea
                  rows={3}
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  placeholder="Напишите ответ клиенту..."
                  className="w-full p-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
                />
              </div>
              <button
                onClick={() => {
                  const next = { ...reviewReplies, [replyModalReviewId]: draftReply.trim() };
                  setReviewReplies(next);
                  localStorage.setItem('sophiya_admin_review_replies_v1', JSON.stringify(next));
                  if (draftReviewDate.trim()) {
                    updateReview(replyModalReviewId, { date: draftReviewDate.trim() });
                  }
                  setReplyModalReviewId(null);
                  showToast('ok', 'Отзыв обновлён');
                }}
                className="w-full h-11 rounded-xl bg-[#922E3D] text-white text-sm font-semibold"
              >
                Сохранить изменения
              </button>
            </div>
          </div>
        )}

        {/* Add Review Modal */}
        {isAddReviewOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setIsAddReviewOpen(false)}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRevAuthor.trim() || !newRevText.trim()) return;
                addReview({
                  author: newRevAuthor.trim(),
                  rating: newRevRating,
                  date: new Date().toLocaleDateString('ru-RU'),
                  comment: newRevText.trim(),
                  isVerified: true,
                  isPublished: true,
                });
                setNewRevAuthor('');
                setNewRevText('');
                setIsAddReviewOpen(false);
                showToast('ok', 'Отзыв добавлен');
              }}
              className="w-full lg:max-w-md bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3"
            >
              <h3 className="text-base font-bold">Новый отзыв</h3>
              <input
                required
                value={newRevAuthor}
                onChange={(e) => setNewRevAuthor(e.target.value)}
                placeholder="Имя клиента"
                className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
              />
              <select
                value={newRevRating}
                onChange={(e) => setNewRevRating(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    Оценка: {n} из 5
                  </option>
                ))}
              </select>
              <textarea
                required
                rows={3}
                value={newRevText}
                onChange={(e) => setNewRevText(e.target.value)}
                placeholder="Текст отзыва"
                className="w-full p-3 rounded-xl bg-[#F7F3F1] border border-[#DFD2D5] text-sm text-[#1C1215]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newRevAuthor.trim() || !newRevText.trim()) return;
                  addReview({
                    author: newRevAuthor.trim(),
                    rating: newRevRating,
                    date: new Date().toLocaleDateString('ru-RU'),
                    comment: newRevText.trim(),
                    isVerified: true,
                    isPublished: true,
                  });
                  setNewRevAuthor('');
                  setNewRevText('');
                  setIsAddReviewOpen(false);
                  showToast('ok', 'Отзыв добавлен');
                }}
                className="w-full h-11 rounded-xl bg-[#922E3D] text-white text-sm font-semibold"
              >
                Добавить отзыв
              </button>
            </form>
          </div>
        )}

        {/* Client History Sheet */}
        {clientHistoryModal && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setClientHistoryModal(null);
              }
            }}
          >
            {(() => {
              const client = enrichedClients.find((c) => c.id === clientHistoryModal);
              if (!client) return null;
              const { tier } = calculateLoyaltyTier(client.totalSpent || 0);
              const fullName = `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'Клиент';
              const clientPhoneKey = normalizePhone11(client.phone);
              const clientOrders = orders.filter(
                (o) =>
                  (!client.isGuest && o.customerId && o.customerId === client.id) ||
                  (clientPhoneKey.length === 11 && normalizePhone11(o.phone) === clientPhoneKey)
              );
              return (
                <div className="w-full lg:max-w-md bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold">{fullName}</h3>
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#F3ECE9] text-[#6E5A60]">
                          {client.isGuest ? 'Гость' : 'Кабинет'}
                        </span>
                      </div>
                      <div className="text-xs text-[#922E3D] font-medium">
                        {tier.name}, скидка {tier.discountPercent}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setClientHistoryModal(null);
                      }}
                    >
                      <X className="w-5 h-5 text-[#634F55]" />
                    </button>
                  </div>
                  <div className="text-xs text-[#634F55]">
                    Всего заказов: {client.ordersCount || 0}, На сумму:{' '}
                    {(client.totalSpent || 0).toLocaleString('ru-RU')} ₽
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {clientOrders.length === 0 ? (
                      <div className="text-xs text-[#7B676E] py-4 text-center">
                        Оплаченных заказов пока нет
                      </div>
                    ) : (
                      clientOrders.map((co) => (
                        <button
                          key={co.id}
                          type="button"
                          onClick={() => {
                            setClientHistoryModal(null);
                            setDetailOrderModal(co);
                          }}
                          className="w-full text-left p-2.5 rounded-xl bg-[#F7F3F1] hover:bg-[#EFE7E3] border border-[#E6DCDE] flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#1C1215]">{co.orderNumber}</div>
                            <div className="text-[11px] text-[#6E5A60] truncate">
                              {co.items.map((it) => it.title).join(', ')}
                            </div>
                            <div className="text-[11px] text-[#7B676E]">{co.createdAt}</div>
                          </div>
                          <strong className="shrink-0 text-[#922E3D]">{co.totalAmount.toLocaleString('ru-RU')} ₽</strong>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* More Subsections Sheet */}
        {moreSubSection && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-4"
            onClick={(e) => e.target === e.currentTarget && setMoreSubSection(null)}
          >
            <div className="w-full lg:max-w-md bg-white border-t lg:border border-[#DFD2D5] rounded-t-xl lg:rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {moreSubSection === 'promos'
                    ? 'Промокоды и акции'
                    : moreSubSection === 'loyalty'
                    ? 'Клубные карты'
                    : moreSubSection === 'logistics'
                    ? 'Логистика и зоны доставки'
                    : 'Настройки, роли и Push'}
                </h3>
                <button onClick={() => setMoreSubSection(null)}>
                  <X className="w-5 h-5 text-[#634F55]" />
                </button>
              </div>

              {moreSubSection === 'promos' && (
                <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-1">
                  <div className="p-3.5 rounded-xl bg-[#FAF7F5] border border-[#E6DCDE] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1C1215]">Создать промокод</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        1 активация на клиента
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={newPromoCode}
                        onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                        placeholder="Код (напр. SOFIA10)"
                        className="h-9 px-2.5 rounded-lg bg-white border border-[#DFD2D5] text-xs text-[#1C1215]"
                      />
                      <div className="flex gap-1">
                        <input
                          type="number"
                          min={1}
                          value={newPromoValue}
                          onChange={(e) => setNewPromoValue(e.target.value)}
                          placeholder="10"
                          className="w-full min-w-0 h-9 px-2.5 rounded-lg bg-white border border-[#DFD2D5] text-xs text-[#1C1215]"
                        />
                        <select
                          value={newPromoType}
                          onChange={(e) => setNewPromoType(e.target.value as 'percent'|'fixed')}
                          className="h-9 px-2 rounded-lg bg-white border border-[#DFD2D5] text-xs font-semibold text-[#1C1215]"
                        >
                          <option value="percent">%</option>
                          <option value="fixed">₽</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        value={newPromoMinOrder}
                        onChange={(e) => setNewPromoMinOrder(e.target.value)}
                        placeholder="Мин. заказ ₽ (0 = нет)"
                        className="h-9 px-2.5 rounded-lg bg-white border border-[#DFD2D5] text-xs text-[#1C1215]"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newPromoMaxUses}
                        onChange={(e) => setNewPromoMaxUses(e.target.value)}
                        placeholder="Лимит всего (0 = безлимит)"
                        className="h-9 px-2.5 rounded-lg bg-white border border-[#DFD2D5] text-xs text-[#1C1215]"
                      />
                    </div>
                    <input
                      value={newPromoDesc}
                      onChange={(e) => setNewPromoDesc(e.target.value)}
                      placeholder="Описание (необязательно)"
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#DFD2D5] text-xs text-[#1C1215]"
                    />
                    <button
                      type="button"
                      disabled={isSavingPromo || !newPromoCode.trim()}
                      onClick={async () => {
                        const token = sessionStorage.getItem('sophiya_admin_token');
                        if (!token) return;
                        setIsSavingPromo(true);
                        try {
                          const res = await fetch(getApiUrl('/api/promos'), {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              action: 'upsert',
                              code: newPromoCode.trim().toUpperCase(),
                              discountType: newPromoType,
                              discountValue: Number(newPromoValue) || 10,
                              minOrderAmount: Number(newPromoMinOrder) || 0,
                              maxUses: Number(newPromoMaxUses) || 0,
                              description: newPromoDesc.trim(),
                              active: true,
                            }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            showToast('err', data.error || 'Не удалось создать промокод');
                          } else {
                            if (Array.isArray(data.promos)) setPromos(data.promos);
                            setNewPromoCode('');
                            setNewPromoDesc('');
                            showToast('ok', `Промокод ${data.promo?.code || ''} сохранён`);
                          }
                        } catch {
                          showToast('err', 'Ошибка сети при сохранении промокода');
                        } finally {
                          setIsSavingPromo(false);
                        }
                      }}
                      className="w-full h-9 rounded-lg bg-[#922E3D] hover:bg-[#7A2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> {isSavingPromo ? 'Сохранение...' : 'Сохранить промокод'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {promos.length === 0 ? (
                      <div className="text-xs text-[#7B676E] text-center py-4">
                        Промокодов пока нет. Создайте первый выше.
                      </div>
                    ) : (
                      promos.map((p) => (
                        <div
                          key={p.code}
                          className="p-3 rounded-xl bg-[#FAF7F5] border border-[#E6DCDE] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-sm text-[#1C1215]">{p.code}</strong>
                              <span className="text-xs font-bold text-[#922E3D]">
                                -{p.discountValue}{p.discountType === 'percent' ? '%' : ' ₽'}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#6E5A60] mt-0.5">
                              Использовано: {p.usedCount || 0}
                              {p.maxUses > 0 ? ` из ${p.maxUses}` : ''}
                              {p.minOrderAmount > 0 ? `, от ${p.minOrderAmount.toLocaleString('ru-RU')} ₽` : ''}
                            </div>
                            {p.description && (
                              <div className="text-[11px] text-[#7B676E] truncate">{p.description}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                const token = sessionStorage.getItem('sophiya_admin_token');
                                if (!token) return;
                                const res = await fetch(getApiUrl('/api/promos'), {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({ action: 'toggle', code: p.code }),
                                });
                                const data = await res.json().catch(() => ({}));
                                if (res.ok && Array.isArray(data.promos)) setPromos(data.promos);
                              }}
                              className={`w-10 h-5 rounded-lg p-0.5 flex items-center transition-colors cursor-pointer ${
                                p.active ? 'bg-[#922E3D] justify-end' : 'bg-[#D5C9CD] justify-start'
                              }`}
                            >
                              <span className="w-4 h-4 rounded-md bg-white shadow-sm block" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const token = sessionStorage.getItem('sophiya_admin_token');
                                if (!token) return;
                                const res = await fetch(getApiUrl('/api/promos'), {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({ action: 'delete', code: p.code }),
                                });
                                const data = await res.json().catch(() => ({}));
                                if (res.ok && Array.isArray(data.promos)) {
                                  setPromos(data.promos);
                                  showToast('ok', `Промокод ${p.code} удалён`);
                                }
                              }}
                              className="w-7 h-7 rounded-lg bg-white border border-[#E6DCDE] text-rose-700 flex items-center justify-center cursor-pointer"
                              title="Удалить промокод"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {moreSubSection === 'loyalty' && (
                <div className="text-xs space-y-2 text-[#4A383E] leading-relaxed">
                  <div>• Базовый уровень: 0% (приветственный)</div>
                  <div>• Серебряная карта: от 10 000 ₽ — постоянная скидка 5%</div>
                  <div>• Золотая карта: от 25 000 ₽ — скидка 7% + приоритетная доставка</div>
                </div>
              )}

              {moreSubSection === 'logistics' && (
                <div className="text-xs space-y-2 text-[#5C454C] leading-relaxed">
                  <div>• Зона 1 (Центр и мкр.): <strong>0 ₽ (бесплатно)</strong>, 30–60 мин</div>
                  <div>• Зона 2 (Пригородные посёлки): <strong>400 ₽</strong>, 45–75 мин</div>
                  <div>• Зона 3 (Предприятия и промзона): <strong>400 ₽</strong>, к точному часу</div>
                </div>
              )}

              {moreSubSection === 'settings' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-[#634F55] mb-1.5">Роль сотрудника</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Админ', 'Флорист', 'Курьер'] as StaffRole[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => setRole(r)}
                          className={`h-9 rounded-xl text-xs font-semibold border ${
                            role === r
                              ? 'bg-[#922E3D] border-[#B44253] text-white'
                              : 'bg-[#F3ECE9] border-[#DFD2D5] text-[#D7C7CD]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F3F1] border border-[#E6DCDE] flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold">Push-уведомления о заказах</div>
                      <div className="text-[11px] text-[#7B676E]">Уведомления браузера</div>
                    </div>
                    <button
                      onClick={async () => {
                        const next = !pushEnabled;
                        setPushEnabled(next);
                        if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                          await Notification.requestPermission().catch(() => {});
                        }
                      }}
                      className={`w-11 h-6 rounded-lg p-0.5 transition-colors ${
                        pushEnabled ? 'bg-[#922E3D]' : 'bg-[#453238]'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-lg bg-white transition-transform ${
                          pushEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                        new Notification('Sophiya: Новый заказ', { body: 'Проверка push-уведомлений' });
                      } else {
                        showToast('ok', 'Тестовое уведомление отправлено');
                      }
                    }}
                    className="w-full h-9 rounded-xl bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5" /> Проверить уведомление
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Danger Confirmation Modal (Clear / Reset) */}
        {dangerModal && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setDangerModal(null)}
          >
            <div className="w-full max-w-sm bg-white border border-rose-500/40 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-rose-800">
                  {dangerModal === 'clear' ? 'Очистить весь каталог?' : 'Сбросить каталог по умолчанию?'}
                </h3>
                <button onClick={() => setDangerModal(null)}>
                  <X className="w-5 h-5 text-[#634F55]" />
                </button>
              </div>
              <p className="text-xs text-[#4A383E] leading-relaxed">
                {dangerModal === 'clear'
                  ? 'Это удалит все букеты из каталога и облачной базы. Для подтверждения введите слово УДАЛИТЬ.'
                  : 'Каталог вернётся к исходным позициям, а текущие изменения будут перезаписаны.'}
              </p>
              {dangerModal === 'clear' && (
                <input
                  value={dangerConfirmInput}
                  onChange={(e) => setDangerConfirmInput(e.target.value)}
                  placeholder="Введите УДАЛИТЬ"
                  className="w-full h-10 px-3 rounded-xl bg-[#F7F3F1] border border-rose-500/40 text-sm text-[#1C1215]"
                />
              )}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setDangerModal(null)}
                  className="flex-1 h-10 rounded-xl bg-[#F3ECE9] border border-[#DFD2D5] text-xs font-semibold"
                >
                  Отмена
                </button>
                <button
                  disabled={dangerModal === 'clear' && dangerConfirmInput.trim().toUpperCase() !== 'УДАЛИТЬ'}
                  onClick={() => {
                    if (dangerModal === 'clear') {
                      clearAllBouquets();
                      showToast('ok', 'Каталог очищен');
                    } else {
                      resetToDefault();
                      showToast('ok', 'Каталог сброшен');
                    }
                    setDangerModal(null);
                  }}
                  className="flex-1 h-10 rounded-xl bg-rose-700 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Подтвердить
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
