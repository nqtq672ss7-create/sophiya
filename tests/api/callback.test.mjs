import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startFakeKv, makeReq, makeRes } from './helpers.mjs';

const kv = await startFakeKv();
const SECRET = 's'.repeat(40);
process.env.KV_REST_API_URL = kv.url;
process.env.KV_REST_API_TOKEN = 'test-kv-token';
process.env.AUTH_SECRET = SECRET;

const handler = (await import('../../api/callback.ts')).default;
const { createCallbackChallenge, isSpamCallbackContent } = await import(
  '../../server/callback-handler.mjs'
);

const WORD_TO_NUM = {
  ноль: 0,
  один: 1,
  два: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
};

function solveQuestion(question) {
  const m = String(question || '').match(/Сколько будет\s+(\S+)\s+\+\s+([^?\s]+)\?/i);
  assert.ok(m, `Unexpected challenge question format: ${question}`);
  const parsePart = (p) => (/^\d+$/.test(p) ? Number(p) : WORD_TO_NUM[p.toLowerCase()]);
  return String(parsePart(m[1]) + parsePart(m[2]));
}

function makeMatureChallenge() {
  const { token, question } = createCallbackChallenge({ now: Date.now() - 5000 });
  return { captchaToken: token, captchaAnswer: solveQuestion(question) };
}

function adminToken() {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + 60_000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}

let ipCounter = 1;
const nextIp = () => `192.0.2.${++ipCounter}`;

test.beforeEach(() => {
  kv.setFailMode(false);
  kv.store.clear();
});

test.after(() => kv.close());

test('GET /api/callback?challenge=1 issues signed captcha and POST blocks bots, replay, spam, and duplicate phones', async () => {
  // 1. Live challenge endpoint works without auth
  const challengeRes = makeRes();
  const challengeReq = Object.assign(makeReq({ method: 'GET', ip: nextIp() }), {
    url: '/api/callback?challenge=1',
  });
  await handler(challengeReq, challengeRes);
  assert.equal(challengeRes.statusCode, 200);
  assert.ok(challengeRes.body.token);
  assert.match(challengeRes.body.question, /^Сколько будет /);

  // 2. Fresh token submitted too fast (<2.5s) -> 400
  const fastBotRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'FastBot',
        phone: '+7 917 111-22-33',
        consent: true,
        captchaToken: challengeRes.body.token,
        captchaAnswer: solveQuestion(challengeRes.body.question),
      },
    }),
    fastBotRes
  );
  assert.equal(fastBotRes.statusCode, 400);

  // 3. Missing consent -> 400
  const noConsent = makeRes();
  await handler(
    makeReq({ method: 'POST', ip: nextIp(), body: { name: 'Анна', phone: '+7 917 111-22-33', consent: false } }),
    noConsent
  );
  assert.equal(noConsent.statusCode, 400);

  // 4. Honeypot -> 400
  const botRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: { name: 'Bot', phone: '+7 917 111-22-33', consent: true, website: 'http://spam.test' },
    }),
    botRes
  );
  assert.equal(botRes.statusCode, 400);

  // 5. Wrong captcha answer -> 400
  const wrongAns = makeRes();
  const chWrong = makeMatureChallenge();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'Екатерина',
        phone: '+7 917 111-22-33',
        consent: true,
        captchaToken: chWrong.captchaToken,
        captchaAnswer: '999',
      },
    }),
    wrongAns
  );
  assert.equal(wrongAns.statusCode, 400);

  // 6. Spam message patterns ("не отвечаю / пишите в WhatsApp +79...") -> 400
  assert.equal(
    isSpamCallbackContent('Анна', 'Могу не ответить, если что, пишите в WhatsApp +79202734377'),
    true
  );
  assert.equal(
    isSpamCallbackContent('Татьяна', 'Здравствуйте, если не отвечаю на звонок напишите в макс или ватсап +79027542793'),
    true
  );
  assert.equal(isSpamCallbackContent('Елена', 'Нужны белые розы к 18:00, фото в макс пожалуйста'), false);

  const spamRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'Татьяна',
        phone: '+7 902 754-27-93',
        comment: 'Здравствуйте, если не отвечаю на звонок напишите в макс или ватсап +79027542793',
        consent: true,
        ...makeMatureChallenge(),
      },
    }),
    spamRes
  );
  assert.equal(spamRes.statusCode, 400);

  // 7. Valid submission -> 200
  const validChallenge = makeMatureChallenge();
  const okRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'Екатерина',
        phone: '8 (917) 222-33-44',
        comment: 'Букет маме до 4000',
        consent: true,
        ...validChallenge,
      },
    }),
    okRes
  );
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.ok, true);

  // 8. Reusing same captcha token (replay) -> 400
  const replayRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'Екатерина',
        phone: '8 (917) 555-66-77',
        consent: true,
        ...validChallenge,
      },
    }),
    replayRes
  );
  assert.equal(replayRes.statusCode, 400);

  // 9. Duplicate pending phone -> 429
  const dupPhoneRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      body: {
        name: 'Екатерина',
        phone: '+7 (917) 222-33-44',
        consent: true,
        ...makeMatureChallenge(),
      },
    }),
    dupPhoneRes
  );
  assert.equal(dupPhoneRes.statusCode, 429);

  // 10. Admin GET -> 200 with lead; anonymous GET -> 401
  const anonGet = makeRes();
  await handler(makeReq({ method: 'GET', ip: nextIp() }), anonGet);
  assert.equal(anonGet.statusCode, 401);

  const adminGet = makeRes();
  await handler(
    makeReq({ method: 'GET', ip: nextIp(), headers: { authorization: `Bearer ${adminToken()}` } }),
    adminGet
  );
  assert.equal(adminGet.statusCode, 200);
  assert.equal(adminGet.body.callbacks.length, 1);
  assert.equal(adminGet.body.callbacks[0].name, 'Екатерина');
  assert.equal(adminGet.body.callbacks[0].phone, '+7 (917) 222-33-44');

  // 11. Admin mark done -> 200
  const doneRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: nextIp(),
      headers: { authorization: `Bearer ${adminToken()}` },
      body: { action: 'done', id: adminGet.body.callbacks[0].id },
    }),
    doneRes
  );
  assert.equal(doneRes.statusCode, 200);
  assert.equal(doneRes.body.callbacks[0].status, 'done');
});

test('POST /api/callback rate-limits per IP and fails closed on Redis outage', async () => {
  const sameIp = '198.51.100.42';
  const codes = [];
  for (let i = 0; i < 4; i++) {
    const res = makeRes();
    await handler(
      makeReq({
        method: 'POST',
        ip: sameIp,
        body: {
          name: 'Тест',
          phone: `+7 (917) 333-44-5${i}`,
          consent: true,
          ...makeMatureChallenge(),
        },
      }),
      res
    );
    codes.push(res.statusCode);
  }
  assert.deepEqual(codes, [200, 200, 200, 429]);

  kv.setFailMode(true);
  const outageRes = makeRes();
  await handler(
    makeReq({
      method: 'POST',
      ip: '198.51.100.43',
      body: {
        name: 'Тест',
        phone: '+7 (917) 333-44-99',
        consent: true,
        ...makeMatureChallenge(),
      },
    }),
    outageRes
  );
  assert.equal(outageRes.statusCode, 503);
});
