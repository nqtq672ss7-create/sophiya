import React, { useState } from 'react';
import { ShoppingBag, Phone, User } from 'lucide-react';
import { FigmaTab } from './FigmaBottomNav';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';
import { useAuth } from '../../context/AuthContext';

interface FigmaDesktopHeaderProps {
  activeTab: FigmaTab;
  onTabChange: (tab: FigmaTab) => void;
  cartCount: number;
  cartTotal?: number;
  onSecretCrmTrigger?: () => void;
  onNavigate?: (path: string, options?: { tab?: FigmaTab }) => void;
  currentPath?: string;
}

export const FigmaDesktopHeader: React.FC<FigmaDesktopHeaderProps> = ({
  activeTab,
  onTabChange,
  cartCount,
  cartTotal = 0,
  onSecretCrmTrigger,
  onNavigate,
  currentPath,
}) => {
  const { customer } = useAuth();
  const isDeliveryActive = activeTab === 'catalog' && currentPath === '/dostavka/';
  const isCatalogActive = activeTab === 'catalog' && !isDeliveryActive;
  const [logoClicks, setLogoClicks] = useState(0);

  const handleLogoClick = () => {
    if (onNavigate) {
      onNavigate('/');
    } else {
      onTabChange('catalog');
    }
    const next = logoClicks + 1;
    if (next >= 3) {
      setLogoClicks(0);
      onSecretCrmTrigger?.();
    } else {
      setLogoClicks(next);
      setTimeout(() => setLogoClicks(0), 1200);
    }
  };

  const handleLinkClick = (e: React.MouseEvent, path: string, tab?: FigmaTab) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(path, tab ? { tab } : undefined);
    } else if (tab) {
      onTabChange(tab);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#FAF7F5]/95 select-none font-sans py-3 sm:py-3.5">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* 1. Left: Official Brand Logo «София» */}
        <div
          onClick={handleLogoClick}
          className="cursor-pointer flex items-center justify-self-start group py-0.5"
          title="Салон цветов «София»"
        >
          <img
            src="/logo.webp"
            alt="Салон цветов София"
            width={384}
            height={245}
            decoding="async"
            className="h-12 sm:h-14 lg:h-16 w-auto object-contain group-hover:opacity-90 transition-opacity"
          />
        </div>

        {/* 2. Center: Pure White Floating Capsule (Mathematically Centered) */}
        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center justify-self-center gap-1 p-1.5 rounded-[999px] bg-white shadow-[0_8px_26px_rgba(28,18,21,0.07)]"
        >
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/', 'catalog')}
            className={`px-5 py-2.5 rounded-[999px] text-[13.5px] transition-colors ${
              isCatalogActive
                ? 'bg-[#922E3D] text-white font-semibold'
                : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#F5EFEA] font-medium'
            }`}
          >
            Каталог
          </a>

          <a
            href="/dostavka/"
            onClick={(e) => handleLinkClick(e, '/dostavka/')}
            className={`px-5 py-2.5 rounded-[999px] text-[13.5px] transition-colors ${
              isDeliveryActive
                ? 'bg-[#922E3D] text-white font-semibold'
                : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#F5EFEA] font-medium'
            }`}
          >
            Доставка
          </a>

          <a
            href="/profile/"
            onClick={(e) => handleLinkClick(e, '/profile/', 'profile')}
            className={`px-5 py-2.5 rounded-[999px] text-[13.5px] transition-colors flex items-center gap-1.5 ${
              activeTab === 'profile'
                ? 'bg-[#922E3D] text-white font-semibold'
                : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#F5EFEA] font-medium'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{customer ? customer.firstName : 'Кабинет'}</span>
          </a>
        </nav>

        {/* 3. Right: Floating White Pills (Phone, MAX, Cart) */}
        <div className="flex items-center justify-self-end gap-2">
          <a
            href="tel:+79172563235"
            className="w-11 h-11 rounded-[999px] bg-white hover:bg-[#F5EFEA] text-[#1C1215] hover:text-[#922E3D] transition-colors flex items-center justify-center active:scale-95 shadow-[0_4px_18px_rgba(28,18,21,0.06)]"
            title="Позвонить в салон: +7 (917) 256-32-35"
            aria-label="Позвонить в салон"
          >
            <Phone className="w-4 h-4" />
          </a>

          <a
            href={SALON_MAX_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 rounded-[999px] bg-white hover:bg-[#F5EFEA] text-[#1C1215] hover:text-[#922E3D] transition-colors flex items-center justify-center active:scale-95 shadow-[0_4px_18px_rgba(28,18,21,0.06)]"
            title="Написать в MAX"
            aria-label="Написать в MAX"
          >
            <MaxIcon className="w-4 h-4" />
          </a>

          <a
            href="/cart/"
            onClick={(e) => handleLinkClick(e, '/cart/', 'cart')}
            className={`h-11 px-4 sm:px-5 rounded-[999px] text-[13.5px] font-semibold transition-colors flex items-center gap-2 active:scale-95 cursor-pointer shadow-[0_4px_18px_rgba(28,18,21,0.06)] ${
              activeTab === 'cart'
                ? 'bg-[#922E3D] text-white'
                : 'bg-white hover:bg-[#922E3D] text-[#1C1215] hover:text-white'
            }`}
            title="Открыть корзину"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">
              {cartTotal > 0 ? `${cartTotal.toLocaleString('ru-RU')} ₽` : 'Корзина'}
            </span>
            {cartCount > 0 && (
              <span
                className={`min-w-[20px] h-5 px-1.5 rounded-[999px] text-[11px] font-bold flex items-center justify-center ${
                  activeTab === 'cart'
                    ? 'bg-white/25 text-white'
                    : 'bg-[#922E3D] text-white'
                }`}
              >
                {cartCount}
              </span>
            )}
          </a>
        </div>
      </div>
    </header>
  );
};
