import { create } from 'zustand';
import type { Transaction } from '@/db/types';

export type ToastKind = 'success' | 'error' | 'undo';
export interface Toast { id: number; kind: ToastKind; message: string; onUndo?: () => void; durationMs: number }

interface UIState {
  sheetOpen: boolean;
  editing: Transaction | null;
  openAdd: () => void;
  openEdit: (tx: Transaction) => void;
  closeSheet: () => void;

  /** Transaction whose Edit/Delete action sheet is open (tap a row). */
  actionTx: Transaction | null;
  openActions: (tx: Transaction) => void;
  closeActions: () => void;

  /** Transaction whose "add / subtract amount" sheet is open. */
  adjustTx: Transaction | null;
  openAdjust: (tx: Transaction) => void;
  closeAdjust: () => void;

  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id' | 'durationMs'> & { durationMs?: number }) => void;
  dismissToast: (id: number) => void;

  /** Bumped after a restore so the Dashboard replays "The Settling". */
  replayKey: number;
  restoreOverlay: boolean;
  triggerRestoreReplay: () => void;
}

let toastSeq = 0;

export const useUI = create<UIState>((set, get) => ({
  sheetOpen: false,
  editing: null,
  openAdd: () => set({ sheetOpen: true, editing: null }),
  openEdit: (tx) => set({ sheetOpen: true, editing: tx }),
  closeSheet: () => set({ sheetOpen: false }),

  actionTx: null,
  openActions: (tx) => set({ actionTx: tx }),
  closeActions: () => set({ actionTx: null }),

  adjustTx: null,
  openAdjust: (tx) => set({ adjustTx: tx }),
  closeAdjust: () => set({ adjustTx: null }),

  toasts: [],
  pushToast: (t) => {
    const id = ++toastSeq;
    const durationMs = t.durationMs ?? (t.kind === 'undo' ? 5000 : 2500);
    // Only one toast at a time keeps the feedback channel legible.
    set({ toasts: [{ ...t, id, durationMs }] });
    window.setTimeout(() => get().dismissToast(id), durationMs);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

  replayKey: 0,
  restoreOverlay: false,
  triggerRestoreReplay: () => {
    set({ restoreOverlay: true });
    window.setTimeout(() => set((s) => ({ restoreOverlay: false, replayKey: s.replayKey + 1 })), 800);
  },
}));
