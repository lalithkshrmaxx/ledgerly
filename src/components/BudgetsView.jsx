import { useState, useMemo } from 'react';
import { Pencil, Check, AlertTriangle } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/categories';
import { formatCurrency } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export function BudgetsView({
  transactions,
  budgets,
  selectedMonth,
  currency,
  onUpdateBudget,
  onNotify,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftValue, setDraftValue] = useState('');

  const spentByCategory = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return map;
  }, [transactions, selectedMonth]);

  const totalBudget = useMemo(
    () => EXPENSE_CATEGORIES.reduce((sum, c) => sum + (Number(budgets[c.id]) || 0), 0),
    [budgets]
  );

  const totalSpent = useMemo(
    () => Object.values(spentByCategory).reduce((sum, v) => sum + v, 0),
    [spentByCategory]
  );

  const overallPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;
  const overBudgetCount = EXPENSE_CATEGORIES.filter((c) => {
    const lim = Number(budgets[c.id]) || 0;
    return lim > 0 && (spentByCategory[c.id] || 0) > lim;
  }).length;

  const startEdit = (catId) => {
    setEditingId(catId);
    setDraftValue(String(budgets[catId] || 0));
  };

  const saveEdit = (catId) => {
    onUpdateBudget(catId, draftValue);
    setEditingId(null);
    onNotify('Monthly budget updated');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">Overall Monthly Budget</h3>
            <p className="card-subtitle">
              {overBudgetCount > 0
                ? `${overBudgetCount} ${overBudgetCount === 1 ? 'category has' : 'categories have'} exceeded their limit.`
                : 'All categories are currently within budget.'}
            </p>
          </div>
          <span
            className={`pill ${
              totalSpent > totalBudget ? 'pill-expense' : overallPct >= 80 ? 'pill-warning' : 'pill-income'
            }`}
          >
            {overallPct}% used
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
          <div>
            <span className="tabular" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {formatCurrency(totalSpent, currency)}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13.5, marginLeft: 8 }}>
              spent of {formatCurrency(totalBudget, currency)}
            </span>
          </div>
          <span className="tabular" style={{ fontSize: 13.5, fontWeight: 600, color: totalBudget - totalSpent < 0 ? 'var(--expense)' : 'var(--income)' }}>
            {totalBudget - totalSpent < 0 ? 'Over by ' : 'Remaining: '}
            {formatCurrency(Math.abs(totalBudget - totalSpent), currency)}
          </span>
        </div>

        <div className="progress-track" style={{ height: 11 }}>
          <div
            className="progress-fill"
            style={{
              width: `${overallPct}%`,
              background:
                totalSpent > totalBudget
                  ? 'var(--expense)'
                  : overallPct >= 80
                  ? 'var(--warning)'
                  : 'var(--primary)',
            }}
          />
        </div>
      </div>

      <div className="three-col-grid">
        {EXPENSE_CATEGORIES.map((cat) => {
          const spent = spentByCategory[cat.id] || 0;
          const limit = Number(budgets[cat.id]) || 0;
          const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
          const barPct = Math.min(100, pct);
          const isOver = limit > 0 && spent > limit;
          const isNear = !isOver && pct >= 80;
          const isEditing = editingId === cat.id;

          return (
            <div className="card budget-card" key={cat.id}>
              <div className="budget-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="cat-badge" style={{ background: cat.bg }}>
                    <CategoryIcon name={cat.icon} size={16} color={cat.color} />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 650 }}>{cat.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {isOver ? (
                        <span style={{ color: 'var(--expense)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <AlertTriangle size={12} /> Over by {formatCurrency(spent - limit, currency)}
                        </span>
                      ) : limit > 0 ? (
                        `${formatCurrency(limit - spent, currency)} left`
                      ) : (
                        'No limit set'
                      )}
                    </div>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    className="action-icon"
                    title="Edit limit"
                    onClick={() => startEdit(cat.id)}
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>

              <div className="budget-amounts">
                <span className="budget-spent tabular">{formatCurrency(spent, currency)}</span>
                {isEditing ? (
                  <div className="budget-edit-row">
                    <input
                      type="number"
                      className="input tabular"
                      style={{ width: 96, height: 32, padding: '0 8px', fontSize: 13 }}
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(cat.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                    />
                    <button
                      className="btn btn-primary"
                      style={{ height: 32, padding: '0 10px' }}
                      onClick={() => saveEdit(cat.id)}
                    >
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                    / {formatCurrency(limit, currency)}
                  </span>
                )}
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${barPct}%`,
                    background: isOver ? 'var(--expense)' : isNear ? 'var(--warning)' : cat.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
