import { supabase } from './supabase.js';
import {
  sanitizeBudgets,
  sanitizeSettings,
  sanitizeTransaction,
} from '../utils/validate.js';
import { DEFAULT_BUDGETS, DEFAULT_SETTINGS } from '../data/seedData.js';

function txToRow(tx, userId) {
  return {
    id: tx.id,
    user_id: userId,
    title: tx.title,
    amount: Number(tx.amount),
    type: tx.type,
    category: tx.category,
    payment_method: tx.paymentMethod || 'Cash',
    date: tx.date,
    note: tx.note || '',
  };
}

function rowToTx(row) {
  return sanitizeTransaction(
    {
      id: row.id,
      title: row.title,
      amount: Number(row.amount),
      type: row.type,
      category: row.category,
      paymentMethod: row.payment_method,
      date: row.date,
      note: row.note || '',
    },
    row.id
  );
}

export async function fetchCloudState(userId) {
  if (!supabase || !userId) throw new Error('Not signed in');

  const [txRes, budgetRes, settingsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('id, title, amount, type, category, payment_method, date, note')
      .eq('user_id', userId)
      .order('date', { ascending: false }),
    supabase
      .from('budgets')
      .select('category_id, monthly_limit')
      .eq('user_id', userId),
    supabase
      .from('user_settings')
      .select('currency, theme, monthly_savings_goal')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (txRes.error) throw txRes.error;
  if (budgetRes.error) throw budgetRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const transactions = (txRes.data || []).map(rowToTx).filter(Boolean);

  const budgetMap = {};
  (budgetRes.data || []).forEach((row) => {
    budgetMap[row.category_id] = Number(row.monthly_limit);
  });
  const hasCloudBudgets = (budgetRes.data || []).length > 0;
  const budgets = hasCloudBudgets
    ? sanitizeBudgets(budgetMap, DEFAULT_BUDGETS)
    : null;

  const settings = settingsRes.data
    ? sanitizeSettings(
        {
          currency: settingsRes.data.currency,
          theme: settingsRes.data.theme,
          monthlySavingsGoal: Number(settingsRes.data.monthly_savings_goal),
        },
        DEFAULT_SETTINGS
      )
    : null;

  return { transactions, budgets, settings };
}

export async function upsertCloudTransaction(userId, tx) {
  if (!supabase || !userId || !tx) return;
  const { error } = await supabase
    .from('transactions')
    .upsert(txToRow(tx, userId), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function upsertCloudTransactionsBulk(userId, items) {
  if (!supabase || !userId || !items?.length) return;
  const rows = items.map((tx) => txToRow(tx, userId));
  // Chunk in batches of 200 for reliable payloads
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await supabase
      .from('transactions')
      .upsert(chunk, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
}

export async function deleteCloudTransaction(userId, txId) {
  if (!supabase || !userId || !txId) return;
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .eq('id', txId);
  if (error) throw error;
}

export async function clearCloudTransactions(userId) {
  if (!supabase || !userId) return;
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('user_id', userId);
  if (error) throw error;
}

export async function upsertCloudBudget(userId, categoryId, limit) {
  if (!supabase || !userId) return;
  const { error } = await supabase.from('budgets').upsert(
    {
      user_id: userId,
      category_id: categoryId,
      monthly_limit: Number(limit) || 0,
    },
    { onConflict: 'user_id,category_id' }
  );
  if (error) throw error;
}

export async function upsertCloudBudgetsAll(userId, budgetsObj) {
  if (!supabase || !userId || !budgetsObj) return;
  const rows = Object.entries(budgetsObj).map(([category_id, monthly_limit]) => ({
    user_id: userId,
    category_id,
    monthly_limit: Number(monthly_limit) || 0,
  }));
  if (!rows.length) return;
  const { error } = await supabase
    .from('budgets')
    .upsert(rows, { onConflict: 'user_id,category_id' });
  if (error) throw error;
}

export async function upsertCloudSettings(userId, settingsObj) {
  if (!supabase || !userId || !settingsObj) return;
  const { error } = await supabase.from('user_settings').upsert(
    {
      user_id: userId,
      currency: settingsObj.currency,
      theme: settingsObj.theme,
      monthly_savings_goal: Number(settingsObj.monthlySavingsGoal) || 0,
    },
    { onConflict: 'user_id' }
  );
  if (error) throw error;
}
