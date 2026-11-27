import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import type { Category, Transaction } from '@/db/types';

export function useTransactions(): Transaction[] | undefined {
  return useLiveQuery(() => db.transactions.orderBy('date').reverse().toArray(), []);
}

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => db.categories.orderBy('order').toArray(), []);
}

export function useCategoryMap(): Map<string, Category> {
  const cats = useCategories();
  return new Map((cats ?? []).map((c) => [c.id, c]));
}

export function useBackupLogs() {
  return useLiveQuery(() => db.backupLogs.orderBy('createdAt').reverse().limit(10).toArray(), []);
}

export function useSnapshots() {
  return useLiveQuery(() => db.snapshots.orderBy('createdAt').reverse().limit(10).toArray(), []);
}
