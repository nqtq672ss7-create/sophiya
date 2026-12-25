import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ShoppingCart, Check, X, Clock, MapPin, Share2, Palette } from 'lucide-react';
import { Bouquet } from '../../types/figma-app';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';
import { formatBouquetAlt } from '../../utils/routes';

interface FigmaProductDetailModalProps {
  bouquet: Bouquet|null;
  allBouquets?: Bouquet[];
  onSelectBouquet?: (bouquet: Bouquet) => void;
  onClose: () => void;
  onAddToCart: (bouquet: Bouquet) => void;
  userDiscount?: number;
}

export const FigmaProductDetailModal: React.FC<FigmaProductDetailModalProps> = ({
  bouquet,
  allBouquets = [],
  onSelectBouquet,
  onClose,
  onAddToCart,
  userDiscount = 0,
}) => {
  const [activeTab, setActiveTab] = useState<'desc'|'specs'>('desc');
  const [isAdded, setIsAdded] = useState(false);
  const [maxCopied, setMaxCopied] = useState(false);
  const [colorCopied, setColorCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    setActivePhoto(0);
    setActiveTab('desc');
    setIsAdded(false);
    setMaxCopied(false);
    setColorCopied(false);
    setSharedCopied(false);
  }, [bouquet?.id]);

  const similarBouquets = useMemo(() => {
    if (!bouquet || allBouquets.length === 0) return [];
    const basePrice = bouquet.price || 3000;
    return allBouquets
      .filter((b) => b.id !== bouquet.id && b.inStock && b.price > 0)
      .map((b) => {
        const sameCategory = b.category === bouquet.category ? 0 : 1;
        const priceDiff = Math.abs(b.price - basePrice) / Math.max(basePrice, 1);
        return { b, score: sameCategory * 10 + priceDiff };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 4)
      .map((item) => item.b);
  }, [bouquet, allBouquets]);

  if (!bouquet) return null;

  const productUrl = `https://цветы-софия.рф/#product-${bouquet.id}`;

  const handleShare = async () => {
    const shareTitle = `${bouquet.title} — ${finalPrice.toLocaleString('ru-RU')} ₽`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareTitle, url: productUrl });
        return;
      } catch {}
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${shareTitle}\n${productUrl}`).then(() => {
        setSharedCopied(true);
        setTimeout(() => setSharedCopied(false), 2500);
      }).catch(() => {});
    }
  };

  const photos = (bouquet.images && bouquet.images.length > 0 ? bouquet.images : [bouquet.image]).slice(0, 3);

  const finalPrice = userDiscount > 0
    ? Math.round(bouquet.price * (1 - userDiscount / 100))
    : bouquet.price;

  const handleAdd = () => {
    onAddToCart(bouquet);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-0 sm:p-4 md:p-6 select-none font-sans text-[#1C1215] overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      {/* Modal Dialog */}
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-4xl bg-[#FAF7F5] sm:rounded-xl shadow-2xl overflow-hidden border-0 sm:border border-[#E5DDD9] flex flex-col md:flex-row my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Column: Image Section */}
        <div
          className="relative w-full md:w-1/2 md:aspect-auto bg-[#1C1215] shrink-0 select-none"
          style={{ minHeight: '320px' }}
        >
          <img
            src={photos[activePhoto] || bouquet.image}
            alt={formatBouquetAlt(bouquet.title)}
            className="w-full h-full object-cover transition-opacity duration-300"
          />

          {/* Close/Back Button */}
          <button
            onClick={onClose}
            className="absolute top-4 left-4 w-9 h-9 rounded-lg bg-black/60 hover:bg-black/80 flex items-center justify-center text-white transition-colors shadow-lg cursor-pointer z-10"
            aria-label="Закрыть"
          >
            <ChevronLeft className="w-5 h-5 sm:hidden" />
            <X className="w-5 h-5 hidden sm:inline" />
          </button>

          {/* Prev / Next photo buttons */}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActivePhoto((prev) => (prev > 0 ? prev - 1 : photos.length - 1))}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Предыдущее фото"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActivePhoto((prev) => (prev < photos.length - 1 ? prev + 1 : 0))}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Следующее фото"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Stock Badge */}
          <div className="absolute top-4 right-4">
            {bouquet.inStock ? (
              <span className="bg-emerald-700 text-white text-[11px] font-medium px-2.5 py-1 rounded-md shadow-sm">
                В наличии в салоне
              </span>
            ) : (
              <span className="bg-[#1C1215]/80 text-white text-[11px] font-medium px-2.5 py-1 rounded-md shadow-sm">
                Под заказ
              </span>
            )}
          </div>

          {/* Interactive Dots Indicator */}
          {photos.length > 1 && (
            <div className="absolute bottom-2 left-0 right-0 flex justify-center">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className="w-7 h-7 flex items-center justify-center cursor-pointer"
                  aria-label={`Фото ${idx + 1}`}
                >
                  <span
                    className={`block rounded-sm transition-colors ${
                      idx === activePhoto
                        ? 'w-5 h-2 bg-white'
                        : 'w-2 h-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Info & Action Section */}
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-8 overflow-y-auto">
          <div>
            {/* Header / Subtitle */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase tracking-[0.2em] text-[#922E3D] font-semibold">
                {bouquet.category}, салон «София»
              </span>

              {userDiscount > 0 && (
                <span className="text-xs bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded-md">
                  Ваша скидка {userDiscount}%
                </span>
              )}
            </div>

            {/* Title */}
            <h2 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold leading-tight mb-3">
              {bouquet.title}
            </h2>

            {/* Price Row */}
            <div className="flex items-baseline gap-3 mb-6 flex-wrap">
              <span className="font-sans text-3xl text-[#922E3D] font-bold">
                {finalPrice.toLocaleString('ru-RU')} ₽
              </span>
              {(() => {
                const crossedPrice =
                  userDiscount > 0
                    ? Math.max(bouquet.price, bouquet.oldPrice || 0)
                    : bouquet.oldPrice && bouquet.oldPrice > finalPrice
                    ? bouquet.oldPrice
                    : 0;
                if (!crossedPrice || crossedPrice <= finalPrice) return null;
                const pct = Math.round(((crossedPrice - finalPrice) / crossedPrice) * 100);
                return (
                  <>
                    <span className="text-base text-[#A08890] line-through">
                      {crossedPrice.toLocaleString('ru-RU')} ₽
                    </span>
                    {pct > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold">
                        -{pct}%
                      </span>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Tabs: Описание / Характеристики */}
            <div className="flex rounded-xl bg-[#E5DDD9]/60 p-1 mb-6">
              <button
                onClick={() => setActiveTab('desc')}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === 'desc'
                    ? 'bg-white text-[#1C1215] shadow-sm font-semibold'
                    : 'text-[#5C454C] hover:text-[#1C1215]'
                }`}
              >
                Описание
              </button>
              <button
                onClick={() => setActiveTab('specs')}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === 'specs'
                    ? 'bg-[#922E3D] text-white shadow-sm font-semibold'
                    : 'text-[#5C454C] hover:text-[#1C1215]'
                }`}
              >
                Характеристики
              </button>
            </div>

            {/* Tab 1: Description */}
            {activeTab === 'desc' && (
              <div className="text-xs sm:text-sm text-[#5C454C] font-light leading-relaxed space-y-4">
                <p>{bouquet.description}</p>

                <div className="p-4 rounded-xl bg-white border border-[#E5DDD9] shadow-sm space-y-2 text-xs text-[#1C1215]">
                  <div className="flex items-center gap-2 text-[#922E3D] font-medium">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Доставка по Нижнекамску от 30 минут</span>
                  </div>
                  <p className="text-[#7C636B] font-light pl-6">
                    Бережная транспортировка в специальном аквабоксе с водой. Обязательное фото готового букета в MAX перед выездом курьера.
                  </p>

                  <div className="flex items-center gap-2 text-[#922E3D] font-medium pt-1">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Самовывоз: пр. Шинников, 13В</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Specs */}
            {activeTab === 'specs' && (
              <div className="space-y-3 text-xs sm:text-sm">
                <div className="py-2.5 border-b border-[#E5DDD9] flex justify-between">
                  <span className="text-[#7C636B]">Высота композиции:</span>
                  <span className="font-medium text-[#1C1215]">{bouquet.characteristics.height}</span>
                </div>
                <div className="py-2.5 border-b border-[#E5DDD9] flex justify-between">
                  <span className="text-[#7C636B]">Состав:</span>
                  <span className="font-medium text-[#1C1215]">{bouquet.characteristics.flowersCount}</span>
                </div>
                <div className="py-2.5 border-b border-[#E5DDD9] flex justify-between">
                  <span className="text-[#7C636B]">Стойкость:</span>
                  <span className="font-medium text-[#1C1215]">{bouquet.characteristics.durability}</span>
                </div>
                <div className="py-2.5 border-b border-[#E5DDD9] flex justify-between">
                  <span className="text-[#7C636B]">Оформление:</span>
                  <span className="font-medium text-[#1C1215]">{bouquet.characteristics.packaging}</span>
                </div>
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="pt-6 mt-6 border-t border-[#E5DDD9] flex items-center gap-3">
            <button
              onClick={handleAdd}
              className={`flex-1 py-3.5 px-4 rounded-xl font-medium text-xs sm:text-sm transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
                isAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#922E3D] hover:bg-[#611720] text-white active:scale-95'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Добавлено в корзину!</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>В корзину ({finalPrice.toLocaleString('ru-RU')} ₽)</span>
                </>
              )}
            </button>

            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                const msg = `Здравствуйте! Хочу заказать: «${bouquet.title}» (${finalPrice.toLocaleString('ru-RU')} ₽) — ${productUrl}`;
                if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(msg).then(() => {
                    setMaxCopied(true);
                    setTimeout(() => setMaxCopied(false), 3000);
                  }).catch(() => {});
                }
              }}
              className={`px-3.5 h-12 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors shadow-sm active:scale-95 shrink-0 ${
                maxCopied
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-[#922E3D]/10 hover:bg-[#922E3D]/20 text-[#922E3D] border-[#922E3D]/20'
              }`}
              title="Скопировать название и цену букета и открыть чат MAX"
              aria-label="Заказать букет в MAX"
            >
              {maxCopied ? <Check className="w-4 h-4 shrink-0" /> : <MaxIcon className="w-4 h-4 shrink-0" />}
              <span>{maxCopied ? 'Вставьте в MAX' : 'В MAX'}</span>
            </a>
          </div>

          {/* Secondary Quick Actions: Different Color & Share */}
          <div className="pt-3 flex flex-wrap items-center gap-2">
            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                const msg = `Здравствуйте! Понравился букет «${bouquet.title}» (${finalPrice.toLocaleString('ru-RU')} ₽), можно собрать такой же в другом цвете? ${productUrl}`;
                if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(msg).then(() => {
                    setColorCopied(true);
                    setTimeout(() => setColorCopied(false), 3000);
                  }).catch(() => {});
                }
              }}
              className="flex-1 min-w-[160px] py-2 px-3 rounded-lg bg-white hover:bg-[#EFE7E3] border border-[#E5DDD9] text-[11px] sm:text-xs font-medium text-[#5C454C] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {colorCopied ? <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <Palette className="w-3.5 h-3.5 text-[#922E3D] shrink-0" />}
              <span>{colorCopied ? 'Запрос скопирован для MAX' : 'Хочу такой, но в другом цвете'}</span>
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="py-2 px-3 rounded-lg bg-white hover:bg-[#EFE7E3] border border-[#E5DDD9] text-[11px] sm:text-xs font-medium text-[#5C454C] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {sharedCopied ? <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <Share2 className="w-3.5 h-3.5 text-[#922E3D] shrink-0" />}
              <span>{sharedCopied ? 'Ссылка скопирована' : 'Поделиться'}</span>
            </button>
          </div>

          {/* Similar Bouquets */}
          {similarBouquets.length > 0 && onSelectBouquet && (
            <div className="pt-5 mt-5 border-t border-[#E5DDD9] space-y-2.5">
              <div className="text-xs font-semibold text-[#1C1215]">Похожие букеты</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {similarBouquets.map((sim) => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectBouquet(sim)}
                    className="text-left p-1.5 rounded-lg bg-white hover:bg-[#EFE7E3] border border-[#E5DDD9] transition-colors cursor-pointer group"
                  >
                    <div className="aspect-square rounded-md overflow-hidden bg-[#FAF7F5] mb-1.5">
                      <img
                        src={sim.image}
                        alt={sim.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[11px] font-medium text-[#1C1215] line-clamp-1 group-hover:text-[#922E3D]">
                      {sim.title}
                    </div>
                    <div className="text-[11px] font-bold text-[#922E3D] mt-0.5">
                      {sim.price.toLocaleString('ru-RU')} ₽
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
