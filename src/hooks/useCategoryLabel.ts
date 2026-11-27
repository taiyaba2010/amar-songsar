import { useTranslation } from 'react-i18next';
import type { Category } from '@/db/types';

export function useCategoryLabel(): (c: Category | undefined) => string {
  const { t } = useTranslation();
  return (c) => (c ? (c.nameKey ? t(c.nameKey) : c.name ?? '') : t('categories.other'));
}
