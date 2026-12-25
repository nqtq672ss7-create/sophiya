import React from 'react';
import { Home, ShoppingCart, User } from 'lucide-react';

export type FigmaTab = 'catalog'|'cart'|'profile';

interface FigmaBottomNavProps {
  activeTab: FigmaTab;
  onTabChange: (tab: FigmaTab) => void;
  cartCount: number;
  className?: string;
  onNavigate?: (path: string, options?: { tab?: FigmaTab }) => void;
}

export const FigmaBottomNav: React.FC<FigmaBottomNavProps> = ({
  activeTab,
  onTabChange,
  cartCount,
  className = '',
  onNavigate,
}) => {
  const handleClick = (e: React.MouseEvent, path: string, tab: FigmaTab) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(path, { tab });
    } else {
      onTabChange(tab);
    }
  };

  return (
    <div className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-0 right-0 z-40 flex justify-center pointer-events-none px-3 ${className}`}>
      <nav className="pointer-events-auto bg-white rounded-[999px] p-1.5 shadow-[0_10px_30px_rgba(28,18,21,0.12)] flex items-center gap-1">
        <a
          href="/"
          onClick={(e) => handleClick(e, '/', 'catalog')}
          className={`px-4 sm:px-5 h-11 rounded-[999px] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'catalog'
              ? 'bg-[#922E3D] text-white'
              : 'text-[#5C454C] hover:text-[#1C1215]'
          }`}
          aria-label="Каталог"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Каталог</span>
        </a>

        <a
          href="/cart/"
          onClick={(e) => handleClick(e, '/cart/', 'cart')}
          className={`relative px-4 sm:px-5 h-11 rounded-[999px] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'cart'
              ? 'bg-[#922E3D] text-white'
              : 'text-[#5C454C] hover:text-[#1C1215]'
          }`}
          aria-label="Корзина"
        >
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span>Корзина</span>
          {cartCount > 0 && (
            <span className={`min-w-[18px] h-[18px] px-1 rounded-[999px] text-[10px] font-bold flex items-center justify-center ${
              activeTab === 'cart'
                ? 'bg-white/25 text-white'
                : 'bg-[#922E3D] text-white'
            }`}>
              {cartCount}
            </span>
          )}
        </a>

        <a
          href="/profile/"
          onClick={(e) => handleClick(e, '/profile/', 'profile')}
          className={`px-4 sm:px-5 h-11 rounded-[999px] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'profile'
              ? 'bg-[#922E3D] text-white'
              : 'text-[#5C454C] hover:text-[#1C1215]'
          }`}
          aria-label="Личный кабинет"
        >
          <User className="w-4 h-4 shrink-0" />
          <span>Кабинет</span>
        </a>
      </nav>
    </div>
  );
};
