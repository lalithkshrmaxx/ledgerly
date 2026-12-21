import { useMemo } from 'react';
import { getCategoryById } from '../data/categories';
import { formatCurrency, shiftMonth, formatShortMonthLabel } from '../utils/format';
import { CashFlowChart, DailySpendChart } from './Charts';
import { CategoryIcon } from './CategoryIcon';

export function AnalyticsView({ transactions, selectedMonth, currency }) {
  const monthExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const totalExpense = useMemo(
    () => monthExpenses.reduce((sum, t) => sum + t.amount, 0),
    [monthExpenses]
  );

  const daysInMonth = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }, [selectedMonth]);

  const dailyData = useMemo(() => {
    const map = {};
    monthExpenses.forEach((t) => {
      const day = Number(t.date.split('-')[2]);
      map[day] = (map[day] || 0) + t.amount;
    });
    return Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      amount: map[i + 1] || 0,
    }));
  }, [monthExpenses, daysInMonth]);

  const cashFlowData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      months.push(shiftMonth(selectedMonth, -i));
    }
    return months.map((mk) => {
      let income = 0;
      let expense = 0;
      transactions
        .filter((t) => t.date.startsWith(mk))
        .forEach((t) => {
          if (t.type === 'income') income += t.amount;
          else expense += t.amount;
        });
      return { label: formatShortMonthLabel(mk), income, expense };
    });
  }, [transactions, selectedMonth]);

  const byCategory = useMemo(() => {
    const map = {};
    monthExpenses.forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return Object.entries(map)
      .map(([id, value]) => ({ ...getCategoryById(id), value }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses]);

  const byMethod = useMemo(() => {
    const map = {};
    monthExpenses.forEach((t) => {
      const method = t.paymentMethod || 'Other';
      map[method] = (map[method] || 0) + t.amount;
    });
    return Object.entries(map)
      .map(([method, value]) => ({ method, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses]);

  const largestExpense = useMemo(() => {
    if (!monthExpenses.length) return null;
    return [...monthExpenses].sort((a, b) => b.amount - a.amount)[0];
  }, [monthExpenses]);

  const dailyAverage = totalExpense / Math.max(1, daysInMonth);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="three-col-grid">
        <div className="stat-card">
          <span className="stat-label">Daily Average Spend</span>
          <span className="stat-value tabular">{formatCurrency(dailyAverage, currency)}</span>
          <span className="stat-meta">Across {daysInMonth} days</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Expense Transactions</span>
          <span className="stat-value tabular">{monthExpenses.length}</span>
          <span className="stat-meta">Recorded this month</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Largest Expense</span>
          <span className="stat-value tabular">
            {largestExpense ? formatCurrency(largestExpense.amount, currency) : formatCurrency(0, currency)}
          </span>
          <span className="stat-meta">
            {largestExpense ? largestExpense.title : 'No expenses yet'}
          </span>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Daily Spending Trend</h3>
            <p className="card-subtitle">Day-by-day outflow for the selected month</p>
          </div>
        </div>
        <DailySpendChart data={dailyData} currency={currency} />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">6-Month Income vs. Expenses</h3>
            <p className="card-subtitle">Compare how much you earned and spent over time</p>
          </div>
        </div>
        <CashFlowChart data={cashFlowData} currency={currency} />
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Top Spending Categories</h3>
              <p className="card-subtitle">Share of total monthly expenses</p>
            </div>
          </div>
          {byCategory.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No expense data for this month.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {byCategory.map((item) => {
                const pct = totalExpense > 0 ? Math.round((item.value / totalExpense) * 100) : 0;
                return (
                  <div key={item.id}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div className="cat-badge" style={{ width: 28, height: 28, background: item.bg }}>
                          <CategoryIcon name={item.icon} size={14} color={item.color} />
                        </div>
                        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{item.label}</span>
                      </div>
                      <span className="tabular" style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {formatCurrency(item.value, currency)}{' '}
                        <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({pct}%)</span>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: item.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Payment Methods</h3>
              <p className="card-subtitle">Where your spending comes from</p>
            </div>
          </div>
          {byMethod.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No payment data for this month.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {byMethod.map((item) => {
                const pct = totalExpense > 0 ? Math.round((item.value / totalExpense) * 100) : 0;
                return (
                  <div key={item.method}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{item.method}</span>
                      <span className="tabular" style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {formatCurrency(item.value, currency)}{' '}
                        <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({pct}%)</span>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--primary)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
