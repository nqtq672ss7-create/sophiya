import test from 'node:test';
import assert from 'node:assert/strict';
import {
  handlePromos,
  validatePromoForUser,
  markPromoUsed,
} from '../../server/promo-handler.mjs';

function makeMemoryKv() {
  const store = new Map();
  return {
    async get(k) {
      return store.has(k) ? store.get(k) : null;
    },
    async set(k, v) {
      store.set(k, v);
      return 'OK';
    },
    async incr(k) {
      const next = (Number(store.get(k)) || 0) + 1;
      store.set(k, next);
      return next;
    },
    async expire() {
      return 1;
    },
  };
}

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
    setHeader() {},
    end(s) {
      this.body = s ? JSON.parse(s) : null;
    },
  };
}

test('Promos API enforces admin auth for CRUD and 1 activation per user', async () => {
  const kvClient = makeMemoryKv();
  const deps = {
    kvClient,
    verifyAdminToken: (req) => req.headers?.authorization === 'Bearer ok-admin',
    getClientIp: () => '127.0.0.1',
  };

  // Unauthenticated GET rejected
  const unauthGet = makeRes();
  await handlePromos({ method: 'GET', headers: {} }, unauthGet, {}, deps);
  assert.equal(unauthGet.statusCode, 401);

  // Admin creates promo MAMA500 (fixed 500 RUB, min 2000 RUB)
  const createRes = makeRes();
  await handlePromos(
    { method: 'POST', headers: { authorization: 'Bearer ok-admin' } },
    createRes,
    {
      action: 'upsert',
      code: 'mama500',
      discountType: 'fixed',
      discountValue: 500,
      minOrderAmount: 2000,
      description: 'Подарок к празднику',
    },
    deps
  );
  assert.equal(createRes.statusCode, 200);
  assert.equal(createRes.body.promo.code, 'MAMA500');
  assert.equal(createRes.body.promo.perUserLimit, 1);

  // Subtotal below minOrderAmount rejected
  const lowSubtotal = await validatePromoForUser(kvClient, {
    code: 'MAMA500',
    subtotal: 1500,
    phone: '+7 (917) 111-22-33',
  });
  assert.equal(lowSubtotal.valid, false);
  assert.equal(lowSubtotal.status, 400);

  // Valid first activation succeeds
  const valOk = makeRes();
  await handlePromos(
    { method: 'POST', headers: {} },
    valOk,
    { action: 'validate', code: 'MAMA500', subtotal: 3200, phone: '+7 (917) 111-22-33' },
    deps
  );
  assert.equal(valOk.statusCode, 200);
  assert.equal(valOk.body.valid, true);
  assert.equal(valOk.body.discountAmount, 500);

  // Mark used for this phone
  await markPromoUsed(kvClient, { code: 'MAMA500', phone: '89171112233' });

  // Second activation by same phone (in any format) is blocked with 409
  const valSecond = makeRes();
  await handlePromos(
    { method: 'POST', headers: {} },
    valSecond,
    { action: 'validate', code: 'MAMA500', subtotal: 3200, phone: '+7 (917) 111-22-33' },
    deps
  );
  assert.equal(valSecond.statusCode, 409);
  assert.equal(valSecond.body.valid, false);

  // Another phone can still use it once
  const valOther = makeRes();
  await handlePromos(
    { method: 'POST', headers: {} },
    valOther,
    { action: 'validate', code: 'MAMA500', subtotal: 3200, phone: '+7 (917) 999-88-77' },
    deps
  );
  assert.equal(valOther.statusCode, 200);
  assert.equal(valOther.body.valid, true);
});
