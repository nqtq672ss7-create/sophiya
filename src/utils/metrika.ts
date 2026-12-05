/**
 * Yandex.Metrika integration helper (152-FZ compliant Russian analytics).
 *
 * Set VITE_YANDEX_METRIKA_ID in .env / GitHub Secrets to activate automatically.
 */

declare global {
  interface Window {
    ym?: (...args: any[]) => void;
    __SOPHIYA_YM_INIT__?: boolean;
  }
}

const RAW_ID = (import.meta as any).env?.VITE_YANDEX_METRIKA_ID || '';
export const YANDEX_METRIKA_ID = /^\d{5,12}$/.test(String(RAW_ID).trim())
  ? Number(String(RAW_ID).trim())
  : 0;

export function initYandexMetrika(): void {
  if (!YANDEX_METRIKA_ID || typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__SOPHIYA_YM_INIT__) return;
  window.__SOPHIYA_YM_INIT__ = true;

  (function (m: any, e: Document, t: string, r: string, i: string) {
    m[i] =
      m[i] ||
      function (...args: any[]) {
        (m[i].a = m[i].a || []).push(args);
      };
    m[i].l = Date.now();
    for (let j = 0; j < e.scripts.length; j++) {
      if (e.scripts[j].src === r) return;
    }
    const k = e.createElement(t) as HTMLScriptElement;
    const a = e.getElementsByTagName(t)[0];
    k.async = true;
    k.src = r;
    a?.parentNode?.insertBefore(k, a);
  })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

  window.ym?.(YANDEX_METRIKA_ID, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
    ecommerce: 'dataLayer',
  });
}

export type MetrikaGoal =
  |'view_bouquet'
  |'add_to_cart'
  |'open_cart'
  |'apply_promo'
  |'start_checkout'
  |'order_paid'
  |'order_cash'
  |'click_max'
  |'click_phone';

export function trackGoal(goal: MetrikaGoal, params?: Record<string, any>): void {
  if (!YANDEX_METRIKA_ID || typeof window === 'undefined') return;
  try {
    window.ym?.(YANDEX_METRIKA_ID, 'reachGoal', goal, params);
  } catch {}
}
