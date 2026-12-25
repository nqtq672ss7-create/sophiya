import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export interface CategoryCarouselItem {
  label: string;
  path: string;
  category: string;
  image: string;
  count?: number;
}

interface CategoryCarouselProps {
  items: CategoryCarouselItem[];
  activeCategory: string;
  currentPath: string;
  onSelect: (item: CategoryCarouselItem) => void;
}

export const CategoryCarousel: React.FC<CategoryCarouselProps> = ({
  items,
  activeCategory,
  currentPath,
  onSelect,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState, items.length]);

  const scrollByAmount = (direction: 'left'|'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.72, 320);
    el.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <div className="relative">
      {/* Left Floating Arrow (Desktop) */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount('left')}
          className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-[14px] bg-white hover:bg-[#FAF7F5] text-[#1C1215] shadow-[0_6px_20px_rgba(28,18,21,0.12)] items-center justify-center transition-colors active:scale-95 cursor-pointer"
          aria-label="Предыдущие категории"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      {/* Horizontal Category Cards */}
      <div
        ref={scrollRef}
        className="flex items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar scroll-smooth py-1.5 px-0.5"
      >
        {items.map((item) => {
          const isActive =
            currentPath === '/'
              ? item.category === activeCategory
              : item.path === currentPath ||
                (activeCategory !== 'Все' && item.category === activeCategory);

          return (
            <a
              key={item.category}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                onSelect(item);
              }}
              className={`group relative overflow-hidden rounded-[20px] w-[134px] h-[142px] sm:w-[164px] sm:h-[164px] lg:w-[180px] lg:h-[174px] shrink-0 select-none flex flex-col justify-between transition-shadow duration-200 active:scale-[0.98] ${
                isActive
                  ? 'bg-[#FDF2F4] ring-2 ring-[#922E3D]/75 shadow-[0_8px_22px_rgba(146,46,61,0.12)]'
                  : 'bg-white hover:shadow-[0_10px_26px_rgba(28,18,21,0.09)] shadow-[0_2px_10px_rgba(28,18,21,0.04)]'
              }`}
            >
              <div className="px-3 pt-2.5 sm:px-3.5 sm:pt-3 relative z-10">
                <span
                  className={`block text-[12.5px] sm:text-[14px] leading-[1.2] line-clamp-2 ${
                    isActive
                      ? 'text-[#922E3D] font-semibold'
                      : 'text-[#1C1215] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </div>

              <div className="mt-auto px-2.5 sm:px-3 pt-1.5">
                <div className="w-full h-[84px] sm:h-[98px] lg:h-[106px] rounded-t-[14px] overflow-hidden bg-[#FAF7F5]">
                  <img
                    src={item.image}
                    alt=""
                    width={240}
                    height={240}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </div>
            </a>
          );
        })}
      </div>

      {/* Right Floating Arrow (Desktop) */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount('right')}
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-[14px] bg-white hover:bg-[#FAF7F5] text-[#1C1215] shadow-[0_6px_20px_rgba(28,18,21,0.12)] items-center justify-center transition-colors active:scale-95 cursor-pointer"
          aria-label="Следующие категории"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
