import React, { useState, useEffect, useCallback } from 'react';
import {
  Minus,
  Plus,
  X,
  Smile,
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  CreditCard,
  Banknote,
  Loader2,
  AlertCircle,
  Pencil,
  Clock,
} from 'lucide-react';
import { Bouquet, CartItem } from '../../types/figma-app';
import { getApiUrl } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { formatBouquetAlt } from '../../utils/routes';
import { trackGoal } from '../../utils/metrika';
import {
  ADDRESS_SUGGESTIONS,
  DeliveryZone,
  SUBURB_FEE_RUB,
  buildYandexMapSearchUrl,
  detectDeliveryZone,
} from '../../utils/deliveryZones';

interface FigmaCartScreenProps {
  items: CartItem[];
  onAddToCart?: (bouquet: Bouquet) => void;
  onUpdateQuantity: (bouquetId: string, delta: number) => void;
  onRemoveItem: (bouquetId: string) => void;
  onExploreCatalog: () => void;
  onClearCart: () => void;
}

interface PlacedOrderDetails {
  orderId: string;
  orderNumber: string;
  orderAccessToken?: string;
  deliveryType: 'delivery'|'pickup';
  address: string;
  deliveryDay: string;
  deliverySlot: string;
  recipientName: string;
  recipientPhone: string;
  customerName: string;
  customerPhone: string;
  postcardText: string;
  comment: string;
  paymentMethod: 'yookassa'|'cash';
  totalAmount: number;
}

const TIME_SLOTS = [
  'Ближайшее (~60 мин)',
  '10:00 – 12:00',
  '12:00 – 15:00',
  '15:00 – 18:00',
  '18:00 – 21:00',
  'К точному времени',
];

function getTodayIso(): string {
  try {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return '';
  }
}

function getTomorrowIso(): string {
  try {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return getTodayIso();
  }
}

function getAvailableTimeSlots(selectedDayIso: string): string[] {
  const today = getTodayIso();
  if (!selectedDayIso || selectedDayIso > today) {
    return TIME_SLOTS;
  }
  const hour = new Date().getHours();
  if (hour >= 20) return [];
  const slots: string[] = ['Ближайшее (~60 мин)'];
  if (hour < 11) slots.push('10:00 – 12:00');
  if (hour < 14) slots.push('12:00 – 15:00');
  if (hour < 17) slots.push('15:00 – 18:00');
  if (hour < 20) slots.push('18:00 – 21:00');
  slots.push('К точному времени');
  return slots;
}

function getInitialDeliveryDay(): string {
  const today = getTodayIso();
  return getAvailableTimeSlots(today).length > 0 ? today : getTomorrowIso();
}

function getDefaultExactTime(selectedDayIso: string): string {
  const today = getTodayIso();
  if (!selectedDayIso || selectedDayIso > today) return '12:00';
  const now = new Date();
  let h = now.getHours() + 1;
  let m = now.getMinutes() >= 30 ? 30 : 0;
  if (now.getMinutes() > 30) {
    h += 1;
    m = 0;
  }
  if (h < 8) return '09:00';
  if (h > 20 || (h === 20 && m > 30)) return '20:30';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const FigmaCartScreen: React.FC<FigmaCartScreenProps> = ({
  items,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onExploreCatalog,
  onClearCart,
}) => {
  const { customer, refreshCustomerSession } = useAuth();
  const { bouquets: catalogBouquets } = useCatalog();

  const defaultCustomerName = customer ? `${customer.firstName} ${customer.lastName}`.trim() : '';
  const defaultCustomerPhone = customer ? customer.phone : '+7 ';

  const [deliveryType, setDeliveryType] = useState<'delivery'|'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<'yookassa'|'cash'>('yookassa');

  // Recipient & Delivery
  const [recipientName, setRecipientName] = useState(defaultCustomerName);
  const [recipientPhone, setRecipientPhone] = useState(defaultCustomerPhone);
  const [deliveryAddress, setDeliveryAddress] = useState('г. Нижнекамск, ');
  const [manualZone, setManualZone] = useState<DeliveryZone|null>(null);
  const [isAddressFocused, setIsAddressFocused] = useState(false);
  const [showDeliveryMap, setShowDeliveryMap] = useState(false);
  const [debouncedMapQuery, setDebouncedMapQuery] = useState('г. Нижнекамск');
  const [deliveryDay, setDeliveryDay] = useState(getInitialDeliveryDay);
  const availableSlots = getAvailableTimeSlots(deliveryDay);
  const [deliverySlot, setDeliverySlot] = useState(() => availableSlots[0] || TIME_SLOTS[0]);
  const [exactTime, setExactTime] = useState(() => getDefaultExactTime(getInitialDeliveryDay()));

  useEffect(() => {
    if (availableSlots.length === 0) {
      setDeliveryDay(getTomorrowIso());
      return;
    }
    if (!availableSlots.includes(deliverySlot)) {
      setDeliverySlot(availableSlots[0]);
    }
  }, [deliveryDay, deliverySlot, availableSlots]);

  // Postcard, Surprise options & Same-person toggle
  const [addPostcard, setAddPostcard] = useState(false);
  const [postcardText, setPostcardText] = useState('');
  const [samePerson, setSamePerson] = useState(true);
  const [clarifyAddressWithRecipient, setClarifyAddressWithRecipient] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [doNotCallRecipient, setDoNotCallRecipient] = useState(false);

  // Customer (if different from recipient)
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [customerPhone, setCustomerPhone] = useState(defaultCustomerPhone);
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderComment, setOrderComment] = useState('');

  useEffect(() => {
    if (!customer) return;
    const fullName = `${customer.firstName} ${customer.lastName}`.trim();
    if (fullName) {
      setRecipientName((prev) => (prev ? prev : fullName));
      setCustomerName((prev) => (prev ? prev : fullName));
    }
    if (customer.phone) {
      setRecipientPhone((prev) => (!prev || prev.trim() === '+7' ? customer.phone : prev));
      setCustomerPhone((prev) => (!prev || prev.trim() === '+7' ? customer.phone : prev));
    }
  }, [customer]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMapQuery(deliveryAddress);
    }, 500);
    return () => clearTimeout(timer);
  }, [deliveryAddress]);

  // Checkout & Return status
  const [isSuccess, setIsSuccess] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderDetails|null>(null);
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editNotice, setEditNotice] = useState('');

  const [isPdAgreed, setIsPdAgreed] = useState(false);
  const [consentError, setConsentError] = useState('');
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState<string|null>(null);
  const [paymentError, setPaymentError] = useState('');

  // Promo code state (1 activation per user verified server-side)
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  }|null>(null);
  const [promoError, setPromoError] = useState('');
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);

  const deliveryZone: DeliveryZone =
    deliveryType === 'pickup' || clarifyAddressWithRecipient
      ? 'city'
      : detectDeliveryZone(deliveryAddress, manualZone);
  const deliveryCost = deliveryType === 'delivery' && deliveryZone === 'suburb' ? SUBURB_FEE_RUB : 0;
  const userDiscount = customer?.discountPercent || 0;

  const filteredSuggestions = ADDRESS_SUGGESTIONS.filter((s) => {
    const q = deliveryAddress.trim().toLowerCase();
    if (!q || q === 'г. нижнекамск,' || q === 'г. нижнекамск') return true;
    return s.label.toLowerCase().includes(q) || s.note.toLowerCase().includes(q);
  }).slice(0, 7);

  const inStockItems = items.filter((item) => item.bouquet.inStock !== false);
  const hasOutOfStockItems = items.some((item) => item.bouquet.inStock === false);

  const rawSubtotal = inStockItems.reduce((sum, item) => sum + item.bouquet.price * item.quantity, 0);
  const discountFactor = userDiscount > 0 ? (100 - userDiscount) / 100 : 1;
  const loyaltySubtotal = inStockItems.reduce(
    (sum, item) => sum + Math.max(1, Math.round(item.bouquet.price * discountFactor)) * item.quantity,
    0
  );
  const loyaltyDiscountAmount = Math.max(0, rawSubtotal - loyaltySubtotal);
  const promoDiscountAmount = appliedPromo ? Math.min(Math.max(0, rawSubtotal - 1), appliedPromo.discountAmount) : 0;
  const usePromoDiscount = Boolean(appliedPromo && promoDiscountAmount > loyaltyDiscountAmount);
  const discountAmount = usePromoDiscount ? promoDiscountAmount : loyaltyDiscountAmount;
  const finalSubtotal = Math.max(0, rawSubtotal - discountAmount);
  const totalToPay = finalSubtotal + (inStockItems.length > 0 ? deliveryCost : 0);

  const cartIds = new Set(items.map((i) => i.bouquet.id));
  const UPSELL_CATS = ['Шары', 'Сладости', 'Мягкие игрушки', 'Топперы', 'Цветы поштучно'];
  const upsellCandidates = [
    ...catalogBouquets
      .filter((b) => b.inStock !== false && !cartIds.has(b.id) && UPSELL_CATS.includes(String(b.category)))
      .sort((a, b) => a.price - b.price),
    ...catalogBouquets
      .filter((b) => b.inStock !== false && !cartIds.has(b.id) && !UPSELL_CATS.includes(String(b.category)))
      .sort((a, b) => a.price - b.price),
  ].slice(0, 6);

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Введите промокод');
      return;
    }
    setPromoError('');
    setIsValidatingPromo(true);
    try {
      const phoneForCheck = (samePerson ? recipientPhone : customerPhone).trim() || recipientPhone.trim();
      const res = await fetch(getApiUrl('/api/promos'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'validate',
          code,
          subtotal: rawSubtotal,
          phone: phoneForCheck,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.error || 'Промокод недействителен');
      } else {
        setAppliedPromo({
          code: data.code,
          discountAmount: Number(data.discountAmount) || 0,
          description: data.description || '',
        });
        trackGoal('apply_promo', { code: data.code });
      }
    } catch {
      setPromoError('Не удалось проверить промокод');
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const getStoredOrderToken = (orderId: string): string => {
    try {
      const direct = sessionStorage.getItem(`sophiya_order_tok_${orderId}`);
      if (direct) return direct;
      const rawPending = sessionStorage.getItem('sophiya_yookassa_pending_cart');
      if (rawPending) {
        const parsed = JSON.parse(rawPending);
        if (parsed?.orderId === orderId && parsed?.orderAccessToken) {
          return String(parsed.orderAccessToken);
        }
      }
    } catch {}
    return '';
  };

  const checkYookassaOrderStatus = useCallback(
    async (orderId: string, attempt = 0) => {
      setIsCheckingPayment(true);
      setPaymentError('');
      try {
        const storedTok = getStoredOrderToken(orderId);
        const res = await fetch(getApiUrl(`/api/yookassa?orderId=${encodeURIComponent(orderId)}`), {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: storedTok ? { 'X-Order-Token': storedTok } : undefined,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Не удалось проверить статус оплаты');
        }

        if (data.paymentStatus === 'paid') {
          setPendingOrderId(null);
          setIsCheckingPayment(false);
          trackGoal('order_paid', { totalAmount: data.totalAmount });
          trackGoal('order_submit', { method: 'online', totalAmount: data.totalAmount });

          let pendingMeta: any = null;
          try {
            const rawPending = sessionStorage.getItem('sophiya_yookassa_pending_cart');
            if (rawPending) {
              pendingMeta = JSON.parse(rawPending);
              sessionStorage.removeItem('sophiya_yookassa_pending_cart');
            }
          } catch {}
          void refreshCustomerSession();

          const dateParts = String(data.deliveryDate || '').split(', ');
          setPlacedOrder({
            orderId: data.orderId || orderId,
            orderNumber: data.orderNumber || pendingMeta?.orderNumber || '',
            orderAccessToken: storedTok || pendingMeta?.orderAccessToken || '',
            deliveryType: data.deliveryType === 'pickup' ? 'pickup' : 'delivery',
            address: data.address || pendingMeta?.address || '',
            deliveryDay: dateParts[0] || getTodayIso(),
            deliverySlot: dateParts[1] || TIME_SLOTS[0],
            recipientName: data.recipientName || pendingMeta?.recipientName || '',
            recipientPhone: data.recipientPhone || pendingMeta?.recipientPhone || '',
            customerName: data.customerName || pendingMeta?.customerName || '',
            customerPhone: data.phone || pendingMeta?.customerPhone || '',
            postcardText: data.postcardText || pendingMeta?.postcardText || '',
            comment: data.comment || pendingMeta?.comment || '',
            paymentMethod: 'yookassa',
            totalAmount: Number(data.totalAmount) || Number(pendingMeta?.totalAmount) || 0,
          });
          setIsSuccess(true);
          onClearCart();
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', window.location.pathname);
          }
          return;
        }

        if (data.paymentStatus === 'canceled') {
          setIsCheckingPayment(false);
          setPendingOrderId(null);
          setPaymentError('Оплата была отменена. Корзина сохранена, вы можете попробовать снова.');
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', window.location.pathname);
          }
          return;
        }

        if (attempt < 3) {
          setTimeout(() => {
            checkYookassaOrderStatus(orderId, attempt + 1);
          }, 2000);
          return;
        }

        setIsCheckingPayment(false);
        setPendingOrderId(orderId);
        setPaymentError('Платёж ещё обрабатывается банком. Нажмите «Проверить статус» через пару секунд.');
      } catch (err: any) {
        setIsCheckingPayment(false);
        setPendingOrderId(orderId);
        setPaymentError(err?.message || 'Не удалось проверить статус оплаты');
      }
    },
    [refreshCustomerSession, onClearCart]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const isReturn = params.get('yookassa_return') === '1';
    const returnedOrderId = params.get('orderId');
    if (isReturn && returnedOrderId) {
      setPendingOrderId(returnedOrderId);
      checkYookassaOrderStatus(returnedOrderId, 0);
    }
  }, [checkYookassaOrderStatus]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inStockItems.length === 0 || isCreatingPayment) return;
    if (hasOutOfStockItems) {
      setPaymentError('Удалите закончившиеся букеты из корзины перед оформлением заказа');
      return;
    }

    if (!isPdAgreed) {
      setConsentError('Подтвердите согласие на обработку персональных данных и принятие оферты');
      return;
    }
    setConsentError('');
    setPaymentError('');

    const effectiveCustomerName = (samePerson ? recipientName : customerName).trim() || recipientName.trim();
    const effectiveCustomerPhone = (samePerson ? recipientPhone : customerPhone).trim() || recipientPhone.trim();
    const slotLabel =
      deliverySlot === 'К точному времени'
        ? `к ${exactTime || '12:00'}`
        : deliverySlot;
    const formattedDeliveryDate = `${deliveryDay || getTodayIso()}, ${slotLabel}`;
    const effectiveAddress =
      deliveryType === 'delivery'
        ? clarifyAddressWithRecipient
          ? 'Уточнить адрес у получателя по телефону'
          : deliveryAddress.trim()
        : '';

    setIsCreatingPayment(true);
    try {
      const res = await fetch(getApiUrl('/api/yookassa?action=create'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          customerName: effectiveCustomerName,
          phone: effectiveCustomerPhone,
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          email: customerEmail.trim(),
          deliveryType,
          deliveryZone: clarifyAddressWithRecipient ? 'city' : deliveryZone,
          address: effectiveAddress,
          clarifyAddressWithRecipient: deliveryType === 'delivery' && clarifyAddressWithRecipient,
          isAnonymous: deliveryType === 'delivery' && isAnonymous,
          doNotCallRecipient: deliveryType === 'delivery' && doNotCallRecipient,
          deliveryDate: formattedDeliveryDate,
          ...(appliedPromo?.code ? { promoCode: appliedPromo.code } : {}),
          postcardText: addPostcard ? postcardText.trim() : '',
          comment: orderComment.trim(),
          items: inStockItems.map((i) => ({
            id: i.bouquet.id,
            title: i.bouquet.title,
            price: i.bouquet.price,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось оформить заказ. Попробуйте снова.');
      }

      if (data.orderId && data.orderAccessToken) {
        try {
          sessionStorage.setItem(`sophiya_order_tok_${data.orderId}`, String(data.orderAccessToken));
        } catch {}
      }

      if (paymentMethod === 'yookassa') {
        if (!data.confirmationUrl) {
          throw new Error('Платёжный шлюз не вернул ссылку на оплату.');
        }
        try {
          sessionStorage.setItem(
            'sophiya_yookassa_pending_cart',
            JSON.stringify({
              orderId: data.orderId,
              orderNumber: data.orderNumber,
              orderAccessToken: data.orderAccessToken || '',
              items: inStockItems.map((i) => `${i.bouquet.title} (${i.quantity} шт)`),
              totalAmount: data.totalAmount || totalToPay,
              recipientName: recipientName.trim(),
              recipientPhone: recipientPhone.trim(),
              customerName: effectiveCustomerName,
              customerPhone: effectiveCustomerPhone,
              address: deliveryType === 'delivery' ? deliveryAddress.trim() : '',
              postcardText: addPostcard ? postcardText.trim() : '',
              comment: orderComment.trim(),
            })
          );
        } catch {}

        trackGoal('start_checkout', { totalAmount: data.totalAmount || totalToPay });
        window.location.href = data.confirmationUrl;
        return;
      }

      // Cash on delivery/pickup
      trackGoal('order_cash', { totalAmount: data.totalAmount || totalToPay });
      trackGoal('order_submit', { method: 'cash', totalAmount: data.totalAmount || totalToPay });
      void refreshCustomerSession();
      setPlacedOrder({
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        orderAccessToken: data.orderAccessToken || '',
        deliveryType,
        address: deliveryType === 'delivery' ? deliveryAddress.trim() : '',
        deliveryDay: deliveryDay || getTodayIso(),
        deliverySlot,
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        customerName: effectiveCustomerName,
        customerPhone: effectiveCustomerPhone,
        postcardText: addPostcard ? postcardText.trim() : '',
        comment: orderComment.trim(),
        paymentMethod: 'cash',
        totalAmount: data.totalAmount || totalToPay,
      });
      setIsCreatingPayment(false);
      setIsSuccess(true);
      onClearCart();
    } catch (err: any) {
      setPaymentError(err?.message || 'Ошибка оформления заказа');
      setIsCreatingPayment(false);
    }
  };

  const handleSaveOrderChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placedOrder || isSavingEdit) return;
    setIsSavingEdit(true);
    setEditNotice('');

    try {
      const accessTok = placedOrder.orderAccessToken || getStoredOrderToken(placedOrder.orderId);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessTok) headers['X-Order-Token'] = accessTok;

      const res = await fetch(getApiUrl('/api/yookassa?action=updateOrderDetails'), {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          orderId: placedOrder.orderId,
          deliveryType: placedOrder.deliveryType,
          address: placedOrder.deliveryType === 'delivery' ? placedOrder.address : '',
          deliveryDate: `${placedOrder.deliveryDay}, ${placedOrder.deliverySlot}`,
          recipientName: placedOrder.recipientName,
          recipientPhone: placedOrder.recipientPhone,
          customerName: placedOrder.customerName,
          phone: placedOrder.customerPhone,
          postcardText: placedOrder.postcardText,
          comment: placedOrder.comment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось сохранить изменения заказа');
      }
      setEditNotice('Изменения сохранены и переданы флористу!');
      setIsEditingOrder(false);
    } catch (err: any) {
      setEditNotice(err?.message || 'Ошибка сохранения');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // 0. Checking YooKassa return status
  if (isCheckingPayment) {
    return (
      <div className="min-h-[65vh] bg-[#FAF7F5] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <Loader2 className="w-10 h-10 text-[#6C1E26] animate-spin mb-4" />
        <h2 className="font-sans font-semibold text-2xl text-[#1C1215] mb-2">Проверяем оплату</h2>
        <p className="text-xs sm:text-sm text-[#5C454C] font-light">
          Уточняем статус платежа в ЮKassa, это займёт пару секунд...
        </p>
      </div>
    );
  }

  // 1. Variant 5: Edit Order Screen
  if (isSuccess && placedOrder && isEditingOrder) {
    return (
      <div className="min-h-[75vh] bg-[#FAF7F5] py-8 px-4 pb-28 sm:pb-12 animate-fadeIn">
        <form
          onSubmit={handleSaveOrderChanges}
          className="max-w-md mx-auto bg-white rounded-xl border border-[#EAE2DF] p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-3 pb-1">
            <button
              type="button"
              onClick={() => setIsEditingOrder(false)}
              className="w-8 h-8 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center justify-center text-[#6C1E26]"
              aria-label="Назад"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg font-semibold text-[#1C1215]">Изменить заказ</h2>
              <span className="text-[11px] text-[#7C636B]">{placedOrder.orderNumber}</span>
            </div>
          </div>

          <div className="p-1 rounded-xl bg-[#6C1E26] grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setPlacedOrder({ ...placedOrder, deliveryType: 'delivery' })}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                placedOrder.deliveryType === 'delivery' ? 'bg-white text-[#6C1E26]' : 'text-white/90'
              }`}
            >
              Доставка
            </button>
            <button
              type="button"
              onClick={() => setPlacedOrder({ ...placedOrder, deliveryType: 'pickup' })}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                placedOrder.deliveryType === 'pickup' ? 'bg-white text-[#6C1E26]' : 'text-white/90'
              }`}
            >
              Самовывоз
            </button>
          </div>

          {placedOrder.deliveryType === 'pickup' && (
            <div className="text-center text-xs text-[#6C1E26] font-medium">
              г. Нижнекамск, пр. Шинников, 13В
            </div>
          )}

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#3D1C22]">О получателе</div>
            <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
              <Smile className="w-4 h-4 text-[#6C1E26] shrink-0" />
              <input
                type="text"
                required
                value={placedOrder.recipientName}
                onChange={(e) => setPlacedOrder({ ...placedOrder, recipientName: e.target.value })}
                placeholder="ФИО"
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>
            <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#6C1E26] shrink-0" />
              <input
                type="tel"
                required
                value={placedOrder.recipientPhone}
                onChange={(e) => setPlacedOrder({ ...placedOrder, recipientPhone: e.target.value })}
                placeholder="+7 (___) ___-__-__"
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>

            {placedOrder.deliveryType === 'delivery' && (
              <>
                <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#6C1E26] shrink-0" />
                  <input
                    type="text"
                    required
                    value={placedOrder.address}
                    onChange={(e) => setPlacedOrder({ ...placedOrder, address: e.target.value })}
                    placeholder="Улица, дом, номер квартиры"
                    className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
                  />
                </div>
                <p className="text-[10px] leading-relaxed text-[#8C747B]">
                  Если курьер уже выехал с заказом, изменение адреса и времени уточняются через флориста.
                </p>
              </>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#3D1C22]">Время доставки</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={placedOrder.deliveryDay}
                onChange={(e) => setPlacedOrder({ ...placedOrder, deliveryDay: e.target.value })}
                className="w-full min-w-0 h-11 px-3 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] text-xs text-[#1C1215] focus:outline-none"
              />
              <select
                value={placedOrder.deliverySlot}
                onChange={(e) => setPlacedOrder({ ...placedOrder, deliverySlot: e.target.value })}
                className="w-full min-w-0 h-11 px-2.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] text-xs text-[#1C1215] focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#3D1C22]">О заказчике</div>
            <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
              <Smile className="w-4 h-4 text-[#6C1E26] shrink-0" />
              <input
                type="text"
                required
                value={placedOrder.customerName}
                onChange={(e) => setPlacedOrder({ ...placedOrder, customerName: e.target.value })}
                placeholder="ФИО заказчика"
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>
            <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#6C1E26] shrink-0" />
              <input
                type="tel"
                required
                value={placedOrder.customerPhone}
                onChange={(e) => setPlacedOrder({ ...placedOrder, customerPhone: e.target.value })}
                placeholder="+7 (___) ___-__-__"
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>
            <div className="h-11 px-3.5 rounded-xl bg-[#FAF7F5] border border-[#EAE2DF] flex items-center gap-3">
              <MessageSquare className="w-4 h-4 text-[#6C1E26] shrink-0" />
              <input
                type="text"
                value={placedOrder.comment}
                onChange={(e) => setPlacedOrder({ ...placedOrder, comment: e.target.value })}
                placeholder="Комментарии к заказу"
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>
          </div>

          {editNotice && (
            <p className="text-xs text-[#6C1E26] font-medium">{editNotice}</p>
          )}

          <button
            disabled={isSavingEdit}
            className="w-full py-3.5 rounded-xl bg-[#6C1E26] hover:bg-[#5A121A] text-white text-sm font-semibold shadow-md disabled:opacity-60"
          >
            {isSavingEdit ? 'Сохранение...' : 'Изменить заказ'}
          </button>
        </form>
      </div>
    );
  }

  // 2. Success Screen (with "Изменить заказ" button)
  if (isSuccess) {
    return (
      <div className="min-h-[70vh] bg-[#FAF7F5] flex flex-col items-center justify-center p-6 text-center animate-fadeIn max-w-2xl mx-auto my-8">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border-2 border-[#C5A880] flex items-center justify-center mb-6 shadow-xl relative bg-white">
          <div className="absolute inset-0 bg-[#C5A880]/15 rounded-xl" />
          <CheckCircle className="w-12 h-12 text-[#6C1E26]" />
        </div>

        <span className="text-[11px] uppercase tracking-[0.25em] text-[#6C1E26] font-semibold block mb-2">
          Заказ {placedOrder?.orderNumber || 'принят'}
        </span>
        <h2 className="font-sans font-semibold text-3xl sm:text-4xl text-[#1C1215] mb-3">
          {placedOrder?.paymentMethod === 'cash' ? 'Заказ оформлен!' : 'Оплата прошла успешно!'}
        </h2>
        <p className="text-sm sm:text-base text-[#5C454C] font-light max-w-md leading-relaxed mb-6">
          Флорист уже получил ваш заказ и соберёт свежий букет к выбранному времени ({placedOrder?.deliveryDay}, {placedOrder?.deliverySlot}).
        </p>

        {editNotice && (
          <div className="mb-5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {editNotice}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {placedOrder && (
            <button
              type="button"
              onClick={() => {
                setEditNotice('');
                setIsEditingOrder(true);
              }}
              className="px-6 py-3.5 rounded-xl bg-white border border-[#6C1E26] text-[#6C1E26] hover:bg-[#FDF8F8] text-xs uppercase tracking-[0.12em] font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Изменить заказ</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExploreCatalog}
            className="px-7 py-3.5 rounded-xl bg-[#6C1E26] hover:bg-[#5A121A] text-white text-xs uppercase tracking-[0.15em] font-medium transition-colors shadow-lg"
          >
            Вернуться в каталог
          </button>
        </div>
      </div>
    );
  }

  // 3. Empty Cart State
  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#FAF7F5] flex flex-col items-center justify-center p-6 text-center my-8">
        <div className="bg-white rounded-[28px] p-10 sm:p-12 max-w-md w-full flex flex-col items-center">
          <div className="w-16 h-16 rounded-[999px] bg-[#F2ECE7] flex items-center justify-center mb-5">
            <ShoppingBag className="w-7 h-7 text-[#922E3D]" />
          </div>
          <h2 className="font-sans font-semibold text-2xl text-[#1C1215] mb-2">
            Ваша корзина пуста
          </h2>
          <p className="text-xs sm:text-sm text-[#6E565E] max-w-xs mb-7 leading-relaxed">
            Выберите свежие букеты из каталога, и мы бережно доставим их по Нижнекамску.
          </p>
          <button
            onClick={onExploreCatalog}
            className="h-12 px-7 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer active:scale-95"
          >
            <span>Перейти в каталог</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 4. Airy Couture Checkout: 2 Columns on Desktop + Sticky Summary
  const totalItemsCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAF7F5] py-7 sm:py-11 pb-28 sm:pb-16 px-4 sm:px-6 animate-fadeIn">
      <div className="max-w-[1160px] mx-auto">
        <div className="flex items-baseline justify-between gap-4 mb-6 sm:mb-7">
          <h1 className="font-sans font-semibold text-2xl sm:text-[32px] tracking-tight text-[#1C1215]">
            Ваш заказ
          </h1>
          <span className="text-xs sm:text-sm text-[#7C636B] font-medium">
            {totalItemsCount} {totalItemsCount === 1 ? 'позиция' : totalItemsCount < 5 ? 'позиции' : 'позиций'}
          </span>
        </div>

        <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start ym-hide-content">
          {/* Left Column: Items + Upsells + Delivery & Recipient Form */}
          <div className="lg:col-span-7 min-w-0 space-y-5">
            {/* Cart items list (Single airy borderless card) */}
            <div className="bg-white rounded-[24px] divide-y divide-[#F3ECE8] overflow-hidden">
              {items.map((item) => (
                <div
                  key={item.bouquet.id}
                  className="p-4 sm:p-5 flex items-center gap-4 relative"
                >
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.bouquet.id)}
                    className="absolute top-4 right-4 w-7 h-7 rounded-[999px] hover:bg-[#F5F0EC] text-[#A8969C] hover:text-[#922E3D] flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Удалить товар"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <img
                    src={item.bouquet.image || '/bouquet-1.jpg'}
                    alt={formatBouquetAlt(item.bouquet.title)}
                    className={`w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] rounded-[16px] object-cover shrink-0 bg-[#FAF7F5] ${
                      !item.bouquet.inStock ? 'grayscale opacity-70' : ''
                    }`}
                  />

                  <div className="flex-1 min-w-0 pr-7">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-[#922E3D] font-semibold">
                      {item.bouquet.category}
                    </span>
                    <h3 className="text-sm sm:text-[15px] font-medium text-[#1C1215] leading-snug line-clamp-2 mt-0.5">
                      {item.bouquet.title}
                    </h3>

                    {!item.bouquet.inStock ? (
                      <div className="mt-2">
                        <span className="text-xs font-semibold text-[#922E3D] block">Нет в наличии</span>
                        <button
                          type="button"
                          onClick={onExploreCatalog}
                          className="text-[11px] underline text-[#6E565B] hover:text-[#922E3D] cursor-pointer"
                        >
                          Подобрать похожее
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3 mt-3">
                        <div className="inline-flex items-center rounded-[999px] bg-[#F5F0EC] h-9 px-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.bouquet.id, -1)}
                            className="w-8 h-full flex items-center justify-center text-[#5C454C] hover:text-[#922E3D] cursor-pointer transition-colors"
                            aria-label="Уменьшить"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold text-[#1C1215] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.bouquet.id, 1)}
                            className="w-8 h-full flex items-center justify-center text-[#5C454C] hover:text-[#922E3D] cursor-pointer transition-colors"
                            aria-label="Увеличить"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <strong className="text-base sm:text-[17px] font-bold text-[#1C1215] tabular-nums">
                          {(item.bouquet.price * item.quantity).toLocaleString('ru-RU')} ₽
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Cross-sell Upsell Strip (Flowwow-style borderless edge-to-edge cards) */}
            {onAddToCart && upsellCandidates.length > 0 && (
              <div className="bg-white rounded-[24px] p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-[15px] font-semibold text-[#1C1215]">
                    Сделайте подарок ещё приятнее
                  </span>
                  <span className="text-[11px] text-[#8E7A80]">В 1 клик к букету</span>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                  {upsellCandidates.map((b) => (
                    <div
                      key={b.id}
                      className="w-[152px] shrink-0 rounded-[18px] bg-[#FAF7F5] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <img
                          src={b.image || '/bouquet-1.jpg'}
                          alt={formatBouquetAlt(b.title)}
                          className="w-full h-[112px] object-cover bg-[#F2ECE7]"
                          loading="lazy"
                        />
                        <div className="px-2.5 pt-2.5 pb-1.5 text-[11.5px] font-medium text-[#1C1215] line-clamp-2 leading-snug min-h-[38px]">
                          {b.title}
                        </div>
                      </div>
                      <div className="px-2.5 pb-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onAddToCart(b);
                            trackGoal('add_to_cart', { source: 'cart_upsell', id: b.id });
                          }}
                          className="w-full h-8 rounded-[999px] bg-[#F2ECE7] hover:bg-[#922E3D] text-[#1C1215] hover:text-white text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 tabular-nums active:scale-95"
                        >
                          <span>{b.price.toLocaleString('ru-RU')} ₽</span>
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery & Form Card */}
            <div className="bg-white rounded-[24px] p-5 sm:p-7 space-y-5">
              {/* Soft Capsule Toggle: Доставка / Самовывоз */}
              <div className="p-1 rounded-[999px] bg-[#F2ECE7] grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setDeliveryType('delivery')}
                  className={`h-10 rounded-[999px] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                    deliveryType === 'delivery' ? 'bg-[#922E3D] text-white' : 'text-[#5C454C] hover:text-[#1C1215]'
                  }`}
                >
                  Доставка ({deliveryCost > 0 ? `${deliveryCost} ₽` : '0 ₽'})
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryType('pickup')}
                  className={`h-10 rounded-[999px] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                    deliveryType === 'pickup' ? 'bg-[#922E3D] text-white' : 'text-[#5C454C] hover:text-[#1C1215]'
                  }`}
                >
                  Самовывоз
                </button>
              </div>

              {deliveryType === 'pickup' && (
                <div className="text-center text-xs text-[#922E3D] font-medium bg-[#FAF7F5] py-2.5 px-4 rounded-[14px]">
                  г. Нижнекамск, пр. Шинников, 13В, ежедневно 08:00–21:00
                </div>
              )}

              {/* Переключатель Получу сам / В подарок */}
              <div className="grid grid-cols-2 p-1 rounded-[999px] bg-[#F5F0EC] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSamePerson(true);
                    setClarifyAddressWithRecipient(false);
                    setIsAnonymous(false);
                    setDoNotCallRecipient(false);
                  }}
                  className={`h-9 rounded-[999px] text-xs font-semibold transition-colors cursor-pointer ${
                    samePerson ? 'bg-white text-[#1C1215]' : 'text-[#7C636B] hover:text-[#1C1215]'
                  }`}
                >
                  Получу сам
                </button>
                <button
                  type="button"
                  onClick={() => setSamePerson(false)}
                  className={`h-9 rounded-[999px] text-xs font-semibold transition-colors cursor-pointer ${
                    !samePerson ? 'bg-white text-[#1C1215]' : 'text-[#7C636B] hover:text-[#1C1215]'
                  }`}
                >
                  Отправляю в подарок
                </button>
              </div>

              {/* О получателе / Ваши контакты */}
              <div className="space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-[#1C1215]">
                  {samePerson ? 'Ваши контакты' : 'О получателе'}
                </div>
                <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                  <Smile className="w-4 h-4 text-[#922E3D] shrink-0" />
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={samePerson ? 'Ваше имя' : 'Имя получателя'}
                    className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                  />
                </div>

                <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                  <Phone className="w-4 h-4 text-[#922E3D] shrink-0" />
                  <input
                    type="tel"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+7 (___) ___-__-__"
                    className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                  />
                </div>

                {deliveryType === 'delivery' && (
                  <div className="space-y-3">
                    {!samePerson && (
                      <label className="flex items-center gap-2.5 pt-0.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={clarifyAddressWithRecipient}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setClarifyAddressWithRecipient(checked);
                            if (checked) {
                              setShowDeliveryMap(false);
                              setManualZone('city');
                            }
                          }}
                          className="w-4 h-4 rounded accent-[#922E3D]"
                        />
                        <span className="text-xs text-[#5C454C]">
                          Не знаю адрес, уточните у получателя по телефону
                        </span>
                      </label>
                    )}

                    {!clarifyAddressWithRecipient ? (
                      <>
                        <div className="relative">
                          <div
                            className={`h-12 px-4 rounded-[14px] flex items-center gap-3 transition-colors ${
                              isAddressFocused || showDeliveryMap ? 'bg-[#EFEAE5]' : 'bg-[#F5F0EC]'
                            }`}
                          >
                            <MapPin className="w-4 h-4 text-[#922E3D] shrink-0" />
                            <input
                              type="text"
                              required
                              value={deliveryAddress}
                              onFocus={() => {
                                setIsAddressFocused(true);
                                setShowDeliveryMap(true);
                              }}
                              onBlur={() => {
                                setTimeout(() => setIsAddressFocused(false), 180);
                              }}
                              onChange={(e) => {
                                setDeliveryAddress(e.target.value);
                                setManualZone(null);
                              }}
                              placeholder="Улица, дом, квартира или пригород"
                              className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowDeliveryMap((v) => !v)}
                              className="text-xs font-medium text-[#922E3D] shrink-0 hover:underline cursor-pointer"
                            >
                              {showDeliveryMap ? 'Скрыть карту' : 'Карта'}
                            </button>
                          </div>

                          {isAddressFocused && filteredSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-[52px] z-20 bg-white ring-1 ring-[#EAE2DF] rounded-[18px] max-h-52 overflow-y-auto divide-y divide-[#F3ECE9]">
                              {filteredSuggestions.map((s) => (
                                <button
                                  key={s.label}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setDeliveryAddress(s.value);
                                    setManualZone(s.zone);
                                    setIsAddressFocused(false);
                                    setShowDeliveryMap(true);
                                  }}
                                  className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F5] flex items-center justify-between gap-2 text-xs transition-colors"
                                >
                                  <span className="text-[#1C1215] font-medium truncate">{s.label}</span>
                                  <span
                                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-[999px] shrink-0 ${
                                      s.zone === 'suburb'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {s.note}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {showDeliveryMap && (
                          <div className="rounded-[18px] bg-[#FAF7F5] p-3.5 space-y-2.5 animate-fadeIn">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-[#5C454C]">
                                Зона доставки на карте Нижнекамска:
                              </span>
                              <div className="inline-flex rounded-[999px] bg-[#EFEAE5] p-0.5 gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => setManualZone('city')}
                                  className={`px-3 py-1 rounded-[999px] text-[11px] font-semibold transition-colors cursor-pointer ${
                                    deliveryZone === 'city'
                                      ? 'bg-[#922E3D] text-white'
                                      : 'text-[#5C454C] hover:text-[#1C1215]'
                                  }`}
                                >
                                  По городу (0 ₽)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setManualZone('suburb')}
                                  className={`px-3 py-1 rounded-[999px] text-[11px] font-semibold transition-colors cursor-pointer ${
                                    deliveryZone === 'suburb'
                                      ? 'bg-[#922E3D] text-white'
                                      : 'text-[#5C454C] hover:text-[#1C1215]'
                                  }`}
                                >
                                  За пределы города (400 ₽)
                                </button>
                              </div>
                            </div>

                            <div className="w-full h-44 rounded-[14px] overflow-hidden bg-white">
                              <iframe
                                src={buildYandexMapSearchUrl(debouncedMapQuery)}
                                title="Карта доставки Нижнекамска"
                                className="w-full h-full border-0"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                              />
                            </div>

                            <p className="text-[11px] text-[#6E5A60] leading-snug">
                              {deliveryZone === 'suburb'
                                ? 'Выбран адрес за пределами города (пригород / промзона): стоимость доставки +400 ₽.'
                                : 'Доставка в черте Нижнекамска бесплатно (0 ₽). Для посёлков и промзоны автоматически добавляется 400 ₽.'}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="p-3.5 rounded-[14px] bg-[#FAF7F5] text-xs text-[#5C454C] leading-relaxed">
                        Флорист сам свяжется с получателем, уточнит удобный адрес и время вручения.
                      </div>
                    )}

                    {!samePerson && (
                      <div className="space-y-2 pt-0.5">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isAnonymous}
                            onChange={(e) => setIsAnonymous(e.target.checked)}
                            className="w-4 h-4 rounded accent-[#922E3D]"
                          />
                          <span className="text-xs text-[#5C454C]">Доставить анонимно (не говорить, от кого букет)</span>
                        </label>
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={doNotCallRecipient}
                            onChange={(e) => setDoNotCallRecipient(e.target.checked)}
                            className="w-4 h-4 rounded accent-[#922E3D]"
                          />
                          <span className="text-xs text-[#5C454C]">Не звонить получателю заранее (сюрприз)</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addPostcard}
                    onChange={(e) => setAddPostcard(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#922E3D]"
                  />
                  <span className="text-xs text-[#5C454C]">Добавить открытку с текстом (бесплатно)</span>
                </label>

                {addPostcard && (
                  <textarea
                    rows={2}
                    value={postcardText}
                    onChange={(e) => setPostcardText(e.target.value)}
                    placeholder="Напишите текст для открытки..."
                    className="w-full p-3.5 rounded-[14px] bg-[#F5F0EC] focus:bg-[#EFEAE5] text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] focus:outline-none resize-none transition-colors"
                  />
                )}
              </div>

              {/* Время доставки / самовывоза */}
              <div className="space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-[#1C1215]">
                  {deliveryType === 'pickup' ? 'Время самовывоза' : 'Время доставки'}
                </div>

                {/* Быстрый выбор даты + календарь */}
                <div className="flex flex-wrap items-center gap-2">
                  {getAvailableTimeSlots(getTodayIso()).length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const t = getTodayIso();
                        setDeliveryDay(t);
                        setExactTime(getDefaultExactTime(t));
                      }}
                      className={`h-10 px-4 rounded-[999px] text-xs font-semibold transition-colors cursor-pointer ${
                        deliveryDay === getTodayIso()
                          ? 'bg-[#922E3D] text-white'
                          : 'bg-[#F5F0EC] hover:bg-[#EFEAE5] text-[#5C454C]'
                      }`}
                    >
                      Сегодня
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const t = getTomorrowIso();
                      setDeliveryDay(t);
                      setExactTime(getDefaultExactTime(t));
                    }}
                    className={`h-10 px-4 rounded-[999px] text-xs font-semibold transition-colors cursor-pointer ${
                      deliveryDay === getTomorrowIso()
                        ? 'bg-[#922E3D] text-white'
                        : 'bg-[#F5F0EC] hover:bg-[#EFEAE5] text-[#5C454C]'
                    }`}
                  >
                    Завтра
                  </button>
                  <input
                    type="date"
                    min={getTodayIso()}
                    value={deliveryDay}
                    onChange={(e) => {
                      const nextDay = e.target.value;
                      const safeDay = nextDay && nextDay < getTodayIso() ? getTodayIso() : nextDay;
                      setDeliveryDay(safeDay);
                      setExactTime(getDefaultExactTime(safeDay));
                    }}
                    className="flex-1 min-w-[145px] h-10 px-3.5 rounded-[999px] bg-[#F5F0EC] focus:bg-[#EFEAE5] text-xs font-medium text-[#1C1215] focus:outline-none transition-colors"
                  />
                </div>

                {/* Капсулы интервалов + точное время */}
                <div className="flex flex-wrap gap-2">
                  {(availableSlots.length > 0 ? availableSlots : TIME_SLOTS).map((slot) => {
                    const isActive = deliverySlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setDeliverySlot(slot)}
                        className={`h-9 px-3.5 rounded-[999px] text-xs font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#922E3D] text-white font-semibold'
                            : 'bg-[#F5F0EC] hover:bg-[#EFEAE5] text-[#5C454C]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                {/* Поле ввода своего точного времени */}
                {deliverySlot === 'К точному времени' && (
                  <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-[16px] bg-[#FAF7F5] animate-fadeIn">
                    <div className="h-11 px-4 rounded-[12px] bg-white flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-[#922E3D] shrink-0" />
                      <input
                        type="time"
                        required
                        min="08:00"
                        max="21:00"
                        value={exactTime}
                        onChange={(e) => setExactTime(e.target.value)}
                        className="text-sm font-semibold text-[#1C1215] bg-transparent focus:outline-none tabular-nums"
                      />
                    </div>
                    <span className="text-[11.5px] text-[#6E565E]">
                      Укажите удобное время (салон работает 08:00–21:00)
                    </span>
                  </div>
                )}
              </div>

              {/* О заказчике (если отправка в подарок) + чек и комментарий */}
              <div className="space-y-3 pt-1">
                {!samePerson && (
                  <div className="space-y-3 pt-1">
                    <div className="text-xs sm:text-sm font-semibold text-[#1C1215]">
                      Ваши контакты (для фотоотчёта и чека)
                    </div>
                    <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                      <Smile className="w-4 h-4 text-[#922E3D] shrink-0" />
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ваше имя"
                        className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                      <Phone className="w-4 h-4 text-[#922E3D] shrink-0" />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Ваш телефон +7 (___) ___-__-__"
                        className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                  <Mail className="w-4 h-4 text-[#922E3D] shrink-0" />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email для электронного чека (необязательно)"
                    className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                  />
                </div>

                <div className="h-12 px-4 rounded-[14px] bg-[#F5F0EC] focus-within:bg-[#EFEAE5] flex items-center gap-3 transition-colors">
                  <MessageSquare className="w-4 h-4 text-[#922E3D] shrink-0" />
                  <input
                    type="text"
                    value={orderComment}
                    onChange={(e) => setOrderComment(e.target.value)}
                    placeholder="Комментарий к заказу"
                    className="w-full text-xs sm:text-sm text-[#1C1215] placeholder:text-[#9A878D] bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Airy Borderless Sticky Payment & Summary */}
          <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-24 bg-white rounded-[24px] p-6 sm:p-7 space-y-5">
            <div className="space-y-2.5">
              <div className="text-sm font-semibold text-[#1C1215]">Способ оплаты</div>

              <label
                onClick={() => setPaymentMethod('yookassa')}
                className={`p-4 rounded-[16px] flex items-start gap-3 cursor-pointer transition-colors ${
                  paymentMethod === 'yookassa'
                    ? 'bg-[#F2ECE7]'
                    : 'bg-[#FAF7F5] hover:bg-[#F5F0EC]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'yookassa'}
                  onChange={() => setPaymentMethod('yookassa')}
                  className="mt-0.5 w-4 h-4 accent-[#922E3D]"
                />
                <div className="flex-1">
                  <div className="text-xs sm:text-sm font-semibold text-[#1C1215]">
                    Оплатить через ЮKassa
                  </div>
                  <div className="text-[11px] text-[#6E5A60] mt-0.5">
                    Карта, СБП, SberPay, T-Pay, чек по 54-ФЗ
                  </div>
                </div>
              </label>

              <label
                onClick={() => setPaymentMethod('cash')}
                className={`p-4 rounded-[16px] flex items-start gap-3 cursor-pointer transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-[#F2ECE7]'
                    : 'bg-[#FAF7F5] hover:bg-[#F5F0EC]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cash'}
                  onChange={() => setPaymentMethod('cash')}
                  className="mt-0.5 w-4 h-4 accent-[#922E3D]"
                />
                <div className="flex-1">
                  <div className="text-xs sm:text-sm font-semibold text-[#1C1215]">
                    Наличными при получении
                  </div>
                  <div className="text-[11px] text-[#6E5A60] mt-0.5">
                    Курьеру при доставке или на кассе в салоне
                  </div>
                </div>
              </label>
            </div>

            {/* Promo code input */}
            <div className="pt-1 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError('');
                  }}
                  placeholder="Промокод"
                  className="flex-1 min-w-0 h-11 px-4 rounded-[999px] bg-[#F5F0EC] focus:bg-[#EFEAE5] text-xs text-[#1C1215] placeholder:text-[#9A878D] uppercase focus:outline-none transition-colors"
                />
                {appliedPromo ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPromo(null);
                      setPromoInput('');
                      setPromoError('');
                    }}
                    className="h-11 px-4 rounded-[999px] bg-[#F2ECE7] text-xs font-semibold text-[#5C454C] hover:text-[#1C1215] cursor-pointer shrink-0 transition-colors"
                  >
                    Сбросить
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isValidatingPromo || !promoInput.trim()}
                    onClick={handleApplyPromo}
                    className="h-11 px-5 rounded-[999px] bg-[#F2ECE7] hover:bg-[#922E3D] text-[#1C1215] hover:text-white text-xs font-semibold disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                  >
                    {isValidatingPromo ? '...' : 'Применить'}
                  </button>
                )}
              </div>
              {promoError && <p className="text-[11px] text-red-600 px-2">{promoError}</p>}
              {appliedPromo && (
                <p className="text-[11px] text-emerald-700 font-medium px-2">
                  Промокод {appliedPromo.code} применён{appliedPromo.description ? ` (${appliedPromo.description})` : ''}.
                </p>
              )}
            </div>

            <div className="border-t border-[#F3ECE8] pt-4 space-y-2">
              <div className="flex justify-between text-xs sm:text-[13px] text-[#6E5A60]">
                <span>Товары</span>
                <span className="tabular-nums text-[#1C1215] font-medium">{rawSubtotal.toLocaleString('ru-RU')} ₽</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs sm:text-[13px] text-emerald-700 font-medium">
                  <span>
                    {usePromoDiscount && appliedPromo
                      ? `Промокод ${appliedPromo.code}`
                      : `Клубная скидка (${userDiscount}%)`}
                  </span>
                  <span className="tabular-nums">-{discountAmount.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}
              <div className="flex justify-between text-xs sm:text-[13px] text-[#6E5A60]">
                <span>Доставка</span>
                <span className="text-[#922E3D] font-medium tabular-nums">
                  {deliveryType === 'pickup'
                    ? 'Самовывоз (0 ₽)'
                    : deliveryCost > 0
                    ? `За пределы города (${deliveryCost} ₽)`
                    : 'Бесплатно (0 ₽)'}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2.5">
                <span className="text-base font-semibold text-[#1C1215]">Итого</span>
                <span className="text-2xl sm:text-[26px] font-bold text-[#1C1215] tabular-nums">
                  {totalToPay.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPdAgreed}
                  onChange={(e) => {
                    setIsPdAgreed(e.target.checked);
                    if (e.target.checked) setConsentError('');
                  }}
                  className="mt-0.5 w-4 h-4 rounded accent-[#922E3D]"
                />
                <span className="text-[11px] text-[#6E565E] leading-relaxed">
                  Я даю{' '}
                  <a href="/soglasie/" target="_blank" rel="noopener noreferrer" className="text-[#922E3D] underline">
                    согласие на обработку персональных данных
                  </a>
                  , ознакомлен(а) с{' '}
                  <a href="/privacy/" target="_blank" rel="noopener noreferrer" className="text-[#922E3D] underline">
                    Политикой конфиденциальности (152-ФЗ)
                  </a>{' '}
                  и принимаю условия{' '}
                  <a href="/offer/" target="_blank" rel="noopener noreferrer" className="text-[#922E3D] underline">
                    Публичной оферты
                  </a>
                  .
                </span>
              </label>
              {consentError && <p className="text-[11px] text-red-600 font-medium">{consentError}</p>}
            </div>

            {paymentError && (
              <div className="p-3.5 rounded-[14px] bg-red-50 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1.5">
                  <p>{paymentError}</p>
                  {pendingOrderId && (
                    <button
                      type="button"
                      onClick={() => checkYookassaOrderStatus(pendingOrderId, 0)}
                      className="underline font-semibold text-red-800 cursor-pointer"
                    >
                      Проверить статус оплаты снова
                    </button>
                  )}
                </div>
              </div>
            )}

            {hasOutOfStockItems && (
              <div className="p-3.5 rounded-[14px] bg-amber-50 text-xs text-amber-900">
                В корзине есть закончившийся букет. Удалите его крестиком слева, чтобы оформить заказ.
              </div>
            )}

            <button
              disabled={isCreatingPayment || hasOutOfStockItems || inStockItems.length === 0}
              className="w-full h-13 py-3.5 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-[0.99]"
            >
              {isCreatingPayment ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : paymentMethod === 'yookassa' ? (
                <CreditCard className="w-4 h-4" />
              ) : (
                <Banknote className="w-4 h-4" />
              )}
              <span>
                {isCreatingPayment
                  ? 'Оформляем заказ...'
                  : paymentMethod === 'yookassa'
                  ? `Оплатить онлайн (${totalToPay.toLocaleString('ru-RU')} ₽)`
                  : `Заказать (${totalToPay.toLocaleString('ru-RU')} ₽)`}
              </span>
            </button>

            <p className="text-[10px] text-center text-[#7C636B] font-light leading-relaxed">
              ИП Обручников Д. В. (ИНН 165115143005). Официальная оплата и чеки 54-ФЗ.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
