import React, { useState, lazy, Suspense } from 'react';
import { Phone, MapPin, Clock, ArrowUpRight } from 'lucide-react';
import { FigmaTab } from './FigmaBottomNav';
import { YandexIcon } from '../common/YandexIcon';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';

const RequisitesModal = lazy(() =>
  import('../payment/RequisitesModal').then((m) => ({ default: m.RequisitesModal }))
);

interface FigmaFooterProps {
  onTabChange: (tab: FigmaTab) => void;
  onOpenCrm?: () => void;
  onNavigate?: (path: string, options?: { tab?: FigmaTab }) => void;
  onOpenLegal?: (tab: 'privacy'|'offer'|'refund'|'cookie') => void;
}

export const FigmaFooter: React.FC<FigmaFooterProps> = ({
  onTabChange,
  onNavigate,
  onOpenLegal,
}) => {
  const [isRequisitesOpen, setIsRequisitesOpen] = useState(false);

  const handleLink = (e: React.MouseEvent, path: string, tab?: FigmaTab) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(path, tab ? { tab } : undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab) {
      onTabChange(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const catalogLinks = [
    { label: 'Розы', path: '/rozy/' },
    { label: 'Монобукеты', path: '/monobukety/' },
    { label: 'Авторские букеты', path: '/avtorskie-bukety/' },
    { label: 'Цветы в коробке', path: '/cvety-v-korobke/' },
    { label: 'Корзины цветов', path: '/korziny-cvetov/' },
    { label: 'Новогодние композиции', path: '/novogodnie-kompozicii/' },
  ];

  const infoLinks = [
    { label: 'Условия доставки', path: '/dostavka/' },
    { label: 'О салоне', path: '/o-salone/' },
    { label: 'Отзывы', path: '/otzyvy/' },
    { label: 'Блог о цветах', path: '/blog/' },
    { label: 'Частые вопросы', path: '/faq/' },
    { label: 'Контакты', path: '/kontakty/' },
    { label: 'Корзина', path: '/cart/', tab: 'cart' as FigmaTab },
    { label: 'Личный кабинет', path: '/profile/', tab: 'profile' as FigmaTab },
  ];

  return (
    <footer className="w-full font-sans mt-6 sm:mt-8 pb-24 md:pb-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto bg-white rounded-[28px] sm:rounded-[32px] px-6 sm:px-10 lg:px-14 pt-10 sm:pt-14 pb-8 sm:pb-10 text-[#1C1215]">
        {/* Top Minimalist Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 pb-10 sm:pb-12">
          {/* Left: Brand, Large Editorial Phone & Channels */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.webp"
                  alt="Салон цветов София"
                  width={384}
                  height={245}
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-auto object-contain"
                />
              </div>

              <a
                href="tel:+79172563235"
                className="font-faberge text-2xl sm:text-[30px] text-[#1C1215] hover:text-[#922E3D] transition-colors inline-block tracking-tight leading-none"
              >
                +7 (917) 256-32-35
              </a>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[13px] text-[#5C454C]">
                <a
                  href="https://yandex.ru/maps/org/sofiya/105599949171"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#922E3D] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#922E3D] shrink-0" />
                  <span>г. Нижнекамск, пр. Шинников, 13В</span>
                </a>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#922E3D] shrink-0" />
                  <span>Ежедневно 08:00–21:00</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-5 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors active:scale-95"
              >
                <MaxIcon className="w-4 h-4" />
                <span>Написать в MAX</span>
              </a>

              <a
                href="https://yandex.ru/maps/org/sofiya/105599949171"
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-[999px] bg-[#F5F0EC] hover:bg-[#EFE7E1] text-[#1C1215] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                aria-label="Мы на Яндекс Картах"
              >
                <YandexIcon className="w-3.5 h-3.5" />
                <span>Яндекс Карты</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#6E565E]" />
              </a>

              <a
                href="tel:+79172563235"
                className="w-10 h-10 rounded-[999px] bg-[#F5F0EC] hover:bg-[#EFE7E1] text-[#1C1215] hover:text-[#922E3D] inline-flex items-center justify-center transition-colors"
                aria-label="Позвонить в салон"
                title="Позвонить: +7 (917) 256-32-35"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Center: Catalog */}
          <div className="lg:col-span-3 space-y-4">
            <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#6E565E]">
              Каталог
            </div>
            <ul className="space-y-2.5 text-[13px] text-[#3E2C32] list-none p-0 m-0">
              {catalogLinks.map((cat) => (
                <li key={cat.path}>
                  <a
                    href={cat.path}
                    onClick={(e) => handleLink(e, cat.path)}
                    className="hover:text-[#922E3D] transition-colors"
                  >
                    {cat.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Customer Links (2 clean columns) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#6E565E]">
              Покупателям
            </div>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-[#3E2C32] list-none p-0 m-0">
              {infoLinks.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => handleLink(e, item.path, item.tab)}
                    className="hover:text-[#922E3D] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal, Payments & Credits */}
        <div className="border-t border-[#F0E9E4] pt-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-[#6E565E]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="font-medium text-[#1C1215]">© 2026 Салон цветов «София»</span>
              <a
                href="/privacy/"
                onClick={(e) => handleLink(e, '/privacy/')}
                className="hover:text-[#922E3D] transition-colors cursor-pointer"
              >
                Политика 152-ФЗ
              </a>
              <a
                href="/offer/"
                onClick={(e) => handleLink(e, '/offer/')}
                className="hover:text-[#922E3D] transition-colors cursor-pointer"
              >
                Оферта
              </a>
              <a
                href="/vozvrat/"
                onClick={(e) => handleLink(e, '/vozvrat/')}
                className="hover:text-[#922E3D] transition-colors cursor-pointer"
              >
                Возврат
              </a>
              <button
                type="button"
                onClick={() => onOpenLegal?.('cookie')}
                className="hover:text-[#922E3D] transition-colors cursor-pointer"
              >
                Cookie
              </button>
              <button
                type="button"
                onClick={() => setIsRequisitesOpen(true)}
                className="text-[#922E3D] font-medium hover:underline cursor-pointer"
              >
                Реквизиты ИП
              </button>
            </div>

            {/* Minimal Tonal Payment Pills */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {['МИР', 'СБП', 'SberPay', 'Visa', 'Mastercard'].map((method) => (
                <span
                  key={method}
                  className="px-2.5 py-1 rounded-[999px] bg-[#FAF7F5] text-[10.5px] font-semibold tracking-wide text-[#5C454C]"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#6E565E] leading-relaxed">
            <span>
              ИП Обручников Дмитрий Владимирович, ИНН 165115143005, ОГРНИП 324169000033624. Расчётный счёт в ПАО Сбербанк.
            </span>
            <span className="shrink-0">
              Разработка:{' '}
              <a
                href="https://bypetrov.com"
                target="_blank"
                rel="noopener"
                className="text-[#1C1215] hover:text-[#922E3D] underline underline-offset-2 transition-colors"
              >
                bypetrov
              </a>
            </span>
          </div>
        </div>
      </div>

      {/* Official Sberbank & Tax Requisites Modal */}
      {isRequisitesOpen && (
        <Suspense fallback={null}>
          <RequisitesModal
            isOpen={isRequisitesOpen}
            onClose={() => setIsRequisitesOpen(false)}
          />
        </Suspense>
      )}
    </footer>
  );
};
