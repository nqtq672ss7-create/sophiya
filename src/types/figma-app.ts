export type BouquetCategory = 'Новогодние композиции'|'Новогодние ёлки'|'Подарочные наборы'|'Монобукеты'|'Авторские'|'Цветы поштучно'|'Коробки'|'Корзины'|'Шары'|'Топперы'|'Мягкие игрушки'|'Сладости'|'Комнатные растения'|(string & {});

export const ALL_BOUQUET_CATEGORIES: string[] = [
  'Все',
  'Новогодние композиции',
  'Новогодние ёлки',
  'Подарочные наборы',
  'Монобукеты',
  'Авторские',
  'Цветы поштучно',
  'Коробки',
  'Корзины',
  'Шары',
  'Топперы',
  'Мягкие игрушки',
  'Сладости',
  'Комнатные растения',
];

export const EDITABLE_CATEGORIES: string[] = [
  'Новогодние композиции',
  'Новогодние ёлки',
  'Подарочные наборы',
  'Монобукеты',
  'Авторские',
  'Цветы поштучно',
  'Коробки',
  'Корзины',
  'Шары',
  'Топперы',
  'Мягкие игрушки',
  'Сладости',
  'Комнатные растения',
];

export type BouquetColor = 'Розовый'|'Красный'|'Белый'|'Бордовый'|'Персиковый'|'Коричневый'|'Зелёный'|'Жёлтый'|'Бежевый'|'Голубой'|'Чёрный'|'Серебро'|'Золото'|(string & {});

export const EDITABLE_COLORS: BouquetColor[] = [
  'Розовый',
  'Красный',
  'Белый',
  'Бордовый',
  'Персиковый',
  'Коричневый',
  'Зелёный',
  'Жёлтый',
  'Бежевый',
  'Голубой',
  'Чёрный',
  'Серебро',
  'Золото',
];

export const ALL_BOUQUET_COLORS: string[] = ['Все', ...EDITABLE_COLORS];

export interface Bouquet {
  id: string;
  title: string;
  price: number;
  oldPrice?: number;
  category: BouquetCategory;
  color: BouquetColor;
  inStock: boolean;
  image: string;
  images?: string[];
  hasRealPhoto?: boolean;
  tags?: string[];
  flowerTypes?: string[];
  description: string;
  characteristics: {
    height: string;
    flowersCount: string;
    durability: string;
    packaging: string;
  };
}

export interface CartItem {
  bouquet: Bouquet;
  quantity: number;
}

export interface FilterOptions {
  minPrice: number;
  maxPrice: number;
  category: string;
  color: string;
}
