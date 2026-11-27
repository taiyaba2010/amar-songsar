import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE } from '@/lib/motion';

const DELETE_AT = -110;
const EDIT_AT = 90;

interface SwipeRowProps { children: ReactNode; onDelete: () => void; onEdit: () => void; onTap: () => void; deleteLabel: string; editLabel: string }

/**
 * Rubber-band drag gives physical feedback; crossing a threshold commits, otherwise it springs back.
 * Buttons stay keyboard-accessible for users who can't swipe.
 */
export function SwipeRow({ children, onDelete, onEdit, onTap, deleteLabel, editLabel }: SwipeRowProps) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const delOpacity = useTransform(x, [-120, -30, 0], [1, 0.4, 0]);
  const editOpacity = useTransform(x, [0, 30, 100], [0, 0.4, 1]);
  // Glass shows through at rest; the row turns opaque only while it slides over the action buttons.
  const rowBg = useTransform(x, (v) => (v === 0 ? 'transparent' : 'var(--surface)'));

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo): void => {
    if (info.offset.x <= DELETE_AT) {
      if (reduced) return onDelete();
      void animate(x, -window.innerWidth, { duration: DURATION.micro, ease: EASE.in }).then(() => onDelete());
      return;
    }
    if (info.offset.x >= EDIT_AT) onEdit();
    if (reduced) x.set(0);
    else void animate(x, 0, { type: 'spring', stiffness: 600, damping: 38 });
  };

  return (
    <div className="relative overflow-hidden">
      <motion.button type="button" aria-label={deleteLabel} onClick={onDelete} style={{ opacity: delOpacity }} className="absolute inset-y-0 right-0 flex w-28 items-center justify-end bg-expense pr-5 text-on-fill">
        <Trash2 size={20} />
      </motion.button>
      <motion.button type="button" aria-label={editLabel} onClick={onEdit} style={{ opacity: editOpacity }} className="absolute inset-y-0 left-0 flex w-28 items-center justify-start pl-5 text-on-primary" >
        <span className="btn-theme absolute inset-0" />
        <Pencil size={20} className="relative" />
      </motion.button>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={reduced ? 0.4 : { left: 0.9, right: 0.6 }}
        style={{ x, backgroundColor: rowBg }}
        onDragEnd={onDragEnd}
        // onTap only fires when the pointer didn't drag, so swipe and tap never collide.
        onTap={onTap}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onTap()}
        className="relative cursor-pointer px-4 touch-pan-y active:bg-field"
      >
        {children}
      </motion.div>
    </div>
  );
}
