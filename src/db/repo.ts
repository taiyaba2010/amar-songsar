import { db } from './schema';
import type { Category, Transaction, TxType } from './types';
import { uid } from '@/lib/utils';
import { maybeAutoBackup } from '@/backup';

export interface TxInput { type: TxType; amount: number; categoryId: string; date: string; note: string }

export async function addTransaction(input: TxInput): Promise<Transaction> {
  const now = Date.now();
  const tx: Transaction = { id: uid(), ...input, createdAt: now, updatedAt: now };
  await db.transactions.add(tx);
  void maybeAutoBackup(true);
  return tx;
}

export async function updateTransaction(id: string, input: TxInput): Promise<void> {
  await db.transactions.update(id, { ...input, updatedAt: Date.now() });
  void maybeAutoBackup(true);
}

export async function deleteTransaction(id: string): Promise<Transaction | undefined> {
  const tx = await db.transactions.get(id);
  await db.transactions.delete(id);
  if (tx) void maybeAutoBackup(true);
  return tx;
}

export type AdjustResult = { ok: true; tx: Transaction } | { ok: false; error: 'notFound' | 'invalid' | 'negative' };

/** Add (delta > 0) or subtract (delta < 0) from a transaction's amount, keeping a history entry. */
export async function adjustTransactionAmount(id: string, delta: number, note?: string): Promise<AdjustResult> {
  if (!Number.isFinite(delta) || delta === 0) return { ok: false, error: 'invalid' };
  const result = await db.transaction('rw', db.transactions, async (): Promise<AdjustResult> => {
    const tx = await db.transactions.get(id);
    if (!tx) return { ok: false, error: 'notFound' };
    const before = tx.amount;
    const after = Math.round((before + delta) * 100) / 100;
    if (after < 0) return { ok: false, error: 'negative' };
    const now = Date.now();
    const entry = { at: now, delta: Math.round(delta * 100) / 100, before, after, ...(note?.trim() ? { note: note.trim().slice(0, 120) } : {}) };
    const adjustments = [...(Array.isArray(tx.adjustments) ? tx.adjustments : []), entry];
    await db.transactions.update(id, { amount: after, updatedAt: now, adjustments });
    return { ok: true, tx: { ...tx, amount: after, updatedAt: now, adjustments } };
  });
  if (result.ok) void maybeAutoBackup(true);
  return result;
}

/** Used by the Undo snackbar. */
export async function restoreTransaction(tx: Transaction): Promise<void> {
  await db.transactions.put(tx);
}

export async function addCategory(input: { type: TxType; name: string; color: string; icon: string }): Promise<Category> {
  const order = await db.categories.where('type').equals(input.type).count();
  const cat: Category = { id: uid(), builtIn: false, order, ...input };
  await db.categories.add(cat);
  void maybeAutoBackup(true);
  return cat;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const used = await db.transactions.where('categoryId').equals(id).count();
  if (used > 0) return false;
  await db.categories.delete(id);
  void maybeAutoBackup(true);
  return true;
}
