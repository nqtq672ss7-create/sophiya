import { extractCustomerSession, normalizePhoneDigits } from './customer-auth-handler.mjs';

const PROMOS_STORE = 'sophiya_promos_v1';
const PROMO_USED_PREFIX = 'sophiya_promo_used:';
const PROMO_VALIDATE_PER_HOUR = 30;

function sendJson(res, status, payload) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(payload);
  }
  const str = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(str);
}

export function normalizePromoCode(raw) {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-ZА-ЯЁ0-9_-]{2,32}$/.test(cleaned)) return '';
  return cleaned;
}

export function parseDiscountInput(rawType, rawValue, rawDiscountStr) {
  if (rawType === 'percent' || rawType === 'fixed') {
    const val = Math.round(Number(rawValue));
    if (rawType === 'percent' && Number.isFinite(val) && val >= 1 && val <= 50) {
      return { discountType: 'percent', discountValue: val };
    }
    if (rawType === 'fixed' && Number.isFinite(val) && val >= 50 && val <= 50000) {
      return { discountType: 'fixed', discountValue: val };
    }
  }
  const str = String(rawDiscountStr || '').trim();
  const numMatch = str.match(/\d+/);
  const num = numMatch ? Number(numMatch[0]) : 0;
  if (str.includes('%')) {
    const clamped = Math.max(1, Math.min(50, num || 10));
    return { discountType: 'percent', discountValue: clamped };
  }
  if (num >= 50) {
    return { discountType: 'fixed', discountValue: Math.min(50000, num) };
  }
  return { discountType: 'percent', discountValue: Math.max(1, Math.min(50, num || 10)) };
}

function buildUserKeys(phone, customerId) {
  const keys = [];
  const phoneDigits = normalizePhoneDigits(phone);
  if (/^7\d{10}$/.test(phoneDigits)) keys.push(`phone:${phoneDigits}`);
  if (customerId && typeof customerId === 'string') keys.push(`cid:${customerId.trim()}`);
  return keys;
}

export async function validatePromoForUser(kvClient, { code, subtotal, phone, customerId }) {
  const normalized = normalizePromoCode(code);
  if (!normalized) {
    return { valid: false, status: 400, error: 'Введите корректный промокод' };
  }

  let list = [];
  try {
    const raw = await kvClient.get(PROMOS_STORE);
    list = Array.isArray(raw) ? raw.filter(Boolean) : [];
  } catch {
    return { valid: false, status: 503, error: 'Сервис промокодов временно недоступен' };
  }

  const promo = list.find((p) => normalizePromoCode(p.code) === normalized);
  if (!promo || !promo.active) {
    return { valid: false, status: 404, error: 'Промокод не найден или неактивен' };
  }

  const maxUses = Math.max(0, Number(promo.maxUses) || 0);
  const usedCount = Math.max(0, Number(promo.usedCount) || 0);
  if (maxUses > 0 && usedCount >= maxUses) {
    return { valid: false, status: 409, error: 'Лимит активаций этого промокода исчерпан' };
  }

  const orderSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
  const minOrderAmount = Math.max(0, Math.round(Number(promo.minOrderAmount) || 0));
  if (minOrderAmount > 0 && orderSubtotal < minOrderAmount) {
    return {
      valid: false,
      status: 400,
      error: `Промокод действует при заказе от ${minOrderAmount.toLocaleString('ru-RU')} ₽`,
    };
  }

  const userKeys = buildUserKeys(phone, customerId);
  if (userKeys.length > 0) {
    try {
      const usedRaw = await kvClient.get(`${PROMO_USED_PREFIX}${normalized}`);
      const usedList = Array.isArray(usedRaw) ? usedRaw : [];
      if (userKeys.some((k) => usedList.includes(k))) {
        return {
          valid: false,
          status: 409,
          error: 'Вы уже использовали этот промокод (доступна 1 активация на клиента)',
        };
      }
    } catch {
      return { valid: false, status: 503, error: 'Не удалось проверить активации промокода' };
    }
  }

  let discountAmount = 0;
  if (promo.discountType === 'fixed') {
    discountAmount = Math.min(Math.max(0, orderSubtotal - 1), Math.max(0, Math.round(Number(promo.discountValue) || 0)));
  } else {
    const pct = Math.max(0, Math.min(50, Number(promo.discountValue) || 0));
    discountAmount = Math.round((orderSubtotal * pct) / 100);
  }

  return {
    valid: true,
    status: 200,
    promo,
    code: normalized,
    discountType: promo.discountType,
    discountValue: promo.discountValue,
    discountAmount,
    description: promo.description || '',
  };
}

export async function markPromoUsed(kvClient, { code, phone, customerId }) {
  const normalized = normalizePromoCode(code);
  if (!normalized) return;

  const userKeys = buildUserKeys(phone, customerId);
  try {
    const usedKey = `${PROMO_USED_PREFIX}${normalized}`;
    const usedRaw = await kvClient.get(usedKey);
    const usedList = Array.isArray(usedRaw) ? [...usedRaw] : [];
    let added = false;
    for (const k of userKeys) {
      if (!usedList.includes(k)) {
        usedList.push(k);
        added = true;
      }
    }
    if (added) {
      await kvClient.set(usedKey, usedList);
    }

    const raw = await kvClient.get(PROMOS_STORE);
    const list = Array.isArray(raw) ? raw.filter(Boolean) : [];
    const idx = list.findIndex((p) => normalizePromoCode(p.code) === normalized);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        usedCount: (Number(list[idx].usedCount) || 0) + 1,
      };
      await kvClient.set(PROMOS_STORE, list);
    }
  } catch (err) {
    console.error('[Promos] Failed to mark promo used:', err?.message || err);
  }
}

export async function handlePromos(req, res, body, deps) {
  const { kvClient, verifyAdminToken, getClientIp } = deps;

  if (req.method === 'GET') {
    if (!verifyAdminToken(req)) {
      return sendJson(res, 401, { error: 'Требуется авторизация администратора' });
    }
    try {
      const raw = await kvClient.get(PROMOS_STORE);
      const promos = Array.isArray(raw) ? raw.filter(Boolean) : [];
      return sendJson(res, 200, { promos });
    } catch {
      return sendJson(res, 503, { error: 'Хранилище промокодов временно недоступно' });
    }
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const action = String(body?.action || '').trim();

  if (action === 'validate') {
    const ip = getClientIp(req);
    const safeIp = String(ip || 'unknown').replace(/[^a-zA-Z0-9_.:-]/g, '_');
    try {
      const rlKey = `ratelimit_promo_val_${safeIp}`;
      const attempts = Number(await kvClient.incr(rlKey));
      if (attempts === 1) await kvClient.expire(rlKey, 3600);
      if (attempts > PROMO_VALIDATE_PER_HOUR) {
        return sendJson(res, 429, { valid: false, error: 'Слишком много проверок промокодов. Попробуйте позже.' });
      }
    } catch {
      return sendJson(res, 503, { valid: false, error: 'Сервис промокодов временно недоступен' });
    }

    const session = extractCustomerSession(req);
    const result = await validatePromoForUser(kvClient, {
      code: body?.code,
      subtotal: body?.subtotal,
      phone: body?.phone || session?.phoneDigits,
      customerId: session?.cid,
    });

    if (!result.valid) {
      return sendJson(res, result.status || 400, { valid: false, error: result.error });
    }

    return sendJson(res, 200, {
      valid: true,
      code: result.code,
      discountType: result.discountType,
      discountValue: result.discountValue,
      discountAmount: result.discountAmount,
      description: result.description,
    });
  }

  // Admin-only mutations
  if (!verifyAdminToken(req)) {
    return sendJson(res, 401, { error: 'Требуется авторизация администратора' });
  }

  let list = [];
  try {
    const raw = await kvClient.get(PROMOS_STORE);
    list = Array.isArray(raw) ? raw.filter(Boolean) : [];
  } catch {
    return sendJson(res, 503, { error: 'Хранилище промокодов временно недоступно' });
  }

  if (action === 'upsert') {
    const code = normalizePromoCode(body?.code);
    if (!code) {
      return sendJson(res, 400, { error: 'Код должен содержать 2-32 символа (буквы, цифры, дефис)' });
    }
    const { discountType, discountValue } = parseDiscountInput(
      body?.discountType,
      body?.discountValue,
      body?.discount
    );
    const minOrderAmount = Math.max(0, Math.min(500000, Math.round(Number(body?.minOrderAmount) || 0)));
    const maxUses = Math.max(0, Math.min(100000, Math.round(Number(body?.maxUses) || 0)));
    const description = String(body?.description || '').trim().slice(0, 140);
    const existing = list.find((p) => normalizePromoCode(p.code) === code);

    const record = {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxUses,
      perUserLimit: 1,
      usedCount: existing ? Number(existing.usedCount) || 0 : 0,
      description:
        description ||
        (discountType === 'percent' ? `Скидка ${discountValue}%` : `Скидка ${discountValue} ₽`),
      active: body?.active !== false,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    const nextList = [record, ...list.filter((p) => normalizePromoCode(p.code) !== code)];
    await kvClient.set(PROMOS_STORE, nextList);
    return sendJson(res, 200, { ok: true, promo: record, promos: nextList });
  }

  if (action === 'toggle') {
    const code = normalizePromoCode(body?.code);
    const nextList = list.map((p) =>
      normalizePromoCode(p.code) === code ? { ...p, active: !p.active } : p
    );
    await kvClient.set(PROMOS_STORE, nextList);
    return sendJson(res, 200, { ok: true, promos: nextList });
  }

  if (action === 'delete') {
    const code = normalizePromoCode(body?.code);
    const nextList = list.filter((p) => normalizePromoCode(p.code) !== code);
    await kvClient.set(PROMOS_STORE, nextList);
    return sendJson(res, 200, { ok: true, promos: nextList });
  }

  return sendJson(res, 400, { error: 'Неизвестное действие' });
}
