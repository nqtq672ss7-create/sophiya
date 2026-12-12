import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  formatOrderNotificationText,
  formatCallbackNotificationText,
  notifyNewOrder,
  notifyNewCallback,
} from '../../server/order-notifier.mjs';

test('formatOrderNotificationText renders paid order, items, recipient, and postcard', () => {
  const text = formatOrderNotificationText({
    id: 'ord_1',
    orderNumber: 'SF-123456',
    customerName: 'Иван Петров',
    phone: '+7 (917) 111-22-33',
    recipientName: 'Анна Петрова',
    recipientPhone: '+7 (917) 444-55-66',
    deliveryType: 'delivery',
    address: 'г. Нижнекамск, пр. Мира, 10',
    deliveryDate: '2026-12-05, 10:00 - 12:00',
    items: [{ title: '11 красных роз', quantity: 2, price: 2700 }],
    totalAmount: 5400,
    paymentMethod: 'yookassa',
    paymentStatus: 'paid',
    clarifyAddressWithRecipient: true,
    isAnonymous: true,
    doNotCallRecipient: true,
    postcardText: 'С днём рождения!',
  });

  assert.match(text, /SF-123456/);
  assert.match(text, /Оплачен онлайн/);
  assert.match(text, /11 красных роз x 2/);
  assert.match(text, /Иван Петров/);
  assert.match(text, /Получатель: Анна Петрова/);
  assert.match(text, /пр\. Мира, 10/);
  assert.match(text, /уточнить адрес у получателя/);
  assert.match(text, /доставить анонимно/);
  assert.match(text, /не звонить получателю заранее/);
  assert.match(text, /С днём рождения!/);
});

test('notifyNewOrder skips test orders and already notified orders', async () => {
  let called = false;
  const fakeFetch = async () => {
    called = true;
    return new Response('{}', { status: 200 });
  };

  const rTest = await notifyNewOrder(
    { id: 'ord_t', orderNumber: 'SF-1', isTest: true, totalAmount: 1000 },
    { fetchImpl: fakeFetch }
  );
  assert.equal(rTest.skipped, 'test_or_empty');
  assert.equal(called, false);

  const rDup = await notifyNewOrder(
    { id: 'ord_d', orderNumber: 'SF-2', notifiedAt: '2026-12-04T10:00:00Z', totalAmount: 1000 },
    { fetchImpl: fakeFetch }
  );
  assert.equal(rDup.skipped, 'already_notified');
  assert.equal(called, false);
});

test('notifyNewOrder sends POST /messages to MAX Bot API with raw Authorization token', async () => {
  const received = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      received.push({
        method: req.method,
        url: req.url,
        auth: req.headers.authorization,
        body: JSON.parse(raw || '{}'),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: { id: 'mid_1' } }));
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const prevToken = process.env.MAX_BOT_TOKEN;
  const prevChat = process.env.MAX_CHAT_ID;
  const prevBase = process.env.MAX_API_BASE_URL;
  const prevTgToken = process.env.TELEGRAM_BOT_TOKEN;
  const prevTgChat = process.env.TELEGRAM_CHAT_ID;

  process.env.MAX_BOT_TOKEN = 'max_secret_token_test';
  process.env.MAX_CHAT_ID = '-100998877';
  process.env.MAX_API_BASE_URL = `http://127.0.0.1:${port}`;
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;

  try {
    const res = await notifyNewOrder({
      id: 'ord_live_1',
      orderNumber: 'SF-999111',
      customerName: 'Николай Родионов',
      phone: '+7 (999) 169-91-32',
      deliveryType: 'pickup',
      deliveryDate: '2026-12-05, 12:00 - 14:00',
      items: [{ title: 'Букет роз', quantity: 1, price: 4610 }],
      totalAmount: 4610,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
    });

    assert.equal(res.ok, true);
    assert.deepEqual(res.sent, ['max']);
    assert.equal(received.length, 1);
    assert.equal(received[0].method, 'POST');
    assert.equal(received[0].url, '/messages?chat_id=-100998877');
    assert.equal(received[0].auth, 'max_secret_token_test');
    assert.equal(received[0].body.chat_id, -100998877);
    assert.match(received[0].body.text, /SF-999111/);
    assert.match(received[0].body.text, /Оплата наличными/);
  } finally {
    server.close();
    if (prevToken === undefined) delete process.env.MAX_BOT_TOKEN;
    else process.env.MAX_BOT_TOKEN = prevToken;
    if (prevChat === undefined) delete process.env.MAX_CHAT_ID;
    else process.env.MAX_CHAT_ID = prevChat;
    if (prevBase === undefined) delete process.env.MAX_API_BASE_URL;
    else process.env.MAX_API_BASE_URL = prevBase;
    if (prevTgToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = prevTgToken;
    if (prevTgChat === undefined) delete process.env.TELEGRAM_CHAT_ID;
    else process.env.TELEGRAM_CHAT_ID = prevTgChat;
  }
});

test('formatCallbackNotificationText and notifyNewCallback send callback lead to MAX', async () => {
  const lead = {
    id: 'cb_1',
    name: 'Анна',
    phone: '+7 (920) 273-43-77',
    createdAt: '10.12, 15:54',
    comment: 'Пишите в WhatsApp',
  };
  const text = formatCallbackNotificationText(lead);
  assert.match(text, /Заявка на обратный звонок/);
  assert.match(text, /Анна/);
  assert.match(text, /\+7 \(920\) 273-43-77/);
  assert.match(text, /Пишите в WhatsApp/);

  const skipped = await notifyNewCallback(null);
  assert.equal(skipped.skipped, 'empty_lead');

  const received = [];
  const fakeFetch = async (url, init) => {
    received.push({ url, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ message: { id: 'mid_cb' } }), { status: 200 });
  };

  const prevToken = process.env.MAX_BOT_TOKEN;
  const prevChat = process.env.MAX_CHAT_ID;
  process.env.MAX_BOT_TOKEN = 'max_cb_token';
  process.env.MAX_CHAT_ID = '-100998877';

  try {
    const res = await notifyNewCallback(lead, { fetchImpl: fakeFetch });
    assert.equal(res.ok, true);
    assert.deepEqual(res.sent, ['max']);
    assert.equal(received.length, 1);
    assert.match(received[0].body.text, /Заявка на обратный звонок/);
  } finally {
    if (prevToken === undefined) delete process.env.MAX_BOT_TOKEN;
    else process.env.MAX_BOT_TOKEN = prevToken;
    if (prevChat === undefined) delete process.env.MAX_CHAT_ID;
    else process.env.MAX_CHAT_ID = prevChat;
  }
});
