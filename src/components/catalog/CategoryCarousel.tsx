import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export interface CategoryCarouselItem {
  label: string;
  path: string;
  category: string;
  image: string;
  count?: number;
  shallowCrop?: boolean;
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
              className={`group relative overflow-hidden rounded-[20px] w-[136px] h-[146px] sm:w-[172px] sm:h-[168px] lg:w-[188px] lg:h-[178px] shrink-0 select-none transition-colors duration-200 active:scale-[0.98] ${
                isActive
                  ? 'bg-[#F8E7EA]'
                  : 'bg-white hover:bg-[#F5EFEA]'
              }`}
            >
              <span
                className={`relative z-10 block px-3.5 pt-3 sm:px-4 sm:pt-3.5 text-[13px] sm:text-[15px] leading-[1.2] max-w-[92%] ${
                  isActive
                    ? 'text-[#922E3D] font-semibold'
                    : 'text-[#1C1215] font-medium'
                }`}
              >
                {item.label}
              </span>

              <div
                className={`absolute inset-x-0 flex items-end justify-center pointer-events-none ${
                  item.shallowCrop
                    ? '-bottom-3 sm:-bottom-4 h-[80%] sm:h-[82%] px-1.5'
                    : '-bottom-11 sm:-bottom-14 h-[102%] sm:h-[106%]'
                }`}
              >
                <img
                  src={item.image}
                  alt=""
                  width={300}
                  height={300}
                  loading="lazy"
                  decoding="async"
                  className={`${
                    item.shallowCrop ? 'w-[94%]' : 'w-[106%]'
                  } max-w-none h-full object-contain object-bottom group-hover:scale-[1.06] transition-transform duration-300`}
                />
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
