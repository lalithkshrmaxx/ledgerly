import { useState, useMemo } from 'react';
import {
  Search,
  Download,
  Pencil,
  Trash2,
  Plus,
  Receipt,
} from 'lucide-react';
import { ALL_CATEGORIES, getCategoryById } from '../data/categories';
import { formatCurrency, formatDate, exportTransactionsToCSV } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export function TransactionsView({
  transactions,
  currency,
  selectedMonth,
  onAdd,
  onEdit,
  onDelete,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [scope, setScope] = useState('month');
  const [sortBy, setSortBy] = useState('date-desc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => (scope === 'month' ? t.date.startsWith(selectedMonth) : true))
      .filter((t) => (typeFilter === 'all' ? true : t.type === typeFilter))
      .filter((t) => (categoryFilter === 'all' ? true : t.category === categoryFilter))
      .filter((t) => {
        if (!q) return true;
        const cat = getCategoryById(t.category).label.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q) ||
          (t.paymentMethod || '').toLowerCase().includes(q) ||
          cat.includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
        if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount-desc') return b.amount - a.amount;
        if (sortBy === 'amount-asc') return a.amount - b.amount;
        return 0;
      });
  }, [transactions, selectedMonth, scope, typeFilter, categoryFilter, search, sortBy]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filtered.forEach((t) => {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    });
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleExport = () => {
    exportTransactionsToCSV(filtered, `ledgerly-${scope === 'month' ? selectedMonth : 'all'}.csv`);
    onNotify(`Exported ${filtered.length} transactions to CSV`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="three-col-grid">
        <div className="stat-card">
          <span className="stat-label">Filtered Income</span>
          <span className="stat-value tabular" style={{ color: 'var(--income)' }}>
            {formatCurrency(totals.income, currency)}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Filtered Expenses</span>
          <span className="stat-value tabular" style={{ color: 'var(--expense)' }}>
            {formatCurrency(totals.expense, currency)}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Net Cash Flow</span>
          <span className="stat-value tabular">
            {totals.net < 0 ? '-' : ''}
            {formatCurrency(Math.abs(totals.net), currency)}
          </span>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search title, category, method, note..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>

          <select className="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>

          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>

          <button className="btn btn-secondary" onClick={handleExport} disabled={!filtered.length}>
            <Download size={15} />
            <span>CSV</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <Receipt size={32} strokeWidth={1.6} />
            <h3>No transactions found</h3>
            <p>Try clearing your filters or add a new expense or income entry.</p>
            <button className="btn btn-primary" onClick={onAdd}>
              <Plus size={16} />
              <span>Add Transaction</span>
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Category</th>
                  <th className="hide-mobile">Date</th>
                  <th className="hide-mobile">Method</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => {
                  const cat = getCategoryById(tx.category);
                  return (
                    <tr key={tx.id}>
                      <td>
                        <div className="tx-title-cell">
                          <div className="cat-badge" style={{ background: cat.bg }}>
                            <CategoryIcon name={cat.icon} size={16} color={cat.color} />
                          </div>
                          <div>
                            <div className="tx-name">{tx.title}</div>
                            {tx.note && <div className="tx-note">{tx.note}</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pill pill-neutral">{cat.label}</span>
                      </td>
                      <td className="hide-mobile" style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {formatDate(tx.date)}
                      </td>
                      <td className="hide-mobile" style={{ color: 'var(--text-muted)' }}>
                        {tx.paymentMethod || '—'}
                      </td>
                      <td className={`tx-amount tabular ${tx.type}`}>
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="action-icon"
                            title="Edit"
                            onClick={() => onEdit(tx)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="action-icon delete"
                            title="Delete"
                            onClick={() => {
                              onDelete(tx.id);
                              onNotify('Transaction deleted');
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
