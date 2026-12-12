export const CATEGORIES = [
  'Sinh hoạt',
  'Ăn uống',
  'Dịch vụ',
  'Mua sắm',
  'Khác',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface CategoryMeta {
  name: Category;
  icon: 'home-outline' | 'restaurant-outline' | 'construct-outline' | 'bag-handle-outline' | 'apps-outline';
  accent: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  'Sinh hoạt': {
    name: 'Sinh hoạt',
    icon: 'home-outline',
    accent: '#15803D',
  },
  'Ăn uống': {
    name: 'Ăn uống',
    icon: 'restaurant-outline',
    accent: '#CA8A04',
  },
  'Dịch vụ': {
    name: 'Dịch vụ',
    icon: 'construct-outline',
    accent: '#0D9488',
  },
  'Mua sắm': {
    name: 'Mua sắm',
    icon: 'bag-handle-outline',
    accent: '#65A30D',
  },
  'Khác': {
    name: 'Khác',
    icon: 'apps-outline',
    accent: '#4D7C0F',
  },
};
