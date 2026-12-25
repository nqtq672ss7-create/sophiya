import React from 'react';
import { Sparkles, X } from 'lucide-react';

interface NewYearBannerProps {
  onOpenCollection: () => void;
  onDismiss: () => void;
}

export const NewYearBanner: React.FC<NewYearBannerProps> = ({
  onOpenCollection,
  onDismiss,
}) => {
  return (
    <div className="relative w-full h-10 sm:h-11 bg-[#0E233C] text-white overflow-hidden select-none font-sans">
      {/* Left festive nobilis arrangement */}
      <img
        src="/categories/newyear.webp"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        decoding="async"
        className="pointer-events-none hidden sm:block absolute left-2 lg:left-14 xl:left-24 top-1/2 -translate-y-1/2 w-24 h-24 object-contain opacity-95 -rotate-12"
      />
      <img
        src="/categories/newyear.webp"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        decoding="async"
        className="pointer-events-none hidden lg:block absolute left-48 xl:left-64 top-1/2 -translate-y-1/2 w-20 h-20 object-contain opacity-85 rotate-12"
      />

      {/* Right festive nobilis arrangement */}
      <img
        src="/categories/newyear.webp"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        decoding="async"
        className="pointer-events-none hidden sm:block absolute right-10 lg:right-16 xl:right-28 top-1/2 -translate-y-1/2 w-24 h-24 object-contain opacity-95 rotate-12"
      />
      <img
        src="/categories/newyear.webp"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        decoding="async"
        className="pointer-events-none hidden lg:block absolute right-48 xl:right-64 top-1/2 -translate-y-1/2 w-20 h-20 object-contain opacity-85 -rotate-12"
      />

      {/* Center Message + Action Pill */}
      <div className="relative z-10 max-w-[1440px] mx-auto h-full px-3 sm:px-10 flex items-center justify-center gap-2.5 sm:gap-4">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F4D38B] shrink-0" />
          <span className="text-xs sm:text-[14px] font-semibold tracking-tight truncate">
            Скоро Новый год!
          </span>
          <span className="hidden md:inline text-[13px] text-white/85 font-normal">
            Нобилис и зимние композиции
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCollection}
          className="px-3.5 sm:px-4 py-1 rounded-[999px] bg-white hover:bg-[#FAF7F5] text-[#0E233C] text-[11.5px] sm:text-xs font-semibold transition-colors active:scale-95 cursor-pointer shrink-0"
        >
          Смотреть подборку
        </button>
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={onDismiss}
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-[999px] text-white/60 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
        aria-label="Скрыть новогодний баннер"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
