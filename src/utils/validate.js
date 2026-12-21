import {
  ALL_CATEGORIES,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
} from '../data/categories.js';
import { getTodayISO } from './format.js';

const ALLOWED_CATEGORY_IDS = new Set(ALL_CATEGORIES.map((c) => c.id));
const ALLOWED_EXPENSE_IDS = new Set(EXPENSE_CATEGORIES.map((c) => c.id));
const ALLOWED_CURRENCY_CODES = new Set(CURRENCIES.map((c) => c.code));
const ALLOWED_METHODS = new Set(PAYMENT_METHODS);
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ITEMS = 10000;
export const MAX_AMOUNT = 1_000_000_000;

export function isValidISODate(str) {
  if (typeof str !== 'string' || !ISO_DATE_RE.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function sanitizeText(val, maxLen = 120) {
  if (typeof val !== 'string') return '';
  // Strip ASCII control characters except standard space
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeAmount(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0 || num > MAX_AMOUNT) return null;
  return Math.round(num * 100) / 100;
}

export function sanitizeTransaction(raw, fallbackId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const title = sanitizeText(String(raw.title ?? ''), 120);
  const amount = sanitizeAmount(raw.amount);
  if (!title || amount === null) return null;

  const type = raw.type === 'income' ? 'income' : 'expense';
  const defaultCat = type === 'income' ? 'other_income' : 'other';
  const category =
    typeof raw.category === 'string' && ALLOWED_CATEGORY_IDS.has(raw.category)
      ? raw.category
      : defaultCat;
  const paymentMethod =
    typeof raw.paymentMethod === 'string' && ALLOWED_METHODS.has(raw.paymentMethod)
      ? raw.paymentMethod
      : 'Cash';
  const date = isValidISODate(raw.date) ? raw.date : getTodayISO();
  const note = sanitizeText(String(raw.note ?? ''), 500);
  const id =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(raw.id)
      ? raw.id
      : fallbackId;

  return { id, title, amount, type, category, paymentMethod, date, note };
}

export function sanitizeBudgets(raw, defaults) {
  const out = { ...defaults };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const key of Object.keys(raw)) {
    if (DANGEROUS_KEYS.has(key) || !ALLOWED_EXPENSE_IDS.has(key)) continue;
    const val = Number(raw[key]);
    if (Number.isFinite(val) && val >= 0 && val <= MAX_AMOUNT) {
      out[key] = Math.round(val * 100) / 100;
    }
  }
  return out;
}

export function sanitizeSettings(raw, defaults) {
  const out = { ...defaults };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (typeof raw.currency === 'string' && ALLOWED_CURRENCY_CODES.has(raw.currency)) {
    out.currency = raw.currency;
  }
  if (raw.theme === 'dark' || raw.theme === 'light') {
    out.theme = raw.theme;
  }
  const goal = Number(raw.monthlySavingsGoal);
  if (Number.isFinite(goal) && goal >= 0 && goal <= MAX_AMOUNT) {
    out.monthlySavingsGoal = Math.round(goal);
  }
  return out;
}
