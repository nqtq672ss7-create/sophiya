#!/usr/bin/env node
/**
 * Quick test script to verify MAX_BOT_TOKEN + MAX_CHAT_ID (and optional Telegram)
 * Usage on VPS:
 *   set -a && source /var/www/sophiya/.env && set +a
 *   node scripts/test-max-notify.mjs
 */
import { notifyNewOrder } from '../server/order-notifier.mjs';

const sampleOrder = {
  id: 'ord_test_ping',
  orderNumber: 'SF-TEST01',
  customerName: 'Тестовое уведомление',
  phone: '+7 (917) 000-00-00',
  deliveryType: 'delivery',
  address: 'г. Нижнекамск, пр. Шинников, 13В',
  deliveryDate: 'Сегодня, Ближайшее (~60 мин)',
  items: [{ title: 'Букет 11 красных роз Ред Наоми', quantity: 1, price: 2700 }],
  totalAmount: 2700,
  paymentMethod: 'yookassa',
  paymentStatus: 'paid',
  postcardText: 'Проверка уведомлений в группу MAX',
};

const result = await notifyNewOrder(sampleOrder, { force: true });
console.log(JSON.stringify(result, null, 2));
if (!result.ok) {
  process.exitCode = 1;
}
