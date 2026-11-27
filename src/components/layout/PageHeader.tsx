import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

export function PageHeader({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  return (
    <motion.header
      className="safe-top sticky top-0 z-20 flex items-center gap-2 glass-blur bg-[color-mix(in_srgb,var(--bg)_55%,transparent)] px-4 pb-3"
      initial={reduced ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
    >
      {back && (
        <button type="button" aria-label={t('common.back')} onClick={() => navigate(-1)} className="-ml-2 flex h-10 w-10 items-center justify-center rounded-btn text-muted">
          <ArrowLeft size={22} />
        </button>
      )}
      <h1 className="font-display theme-text theme-shimmer flex-1 text-2xl">{title}</h1>
      {right}
    </motion.header>
  );
}
