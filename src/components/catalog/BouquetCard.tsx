import React, { useState } from 'react';
import { ShoppingBag, ChevronLeft, ChevronRight, Heart, Check } from 'lucide-react';
import { Bouquet } from '../../types/figma-app';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';
import { formatBouquetAlt } from '../../utils/routes';

interface BouquetCardProps {
  bouquet: Bouquet;
  userDiscount?: number;
  isLcpPriority?: boolean;
  eager?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (bouquetId: string, e: React.MouseEvent) => void;
  onSelectBouquet: (bouquet: Bouquet) => void;
  onAddToCart: (bouquet: Bouquet, e: React.MouseEvent) => void;
}

export const BouquetCard: React.FC<BouquetCardProps> = ({
  bouquet,
  userDiscount = 0,
  isLcpPriority = false,
  eager = false,
  isFavorite = false,
  onToggleFavorite,
  onSelectBouquet,
  onAddToCart,
}) => {
  const photos = (
    bouquet.images && bouquet.images.length > 0 ? bouquet.images : [bouquet.image]
  ).slice(0, 3);
  const [activePhoto, setActivePhoto] = useState(0);
  const [maxCopied, setMaxCopied] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [localFavorite, setLocalFavorite] = useState(false);

  const liked = onToggleFavorite ? isFavorite : localFavorite;

  const finalPrice =
    userDiscount > 0
      ? Math.round(bouquet.price * (1 - userDiscount / 100))
      : bouquet.price;

  const comparePrice =
    bouquet.oldPrice && bouquet.oldPrice > finalPrice
      ? bouquet.oldPrice
      : userDiscount > 0 && bouquet.price > finalPrice
        ? bouquet.price
        : undefined;

  const discountPct =
    comparePrice && comparePrice > finalPrice
      ? Math.round(((comparePrice - finalPrice) / comparePrice) * 100)
      : 0;

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActivePhoto((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActivePhoto((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  };

  const handleDotClick = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation();
    setActivePhoto(idx);
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(bouquet.id, e);
    } else {
      setLocalFavorite((prev) => !prev);
    }
  };

  const handleBuyClick = (e: React.MouseEvent) => {
    onAddToCart(bouquet, e);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      onClick={() => onSelectBouquet(bouquet)}
      className="bg-white rounded-[22px] overflow-hidden shadow-[0_2px_14px_rgba(28,18,21,0.045)] hover:shadow-[0_12px_30px_rgba(28,18,21,0.09)] transition-shadow duration-300 flex flex-col justify-between group cursor-pointer"
      id={`product-${bouquet.id}`}
    >
      {/* Full-bleed Photo Area (flush to top/side card borders, straight cut at bottom) */}
      <div className="relative overflow-hidden aspect-square bg-[#FAF7F5] select-none">
        <img
          src={photos[activePhoto] || bouquet.image}
          alt={formatBouquetAlt(bouquet.title)}
          width={400}
          height={400}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
          loading={eager || isLcpPriority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={isLcpPriority ? 'high' : undefined}
        />

        {/* Discount Badge */}
        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-[#922E3D] text-white text-[11px] font-bold shadow-sm select-none">
            -{discountPct}%
          </span>
        )}

        {/* Favorite / Like Button */}
        <button
          type="button"
          onClick={handleLikeClick}
          className={`absolute top-2.5 right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-[14px] flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
            liked
              ? 'bg-[#922E3D] text-white'
              : 'bg-white/90 hover:bg-white text-[#5C454C] hover:text-[#922E3D]'
          }`}
          title={liked ? 'Убрать из избранного' : 'Добавить в избранное'}
          aria-label={liked ? 'Убрать из избранного' : 'Добавить в избранное'}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
        </button>

        {/* Multi-photo Navigation Arrows */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevPhoto}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-black/45 hover:bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              aria-label="Предыдущее фото"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextPhoto}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-black/45 hover:bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              aria-label="Следующее фото"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </>
        )}

        {/* Dots Indicator */}
        {photos.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center bg-black/35 px-1.5 rounded-xl">
            {photos.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={(e) => handleDotClick(e, dotIdx)}
                className="w-5 h-5 flex items-center justify-center cursor-pointer"
                aria-label={`Фото ${dotIdx + 1}`}
              >
                <span
                  className={`block rounded-md transition-colors ${
                    dotIdx === activePhoto
                      ? 'w-3.5 h-1.5 bg-white'
                      : 'w-1.5 h-1.5 bg-white/55 hover:bg-white/85'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info & Action Container */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <h3 className="font-sans text-[13px] sm:text-sm text-[#1C1215] font-medium leading-snug group-hover:text-[#922E3D] transition-colors line-clamp-2 min-h-[2.45em]">
          {bouquet.title}
        </h3>

        <div className="space-y-1.5">
          {comparePrice && (
            <div className="text-[11px] text-[#8E767E] line-through leading-none pl-1">
              {comparePrice.toLocaleString('ru-RU')} ₽
            </div>
          )}

          {/* Flowwow-style Price-to-Cart Button + compact MAX Icon */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleBuyClick}
              className={`flex-1 h-10 sm:h-11 px-3 rounded-[14px] font-semibold text-[13px] sm:text-sm flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
                justAdded
                  ? 'bg-[#922E3D] text-white'
                  : 'bg-[#F5EFEA] hover:bg-[#922E3D] text-[#1C1215] hover:text-white'
              }`}
              aria-label={`Купить «${bouquet.title}» за ${finalPrice.toLocaleString('ru-RU')} ₽`}
              title="Нажмите, чтобы добавить в корзину"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span className="truncate text-xs sm:text-[13px]">В корзине</span>
                </>
              ) : (
                <>
                  <span className="truncate">{finalPrice.toLocaleString('ru-RU')} ₽</span>
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0 opacity-65" />
                </>
              )}
            </button>

            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                const msg = `Здравствуйте! Хочу заказать: «${bouquet.title}» (${finalPrice.toLocaleString('ru-RU')} ₽) - https://цветы-софия.рф/#product-${bouquet.id}`;
                if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(msg).then(() => {
                    setMaxCopied(true);
                    setTimeout(() => setMaxCopied(false), 2500);
                  }).catch(() => {});
                }
              }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] flex items-center justify-center transition-colors active:scale-95 shrink-0 ${
                maxCopied
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-[#FDF2F4] hover:bg-[#F7DCE2] text-[#922E3D]'
              }`}
              title={maxCopied ? 'Название и цена букета скопированы, вставьте в чат MAX' : 'Заказать в MAX (скопирует название букета)'}
              aria-label="Заказать букет в MAX"
            >
              {maxCopied ? <Check className="w-4 h-4" /> : <MaxIcon className="w-4 h-4" />}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
