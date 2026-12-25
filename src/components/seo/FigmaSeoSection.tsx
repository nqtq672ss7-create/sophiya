import React, { useState, useEffect, useCallback } from 'react';
import { Truck, ShieldCheck, Heart, Sparkles, MapPin, Clock, Droplets, Calendar, Flower2, Check, Plus, Minus, Phone, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { SeoRoute, getRouteByPath } from '../../utils/routes';
import { SALON_MAX_URL } from '../../config/contacts';
import { getApiUrl } from '../../config/api';

interface FigmaSeoSectionProps {
  currentRoute?: SeoRoute;
}

export const FigmaSeoSection: React.FC<FigmaSeoSectionProps> = ({ currentRoute: propRoute }) => {
  const [pathname, setPathname] = useState(() => (typeof window !== 'undefined' ? window.location.pathname : '/'));
  const [openAccordion, setOpenAccordion] = useState<number>(-1);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbComment, setCbComment] = useState('');
  const [cbWebsite, setCbWebsite] = useState('');
  const [cbChallenge, setCbChallenge] = useState<{ token: string; question: string }|null>(null);
  const [cbCaptchaAnswer, setCbCaptchaAnswer] = useState('');
  const [cbAgreed, setCbAgreed] = useState(false);
  const [cbStatus, setCbStatus] = useState<'idle'|'sending'|'sent'|'error'>('idle');
  const [cbError, setCbError] = useState('');

  const loadCallbackChallenge = useCallback(async () => {
    try {
      const res = await fetch(getApiUrl('/api/callback?challenge=1'));
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.token && data?.question) {
        setCbChallenge({ token: String(data.token), question: String(data.question) });
        setCbCaptchaAnswer('');
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadCallbackChallenge();
  }, [loadCallbackChallenge]);

  useEffect(() => {
    if (propRoute) return;
    const handleLocationChange = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, [propRoute]);

  const currentRoute = propRoute || getRouteByPath(pathname);
  const isDeliveryPage = currentRoute?.slug === 'dostavka';
  const isOccasionPage = currentRoute?.pageType === 'occasion';
  const isCategorySubpage = currentRoute?.pageType === 'category' && currentRoute.path !== '/';
  const isInfoPage = currentRoute?.pageType === 'info' && !isDeliveryPage;

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cbStatus === 'sending') return;
    const digits = cbPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setCbStatus('error');
      setCbError('Укажите корректный номер телефона для обратного звонка.');
      return;
    }
    if (!cbAgreed) {
      setCbStatus('error');
      setCbError('Подтвердите согласие на обработку персональных данных.');
      return;
    }
    if (!cbChallenge?.token) {
      setCbStatus('error');
      setCbError('Проверка от роботов загружается, нажмите кнопку ещё раз.');
      loadCallbackChallenge();
      return;
    }
    if (!cbCaptchaAnswer.trim()) {
      setCbStatus('error');
      setCbError('Введите ответ на проверочный пример.');
      return;
    }
    setCbError('');
    setCbStatus('sending');

    try {
      const res = await fetch(getApiUrl('/api/callback'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cbName.trim(),
          phone: cbPhone.trim(),
          comment: cbComment.trim(),
          consent: true,
          website: cbWebsite,
          honeypot: cbWebsite,
          captchaToken: cbChallenge.token,
          captchaAnswer: cbCaptchaAnswer.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось отправить заявку. Позвоните нам: +7 (917) 256-32-35.');
      }
      setCbStatus('sent');
      setCbCaptchaAnswer('');
      loadCallbackChallenge();
    } catch (err: any) {
      setCbStatus('error');
      setCbError(err?.message || 'Ошибка соединения. Позвоните нам по номеру +7 (917) 256-32-35.');
      loadCallbackChallenge();
    }
  };

  const featureHighlights = [
    {
      metric: '30',
      unit: 'мин',
      badge: 'Аквабокс',
      title: 'Доставка от 30 минут',
      description: 'По Нижнекамску 0 ₽, в аквабоксе с водой.',
      Icon: Truck,
    },
    {
      metric: '100%',
      unit: 'фото',
      badge: 'В MAX',
      title: 'Фото до отправки',
      description: 'Присылаем снимок готового букета до курьера.',
      Icon: ShieldCheck,
    },
    {
      metric: 'Декор',
      unit: '',
      badge: 'Упаковка',
      title: 'Стильное оформление',
      description: 'Матовая корейская плёнка и атласные ленты.',
      Icon: Heart,
    },
    {
      metric: '10–14',
      unit: 'дней',
      badge: 'Chrysal',
      title: 'Стойкие цветы',
      description: 'Свежие поставки каждые 2–3 дня + подкормка.',
      Icon: Sparkles,
    },
  ];

  return (
    <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 mt-14 font-sans text-[#1C1215]">
      {/* 1. Feature Highlights (Sculpted Airy Bento Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-10">
        {featureHighlights.map(({ metric, unit, title, description, Icon }) => (
          <div
            key={title}
            className="bg-white rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1215] leading-none">
                  {metric}
                </span>
                {unit && <span className="text-xs font-semibold text-[#922E3D]">{unit}</span>}
              </div>
              <div className="w-9 h-9 rounded-[999px] bg-[#F8E7EA] text-[#922E3D] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div>
              <h3 className="font-sans text-sm text-[#1C1215] font-semibold mb-1">
                {title}
              </h3>
              <p className="text-xs text-[#6E565E] font-normal leading-relaxed">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 3. Main Narrative: Category Subpage or Occasion Page Context */}
      {(isOccasionPage || isCategorySubpage) && currentRoute && (
        <div className="space-y-5 bg-white rounded-[20px] p-6 sm:p-8 lg:p-10 mb-12">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#922E3D]/10 text-[#922E3D] text-xs font-semibold">
              {isOccasionPage ? <Calendar className="w-3.5 h-3.5" /> : <Flower2 className="w-3.5 h-3.5" />}
              <span>{isOccasionPage ? `Повод: ${currentRoute.breadcrumbLabel}` : currentRoute.breadcrumbLabel}</span>
            </div>
            <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold leading-tight">
              {currentRoute.introHeading}
            </h2>
          </div>
          <div className="space-y-3 text-xs sm:text-sm text-[#5C454C] leading-relaxed max-w-4xl">
            {currentRoute.introText.map((p: string, idx: number) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </div>
      )}

      {/* 4. Delivery & FAQ Bento Split */}
      {!isDeliveryPage && !isOccasionPage && !isCategorySubpage && !isInfoPage && (
        <div className="mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Burgundy Logistics Card */}
            <div className="lg:col-span-5 bg-[#781F2A] text-white rounded-[24px] p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8D5B7]">
                    Доставка по Нижнекамску
                  </span>
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-[999px] bg-white/15 text-[#F6E6CE]">
                    08:00 – 21:00
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-semibold text-white leading-snug mb-2">
                  Привезём за 30–60 минут
                </h3>
                <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                  Бесплатная доставка по городу (0 ₽). Перед выездом курьера пришлём реальное фото букета в MAX.
                </p>
              </div>

              <div className="bg-black/20 rounded-[18px] p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Центр и жилые микрорайоны</div>
                    <div className="text-[11px] text-white/70 mt-0.5">Шинников, Мира, Строителей, Сююмбике, Химиков</div>
                  </div>
                  <span className="font-bold text-[#F6E6CE] shrink-0">0 ₽</span>
                </div>

                <div className="h-px bg-white/10" />

                <div className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Пригородные посёлки</div>
                    <div className="text-[11px] text-white/70 mt-0.5">Красный Ключ, Большое и Нижнее Афанасово</div>
                  </div>
                  <span className="font-bold text-[#F6E6CE] shrink-0">400 ₽</span>
                </div>

                <div className="h-px bg-white/10" />

                <div className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Промзона и предприятия</div>
                    <div className="text-[11px] text-white/70 mt-0.5">БСИ, ТАНЕКО, НКНХ, ТАИФ-НК к точному часу</div>
                  </div>
                  <span className="font-bold text-[#F6E6CE] shrink-0">400 ₽</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#F6E6CE] font-medium">
                <Check className="w-4 h-4 shrink-0" />
                <span>Бережная доставка в аквабоксе с водой</span>
              </div>
            </div>

            {/* Right: Borderless Airy FAQ Accordion */}
            <div className="lg:col-span-7 flex flex-col gap-3 justify-between">
              {/* Accordion Item 1: Occasions */}
              <div
                className={`rounded-[22px] transition-colors ${
                  openAccordion === 0 ? 'bg-white' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 0 ? -1 : 0)}
                  className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-[999px] bg-[#F8E7EA] text-[#922E3D] flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <span className="font-sans text-sm sm:text-[15px] font-semibold text-[#1C1215]">
                      Букеты под любые поводы и события
                    </span>
                  </div>
                  <span className="w-8 h-8 rounded-[999px] bg-[#FAF7F5] text-[#922E3D] flex items-center justify-center shrink-0">
                    {openAccordion === 0 ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>
                {openAccordion === 0 && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 space-y-2.5 text-xs sm:text-[13px] text-[#5C454C] leading-relaxed">
                    <p>
                      <strong className="text-[#1C1215]">День рождения и юбилей:</strong> пышные сеты с французскими розами, гортензиями, а также монобукеты из 25, 51 или 101 розы.
                    </p>
                    <p>
                      <strong className="text-[#1C1215]">Свадьба и поздравление:</strong> букеты невесты, бутоньерки жениха и подарочные шляпные коробки в светлой пастельной гамме.
                    </p>
                    <p>
                      <strong className="text-[#1C1215]">8 Марта и 14 Февраля:</strong> сортовые тюльпаны, мимоза, алые эквадорские розы Explorer и Red Naomi с фирменной открыткой.
                    </p>
                  </div>
                )}
              </div>

              {/* Accordion Item 2: Care Guide */}
              <div className="rounded-[22px] bg-white transition-colors">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 1 ? -1 : 1)}
                  className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-[999px] bg-[#F8E7EA] text-[#922E3D] flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </div>
                    <span className="font-sans text-sm sm:text-[15px] font-semibold text-[#1C1215]">
                      Памятка по уходу за срезанными цветами
                    </span>
                  </div>
                  <span className="w-8 h-8 rounded-[999px] bg-[#FAF7F5] text-[#922E3D] flex items-center justify-center shrink-0">
                    {openAccordion === 1 ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>
                {openAccordion === 1 && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 space-y-2.5 text-xs sm:text-[13px] text-[#5C454C] leading-relaxed">
                    <p>
                      <strong className="text-[#922E3D]">1. Косой срез под 45°:</strong> срежьте стебли на 1,5–2 см острым ножом перед постановкой в воду.
                    </p>
                    <p>
                      <strong className="text-[#922E3D]">2. Чистая вода и Chrysal:</strong> используйте прохладную воду и пакетик подкормки Chrysal, прилагаемый в подарок.
                    </p>
                    <p>
                      <strong className="text-[#922E3D]">3. Снятие нижних листьев:</strong> удалите листву, попадающую в воду, чтобы вода оставалась прозрачной.
                    </p>
                  </div>
                )}
              </div>

              {/* Accordion Item 3: Custom Photo Order */}
              <div className="rounded-[22px] bg-white transition-colors">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 2 ? -1 : 2)}
                  className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-[999px] bg-[#F8E7EA] text-[#922E3D] flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="font-sans text-sm sm:text-[15px] font-semibold text-[#1C1215]">
                      Как заказать индивидуальную сборку по фото?
                    </span>
                  </div>
                  <span className="w-8 h-8 rounded-[999px] bg-[#FAF7F5] text-[#922E3D] flex items-center justify-center shrink-0">
                    {openAccordion === 2 ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>
                {openAccordion === 2 && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 space-y-2.5 text-xs sm:text-[13px] text-[#5C454C] leading-relaxed">
                    <p>
                      Пришлите понравившийся пример букета или назовите бюджет в{' '}
                      <a href={SALON_MAX_URL} target="_blank" rel="noopener noreferrer" className="text-[#922E3D] font-semibold underline">
                        чат MAX
                      </a>{' '}
                      или по телефону{' '}
                      <a href="tel:+79172563235" className="text-[#922E3D] font-semibold underline">
                        +7 (917) 256-32-35
                      </a>
                      .
                    </p>
                    <p>
                      Шеф-флорист подберёт свежие цветы из сегодняшней поставки, соберёт композицию и пришлёт фото для согласования до выезда курьера.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Quick Callback / Bouquet Request Bento Split */}
      <div id="quick-request" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch mt-8">
        {/* Left: Editorial Blush Card with Studio Bouquet */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-[24px] bg-[#F8E7EA] p-7 sm:p-8 flex flex-col justify-between gap-6 min-h-[260px]">
          <div className="relative z-10 max-w-[78%] space-y-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-[999px] bg-white text-[11px] font-semibold text-[#922E3D]">
              Ответ за 5–10 минут
            </span>
            <h2 className="font-sans text-2xl sm:text-[26px] text-[#1C1215] font-semibold leading-tight tracking-tight">
              Подобрать букет или заказать звонок
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#5C454C] leading-relaxed">
              Оставьте номер, флорист перезвонит и предложит свежие цветы из наличия под ваш бюджет.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <a
              href="tel:+79172563235"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-[999px] bg-white hover:bg-[#FAF7F5] text-[#1C1215] text-xs font-semibold transition-colors"
            >
              <span>+7 (917) 256-32-35</span>
            </a>
          </div>

          <img
            src="/categories/author.webp"
            alt=""
            aria-hidden="true"
            width={220}
            height={220}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute -right-4 -bottom-10 w-44 h-44 sm:w-52 sm:h-52 object-contain"
          />
        </div>

        {/* Right: Clean White Form Card */}
        <div className="lg:col-span-7 bg-white rounded-[24px] p-6 sm:p-8 flex flex-col justify-center">
          {cbStatus === 'sent' ? (
            <div className="p-6 rounded-[20px] bg-emerald-50 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Заявка отправлена флористу!</span>
              </div>
              <p className="text-xs text-emerald-900/85 leading-relaxed">
                Мы получили ваш номер и перезвоним в течение 5–10 минут (в часы работы салона 08:00–21:00). Если вопрос срочный, напишите нам в MAX или позвоните по номеру{' '}
                <a href="tel:+79172563235" className="font-semibold underline">
                  +7 (917) 256-32-35
                </a>.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={SALON_MAX_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-[999px] bg-[#922E3D] text-white text-xs font-semibold transition-colors"
                >
                  Написать в MAX
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setCbStatus('idle');
                    setCbComment('');
                    loadCallbackChallenge();
                  }}
                  className="px-4 py-2 rounded-[999px] bg-white text-emerald-900 text-xs font-medium cursor-pointer"
                >
                  Отправить ещё одну заявку
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCallbackSubmit} className="relative space-y-3.5 ym-hide-content">
              <div
                aria-hidden="true"
                className="absolute -left-[9999px] w-px h-px overflow-hidden opacity-0 pointer-events-none"
              >
                <label htmlFor="cb-website">Ваш сайт</label>
                <input
                  id="cb-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={cbWebsite}
                  onChange={(e) => setCbWebsite(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cb-name" className="block text-[11.5px] font-medium text-[#6E565E] mb-1.5 pl-1">
                    Ваше имя
                  </label>
                  <input
                    id="cb-name"
                    type="text"
                    value={cbName}
                    onChange={(e) => setCbName(e.target.value)}
                    placeholder="Например, Анна"
                    className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F5] text-xs sm:text-sm text-[#1C1215] placeholder:text-[#A08890] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                </div>
                <div>
                  <label htmlFor="cb-phone" className="block text-[11.5px] font-medium text-[#6E565E] mb-1.5 pl-1">
                    Телефон <span className="text-[#922E3D]">*</span>
                  </label>
                  <input
                    id="cb-phone"
                    type="tel"
                    required
                    value={cbPhone}
                    onChange={(e) => setCbPhone(e.target.value)}
                    placeholder="+7 (917) ___-__-__"
                    className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F5] text-xs sm:text-sm text-[#1C1215] placeholder:text-[#A08890] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cb-comment" className="block text-[11.5px] font-medium text-[#6E565E] mb-1.5 pl-1">
                  Повод, бюджет или пожелания по цветам
                </label>
                <input
                  id="cb-comment"
                  type="text"
                  value={cbComment}
                  onChange={(e) => setCbComment(e.target.value)}
                  placeholder="Например: розы до 4 000 ₽ на день рождения к 18:00"
                  className="w-full h-11 px-4 rounded-[16px] bg-[#FAF7F5] text-xs sm:text-sm text-[#1C1215] placeholder:text-[#A08890] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                />
              </div>
              <div className="px-4 py-2.5 rounded-[16px] bg-[#FAF7F5] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-[#1C1215]">
                  <ShieldCheck className="w-4 h-4 text-[#922E3D] shrink-0" />
                  <label htmlFor="cb-captcha" className="font-medium">
                    {cbChallenge ? cbChallenge.question : 'Загрузка проверки...'}
                  </label>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    id="cb-captcha"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    value={cbCaptchaAnswer}
                    onChange={(e) => setCbCaptchaAnswer(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder="Ответ"
                    className="w-20 h-8 px-3 rounded-[999px] bg-white text-xs sm:text-sm text-center font-semibold text-[#1C1215] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                  <button
                    type="button"
                    onClick={loadCallbackChallenge}
                    title="Обновить пример"
                    aria-label="Обновить пример"
                    className="w-8 h-8 rounded-[999px] bg-white text-[#5C454C] hover:text-[#922E3D] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {cbError && (
                <p className="text-xs text-[#922E3D] font-medium pl-1">{cbError}</p>
              )}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-start gap-2 text-[11px] text-[#6E565E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cbAgreed}
                    onChange={(e) => setCbAgreed(e.target.checked)}
                    className="mt-0.5 accent-[#922E3D]"
                  />
                  <span>
                    Даю{' '}
                    <a href="/soglasie/" target="_blank" rel="noopener noreferrer" className="text-[#922E3D] underline">
                      согласие на обработку ПДн
                    </a>{' '}
                    и ознакомлен с{' '}
                    <a href="/privacy/" target="_blank" rel="noopener noreferrer" className="text-[#922E3D] underline">
                      политикой 152-ФЗ
                    </a>
                  </span>
                </label>
                <button
                  disabled={cbStatus === 'sending'}
                  className="h-11 px-6 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer active:scale-95 shrink-0 inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {cbStatus === 'sending' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{cbStatus === 'sending' ? 'Отправка...' : 'Заказать звонок'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
