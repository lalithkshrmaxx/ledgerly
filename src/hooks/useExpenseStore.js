import { useState, useEffect, useCallback, useRef } from 'react';
import {
  createSeedTransactions,
  DEFAULT_BUDGETS,
  DEFAULT_SETTINGS,
} from '../data/seedData';
import {
  sanitizeBudgets,
  sanitizeSettings,
  sanitizeTransaction,
  MAX_AMOUNT,
} from '../utils/validate';
import {
  fetchCloudState,
  upsertCloudTransaction,
  upsertCloudTransactionsBulk,
  deleteCloudTransaction,
  clearCloudTransactions,
  upsertCloudBudget,
  upsertCloudBudgetsAll,
  upsertCloudSettings,
} from '../lib/cloudSync.js';

const STORAGE_KEYS = {
  transactions: 'ledgerly_transactions_v1',
  budgets: 'ledgerly_budgets_v1',
  settings: 'ledgerly_settings_v1',
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function useExpenseStore(user, onNotify) {
  const userId = user?.id || null;

  const [transactions, setTransactions] = useState(() => {
    const stored = readJSON(STORAGE_KEYS.transactions, null);
    if (!Array.isArray(stored)) return createSeedTransactions();
    return stored
      .map((item, i) => sanitizeTransaction(item, `stored-${i}`))
      .filter(Boolean);
  });

  const [budgets, setBudgets] = useState(() =>
    sanitizeBudgets(readJSON(STORAGE_KEYS.budgets, {}), DEFAULT_BUDGETS)
  );

  const [settings, setSettings] = useState(() =>
    sanitizeSettings(readJSON(STORAGE_KEYS.settings, {}), DEFAULT_SETTINGS)
  );

  const [syncStatus, setSyncStatus] = useState(userId ? 'syncing' : 'local');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const txRef = useRef(transactions);
  const budgetsRef = useRef(budgets);
  const settingsRef = useRef(settings);
  txRef.current = transactions;
  budgetsRef.current = budgets;
  settingsRef.current = settings;

  // Persist locally on every change (offline-first cache)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // ignore quota errors
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
    document.documentElement.setAttribute('data-theme', settings.theme || 'light');
  }, [settings]);

  const runSync = useCallback(
    async (task) => {
      if (!userId) return;
      setSyncStatus('syncing');
      try {
        await task();
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch {
        setSyncStatus('error');
      }
    },
    [userId]
  );

  const pullFromCloud = useCallback(
    async (uid, { mergeLocalIfEmpty = false } = {}) => {
      if (!uid) return;
      setSyncStatus('syncing');
      try {
        const cloud = await fetchCloudState(uid);

        if (cloud.transactions.length > 0) {
          setTransactions(cloud.transactions);
        } else if (mergeLocalIfEmpty) {
          const realLocal = txRef.current.filter((t) => !t.id.startsWith('seed-'));
          if (realLocal.length > 0) {
            await upsertCloudTransactionsBulk(uid, realLocal);
            setTransactions(realLocal);
            onNotify?.(`Synced ${realLocal.length} local transactions to cloud`);
          } else {
            // Start brand-new cloud accounts clean at ₹0 instead of pushing demo entries
            setTransactions([]);
          }
        } else {
          setTransactions([]);
        }

        if (cloud.budgets) {
          setBudgets(cloud.budgets);
        } else if (mergeLocalIfEmpty) {
          await upsertCloudBudgetsAll(uid, budgetsRef.current);
        }

        if (cloud.settings) {
          setSettings(cloud.settings);
        } else if (mergeLocalIfEmpty) {
          await upsertCloudSettings(uid, settingsRef.current);
        }

        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch {
        setSyncStatus('error');
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (!userId) {
      setSyncStatus('local');
      return;
    }
    pullFromCloud(userId, { mergeLocalIfEmpty: true });
  }, [userId, pullFromCloud]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    await pullFromCloud(userId, { mergeLocalIfEmpty: false });
    onNotify?.('Cloud sync complete');
  }, [userId, pullFromCloud, onNotify]);

  const addTransaction = useCallback(
    (tx) => {
      const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = sanitizeTransaction({ ...tx, id }, id);
      if (!entry) return null;
      setTransactions((prev) => [entry, ...prev]);
      if (userId) runSync(() => upsertCloudTransaction(userId, entry));
      return entry;
    },
    [userId, runSync]
  );

  const updateTransaction = useCallback(
    (id, updates) => {
      let updatedEntry = null;
      setTransactions((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const next = sanitizeTransaction({ ...t, ...updates, id }, id) || t;
          updatedEntry = next;
          return next;
        })
      );
      if (userId && updatedEntry) {
        const snapshot = updatedEntry;
        runSync(() => upsertCloudTransaction(userId, snapshot));
      }
    },
    [userId, runSync]
  );

  const deleteTransaction = useCallback(
    (id) => {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      if (userId) runSync(() => deleteCloudTransaction(userId, id));
    },
    [userId, runSync]
  );

  const importTransactions = useCallback(
    (items) => {
      if (!Array.isArray(items) || !items.length) return;
      const sanitized = items
        .map((item, idx) => sanitizeTransaction(item, `auto-${Date.now()}-${idx}`))
        .filter(Boolean);
      if (!sanitized.length) return;
      let added = [];
      setTransactions((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        added = sanitized.filter((t) => !existingIds.has(t.id));
        return added.length ? [...added, ...prev] : prev;
      });
      if (userId && added.length) {
        const snapshot = added;
        runSync(() => upsertCloudTransactionsBulk(userId, snapshot));
      }
      return added;
    },
    [userId, runSync]
  );

  const updateBudget = useCallback(
    (categoryId, limit) => {
      const num = Number(limit);
      const safe =
        Number.isFinite(num) && num >= 0
          ? Math.min(MAX_AMOUNT, Math.round(num * 100) / 100)
          : 0;
      setBudgets((prev) => sanitizeBudgets({ ...prev, [categoryId]: safe }, DEFAULT_BUDGETS));
      if (userId) runSync(() => upsertCloudBudget(userId, categoryId, safe));
    },
    [userId, runSync]
  );

  const updateSettings = useCallback(
    (partial) => {
      setSettings((prev) => {
        const next = sanitizeSettings({ ...prev, ...partial }, DEFAULT_SETTINGS);
        if (userId) runSync(() => upsertCloudSettings(userId, next));
        return next;
      });
    },
    [userId, runSync]
  );

  const resetSampleData = useCallback(() => {
    const sample = createSeedTransactions();
    setTransactions(sample);
    setBudgets(DEFAULT_BUDGETS);
    if (userId) {
      runSync(async () => {
        await clearCloudTransactions(userId);
        await upsertCloudTransactionsBulk(userId, sample);
        await upsertCloudBudgetsAll(userId, DEFAULT_BUDGETS);
      });
    }
  }, [userId, runSync]);

  const clearAllData = useCallback(() => {
    setTransactions([]);
    if (userId) runSync(() => clearCloudTransactions(userId));
  }, [userId, runSync]);

  return {
    transactions,
    budgets,
    settings,
    syncStatus,
    lastSyncedAt,
    syncNow,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
    updateBudget,
    updateSettings,
    resetSampleData,
    clearAllData,
  };
}
