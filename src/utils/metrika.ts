/**
 * Yandex.Metrika integration helper (152-FZ compliant Russian analytics).
 *
 * - Set VITE_YANDEX_METRIKA_ID in .env / GitHub Secrets to activate automatically.
 * - Lazy-loads tag.js only after user consent AND first interaction (or 3.5s idle).
 * - Captures UTM/yclid attribution into sessionStorage for order analytics.
 */

declare global {
  interface Window {
    ym?: (...args: any[]) => void;
    __SOPHIYA_YM_INIT__?: boolean;
    __SOPHIYA_YM_LISTENERS__?: boolean;
  }
}

const DEFAULT_METRIKA_ID = '106858762';
const RAW_ID = (import.meta as any).env?.VITE_YANDEX_METRIKA_ID || DEFAULT_METRIKA_ID;
export const YANDEX_METRIKA_ID = /^\d{5,12}$/.test(String(RAW_ID).trim())
  ? Number(String(RAW_ID).trim())
  : 0;

const CONSENT_STORE_ID = 'sophiya_cookie_consent_v1';
const UTM_STORE_ID = 'sophiya_utm_v1';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];

export function captureUtmParams(): void {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const val = params.get(key);
      if (val) found[key] = val.slice(0, 120);
    }
    if (Object.keys(found).length > 0) {
      const existing = getStoredUtmParams();
      window.sessionStorage.setItem(UTM_STORE_ID, JSON.stringify({ ...existing, ...found }));
    }
  } catch {}
}

export function getStoredUtmParams(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORE_ID);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function hasCookieConsent(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_STORE_ID) === 'accepted';
  } catch {
    return false;
  }
}

function loadMetrikaScript(): void {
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

let clickTrackingBound = false;

export function initYandexMetrika(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!clickTrackingBound) {
    clickTrackingBound = true;
    document.addEventListener(
      'click',
      (ev) => {
        const target = ev.target as HTMLElement | null;
        const link = target?.closest?.('a[href]') as HTMLAnchorElement | null;
        if (!link) return;
        const href = link.getAttribute('href') || '';
        if (href.startsWith('tel:')) {
          trackGoal('phone_click');
          trackGoal('click_phone');
        } else if (href.includes('max.ru/')) {
          trackGoal('max_click');
          trackGoal('click_max');
        }
      },
      { passive: true }
    );
  }
  if (!YANDEX_METRIKA_ID) return;
  if (!hasCookieConsent()) return;
  if (window.__SOPHIYA_YM_INIT__ || window.__SOPHIYA_YM_LISTENERS__) return;
  window.__SOPHIYA_YM_LISTENERS__ = true;

  const events = ['pointerdown', 'scroll', 'keydown', 'touchstart'];
  let timer = 0;

  const trigger = () => {
    events.forEach((ev) => window.removeEventListener(ev, trigger));
    if (timer) window.clearTimeout(timer);
    loadMetrikaScript();
  };

  events.forEach((ev) => window.addEventListener(ev, trigger, { passive: true, once: true }));
  timer = window.setTimeout(trigger, 3500);
}

export function activateMetrikaOnConsent(): void {
  loadMetrikaScript();
}

export type MetrikaGoal =
  |'view_bouquet'
  |'add_to_cart'
  |'open_cart'
  |'apply_promo'
  |'start_checkout'
  |'order_submit'
  |'order_paid'
  |'order_cash'
  |'phone_click'
  |'click_phone'
  |'max_click'
  |'click_max';

export function trackGoal(goal: MetrikaGoal, params?: Record<string, any>): void {
  if (!YANDEX_METRIKA_ID || typeof window === 'undefined' || !hasCookieConsent()) return;
  try {
    const utm = getStoredUtmParams();
    const payload = Object.keys(utm).length > 0 ? { ...utm, ...(params || {}) } : params;
    window.ym?.(YANDEX_METRIKA_ID, 'reachGoal', goal, payload);
  } catch {}
}
