import React, { useState, useEffect } from 'react';
import { Phone, SlidersHorizontal, ShoppingCart, Search, ChevronRight, MessageSquare, Clock, MapPin, Sparkles, ShieldCheck, Truck, CreditCard, Camera, ArrowRight, Heart } from 'lucide-react';
import { Bouquet } from '../../types/figma-app';
import { FigmaReviewsSection } from './FigmaReviewsSection';
import { FigmaSeoSection } from '../seo/FigmaSeoSection';
import { FigmaMapSection } from './FigmaMapSection';
import { SeoRoute, formatShownCount } from '../../utils/routes';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';
import { BouquetCard } from '../catalog/BouquetCard';

interface FigmaCatalogScreenProps {
  bouquets: Bouquet[];
  onSelectBouquet: (bouquet: Bouquet) => void;
  onAddToCart: (bouquet: Bouquet, e: React.MouseEvent) => void;
  onOpenFilter: () => void;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  userDiscount?: number;
  onOpenCrm?: () => void;
  currentRoute: SeoRoute;
  onNavigate: (path: string) => void;
}

export const FigmaCatalogScreen: React.FC<FigmaCatalogScreenProps> = ({
  bouquets,
  onSelectBouquet,
  onAddToCart,
  onOpenFilter,
  activeCategory,
  onSelectCategory,
  userDiscount = 0,
  onOpenCrm,
  currentRoute,
  onNavigate,
}) => {
  const PAGE_SIZE = 12;
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [budgetPreset, setBudgetPreset] = useState<'all'|'up2500'|'up4000'|'up6000'|'from6000'>('all');
  const [sortOrder, setSortOrder] = useState<'default'|'price_asc'|'price_desc'>('default');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sophiya_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const isDeliveryPage = currentRoute.slug === 'dostavka';
  const isInfoPage = currentRoute.pageType === 'info' && !isDeliveryPage;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategory, searchQuery, onlyFavorites, budgetPreset, sortOrder, currentRoute.path]);

  const handleToggleFavorite = (bouquetId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(bouquetId)
        ? prev.filter((id) => id !== bouquetId)
        : [...prev, bouquetId];
      try {
        localStorage.setItem('sophiya_favorites', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const CATEGORY_ITEMS = [
    { label: 'Все', path: '/', category: 'Все' },
    { label: 'Новогодние композиции', path: '/novogodnie-kompozicii/', category: 'Новогодние композиции' },
    { label: 'Новогодние ёлки', path: '/', category: 'Новогодние ёлки' },
    { label: 'Подарочные наборы', path: '/', category: 'Подарочные наборы' },
    { label: 'Монобукеты', path: '/monobukety/', category: 'Монобукеты' },
    { label: 'Авторские', path: '/avtorskie-bukety/', category: 'Авторские' },
    { label: 'Цветы поштучно', path: '/', category: 'Цветы поштучно' },
    { label: 'Коробки', path: '/cvety-v-korobke/', category: 'Коробки' },
    { label: 'Корзины', path: '/korziny-cvetov/', category: 'Корзины' },
    { label: 'Шары', path: '/', category: 'Шары' },
    { label: 'Топперы', path: '/', category: 'Топперы' },
    { label: 'Мягкие игрушки', path: '/', category: 'Мягкие игрушки' },
    { label: 'Сладости', path: '/', category: 'Сладости' },
    { label: 'Комнатные растения', path: '/gorshechnye-rasteniya/', category: 'Комнатные растения' },
    { label: 'Розы', path: '/rozy/', category: 'Розы' },
    { label: 'Хризантемы', path: '/hrizantemy/', category: 'Хризантемы' },
  ];

  const BUDGET_PRESETS: Array<{ id: 'all'|'up2500'|'up4000'|'up6000'|'from6000'; label: string }> = [
    { id: 'all', label: 'Любой бюджет' },
    { id: 'up2500', label: 'до 2 500 ₽' },
    { id: 'up4000', label: 'до 4 000 ₽' },
    { id: 'up6000', label: 'до 6 000 ₽' },
    { id: 'from6000', label: 'от 6 000 ₽' },
  ];

  const displayedBouquets = bouquets
    .filter((b) => {
      if (onlyFavorites && !favoriteIds.includes(b.id)) return false;
      if (budgetPreset === 'up2500' && b.price > 2500) return false;
      if (budgetPreset === 'up4000' && b.price > 4000) return false;
      if (budgetPreset === 'up6000' && b.price > 6000) return false;
      if (budgetPreset === 'from6000' && b.price < 6000) return false;
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      return (
        b.title.toLowerCase().includes(query) ||
        b.description.toLowerCase().includes(query) ||
        b.characteristics.flowersCount.toLowerCase().includes(query)
      );
    })
    .slice()
    .sort((a, b) => {
      if (sortOrder === 'price_asc') return a.price - b.price;
      if (sortOrder === 'price_desc') return b.price - a.price;
      return 0;
    });

  const visibleBouquets = displayedBouquets.slice(0, visibleCount);
  const remainingCount = Math.max(0, displayedBouquets.length - visibleCount);

  return (
    <div className="min-h-screen bg-[#FAF7F5] pb-24 text-[#1C1215] font-sans">
      {/* 1. Mobile-only Top Brand Header */}
      <div className="md:hidden bg-[#922E3D] text-white pt-6 pb-4 px-5 sm:px-6 shadow-md border-b border-white/10">
        <div className="flex items-center justify-between gap-3">
          <div
            onClick={onOpenCrm}
            className="flex items-center cursor-pointer group"
            title="Салон цветов София (Панель управления)"
          >
            <img
              src="/logo-light.webp"
              alt="Салон цветов София"
              width={384}
              height={245}
              decoding="async"
              className="h-16 sm:h-20 w-auto object-contain group-active:scale-95 transition-transform"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:+79172563235"
              className="w-10 h-10 rounded-xl bg-white text-[#922E3D] shadow-md flex items-center justify-center hover:bg-white/95 active:scale-95 transition-colors"
              aria-label="Позвонить в салон"
              title="Позвонить: +7 (917) 256-32-35"
            >
              <Phone className="w-4 h-4 fill-[#922E3D]" />
            </a>

            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-[#1C1215] hover:bg-[#2C1A1F] text-[#E5C398] border border-white/15 shadow-md flex items-center justify-center active:scale-95 transition-colors"
              aria-label="Написать в MAX"
              title="Написать в MAX"
            >
              <MaxIcon className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>

      {/* 2. Breadcrumbs (Visible on non-root pages) */}
      {currentRoute.path !== '/' && (
        <nav
          aria-label="Хлебные крошки"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 text-xs text-[#7C636B] font-sans"
          itemScope
          itemType="https://schema.org/BreadcrumbList"
        >
          <ol className="flex items-center gap-2 list-none p-0 m-0">
            <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="flex items-center gap-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                itemProp="item"
                className="hover:text-[#922E3D] text-[#5C454C] transition-colors"
              >
                <span itemProp="name">Главная</span>
              </a>
              <meta itemProp="position" content="1" />
              <span className="text-[#A08890]">/</span>
            </li>
            <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="text-[#1C1215] font-semibold">
              <span itemProp="name">{currentRoute.breadcrumbLabel}</span>
              <meta itemProp="position" content="2" />
            </li>
          </ol>
        </nav>
      )}

      {/* 3. Primary Hero Banner: Single H1 Tag (Visible on ALL devices) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 w-full">
        <div
          className="relative overflow-hidden rounded-xl text-white p-6 sm:p-8 lg:p-12 shadow-xl border border-white/20"
          style={{ backgroundColor: '#8E2433' }}
        >
          {/* Macro Rose Petals Texture Background */}
          <img
            src="/rose-petals-dark.webp"
            alt=""
            aria-hidden="true"
            width={1376}
            height={768}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-20 mix-blend-luminosity select-none"
          />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-8">
            <div className="max-w-2xl space-y-4">
              {/* Micro-tag pill: "ФЛОРИСТИЧЕСКИЙ САЛОН" */}
              <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-[#FFE3E8] text-[11px] uppercase tracking-[0.25em] font-semibold"> {/* pill */}
                <span>Флористический салон</span>
              </div>

              {/* THE ONLY H1 ON THE ENTIRE PAGE - ALWAYS VISIBLE */}
              <h1 className="font-faberge text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-normal leading-tight tracking-normal text-white">
                {currentRoute.h1}
              </h1>

              {/* Guarantees Pills */}
              <div className="pt-2 flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs text-white/95">
                <span className="flex items-center gap-2 bg-white/15 hover:bg-white/20 border border-white/25 px-3.5 py-2 rounded-xl transition-colors">
                  <Clock className="w-3.5 h-3.5 text-[#E5C398]" />
                  <span>Доставка от 30 мин</span>
                </span>
                <a
                  href="https://yandex.ru/maps/org/sofiya/105599949171"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-white/15 hover:bg-white/20 border border-white/25 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                  title="Салон «София» на Яндекс Картах"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#E5C398]" />
                  <span>пр. Шинников, 13В</span>
                </a>
                <span className="flex items-center gap-2 bg-white/15 hover:bg-white/20 border border-white/25 px-3.5 py-2 rounded-xl transition-colors">
                  <Sparkles className="w-3.5 h-3.5 text-[#E5C398]" />
                  <span>Фото букета в MAX</span>
                </span>
              </div>
            </div>

            {/* Quick Contact & MAX Card - Frosted Velvet Glass with Gold Accent */}
            <div className="w-full lg:w-80 bg-[#5A1019]/90 border border-[#E5C398]/35 rounded-xl p-5 sm:p-6 shrink-0 text-center space-y-3 shadow-xl">
              <span className="text-[11px] uppercase tracking-[0.25em] text-[#E5C398] font-semibold block">
                Связь с шеф-флористом
              </span>

              <a
                href="tel:+79172563235"
                className="font-sans text-2xl text-white font-bold block hover:text-[#E5C398] transition-colors tracking-tight"
              >
                +7 (917) 256-32-35
              </a>

              <p className="text-xs text-[#FAF0F2]/85 font-light leading-relaxed">
                Индивидуальная сборка или подбор сортов по фото в MAX
              </p>

              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-[#E5C398]/45 font-medium text-xs transition-colors flex items-center justify-center gap-2 shadow-md active:scale-95"
              >
                <MaxIcon className="w-4 h-4" />
                <span>Написать в MAX</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3.2. Seasonal Holiday Notice (New Year pre-orders) */}
      {(currentRoute.path === '/' || isDeliveryPage || currentRoute.slug === 'novogodnie-kompozicii') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="rounded-xl bg-[#FDF2F4] border border-[#922E3D]/25 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#1C1215]">
            <div className="leading-relaxed">
              <strong className="text-[#922E3D]">Новогодние заказы на 30–31 декабря:</strong> принимаем предзаказы заранее, чтобы закрепить интервал доставки и наличие ели нобилис. Праздничный режим работы 31.12–01.01 уточняйте у флориста.
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <a href="tel:+79172563235" className="text-[#922E3D] font-semibold whitespace-nowrap hover:underline">
                +7 (917) 256-32-35
              </a>
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#922E3D] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#611720] transition-colors"
              >
                Уточнить в MAX
              </a>
            </div>
          </div>
        </section>
      )}

      {/* 3.5. Dedicated Delivery & Payment Page (/dostavka/) */}
      {isDeliveryPage && (
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 w-full space-y-6">
          {/* Delivery Zones & Tariffs */}
          <div className="bg-white rounded-xl border border-[#E5DDD9] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#922E3D]/10 text-[#922E3D] text-xs font-semibold">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Зоны и тарифы доставки</span>
                </div>
                <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold leading-tight">
                  Курьерская доставка по Нижнекамску
                </h2>
                <p className="text-xs sm:text-sm text-[#5C454C] max-w-2xl leading-relaxed">
                  Доставляем ежедневно с 08:00 до 21:00 в вертикальных аквабоксах с водой. В холодное время года используем защитную термоупаковку.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectCategory('Все');
                    onNavigate('/');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#922E3D] hover:bg-[#611720] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors shadow-sm"
                >
                  <span>Перейти в каталог</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={SALON_MAX_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#922E3D]/10 hover:bg-[#922E3D]/20 text-[#922E3D] border border-[#922E3D]/20 text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors"
                >
                  <MaxIcon className="w-4 h-4" />
                  <span>Уточнить в MAX</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="p-5 sm:p-6 rounded-xl bg-[#FAF7F5] border border-[#E5DDD9] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#922E3D] uppercase tracking-wider">Зона 1: Центр и мкр.</span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">30–60 мин</span>
                </div>
                <div className="text-xl font-bold text-[#1C1215]">
                  0 ₽ <span className="text-xs font-normal text-emerald-700">(бесплатно)</span>
                </div>
                <p className="text-xs text-[#5C454C] leading-relaxed">
                  Пр. Шинников, Мира, Строителей, Сююмбике, Химиков, ул. Баки Урманче, Чулман, Табеева и все жилые микрорайоны.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-xl bg-[#FAF7F5] border border-[#E5DDD9] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#922E3D] uppercase tracking-wider">Зона 2: Пригород</span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#922E3D]/10 text-[#922E3D]">45–75 мин</span>
                </div>
                <div className="text-xl font-bold text-[#1C1215]">
                  400 ₽ <span className="text-xs font-normal text-[#7C636B]">(фиксированно)</span>
                </div>
                <p className="text-xs text-[#5C454C] leading-relaxed">
                  Красный Ключ, Большое и Нижнее Афанасово, Дмитриевка, Ильинка. Бережное вручение получателю лично в руки.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-xl bg-[#FAF7F5] border border-[#E5DDD9] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#922E3D] uppercase tracking-wider">Зона 3: Промзона</span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800">К точному часу</span>
                </div>
                <div className="text-xl font-bold text-[#1C1215]">
                  400 ₽ <span className="text-xs font-normal text-[#7C636B]">(фиксированно)</span>
                </div>
                <p className="text-xs text-[#5C454C] leading-relaxed">
                  БСИ, проходные ПАО «Нижнекамскнефтехим», ТАНЕКО, ТАИФ-НК: доставим к окончанию смены или к мероприятию.
                </p>
              </div>
            </div>
          </div>

          {/* Key Service Conditions: Pickup, Photo Control, Hours, Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[#E5DDD9] p-5 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Самовывоз — бесплатно</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Салон на пр. Шинников, 13В открыт ежедневно с 08:00 до 21:00. Соберём букет к вашему приезду.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DDD9] p-5 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Фотоотчёт в MAX до выезда</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Перед передачей курьеру флорист отправляет реальное фото собранной композиции на согласование.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DDD9] p-5 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Срочно от 30 минут</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Также доставляем к точному времени или инкогнито — без звонка получателю, по согласованию с вами.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DDD9] p-5 shadow-sm space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Удобная оплата</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Онлайн картой или по СБП, наличными/картой в салоне, а также по счёту для корпоративных клиентов.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3.5. Info / Legal Document Narrative Block */}
      {currentRoute.pageType === 'info' && !isDeliveryPage && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 w-full">
          <div className="space-y-5 bg-white rounded-xl border border-[#E5DDD9] p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#922E3D]/10 text-[#922E3D] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{currentRoute.breadcrumbLabel}</span>
              </div>
              <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold leading-tight">
                {currentRoute.introHeading}
              </h2>
            </div>
            <div className="space-y-3 text-xs sm:text-sm text-[#5C454C] leading-relaxed max-w-4xl">
              {currentRoute.introText.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
            <div className="pt-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectCategory('Все');
                  onNavigate('/');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#922E3D] hover:bg-[#611720] text-white text-xs sm:text-sm font-medium transition-colors shadow-sm"
              >
                <span>Перейти в каталог букетов</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      )}

      {!isDeliveryPage && !isInfoPage && (
        <>
      {/* 4. Filter & Category Bar with Real Canonical Links */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-4 border-b border-[#E5DDD9]">
          {/* Category Tabs (PillNav Style) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1 scroll-smooth">
            {CATEGORY_ITEMS.map((item) => {
              const isActive =
                currentRoute.path === '/'
                  ? item.category === activeCategory
                  : item.path === currentRoute.path ||
                    (activeCategory !== 'Все' && item.category === activeCategory);
              return (
                <a
                  key={item.category}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                    onSelectCategory(item.category);
                  }}
                  className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors shrink-0 whitespace-nowrap active:scale-95 ${
                    isActive
                      ? 'bg-[#922E3D] text-white shadow-sm font-semibold'
                      : 'bg-white hover:bg-[#FAF7F5] text-[#5C454C] hover:text-[#1C1215] border border-[#E5DDD9] hover:border-[#922E3D] shadow-sm'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Search Input & Filter Button */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A08890]" />
              <input
                type="text"
                placeholder="Поиск букета..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-[#E5DDD9] text-xs sm:text-sm focus:outline-none focus:border-[#922E3D] transition-colors shadow-sm"
              />
            </div>

            <button
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl border transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-medium shrink-0 cursor-pointer shadow-sm active:scale-95 ${
                onlyFavorites
                  ? 'bg-[#922E3D] text-white border-[#922E3D]'
                  : 'bg-white border-[#E5DDD9] text-[#5C454C] hover:text-[#922E3D] hover:border-[#922E3D]'
              }`}
              title="Показать избранные букеты"
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : ''}`} />
              <span className="hidden sm:inline">Избранное</span>
              {favoriteIds.length > 0 && (
                <span className={`text-[11px] font-bold ${onlyFavorites ? 'text-white/90' : 'text-[#922E3D]'}`}>
                  {favoriteIds.length}
                </span>
              )}
            </button>

            <button
              onClick={onOpenFilter}
              className="px-4 py-2 rounded-xl bg-white border border-[#E5DDD9] text-[#5C454C] hover:text-[#922E3D] hover:border-[#922E3D] transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-medium shrink-0 cursor-pointer shadow-sm active:scale-95"
              title="Открыть фильтры"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Фильтры</span>
            </button>
          </div>
        </div>

        {/* Quick Budget Chips & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {BUDGET_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setBudgetPreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                  budgetPreset === preset.id
                    ? 'bg-[#6C1E26] text-white border-[#6C1E26]'
                    : 'bg-white text-[#5C454C] border-[#E5DDD9] hover:border-[#922E3D] hover:text-[#1C1215]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="catalog-sort" className="text-[11px] text-[#7C636B] hidden sm:inline">
              Сортировка:
            </label>
            <select
              id="catalog-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'default'|'price_asc'|'price_desc')}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#E5DDD9] text-xs font-medium text-[#1C1215] focus:outline-none focus:border-[#922E3D] cursor-pointer"
            >
              <option value="default">По умолчанию</option>
              <option value="price_asc">Сначала дешевле</option>
              <option value="price_desc">Сначала дороже</option>
            </select>
          </div>
        </div>
      </div>

      {/* 6. Bouquets Catalog Grid */}
      {(() => {
        const activeLabel =
          activeCategory !== 'Все' ? activeCategory : currentRoute.breadcrumbLabel;
        const headingText =
          activeCategory !== 'Все'
            ? `Каталог: ${activeCategory}`
            : currentRoute.path === '/'
              ? 'Каталог букетов'
              : `Каталог: ${currentRoute.breadcrumbLabel}`;
        return (
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-8">
        <div className="flex items-baseline justify-between mb-6 pb-2 border-b border-[#E5DDD9]">
          <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold tracking-tight">
            {headingText}
          </h2>
          <span className="text-xs text-[#7C636B] font-light">
            {formatShownCount(displayedBouquets.length)}
          </span>
        </div>

        {displayedBouquets.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-xl border border-[#E5DDD9] p-8 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#922E3D]/10 flex items-center justify-center text-[#922E3D] mb-4">
              <Sparkles className="w-6 h-6 text-[#922E3D]" />
            </div>
            <h3 className="font-sans text-xl sm:text-2xl text-[#1C1215] font-semibold mb-2">
              Позиции в категории «{activeLabel}» собираются под заказ
            </h3>
            <p className="text-xs sm:text-sm text-[#7C636B] font-light max-w-md mx-auto mb-6 leading-relaxed">
              Наши шеф-флористы соберут букет или композицию из свежей поставки с обязательным фотоотчетом в MAX перед передачей курьеру.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#922E3D]/10 hover:bg-[#922E3D]/20 text-[#922E3D] border border-[#922E3D]/20 text-xs font-medium flex items-center justify-center gap-2 shadow transition-colors"
              >
                <MaxIcon className="w-4 h-4" />
                <span>Написать в MAX</span>
              </a>
              <button
                onClick={() => {
                  setSearchQuery('');
                  onSelectCategory('Все');
                  onNavigate('/');
                }}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#FAF7F5] hover:bg-[#E5DDD9] text-[#1C1215] border border-[#E5DDD9] text-xs font-medium cursor-pointer"
              >
                Посмотреть весь каталог
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {visibleBouquets.map((bouquet, idx) => (
                <BouquetCard
                  key={bouquet.id}
                  bouquet={bouquet}
                  userDiscount={userDiscount}
                  isLcpPriority={idx === 0}
                  eager={idx < 4}
                  isFavorite={favoriteIds.includes(bouquet.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onSelectBouquet={onSelectBouquet}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>

            {remainingCount > 0 && (
              <div className="pt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="w-full max-w-md py-3.5 px-6 rounded-xl bg-white hover:bg-[#EFE7E3] border border-[#E5DDD9] text-[#1C1215] text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer active:scale-95"
                >
                  Показать ещё ({Math.min(PAGE_SIZE, remainingCount)} из {remainingCount})
                </button>
              </div>
            )}
          </>
        )}
      </div>
        );
      })()}
        </>
      )}

      {/* 7. Rotating Reviews Section */}
      <FigmaReviewsSection />

      {/* 8. Local SEO & Trust Features Section */}
      <FigmaSeoSection currentRoute={currentRoute} />

      {/* 9. Interactive Salon Map Section (Yandex Maps) */}
      <FigmaMapSection />
    </div>
  );
};
