import React, { useState, useEffect, useMemo } from 'react';
import { Phone, SlidersHorizontal, ShoppingCart, Search, ChevronRight, ChevronDown, MessageSquare, Clock, MapPin, Sparkles, ShieldCheck, Truck, CreditCard, Camera, ArrowRight, Heart, Snowflake } from 'lucide-react';
import { Bouquet } from '../../types/figma-app';
import { FigmaReviewsSection } from './FigmaReviewsSection';
import { FigmaSeoSection } from '../seo/FigmaSeoSection';
import { FigmaMapSection } from './FigmaMapSection';
import { SeoRoute, formatShownCount } from '../../utils/routes';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';
import { BouquetCard } from '../catalog/BouquetCard';
import { CategoryCarousel, CategoryCarouselItem } from '../catalog/CategoryCarousel';
import { WinterSnowfall } from '../common/WinterSnowfall';

interface FigmaCatalogScreenProps {
  bouquets: Bouquet[];
  allBouquets?: Bouquet[];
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
  allBouquets,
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
  const PAGE_SIZE = 15;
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

  const CATEGORY_DEFS = [
    { label: 'Все букеты', path: '/', category: 'Все', image: '/categories/all.webp', alwaysShow: true },
    { label: 'Новогодние', path: '/novogodnie-kompozicii/', category: 'Новогодние композиции', image: '/categories/newyear.webp' },
    { label: 'Авторские', path: '/avtorskie-bukety/', category: 'Авторские', image: '/categories/author.webp' },
    { label: 'Монобукеты', path: '/monobukety/', category: 'Монобукеты', image: '/categories/mono.webp' },
    { label: 'Розы', path: '/rozy/', category: 'Розы', image: '/categories/roses.webp', keyword: /роз/i },
    { label: 'Корзины', path: '/korziny-cvetov/', category: 'Корзины', image: '/categories/baskets.webp', shallowCrop: true },
    { label: 'В коробке', path: '/cvety-v-korobke/', category: 'Коробки', image: '/categories/boxes.webp', shallowCrop: true },
    { label: 'Хризантемы', path: '/hrizantemy/', category: 'Хризантемы', image: '/categories/chrysanthemums.webp', keyword: /хризантем/i },
    { label: 'Мягкие игрушки', path: '/', category: 'Мягкие игрушки', image: '/categories/toys.webp', shallowCrop: true },
    { label: 'Шары', path: '/', category: 'Шары', image: '/categories/balloons.webp', shallowCrop: true },
    { label: 'Поштучно', path: '/', category: 'Цветы поштучно', image: '/categories/single.webp', shallowCrop: true },
    { label: 'Комнатные', path: '/gorshechnye-rasteniya/', category: 'Комнатные растения', image: '/categories/plants.webp', shallowCrop: true },
    { label: 'Новогодние ёлки', path: '/', category: 'Новогодние ёлки', image: '/categories/newyear.webp' },
    { label: 'Подарочные наборы', path: '/', category: 'Подарочные наборы', image: '/categories/boxes.webp', shallowCrop: true },
    { label: 'Сладости', path: '/', category: 'Сладости', image: '/categories/other.webp', shallowCrop: true },
    { label: 'Топперы', path: '/', category: 'Топперы', image: '/categories/other.webp', shallowCrop: true },
    { label: 'Другое', path: '/', category: 'Другое', image: '/categories/other.webp', alwaysShow: true, shallowCrop: true },
  ];

  const sourceBouquets = allBouquets && allBouquets.length > 0 ? allBouquets : bouquets;

  const categoryCarouselItems: CategoryCarouselItem[] = useMemo(() => {
    const items: CategoryCarouselItem[] = [];
    for (const def of CATEGORY_DEFS) {
      let matching: Bouquet[];
      if (def.category === 'Все') {
        matching = sourceBouquets;
      } else if (def.category === 'Другое') {
        const coreFlowerCats = new Set([
          'Авторские',
          'Монобукеты',
          'Корзины',
          'Коробки',
          'Новогодние композиции',
          'Новогодние ёлки',
        ]);
        matching = sourceBouquets.filter((b) => !coreFlowerCats.has(b.category));
      } else if (def.keyword) {
        matching = sourceBouquets.filter(
          (b) =>
            b.category === def.category ||
            def.keyword!.test(b.title) ||
            def.keyword!.test(b.description || '')
        );
      } else {
        matching = sourceBouquets.filter((b) => b.category === def.category);
      }

      if (!def.alwaysShow && matching.length === 0 && def.category !== activeCategory) {
        continue;
      }

      items.push({
        label: def.label,
        path: def.path,
        category: def.category,
        image: def.image,
        count: matching.length,
        shallowCrop: def.shallowCrop,
      });
    }
    return items;
  }, [sourceBouquets, activeCategory]);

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
      {/* 1. Mobile-only Top Brand Header (Airy White Style Matching Desktop) */}
      <div className="md:hidden bg-[#FAF7F5] text-[#1C1215] pt-3 pb-1 px-4">
        <div className="flex items-center justify-between gap-3">
          <div
            onClick={onOpenCrm}
            className="flex items-center cursor-pointer group"
            title="Салон цветов София"
          >
            <img
              src="/logo.webp"
              alt="Салон цветов София"
              width={384}
              height={245}
              decoding="async"
              className="h-10 w-auto object-contain group-active:scale-95 transition-transform"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:+79172563235"
              className="w-9 h-9 rounded-[999px] bg-white text-[#1C1215] hover:text-[#922E3D] flex items-center justify-center active:scale-95 transition-colors"
              aria-label="Позвонить в салон"
              title="Позвонить: +7 (917) 256-32-35"
            >
              <Phone className="w-4 h-4" />
            </a>

            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-[999px] bg-white text-[#1C1215] hover:text-[#922E3D] flex items-center justify-center active:scale-95 transition-colors"
              aria-label="Написать в MAX"
              title="Написать в MAX"
            >
              <MaxIcon className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* 2. Breadcrumbs (Visible on non-root pages) */}
      {currentRoute.path !== '/' && (
        <nav
          aria-label="Хлебные крошки"
          className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-2 text-xs text-[#7C636B] font-sans"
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
      <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 w-full">
        <div
          className="relative overflow-hidden rounded-[22px] sm:rounded-[24px] text-white p-5 sm:p-10 lg:px-14 lg:py-12 min-h-[215px] sm:min-h-[280px] lg:min-h-[320px] flex items-center"
          style={{ backgroundColor: '#7A1624' }}
        >
          {/* Couture Cherry Silk & Blooming Roses Background */}
          <picture className="pointer-events-none select-none">
            <source media="(max-width: 767px)" srcSet="/hero-cherry-silk-mobile.webp" type="image/webp" />
            <img
              src="/hero-cherry-silk.webp"
              alt=""
              aria-hidden="true"
              width={1600}
              height={500}
              fetchPriority="high"
              decoding="sync"
              className="absolute inset-0 w-full h-full object-cover object-[center_74%] md:object-right pointer-events-none select-none"
            />
          </picture>
          <WinterSnowfall />

          <div className="relative z-10 max-w-[76%] sm:max-w-xl lg:max-w-[58%] space-y-3 sm:space-y-5">
            {/* Subtle Winter Collection Pill (Desktop/Tablet) */}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-[999px] bg-white/15 text-[#F6E6CE] text-[11px] font-semibold tracking-wide">
              <Snowflake className="w-3.5 h-3.5" />
              <span>Зимняя коллекция 2026</span>
            </span>

            {/* THE ONLY H1 ON THE ENTIRE PAGE - ALWAYS VISIBLE */}
            <h1 className="font-faberge text-[22px] sm:text-3xl md:text-4xl lg:text-[46px] font-normal leading-[1.15] tracking-normal text-white">
              {currentRoute.h1}
            </h1>

            {/* Clean Airy Guarantees Row */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-x-5 gap-y-1.5 text-[11.5px] sm:text-sm text-white/95">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F6E6CE]" />
                <span>Доставка 0 ₽ от 30 мин</span>
              </span>
              <a
                href="https://yandex.ru/maps/org/sofiya/105599949171"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#F6E6CE] transition-colors cursor-pointer"
                title="Салон «София» на Яндекс Картах"
              >
                <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F6E6CE]" />
                <span>пр. Шинников, 13В</span>
              </a>
              <span className="hidden sm:inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F6E6CE]" />
                <span>Фото букета в MAX</span>
              </span>
            </div>

            {/* Capsule CTA Row (Single crisp CTA on mobile so flowers stay unobstructed) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 sm:h-11 px-5 sm:px-6 rounded-[999px] bg-white hover:bg-[#FAF0F2] text-[#7A1624] font-semibold text-xs sm:text-[13.5px] transition-colors inline-flex items-center justify-center gap-2 active:scale-95"
              >
                <MaxIcon className="w-4 h-4" />
                <span>Написать в MAX</span>
              </a>

              <a
                href="tel:+79172563235"
                className="hidden sm:inline-flex h-11 px-5 rounded-[999px] bg-white/15 hover:bg-white/25 text-white font-semibold text-[13.5px] transition-colors items-center justify-center gap-2 active:scale-95"
              >
                <Phone className="w-4 h-4" />
                <span>+7 (917) 256-32-35</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3.2. Seasonal Holiday & Florist Bento Pair */}
      {(currentRoute.path === '/' || isDeliveryPage || currentRoute.slug === 'novogodnie-kompozicii') && (
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Left: New Year Pre-order Card */}
            <div className="relative overflow-hidden rounded-[20px] bg-white p-5 sm:p-7 flex flex-col justify-between gap-4 min-h-[144px] sm:min-h-[164px]">
              <div className="relative z-10 max-w-[65%] space-y-1.5">
                <h2 className="text-sm sm:text-base font-semibold text-[#1C1215] leading-snug">
                  Предзаказ на 30–31 декабря
                </h2>
                <p className="text-xs sm:text-[13px] text-[#6E565E] leading-relaxed">
                  Соберём к нужному часу и пришлём фото перед выездом. График уточняйте у флориста.
                </p>
              </div>
              <a
                href="tel:+79172563235"
                className="relative z-10 inline-flex items-center gap-1.5 w-fit px-4 py-2 rounded-[999px] bg-[#FAF7F5] hover:bg-[#F3ECE8] text-[#922E3D] text-xs font-semibold transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+7 (917) 256-32-35</span>
              </a>
              <img
                src="/categories/newyear.webp"
                alt=""
                aria-hidden="true"
                width={200}
                height={200}
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute right-2 sm:right-4 -bottom-6 sm:-bottom-9 w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52 object-contain"
              />
            </div>

            {/* Right: Custom Budget Florist Card */}
            <div className="relative overflow-hidden rounded-[20px] bg-[#F2ECE7] p-5 sm:p-7 flex flex-col justify-between gap-4 min-h-[144px] sm:min-h-[164px]">
              <div className="relative z-10 max-w-[65%] space-y-1.5">
                <h2 className="text-sm sm:text-base font-semibold text-[#1C1215] leading-snug">
                  Соберём букет на ваш бюджет
                </h2>
                <p className="text-xs sm:text-[13px] text-[#6E565E] leading-relaxed">
                  Напишите в MAX, флорист предложит 3 варианта и соберёт свежую композицию.
                </p>
              </div>
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 inline-flex items-center gap-1.5 w-fit px-4 py-2 rounded-[999px] bg-white hover:bg-[#FAF7F5] text-[#922E3D] text-xs font-semibold transition-colors"
              >
                <MaxIcon className="w-3.5 h-3.5" />
                <span>Написать флористу</span>
              </a>
              <img
                src="/categories/all.webp"
                alt=""
                aria-hidden="true"
                width={200}
                height={200}
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute right-2 sm:right-4 -bottom-8 sm:-bottom-12 w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52 object-contain"
              />
            </div>
          </div>
        </section>
      )}

      {/* 3.5. Dedicated Delivery & Payment Page (/dostavka/) */}
      {isDeliveryPage && (
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 w-full space-y-6">
          {/* Delivery Zones & Tariffs */}
          <div className="bg-white rounded-[20px] p-6 sm:p-8 space-y-6">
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
                  className="px-5 py-2.5 rounded-xl bg-[#922E3D] hover:bg-[#611720] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors"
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
            <div className="bg-white rounded-[20px] p-5 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Самовывоз — бесплатно</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Салон на пр. Шинников, 13В открыт ежедневно с 08:00 до 21:00. Соберём букет к вашему приезду.
              </p>
            </div>

            <div className="bg-white rounded-[20px] p-5 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Фотоотчёт в MAX до выезда</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Перед передачей курьеру флорист отправляет реальное фото собранной композиции на согласование.
              </p>
            </div>

            <div className="bg-white rounded-[20px] p-5 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#922E3D]/10 text-[#922E3D] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#1C1215]">Срочно от 30 минут</h3>
              <p className="text-xs text-[#5C454C] leading-relaxed">
                Также доставляем к точному времени или инкогнито — без звонка получателю, по согласованию с вами.
              </p>
            </div>

            <div className="bg-white rounded-[20px] p-5 space-y-2">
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
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 w-full">
          <div className="space-y-5 bg-white rounded-[20px] p-6 sm:p-8 lg:p-10">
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#922E3D] hover:bg-[#611720] text-white text-xs sm:text-sm font-medium transition-colors"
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
      {/* 4. Visual Category Carousel + Search & Filter Bar */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-4">
        <CategoryCarousel
          items={categoryCarouselItems}
          activeCategory={activeCategory}
          currentPath={currentRoute.path}
          onSelect={(item) => {
            onNavigate(item.path);
            onSelectCategory(item.category);
          }}
        />

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 pt-1">
          {/* Left: Unified White Segmented Budget Capsule (40px height) */}
          <div className="overflow-x-auto no-scrollbar order-2 lg:order-1">
            <div className="inline-flex items-center gap-0.5 p-1 h-10 rounded-[999px] bg-white">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBudgetPreset(preset.id)}
                  className={`h-8 px-3.5 rounded-[999px] text-[12.5px] whitespace-nowrap transition-colors cursor-pointer ${
                    budgetPreset === preset.id
                      ? 'bg-[#922E3D] text-white font-semibold'
                      : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#FAF7F5] font-medium'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Matching 40px Capsules (Search + Sort + Utility Pill) */}
          <div className="flex items-center gap-2 shrink-0 order-1 lg:order-2 flex-wrap sm:flex-nowrap">
            {/* Search Capsule */}
            <div className="relative flex-1 sm:w-56 lg:w-60 h-10">
              <Search className="w-3.5 h-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-[#6E565E] pointer-events-none" />
              <input
                type="text"
                aria-label="Поиск букета"
                placeholder="Поиск букета..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 rounded-[999px] bg-white text-[13px] text-[#1C1215] placeholder:text-[#6E565E] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/15"
              />
            </div>

            {/* Custom-Chevron Sort Capsule */}
            <div className="relative h-10 rounded-[999px] bg-white flex items-center shrink-0">
              <select
                id="catalog-sort"
                aria-label="Сортировка каталога"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'default'|'price_asc'|'price_desc')}
                className="appearance-none h-full pl-4 pr-9 rounded-[999px] bg-transparent text-[13px] font-medium text-[#1C1215] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/15 cursor-pointer"
              >
                <option value="default">По умолчанию</option>
                <option value="price_asc">Сначала дешевле</option>
                <option value="price_desc">Сначала дороже</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#7C636B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Unified Favorites + Filters Capsule */}
            <div className="inline-flex items-center gap-0.5 p-1 h-10 rounded-[999px] bg-white shrink-0">
              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`h-8 px-3 rounded-[999px] transition-colors flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer active:scale-95 ${
                  onlyFavorites
                    ? 'bg-[#922E3D] text-white font-semibold'
                    : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#FAF7F5]'
                }`}
                title="Показать избранные букеты"
              >
                <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : ''}`} />
                <span className="hidden xl:inline">Избранное</span>
                {favoriteIds.length > 0 && (
                  <span
                    className={`text-[11px] font-bold ${
                      onlyFavorites ? 'text-white/90' : 'text-[#922E3D]'
                    }`}
                  >
                    {favoriteIds.length}
                  </span>
                )}
              </button>

              <span className="w-px h-4 bg-[#EFE7E3]" aria-hidden="true" />

              <button
                type="button"
                onClick={onOpenFilter}
                className="h-8 px-3.5 rounded-[999px] text-[#5C454C] hover:text-[#1C1215] hover:bg-[#FAF7F5] transition-colors flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer active:scale-95"
                title="Открыть фильтры"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Фильтры</span>
              </button>
            </div>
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
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-6">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold tracking-tight">
            {headingText}
          </h2>
          <span className="text-xs text-[#7C636B] font-light">
            {formatShownCount(displayedBouquets.length)}
          </span>
        </div>

        {displayedBouquets.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-[20px] p-8">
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
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#922E3D]/10 hover:bg-[#922E3D]/20 text-[#922E3D] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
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
                className="w-full sm:w-auto px-6 py-3 rounded-[14px] bg-[#FAF7F5] hover:bg-[#EFE7E3] text-[#1C1215] text-xs font-medium cursor-pointer transition-colors"
              >
                Посмотреть весь каталог
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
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
              <div className="pt-10 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="group inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-[999px] bg-white hover:bg-[#922E3D] text-[#1C1215] hover:text-white text-[13.5px] font-semibold transition-colors cursor-pointer active:scale-95"
                >
                  <span>Показать ещё</span>
                  <span className="px-2.5 py-0.5 rounded-[999px] bg-[#FAF7F5] group-hover:bg-white/20 text-[#922E3D] group-hover:text-white text-xs font-semibold transition-colors">
                    +{Math.min(PAGE_SIZE, remainingCount)}
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#7C636B] group-hover:text-white transition-colors" />
                </button>

                <div className="flex flex-col items-center gap-1.5">
                  <span className="text-[11.5px] text-[#6E565E]">
                    Показано {visibleBouquets.length} из {displayedBouquets.length}
                  </span>
                  <div className="w-36 h-1 rounded-[999px] bg-[#ECE3DE] overflow-hidden">
                    <div
                      className="h-full rounded-[999px] bg-[#922E3D]/70 transition-colors"
                      style={{
                        width: `${Math.min(100, Math.round((visibleBouquets.length / Math.max(1, displayedBouquets.length)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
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
