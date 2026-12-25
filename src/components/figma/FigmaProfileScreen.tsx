import React, { useState } from 'react';
import {
  User,
  LogOut,
  CheckCircle,
  Clock,
  ShoppingBag,
  ArrowRight,
  Trash2,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { calculateLoyaltyTier } from '../../types/customer';
import { SALON_MAX_URL } from '../../config/contacts';
import { MaxIcon } from '../common/MaxIcon';

interface FigmaProfileScreenProps {
  onOpenAuth: () => void;
  onOpenCrm?: () => void;
  onGoToCatalog?: () => void;
}

export const FigmaProfileScreen: React.FC<FigmaProfileScreenProps> = ({
  onOpenAuth,
  onGoToCatalog,
}) => {
  const { customer, isAuthLoading, logout, forgetCustomerData, changeCustomerPassword } = useAuth();
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isSavingPass, setIsSavingPass] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  if (isAuthLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-sm text-[#7C636B]">
        Проверяем профиль...
      </div>
    );
  }

  // 1. Not Logged In State
  if (!customer) {
    return (
      <div className="min-h-[70vh] bg-[#FAF7F5] flex items-center justify-center px-4 py-12 font-sans">
        <div className="w-full max-w-md bg-white rounded-[24px] p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-[999px] bg-[#F2ECE7] flex items-center justify-center mx-auto text-[#922E3D]">
            <User className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="font-sans text-2xl sm:text-3xl text-[#1C1215] font-semibold tracking-tight">
              Личный кабинет
            </h1>
            <p className="text-xs sm:text-sm text-[#6E565E] leading-relaxed">
              Войдите по номеру телефона, чтобы видеть статусы доставки, историю покупок и копить скидку до 10% в салоне «София».
            </p>
          </div>

          <button
            onClick={onOpenAuth}
            className="w-full h-12 px-7 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs sm:text-sm font-semibold transition-colors active:scale-95 cursor-pointer"
          >
            Войти или зарегистрироваться
          </button>
        </div>
      </div>
    );
  }

  const { tier, nextTier, amountToNextTier } = calculateLoyaltyTier(customer.totalSpent || 0);
  const nextTierPercent = nextTier ? nextTier.discountPercent : tier.discountPercent;
  const remainingToNext = amountToNextTier;
  const progressPercent = nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((customer.totalSpent - tier.minSpend) / (nextTier.minSpend - tier.minSpend)) * 100)
        )
      )
    : 100;

  const initials =
    `${customer.firstName?.[0] || ''}${customer.lastName?.[0] || ''}`.toUpperCase() ||
    customer.firstName?.[0]?.toUpperCase() ||
    'К';

  const allOrders = customer.orders || [];
  const activeOrders = allOrders.filter(
    (o) => o.status === 'Собирается' || o.status === 'В пути'
  );
  const completedOrders = allOrders.filter((o) => o.status === 'Доставлен');

  // 2. Logged In State (Airy Borderless Bento)
  return (
    <div className="min-h-screen bg-[#FAF7F5] pb-28 text-[#1C1215] font-sans">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-5">
        {/* Top Profile Strip */}
        <div className="bg-white rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-[999px] bg-[#922E3D] text-white font-semibold text-base flex items-center justify-center shrink-0 tracking-wide">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-semibold text-[#1C1215] truncate tracking-tight">
                  {customer.firstName} {customer.lastName}
                </h1>
                <span className="px-3 py-0.5 rounded-[999px] bg-[#F2ECE7] text-[#922E3D] text-[11px] font-semibold">
                  {customer.tier}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#6E565E] mt-0.5">
                {customer.phone}, клуб постоянных клиентов «София»
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="self-start sm:self-auto h-10 px-4 rounded-[999px] bg-[#FAF7F5] hover:bg-[#F2ECE7] text-xs font-semibold text-[#5C454C] hover:text-[#1C1215] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Выйти</span>
          </button>
        </div>

        {/* Hero Bento Row: Club Card (Left) + KPIs & Concierge (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Minimalist Modern Club Card */}
          <div className="lg:col-span-6 bg-white rounded-[24px] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.webp"
                  alt="София"
                  width={384}
                  height={245}
                  decoding="async"
                  className="h-7 w-auto object-contain"
                />
                <span className="text-xs font-medium text-[#6E565E]">Клубная карта</span>
              </div>
              <span className="px-3.5 py-1.5 rounded-[999px] bg-[#F2ECE7] text-xs font-semibold text-[#922E3D]">
                {customer.tier}
              </span>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs text-[#7C636B] block">Ваша постоянная скидка</span>
                <span className="font-faberge text-5xl sm:text-[62px] text-[#1C1215] leading-none mt-2 block tabular-nums">
                  {customer.discountPercent}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {[0, 5, 10].map((lvl) => {
                  const active = customer.discountPercent >= lvl;
                  return (
                    <span
                      key={lvl}
                      className={`h-8 px-3 rounded-[999px] text-xs font-semibold inline-flex items-center tabular-nums ${
                        active
                          ? 'bg-[#922E3D] text-white'
                          : 'bg-[#F5F0EC] text-[#6E565E]'
                      }`}
                    >
                      {lvl}%
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#FAF7F5] rounded-[16px] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#6E565E] tabular-nums">
                  Накоплено: <strong className="text-[#1C1215] font-semibold">{customer.totalSpent.toLocaleString('ru-RU')} ₽</strong>
                </span>
                <span className="text-[#922E3D] font-semibold tabular-nums">
                  До скидки {nextTierPercent}%: {remainingToNext.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="w-full h-2 bg-[#EAE2DC] rounded-[999px] overflow-hidden">
                <div
                  className="h-full bg-[#922E3D] rounded-[999px] transition-[width] duration-500"
                  style={{ width: `${Math.max(progressPercent, customer.totalSpent > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Bento Stack: 3 KPIs + MAX Concierge */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white rounded-[22px] p-5 flex flex-col justify-between">
                <span className="text-xs text-[#6E565E]">Всего покупок</span>
                <span className="text-lg sm:text-2xl font-bold text-[#1C1215] mt-2 tracking-tight">
                  {customer.totalSpent.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="bg-white rounded-[22px] p-5 flex flex-col justify-between">
                <span className="text-xs text-[#6E565E]">До скидки {nextTierPercent}%</span>
                <span className="text-lg sm:text-2xl font-bold text-[#922E3D] mt-2 tracking-tight">
                  {remainingToNext.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="bg-white rounded-[22px] p-5 flex flex-col justify-between">
                <span className="text-xs text-[#6E565E]">Заказов</span>
                <span className="text-lg sm:text-2xl font-bold text-[#1C1215] mt-2 tracking-tight">
                  {allOrders.length}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[22px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-1">
              <div className="space-y-1">
                <div className="text-sm sm:text-[15px] font-semibold text-[#1C1215]">
                  Персональный флорист в MAX
                </div>
                <p className="text-xs sm:text-[13px] text-[#6E565E] leading-relaxed">
                  Подбор редких сортов, согласование открытки и фото готового букета до выезда курьера.
                </p>
              </div>
              <a
                href={SALON_MAX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-5 rounded-[999px] bg-[#F2ECE7] hover:bg-[#922E3D] text-[#922E3D] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0 active:scale-95"
              >
                <MaxIcon className="w-4 h-4" />
                <span>Написать в MAX</span>
              </a>
            </div>
          </div>
        </div>

        {/* Orders & History Section */}
        <div className="space-y-4 pt-2">
          {/* Unified White Segmented Capsule Tabs */}
          <div className="inline-flex items-center gap-0.5 p-1 h-10 rounded-[999px] bg-white">
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className={`h-8 px-4 rounded-[999px] text-xs sm:text-[13px] transition-colors cursor-pointer ${
                !showHistory
                  ? 'bg-[#922E3D] text-white font-semibold'
                  : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#FAF7F5] font-medium'
              }`}
            >
              Текущие заказы ({activeOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className={`h-8 px-4 rounded-[999px] text-xs sm:text-[13px] transition-colors cursor-pointer ${
                showHistory
                  ? 'bg-[#922E3D] text-white font-semibold'
                  : 'text-[#5C454C] hover:text-[#1C1215] hover:bg-[#FAF7F5] font-medium'
              }`}
            >
              История покупок ({completedOrders.length})
            </button>
          </div>

          {!showHistory && (
            activeOrders.length > 0 ? (
              <div className="space-y-3.5">
                {activeOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-6 bg-white rounded-[24px] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-11 h-11 rounded-[999px] bg-[#F2ECE7] flex items-center justify-center text-[#922E3D] shrink-0">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] text-[#922E3D] font-semibold bg-[#F2ECE7] px-3 py-1 rounded-[999px] inline-flex items-center gap-1.5">
                            <CheckCircle className="w-3 h-3" />
                            <span>
                              {ord.orderNumber ? `${ord.orderNumber}: ` : ''}
                              {ord.status === 'В пути'
                                ? 'В пути, курьер выехал'
                                : 'Подтверждён, собирается флористом'}
                            </span>
                          </span>
                          <h4 className="text-sm sm:text-base font-semibold text-[#1C1215] mt-2">
                            {ord.items.join(', ')}
                          </h4>
                          <span className="text-xs text-[#6E565E] block mt-0.5">
                            Дата заказа: {ord.date}, г. Нижнекамск
                          </span>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <span className="text-xs text-[#6E565E] block">Сумма заказа</span>
                        <span className="font-sans text-2xl text-[#1C1215] font-bold">
                          {ord.finalAmount.toLocaleString('ru-RU')} ₽
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2.5">
                      <a
                        href={SALON_MAX_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-[999px] bg-[#F2ECE7] hover:bg-[#922E3D] text-[#922E3D] hover:text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <MaxIcon className="w-3.5 h-3.5" />
                        <span>Уточнить детали в MAX</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-10 sm:p-12 bg-white rounded-[24px] text-center space-y-4">
                <div className="w-14 h-14 rounded-[999px] bg-[#F2ECE7] text-[#922E3D] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-sans text-lg sm:text-xl text-[#1C1215] font-semibold">
                    У вас пока нет активных заказов
                  </h4>
                  <p className="text-xs sm:text-sm text-[#6E565E] max-w-md mx-auto leading-relaxed">
                    Когда вы оформите доставку букета, здесь появится статус сборки цветов флористом и время выезда курьера.
                  </p>
                </div>
                {onGoToCatalog && (
                  <div className="pt-1">
                    <button
                      onClick={onGoToCatalog}
                      className="inline-flex items-center gap-2 h-11 px-6 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs sm:text-sm font-semibold transition-colors active:scale-95 cursor-pointer"
                    >
                      <span>Выбрать букет в каталоге</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )
          )}

          {showHistory && (
            completedOrders.length > 0 ? (
              <div className="space-y-3">
                {completedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-5 sm:p-6 bg-white rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-[999px] bg-emerald-50 flex items-center justify-center shrink-0">
                        <CheckCircle className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-[999px]">
                            Доставлен
                          </span>
                          {ord.orderNumber && (
                            <span className="text-[11px] font-semibold text-[#922E3D]">{ord.orderNumber}</span>
                          )}
                          <span className="text-xs text-[#6E565E]">{ord.date}</span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-semibold text-[#1C1215] mt-1">
                          {ord.items.join(', ')}
                        </h4>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="font-sans text-lg text-[#1C1215] font-bold">
                        {ord.finalAmount.toLocaleString('ru-RU')} ₽
                      </span>
                      <a
                        href={SALON_MAX_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-[999px] bg-[#F2ECE7] hover:bg-[#922E3D] text-[#922E3D] hover:text-white text-xs font-semibold transition-colors"
                      >
                        Повторить заказ
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-10 bg-white rounded-[24px] text-center space-y-1.5">
                <span className="font-sans text-base text-[#1C1215] font-semibold block">
                  История покупок пока пуста
                </span>
                <span className="text-xs text-[#6E565E] block">
                  После оформления первой покупки здесь сохранится ваш электронный чек и состав композиции.
                </span>
              </div>
            )
          )}
        </div>

        {/* Security & Data Card (Password + 152-FZ) */}
        <div className="bg-white rounded-[24px] p-6 sm:p-7 space-y-5">
          {/* Password Row */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#1C1215]">Пароль от личного кабинета</div>
                <div className="text-xs text-[#6E565E] mt-0.5">
                  Вы можете обновить пароль для входа по номеру телефона.
                </div>
              </div>
              {!isChangingPass && (
                <button
                  type="button"
                  onClick={() => {
                    setIsChangingPass(true);
                    setPassError('');
                    setPassSuccess('');
                  }}
                  className="self-start sm:self-auto h-9 px-4 rounded-[999px] bg-[#FAF7F5] hover:bg-[#F2ECE7] text-[#1C1215] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 active:scale-95"
                >
                  <Lock className="w-3.5 h-3.5 text-[#922E3D]" />
                  <span>Сменить пароль</span>
                </button>
              )}
            </div>

            {passSuccess && (
              <div className="px-4 py-3 rounded-[16px] bg-emerald-50 text-xs text-emerald-800 font-medium">
                {passSuccess}
              </div>
            )}

            {isChangingPass && (
              <div className="p-4 sm:p-5 rounded-[18px] bg-[#FAF7F5] space-y-3">
                {passError && (
                  <div className="px-3.5 py-2.5 rounded-[14px] bg-rose-50 text-xs text-rose-700 font-medium">
                    {passError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Текущий пароль"
                    className="h-10 px-4 rounded-[14px] bg-white text-xs sm:text-[13px] text-[#1C1215] placeholder:text-[#9E878F] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Новый пароль (от 6 символов)"
                    className="h-10 px-4 rounded-[14px] bg-white text-xs sm:text-[13px] text-[#1C1215] placeholder:text-[#9E878F] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Повторите новый пароль"
                    className="h-10 px-4 rounded-[14px] bg-white text-xs sm:text-[13px] text-[#1C1215] placeholder:text-[#9E878F] focus:outline-none focus:ring-2 focus:ring-[#922E3D]/20"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSavingPass}
                    onClick={async () => {
                      setPassError('');
                      setPassSuccess('');
                      if (!currentPassword) {
                        setPassError('Введите текущий пароль');
                        return;
                      }
                      if (newPassword.length < 6) {
                        setPassError('Новый пароль должен содержать минимум 6 символов');
                        return;
                      }
                      if (newPassword !== confirmNewPassword) {
                        setPassError('Новые пароли не совпадают');
                        return;
                      }
                      setIsSavingPass(true);
                      const res = await changeCustomerPassword(currentPassword, newPassword);
                      setIsSavingPass(false);
                      if (!res.ok) {
                        setPassError(res.error || 'Не удалось сменить пароль');
                      } else {
                        setCurrentPassword('');
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setIsChangingPass(false);
                        setPassSuccess('Пароль успешно обновлён.');
                      }
                    }}
                    className="h-9 px-5 rounded-[999px] bg-[#922E3D] hover:bg-[#6E1F2B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {isSavingPass ? 'Сохранение...' : 'Сохранить пароль'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingPass(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmNewPassword('');
                      setPassError('');
                    }}
                    className="h-9 px-4 rounded-[999px] bg-white hover:bg-[#F2ECE7] text-xs font-medium text-[#5C454C] cursor-pointer transition-colors"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="h-px bg-[#F2ECE7]" />

          {/* 152-FZ Delete Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#1C1215]">Персональные данные (152-ФЗ)</div>
              <div className="text-xs text-[#6E565E] mt-0.5">
                Вы можете в любой момент удалить профиль и обезличить свои данные.
              </div>
            </div>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setConfirmDelete(true);
                }}
                className="self-start sm:self-auto h-9 px-4 rounded-[999px] bg-[#FAF7F5] hover:bg-rose-50 text-[#6E565E] hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Удалить профиль</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {deleteError && <span className="text-xs text-rose-700">{deleteError}</span>}
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={async () => {
                    setIsDeleting(true);
                    setDeleteError('');
                    const res = await forgetCustomerData();
                    setIsDeleting(false);
                    if (!res.ok) {
                      setDeleteError(res.error || 'Ошибка удаления');
                    }
                  }}
                  className="h-9 px-4 rounded-[999px] bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {isDeleting ? 'Удаление...' : 'Подтвердить удаление'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="h-9 px-4 rounded-[999px] bg-[#FAF7F5] hover:bg-[#F2ECE7] text-xs font-medium text-[#5C454C] cursor-pointer transition-colors"
                >
                  Отмена
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
