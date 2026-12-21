export const EXPENSE_CATEGORIES = [
  { id: 'food', label: 'Food & Dining', color: '#f97316', bg: 'rgba(249, 115, 22, 0.14)', icon: 'Utensils' },
  { id: 'groceries', label: 'Groceries', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)', icon: 'ShoppingCart' },
  { id: 'transport', label: 'Transport', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)', icon: 'Car' },
  { id: 'housing', label: 'Housing & Rent', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.14)', icon: 'Home' },
  { id: 'utilities', label: 'Bills & Utilities', color: '#eab308', bg: 'rgba(234, 179, 8, 0.16)', icon: 'Zap' },
  { id: 'shopping', label: 'Shopping', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.14)', icon: 'ShoppingBag' },
  { id: 'health', label: 'Health', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)', icon: 'HeartPulse' },
  { id: 'entertainment', label: 'Entertainment', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.14)', icon: 'Film' },
  { id: 'travel', label: 'Travel', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.14)', icon: 'Plane' },
  { id: 'education', label: 'Education', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.14)', icon: 'GraduationCap' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.14)', icon: 'Repeat' },
  { id: 'other', label: 'Other', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)', icon: 'MoreHorizontal' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', label: 'Salary', color: '#059669', bg: 'rgba(5, 150, 105, 0.14)', icon: 'Briefcase' },
  { id: 'freelance', label: 'Freelance', color: '#0891b2', bg: 'rgba(8, 145, 178, 0.14)', icon: 'Laptop' },
  { id: 'investments', label: 'Investments', color: '#4f46e5', bg: 'rgba(79, 70, 229, 0.14)', icon: 'TrendingUp' },
  { id: 'gift', label: 'Gifts & Bonus', color: '#d946ef', bg: 'rgba(217, 70, 239, 0.14)', icon: 'Gift' },
  { id: 'other_income', label: 'Other Income', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)', icon: 'Wallet' },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function getCategoryById(id) {
  return (
    ALL_CATEGORIES.find((c) => c.id === id) || {
      id: 'other',
      label: 'Other',
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.14)',
      icon: 'MoreHorizontal',
    }
  );
}

export const PAYMENT_METHODS = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Bank Transfer',
  'Cash',
  'Wallet',
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
];

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}
