import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  getCurrencyMeta,
} from '../data/categories';
import { getTodayISO } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export function TransactionModal({ isOpen, onClose, onSave, initialData, currency }) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setType(initialData.type);
      setAmount(String(initialData.amount));
      setTitle(initialData.title);
      setCategory(initialData.category);
      setDate(initialData.date);
      setPaymentMethod(initialData.paymentMethod || PAYMENT_METHODS[0]);
      setNote(initialData.note || '');
    } else {
      setType('expense');
      setAmount('');
      setTitle('');
      setCategory('food');
      setDate(getTodayISO());
      setPaymentMethod(PAYMENT_METHODS[0]);
      setNote('');
    }
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const currencyMeta = getCurrencyMeta(currency);

  const handleTypeSwitch = (nextType) => {
    setType(nextType);
    const list = nextType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!list.some((c) => c.id === category)) {
      setCategory(list[0].id);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 1_000_000_000) {
      setError('Please enter a valid amount between 0.01 and 1,000,000,000.');
      return;
    }
    const cleanTitle = title.trim().slice(0, 120);
    if (!cleanTitle) {
      setError('Please add a short description or title.');
      return;
    }
    onSave({
      type,
      amount: Math.round(numeric * 100) / 100,
      title: cleanTitle,
      category,
      date: date || getTodayISO(),
      paymentMethod,
      note: note.trim().slice(0, 500),
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{initialData ? 'Edit Transaction' : 'New Transaction'}</h2>
          <button className="action-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="segmented">
            <button
              type="button"
              className={type === 'expense' ? 'active-expense' : ''}
              onClick={() => handleTypeSwitch('expense')}
            >
              Expense
            </button>
            <button
              type="button"
              className={type === 'income' ? 'active-income' : ''}
              onClick={() => handleTypeSwitch('income')}
            >
              Income
            </button>
          </div>

          <div className="form-field">
            <label htmlFor="tx-amount">Amount</label>
            <div className="amount-input-wrap">
              <span className="amount-prefix">{currencyMeta.symbol}</span>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0"
                className="input tabular"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="tx-title">Description</label>
            <input
              id="tx-title"
              type="text"
              className="input"
              maxLength={120}
              placeholder={type === 'expense' ? 'e.g., Dinner at cafe' : 'e.g., Monthly salary'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>Category</label>
            <div className="cat-grid">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-chip ${category === cat.id ? 'selected' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  <CategoryIcon name={cat.icon} size={17} color={category === cat.id ? 'var(--primary)' : cat.color} />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                    {cat.label.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="tx-date">Date</label>
              <input
                id="tx-date"
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="tx-method">Payment Method</label>
              <select
                id="tx-method"
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: 4 }}>
            <label htmlFor="tx-note">Note (optional)</label>
            <textarea
              id="tx-note"
              className="textarea"
              maxLength={500}
              placeholder="Add any extra details..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {error && (
            <p style={{ color: 'var(--expense)', fontSize: 12.5, margin: '8px 0 0' }}>{error}</p>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {initialData ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
