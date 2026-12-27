import React, { useEffect, useRef } from 'react';
import { Check, ArrowRight, X } from 'lucide-react';
import { Bouquet } from '../../types/figma-app';
import { formatBouquetAlt } from '../../utils/routes';

interface CartToastProps {
  bouquet: Bouquet|null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToCart: () => void;
  autoDismissMs?: number;
}

export const CartToast: React.FC<CartToastProps> = ({
  bouquet,
  isOpen,
  onClose,
  onNavigateToCart,
  autoDismissMs = 4500,
}) => {
  const timerRef = useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(() => {
    if (isOpen) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onClose();
      }, autoDismissMs);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isOpen, autoDismissMs, onClose]);

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleMouseLeave = () => {
    if (isOpen) {
      timerRef.current = setTimeout(() => {
        onClose();
      }, 2000);
    }
  };

  if (!bouquet) return null;

  return (
    <aside
      aria-live="polite"
      role="status"
      aria-atomic="true"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`fixed z-50 bottom-24 md:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:w-[385px] bg-[#7A1624] text-white rounded-[24px] shadow-[0_18px_42px_-16px_rgba(122,22,36,0.48)] p-2.5 pr-3 transition-opacity duration-200 select-none ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Clean Borderless Bouquet Thumbnail */}
        <div className="relative shrink-0">
          <div className="w-[52px] h-[52px] rounded-[16px] overflow-hidden bg-white/10">
            <img
              src={bouquet.image}
              alt={formatBouquetAlt(bouquet.title)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-[999px] bg-[#F6E6CE] text-[#7A1624] flex items-center justify-center"
          >
            <Check className="w-3 h-3 stroke-[2.75]" />
          </span>
        </div>

        {/* Content Info */}
        <div className="flex-1 min-w-0">
          <span className="text-[11px] font-medium text-[#F6E6CE] leading-none block mb-1">
            Добавлено в корзину
          </span>
          <h4 className="font-sans text-[13px] font-semibold text-white truncate leading-snug">
            {bouquet.title}
          </h4>
          <span className="font-sans text-xs font-semibold text-white/85 block mt-0.5 tabular-nums">
            {bouquet.price.toLocaleString('ru-RU')} ₽
          </span>
        </div>

        {/* Pure White Capsule CTA & Close */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateToCart();
            }}
            className="h-9 px-3.5 rounded-[999px] bg-white hover:bg-[#FAF0F2] text-[#7A1624] font-semibold text-xs flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer"
            title="Перейти в корзину"
          >
            <span>В корзину</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-[999px] hover:bg-white/15 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Закрыть уведомление"
            title="Закрыть"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
