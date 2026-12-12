/**
 * Order notification module for MAX Bot API (platform-api.max.ru)
 * with optional parallel Telegram Bot API fallback.
 *
 * Environment variables:
 *   MAX_BOT_TOKEN       - Bot token from business.max.ru
 *   MAX_CHAT_ID         - Target group chat_id in MAX
 *   MAX_API_BASE_URL    - Optional override (default: https://platform-api.max.ru)
 *   TELEGRAM_BOT_TOKEN  - Optional parallel Telegram bot token
 *   TELEGRAM_CHAT_ID    - Optional parallel Telegram chat/group id
 */

const ADMIN_URL = 'https://цветы-софия.рф/admin/';
const NOTIFY_TIMEOUT_MS = 5000;

function formatRub(amount) {
  return `${Math.round(Number(amount) || 0).toLocaleString('ru-RU')} ₽`;
}

export function formatOrderNotificationText(order) {
  const payLabel =
    order.paymentMethod === 'cash'
      ? 'Оплата наличными'
      : order.paymentStatus === 'paid'
      ? 'Оплачен онлайн (ЮKassa)'
      : 'Ожидает оплаты';

  const itemsLines = (Array.isArray(order.items) ? order.items : []).map(
    (it) => `- ${it.title} x ${it.quantity} (${formatRub(it.price)})`
  );

  const deliveryLine =
    order.deliveryType === 'pickup'
      ? 'Самовывоз (пр. Шинников, 13В)'
      : `Доставка: ${order.address || 'уточнить у получателя'}`;

  const lines = [
    `Новый заказ ${order.orderNumber || order.id}`,
    `Статус: ${payLabel}`,
    `Сумма: ${formatRub(order.totalAmount)}${
      order.promoCode
        ? ` (промокод ${order.promoCode})`
        : order.discountPercent > 0
        ? ` (скидка ${order.discountPercent}%)`
        : ''
    }`,
    '',
    'Состав:',
    ...(itemsLines.length ? itemsLines : ['- (не указан)']),
    '',
    `Покупатель: ${order.customerName || 'Не указан'} (${order.phone || 'нет телефона'})`,
  ];

  const hasSeparateRecipient =
    (order.recipientName && order.recipientName !== order.customerName) ||
    (order.recipientPhone && order.recipientPhone !== order.phone);
  if (hasSeparateRecipient) {
    lines.push(
      `Получатель: ${order.recipientName || order.customerName || ''} (${
        order.recipientPhone || order.phone || ''
      })`
    );
  }

  lines.push(deliveryLine);
  if (order.deliveryDate) {
    lines.push(`Дата и время: ${order.deliveryDate}`);
  }
  const deliveryFlags = [];
  if (order.clarifyAddressWithRecipient) deliveryFlags.push('уточнить адрес у получателя');
  if (order.isAnonymous) deliveryFlags.push('доставить анонимно');
  if (order.doNotCallRecipient) deliveryFlags.push('не звонить получателю заранее (сюрприз)');
  if (deliveryFlags.length > 0) {
    lines.push(`Пожелания: ${deliveryFlags.join(', ')}`);
  }
  if (order.postcardText) {
    lines.push(`Открытка: ${order.postcardText}`);
  }
  if (order.comment) {
    lines.push(`Комментарий: ${order.comment}`);
  }
  lines.push('', `Админка: ${ADMIN_URL}`);

  return lines.join('\n');
}

async function sendToMax(text, fetchImpl) {
  const token = String(process.env.MAX_BOT_TOKEN || '').trim();
  const chatIdRaw = String(process.env.MAX_CHAT_ID || '').trim();
  if (!token || !chatIdRaw) {
    return { channel: 'max', skipped: true };
  }

  const baseUrl = String(process.env.MAX_API_BASE_URL || 'https://platform-api.max.ru')
    .trim()
    .replace(/\/+$/, '');
  const numericChatId = /^-?\d+$/.test(chatIdRaw) ? Number(chatIdRaw) : chatIdRaw;
  const url = `${baseUrl}/messages?chat_id=${encodeURIComponent(chatIdRaw)}`;

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: numericChatId,
      text,
    }),
    signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`MAX API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  return { channel: 'max', ok: true };
}

async function sendToTelegram(text, fetchImpl) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chatId) {
    return { channel: 'telegram', skipped: true };
  }

  const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Telegram API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  return { channel: 'telegram', ok: true };
}

async function dispatchNotification(text, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, skipped: 'no_fetch', sent: [], errors: [] };
  }

  const results = await Promise.allSettled([
    sendToMax(text, fetchImpl),
    sendToTelegram(text, fetchImpl),
  ]);

  const sent = [];
  const errors = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      if (r.value.ok) sent.push(r.value.channel);
    } else {
      const msg = r.reason?.message || String(r.reason);
      errors.push(msg);
      console.error('[OrderNotifier] Delivery failed:', msg);
    }
  }

  return { ok: sent.length > 0, sent, errors };
}

export function formatCallbackNotificationText(lead) {
  const lines = [
    '📞 Заявка на обратный звонок',
    `Имя: ${lead.name || 'Клиент'}`,
    `Телефон: ${lead.phone || 'не указан'}`,
  ];
  if (lead.createdAt) {
    lines.push(`Время: ${lead.createdAt}`);
  }
  if (lead.comment) {
    lines.push(`Комментарий: ${lead.comment}`);
  }
  lines.push('', `Админка: ${ADMIN_URL}`);
  return lines.join('\n');
}

export async function notifyNewCallback(lead, options = {}) {
  if (!lead || !lead.phone) {
    return { ok: false, skipped: 'empty_lead', sent: [], errors: [] };
  }
  return dispatchNotification(formatCallbackNotificationText(lead), options);
}

export async function notifyNewOrder(order, options = {}) {
  if (!order || order.isTest) {
    return { ok: false, skipped: 'test_or_empty', sent: [], errors: [] };
  }
  if (order.notifiedAt && !options.force) {
    return { ok: false, skipped: 'already_notified', sent: [], errors: [] };
  }

  return dispatchNotification(formatOrderNotificationText(order), options);
}
