import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Clock, Phone, Navigation } from 'lucide-react';
import { MaxIcon } from '../common/MaxIcon';
import { SALON_MAX_URL } from '../../config/contacts';

export const FigmaMapSection: React.FC = () => {
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shouldLoadMap) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadMap(true);
      return;
    }
    const el = mapContainerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadMap]);

  return (
    <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 mt-10 mb-10 font-sans text-[#1C1215] select-none">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column: Clean White Salon Info Card */}
        <div className="lg:col-span-5 bg-white rounded-[24px] p-7 sm:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <span className="inline-flex items-center px-3 py-1 rounded-[999px] bg-[#FAF7F5] text-[11px] font-semibold text-[#922E3D]">
              Салон в Нижнекамске
            </span>

            <h2 className="font-sans text-2xl sm:text-[28px] text-[#1C1215] font-semibold leading-tight tracking-tight">
              Ждём вас на пр. Шинников, 13В
            </h2>

            <p className="text-xs sm:text-sm text-[#6E565E] font-normal leading-relaxed">
              Заходите выбрать букет вживую или закажите доставку по городу от 30 минут.
            </p>

            <div className="space-y-3.5 pt-2 text-xs sm:text-[13px] text-[#5C454C]">
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-[999px] bg-[#FAF7F5] flex items-center justify-center shrink-0 text-[#922E3D]">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-[#1C1215] block">г. Нижнекамск, пр. Шинников, 13В</span>
                  <span className="text-[11.5px] text-[#6E565E]">Удобная парковка у входа</span>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-[999px] bg-[#FAF7F5] flex items-center justify-center shrink-0 text-[#922E3D]">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-[#1C1215] block">Ежедневно с 08:00 до 21:00</span>
                  <span className="text-[11.5px] text-[#6E565E]">Без перерывов и выходных</span>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-[999px] bg-[#FAF7F5] flex items-center justify-center shrink-0 text-[#922E3D]">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <a
                    href="tel:+79172563235"
                    className="text-[#1C1215] hover:text-[#922E3D] font-semibold transition-colors block"
                  >
                    +7 (917) 256-32-35
                  </a>
                  <span className="text-[11.5px] text-[#6E565E]">Звонок флористу</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Action Capsules */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <a
              href="https://yandex.ru/maps/org/sofiya/105599949171"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[160px] h-11 px-5 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-colors active:scale-95"
              title="Открыть на Яндекс Картах и построить маршрут"
            >
              <Navigation className="w-4 h-4" />
              <span>Построить маршрут</span>
            </a>

            <a
              href={SALON_MAX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-5 rounded-[999px] bg-[#F2ECE7] hover:bg-[#EAE1DA] text-[#922E3D] font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-colors active:scale-95"
            >
              <MaxIcon className="w-4 h-4" />
              <span>Чат в MAX</span>
            </a>
          </div>
        </div>

        {/* Right Column: Framed Yandex Map Card */}
        <div
          ref={mapContainerRef}
          className="lg:col-span-7 relative min-h-[360px] sm:min-h-[420px] rounded-[24px] overflow-hidden bg-white p-2"
        >
          {shouldLoadMap ? (
            <iframe
              src="https://yandex.ru/map-widget/v1/?ll=51.817377%2C55.647041&z=17&l=map&pt=51.817377%2C55.647041%2Cpm2rdm"
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen={true}
              loading="lazy"
              title="Салон цветов «София» на Яндекс Картах"
              className="w-full h-full min-h-[344px] sm:min-h-[404px] border-0 rounded-[18px]"
            />
          ) : (
            <div className="w-full h-full min-h-[344px] sm:min-h-[404px] rounded-[18px] flex flex-col items-center justify-center p-6 text-center bg-[#FAF7F5] space-y-4">
              <div className="w-12 h-12 rounded-[999px] bg-[#F2ECE7] text-[#922E3D] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-sm">
                <div className="text-sm sm:text-base font-semibold text-[#1C1215]">
                  Салон цветов «София» на Яндекс Картах
                </div>
                <p className="text-xs text-[#6E565E]">
                  г. Нижнекамск, пр. Шинников, д. 13В, ежедневно 08:00–21:00
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShouldLoadMap(true)}
                  className="h-10 px-5 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white font-semibold text-xs transition-colors cursor-pointer active:scale-95"
                >
                  Показать карту
                </button>
                <a
                  href="https://yandex.ru/maps/org/sofiya/105599949171"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-5 rounded-[999px] bg-white hover:bg-[#F3ECE8] text-[#1C1215] font-medium text-xs inline-flex items-center transition-colors"
                >
                  Открыть в Яндекс Картах
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
