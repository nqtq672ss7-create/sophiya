import React, { useState, useRef, lazy, Suspense } from 'react';
import {
  Star,
  MessageSquare,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useReviews } from '../../context/ReviewsContext';
import { YandexIcon } from '../common/YandexIcon';

const LeaveReviewModal = lazy(() =>
  import('../reviews/LeaveReviewModal').then((m) => ({ default: m.LeaveReviewModal }))
);

export const FigmaReviewsSection: React.FC = () => {
  const { publishedReviews } = useReviews();
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  const handleScroll = (direction: 'prev'|'next') => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.min(340, el.clientWidth * 0.85);
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 mt-14 sm:mt-20 select-none font-sans">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-4 pb-5">
        <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold tracking-tight">
          Отзывы покупателей
        </h2>

        {/* Sleek White Capsule Arrows */}
        {publishedReviews.length > 0 && (
          <div className="inline-flex items-center gap-0.5 p-1 rounded-[999px] bg-white">
            <button
              type="button"
              onClick={() => handleScroll('prev')}
              className="w-8 h-8 rounded-[999px] hover:bg-[#FAF7F5] text-[#1C1215] hover:text-[#922E3D] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
              aria-label="Предыдущие отзывы"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('next')}
              className="w-8 h-8 rounded-[999px] hover:bg-[#FAF7F5] text-[#1C1215] hover:text-[#922E3D] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
              aria-label="Следующие отзывы"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Hybrid Layout: Left Blush Trust Card + Right Airy Review Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Editorial Rating Card */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-[#F8E7EA] rounded-[24px] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[999px] bg-white text-xs font-semibold text-[#1C1215] mb-5">
              <YandexIcon className="w-4 h-4 shrink-0" />
              <span>Яндекс Карты</span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-5xl sm:text-6xl font-bold text-[#1C1215] tracking-tight leading-none">
                5.0
              </span>
              <div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-xs text-[#6E565E] block mt-1">
                  101 оценка покупателей
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="w-full h-10 px-4 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Написать отзыв</span>
            </button>

            <a
              href="https://yandex.ru/maps/org/sofiya/105599949171/reviews/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 px-4 rounded-[999px] bg-white hover:bg-[#FAF7F5] text-[#1C1215] hover:text-[#922E3D] text-xs font-medium transition-colors flex items-center justify-center gap-2"
              title="Открыть все отзывы на Яндекс Картах"
            >
              <span>Все отзывы на Яндекс</span>
              <ExternalLink className="w-3 h-3 text-[#7C636B]" />
            </a>
          </div>
        </aside>

        {/* Right: Smooth Horizontal Carousel Track */}
        <div className="lg:col-span-8 xl:col-span-9 min-w-0 flex">
          {publishedReviews.length > 0 && (
            <div
              ref={carouselRef}
              className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth w-full"
            >
              {publishedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="snap-start shrink-0 w-[84%] sm:w-[310px] lg:w-[330px] p-6 bg-white text-[#1C1215] rounded-[24px] flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-0.5 text-amber-400">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#9E878F] font-medium shrink-0">
                        {rev.date}
                      </span>
                    </div>

                    {rev.bouquetTitle && (
                      <span className="inline-block px-2.5 py-0.5 rounded-[999px] bg-[#FAF7F5] text-[11px] text-[#922E3D] font-semibold max-w-full truncate">
                        {rev.bouquetTitle}
                      </span>
                    )}

                    <p className="text-[13px] sm:text-sm text-[#4A383E] font-normal leading-relaxed line-clamp-5">
                      «{rev.comment}»
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 pt-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-[999px] bg-[#FAF7F5] text-[#922E3D] text-xs font-bold flex items-center justify-center shrink-0">
                        {(rev.author || 'К').trim().charAt(0).toUpperCase()}
                      </div>
                      <span className="font-sans text-xs sm:text-[13px] text-[#1C1215] font-semibold truncate">
                        {rev.author}
                      </span>
                    </div>
                    <YandexIcon className="w-4 h-4 shrink-0 opacity-80" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Direct Review Modal */}
      {isReviewModalOpen && (
        <Suspense fallback={null}>
          <LeaveReviewModal
            isOpen={isReviewModalOpen}
            onClose={() => setIsReviewModalOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
};
