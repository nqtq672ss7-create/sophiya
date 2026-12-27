import React, { useState, useEffect } from 'react';
import { Cookie, X } from 'lucide-react';
import { activateMetrikaOnConsent } from '../../utils/metrika';

interface CookieConsentBannerProps {
  onOpenCookiePolicy: () => void;
}

const CONSENT_STORE_ID = 'sophiya_cookie_consent_v1';

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onOpenCookiePolicy }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem(CONSENT_STORE_ID);
      if (!consent) {
        setIsVisible(true);
      }
    } catch {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem(CONSENT_STORE_ID, 'accepted');
    } catch {}
    activateMetrikaOnConsent();
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      className="fixed bottom-24 md:bottom-6 left-3 right-3 sm:left-6 sm:right-auto sm:max-w-[390px] z-40 bg-white text-[#1C1215] ring-1 ring-[#EAE2DC] rounded-[24px] p-4 shadow-[0_14px_40px_-14px_rgba(28,18,21,0.14)] font-sans text-xs animate-fadeIn"
      aria-label="Уведомление об использовании cookie"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-[999px] bg-[#F2ECE7] flex items-center justify-center text-[#922E3D] shrink-0 mt-0.5">
          <Cookie className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <p className="leading-relaxed text-[#5C454C] text-[12px]">
            Используем cookie для работы корзины и Яндекс Метрику после вашего согласия (152-ФЗ).
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAccept}
              className="h-8 px-4 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white font-semibold text-xs transition-colors cursor-pointer active:scale-95"
            >
              Понятно
            </button>

            <button
              type="button"
              onClick={onOpenCookiePolicy}
              className="h-8 px-3.5 rounded-[999px] bg-[#FAF7F5] hover:bg-[#F2ECE7] text-[#5C454C] hover:text-[#1C1215] font-medium text-xs transition-colors cursor-pointer"
            >
              Подробнее
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAccept}
          className="w-7 h-7 rounded-[999px] hover:bg-[#FAF7F5] text-[#6E565E] hover:text-[#1C1215] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          aria-label="Закрыть уведомление"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
