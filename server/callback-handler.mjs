import crypto from 'node:crypto';
import { notifyNewCallback } from './order-notifier.mjs';

const CALLBACKS_STORE = 'sophiya_callbacks_v1';
const MAX_CALLBACKS_PER_HOUR = 3;
const MAX_STORED_CALLBACKS = 200;
const CHALLENGE_TTL_MS = 20 * 60 * 1000;
const DEFAULT_MIN_FILL_MS = 2500;

const NUMBER_WORDS = [
  'ноль',
  'один',
  'два',
  'три',
  'четыре',
  'пять',
  'шесть',
  'семь',
  'восемь',
  'девять',
];

function getCaptchaSecret() {
  return String(process.env.AUTH_SECRET || '');
}

function signPayload(payloadObj, secret) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySignedPayload(token, secret) {
  if (!secret || secret.length < 32) return null;
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  if (signature.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) return null;
  try {
    return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function createCallbackChallenge(options = {}) {
  const secret = String(options.secret || getCaptchaSecret());
  if (secret.length < 32) {
    throw new Error('AUTH_SECRET is not configured');
  }

  const a = crypto.randomInt(2, 10);
  const b = crypto.randomInt(1, 10);
  const sum = String(a + b);
  const firstAsWord = crypto.randomInt(0, 2) === 0;
  const left = firstAsWord ? NUMBER_WORDS[a] : String(a);
  const right = firstAsWord ? String(b) : NUMBER_WORDS[b];
  const question = `Сколько будет ${left} + ${right}?`;

  const id = crypto.randomBytes(12).toString('hex');
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  const ansHash = crypto.createHmac('sha256', secret).update(`${id}:${sum}`).digest('hex');

  const token = signPayload(
    {
      id,
      ansHash,
      iat: now,
      exp: now + CHALLENGE_TTL_MS,
    },
    secret
  );

  return { token, question };
}

function normalizePhoneDigits(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) return '7' + digits.slice(1);
  if (digits.length === 10) return '7' + digits;
  return digits;
}

function formatRussianPhone(digits11) {
  return `+7 (${digits11.slice(1, 4)}) ${digits11.slice(4, 7)}-${digits11.slice(7, 9)}-${digits11.slice(9, 11)}`;
}

export function isSpamCallbackContent(name, comment) {
  const combined = `${String(name || '')} ${String(comment || '')}`.trim();
  if (!combined) return false;

  if (/(?:https?:\/\/|t\.me\/|wa\.me\/|vk\.com\/|bit\.ly\/)/i.test(combined)) {
    return true;
  }

  const commentText = String(comment || '').trim();
  if (!commentText) return false;

  const hasMessengerRedirect =
    /(?:whatsapp|ватс?ап+|вотс?ап+|wats?ap+|telegram|телеграм|viber|вайбер)/i.test(commentText) ||
    (/(?:макс|max)/i.test(commentText) && /(?:пиш|напиш)/i.test(commentText));
  const hasCantAnswer = /(?:не\s*отвеча|могу\s*не\s*отве|занят|не\s*беру|недоступ)/i.test(
    commentText
  );
  const hasPhoneInComment = /(?:\+?7|8)[\s()-]*9\d{2}[\s()-]*\d{3}[\s()-]*\d{2}[\s()-]*\d{2}/.test(
    commentText
  );

  if (hasMessengerRedirect && (hasCantAnswer || hasPhoneInComment)) {
    return true;
  }

  return false;
}

function send(res, status, payload, sendJson) {
  if (typeof sendJson === 'function') {
    return sendJson(res, status, payload);
  }
  return res.status(status).json(payload);
}

export async function handleCallbackRequest(req, res, body, deps) {
  const { kvClient, verifyAdminToken, getClientIp, sendJson, minFillMs, parsedUrl } = deps;

  if (req.method === 'GET') {
    const queryUrl =
      parsedUrl ||
      new URL(String(req.url || '/'), `http://${req.headers?.host || '127.0.0.1'}`);
    const wantsChallenge =
      queryUrl.searchParams.get('challenge') === '1' || req.query?.challenge === '1';

    if (wantsChallenge) {
      try {
        const challenge = createCallbackChallenge();
        return send(res, 200, challenge, sendJson);
      } catch {
        return send(res, 503, { error: 'Сервис защиты формы временно недоступен' }, sendJson);
      }
    }

    if (!verifyAdminToken(req)) {
      return send(res, 401, { error: 'Unauthorized' }, sendJson);
    }
    try {
      const list = await kvClient.get(CALLBACKS_STORE);
      return send(res, 200, { callbacks: Array.isArray(list) ? list : [] }, sendJson);
    } catch {
      return send(res, 503, { error: 'Сервис заявок временно недоступен' }, sendJson);
    }
  }

  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Method not allowed' }, sendJson);
  }
  if (!body || typeof body !== 'object') {
    return send(res, 400, { error: 'Некорректный формат запроса' }, sendJson);
  }

  if (body.action === 'done' || body.action === 'delete') {
    if (!verifyAdminToken(req)) {
      return send(res, 401, { error: 'Unauthorized' }, sendJson);
    }
    const targetId = String(body.id || '').trim();
    if (!targetId) return send(res, 400, { error: 'Не указан id заявки' }, sendJson);
    try {
      const existingRaw = await kvClient.get(CALLBACKS_STORE);
      const existing = Array.isArray(existingRaw) ? existingRaw : [];
      const updated =
        body.action === 'delete'
          ? existing.filter((item) => item?.id !== targetId)
          : existing.map((item) => (item?.id === targetId ? { ...item, status: 'done' } : item));
      await kvClient.set(CALLBACKS_STORE, updated);
      return send(res, 200, { ok: true, callbacks: updated }, sendJson);
    } catch {
      return send(res, 503, { error: 'Не удалось обновить заявку' }, sendJson);
    }
  }

  if (body.website || body.company_website || body.honeypot || body.hp_token) {
    return send(res, 400, { error: 'Bad request' }, sendJson);
  }

  if (body.consent !== true) {
    return send(
      res,
      400,
      { error: 'Подтвердите согласие на обработку персональных данных' },
      sendJson
    );
  }

  // Verify signed anti-bot captcha challenge + minimal fill time + single-use nonce
  const secret = getCaptchaSecret();
  const payload = verifySignedPayload(body.captchaToken, secret);
  if (!payload || !payload.id || !payload.ansHash) {
    return send(
      res,
      400,
      { error: 'Обновите страницу и пройдите проверку от роботов.' },
      sendJson
    );
  }

  const now = Date.now();
  if (!Number.isFinite(payload.exp) || now > payload.exp) {
    return send(
      res,
      400,
      { error: 'Проверка устарела. Нажмите «Обновить» и введите ответ ещё раз.' },
      sendJson
    );
  }

  const requiredFillMs = typeof minFillMs === 'number' ? minFillMs : DEFAULT_MIN_FILL_MS;
  if (requiredFillMs > 0 && (!Number.isFinite(payload.iat) || now - payload.iat < requiredFillMs)) {
    return send(
      res,
      400,
      { error: 'Слишком быстрая отправка формы. Проверьте ответ и попробуйте через пару секунд.' },
      sendJson
    );
  }

  const answerNormalized = String(body.captchaAnswer ?? '').trim();
  if (!/^\d{1,3}$/.test(answerNormalized)) {
    return send(res, 400, { error: 'Введите числовой ответ на проверочный пример.' }, sendJson);
  }

  const providedHash = crypto
    .createHmac('sha256', secret)
    .update(`${payload.id}:${answerNormalized}`)
    .digest('hex');
  if (
    providedHash.length !== payload.ansHash.length ||
    !crypto.timingSafeEqual(Buffer.from(providedHash), Buffer.from(payload.ansHash))
  ) {
    return send(res, 400, { error: 'Неверный ответ на проверочный пример.' }, sendJson);
  }

  const digits = normalizePhoneDigits(body.phone);
  if (!/^7\d{10}$/.test(digits)) {
    return send(
      res,
      400,
      { error: 'Укажите корректный российский номер телефона (+7...)' },
      sendJson
    );
  }

  const name = String(body.name || '').trim().slice(0, 80) || 'Клиент';
  const comment = String(body.comment || '').trim().slice(0, 500);
  if (isSpamCallbackContent(name, comment)) {
    return send(
      res,
      400,
      { error: 'Укажите пожелания к букету без ссылок и сторонних мессенджеров.' },
      sendJson
    );
  }

  try {
    const nonceKey = 'cb_nonce_' + String(payload.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const usedCount = await kvClient.incr(nonceKey);
    if (usedCount === 1) await kvClient.expire(nonceKey, 1200);
    if (usedCount > 1) {
      return send(
        res,
        400,
        { error: 'Проверочный код уже использован. Нажмите «Обновить».' },
        sendJson
      );
    }

    const rlStore = 'ratelimit_callback_' + getClientIp(req).replace(/[^a-zA-Z0-9_.:-]/g, '_');
    const count = await kvClient.incr(rlStore);
    if (count === 1) await kvClient.expire(rlStore, 3600);
    if (count > MAX_CALLBACKS_PER_HOUR) {
      return send(
        res,
        429,
        {
          error:
            'Слишком много заявок с одного адреса. Позвоните нам напрямую: +7 (917) 256-32-35.',
        },
        sendJson
      );
    }
  } catch {
    return send(res, 503, { error: 'Сервис заявок временно недоступен' }, sendJson);
  }

  const formattedPhone = formatRussianPhone(digits);

  try {
    const existingRaw = await kvClient.get(CALLBACKS_STORE);
    const existing = Array.isArray(existingRaw) ? existingRaw : [];

    const hasPendingSamePhone = existing.some(
      (item) => item && item.status === 'new' && item.phone === formattedPhone
    );
    if (hasPendingSamePhone) {
      return send(
        res,
        429,
        { error: 'Заявка с этого номера уже передана флористу, мы скоро свяжемся с вами.' },
        sendJson
      );
    }

    const createdAt = new Date().toLocaleString('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const lead = {
      id: `cb_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`,
      createdAt,
      name,
      phone: formattedPhone,
      ...(comment ? { comment } : {}),
      status: 'new',
    };

    const updated = [lead, ...existing].slice(0, MAX_STORED_CALLBACKS);
    await kvClient.set(CALLBACKS_STORE, updated);
    notifyNewCallback(lead).catch(() => {});
    return send(res, 200, { ok: true, id: lead.id }, sendJson);
  } catch {
    return send(res, 503, { error: 'Не удалось сохранить заявку. Попробуйте снова.' }, sendJson);
  }
}
