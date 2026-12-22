import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Moon,
  Sun,
  Menu,
  Wallet,
  TrendingUp,
  TrendingDown,
  Target,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  BellRing,
} from 'lucide-react';
import { useExpenseStore } from './hooks/useExpenseStore';
import { useAuth } from './hooks/useAuth';
import { getCategoryById, EXPENSE_CATEGORIES } from './data/categories';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortMonthLabel,
  formatShortDate,
  getMonthKey,
  shiftMonth,
} from './utils/format';
import { Sidebar } from './components/Sidebar';
import { CashFlowChart, CategoryDonutChart } from './components/Charts';
import { CategoryIcon } from './components/CategoryIcon';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { LoginScreen } from './components/LoginScreen';
import { AutoTrackView } from './components/AutoTrackView';
import { App as CapApp } from '@capacitor/app';
import {
  isAutoTrackSupported,
  getAutoTrackStatus,
  openNotificationAccessSettings,
  setAutoTrackEnabled,
  drainPendingAutoTransactions,
  simulateAutoTrackNotification,
  attachAutoTrackListener,
} from './lib/autoTrack';
import { formatCurrency as fmtMoney } from './utils/format';

const PAGE_META = {
  dashboard: { title: 'Overview', subtitle: 'Your financial snapshot at a glance' },
  transactions: { title: 'Transactions', subtitle: 'Search, filter, and manage every entry' },
  autotrack: { title: 'Auto-Track', subtitle: 'Automatically capture UPI & bank payment notifications' },
  budgets: { title: 'Budgets', subtitle: 'Keep monthly category spending on track' },
  analytics: { title: 'Analytics', subtitle: 'Spending trends and category breakdowns' },
  settings: { title: 'Settings', subtitle: 'Currency, appearance, and local backups' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const {
    user,
    authLoading,
    authBusy,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  } = useAuth(notify);
  const [offlineMode, setOfflineMode] = useState(() => {
    try {
      return localStorage.getItem('ledgerly_offline_mode_v1') === '1';
    } catch {
      return false;
    }
  });

  const handleContinueOffline = useCallback(() => {
    try {
      localStorage.setItem('ledgerly_offline_mode_v1', '1');
    } catch {
      // ignore storage errors
    }
    setOfflineMode(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    try {
      localStorage.removeItem('ledgerly_offline_mode_v1');
    } catch {
      // ignore storage errors
    }
    setOfflineMode(false);
  }, [signOut]);

  const handleOpenSignIn = useCallback(() => {
    try {
      localStorage.removeItem('ledgerly_offline_mode_v1');
    } catch {
      // ignore storage errors
    }
    setOfflineMode(false);
  }, []);

  const {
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
  } = useExpenseStore(user, notify);

  const [autoTrackStatus, setAutoTrackStatus] = useState({
    supported: isAutoTrackSupported(),
    permissionGranted: false,
    enabled: true,
    pendingCount: 0,
    detectedCount: 0,
    lastEvent: '',
  });

  const syncAutoTrack = useCallback(async () => {
    if (!isAutoTrackSupported()) return;
    try {
      const pending = await drainPendingAutoTransactions();
      if (pending.length > 0) {
        importTransactions(pending);
        if (pending.length === 1) {
          const tx = pending[0];
          const sign = tx.type === 'income' ? '+' : '-';
          notify(`Auto-tracked: ${sign}${fmtMoney(tx.amount, settings.currency)} • ${tx.title}`);
        } else {
          notify(`Auto-tracked ${pending.length} new payment notifications`);
        }
      }
      const nextStatus = await getAutoTrackStatus();
      setAutoTrackStatus(nextStatus);
    } catch {
      // ignore transient native bridge errors
    }
  }, [importTransactions, notify, settings.currency]);

  useEffect(() => {
    if (!isAutoTrackSupported()) return undefined;
    syncAutoTrack();
    const detachTx = attachAutoTrackListener(() => {
      syncAutoTrack();
    });
    let removed = false;
    let appHandle = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) syncAutoTrack();
    }).then((h) => {
      if (removed) h.remove();
      else appHandle = h;
    });
    return () => {
      removed = true;
      detachTx();
      appHandle?.remove();
    };
  }, [syncAutoTrack]);

  const handleToggleAutoTrack = useCallback(
    async (nextEnabled) => {
      await setAutoTrackEnabled(nextEnabled);
      await syncAutoTrack();
      notify(nextEnabled ? 'Auto-tracking enabled' : 'Auto-tracking paused');
    },
    [syncAutoTrack, notify]
  );

  const handleSimulateAutoTrack = useCallback(
    async (text) => {
      try {
        await simulateAutoTrackNotification(text);
        await syncAutoTrack();
      } catch (err) {
        notify(err?.message || 'Could not simulate notification');
      }
    },
    [syncAutoTrack, notify]
  );

  const openAddModal = () => {
    setEditingTx(null);
    setModalOpen(true);
  };

  const openEditModal = (tx) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const handleSaveTx = (data) => {
    if (editingTx) {
      updateTransaction(editingTx.id, data);
      notify('Transaction updated');
    } else {
      addTransaction(data);
      notify(`${data.type === 'income' ? 'Income' : 'Expense'} added`);
    }
  };

  const monthStats = useMemo(() => {
    const prevKey = shiftMonth(selectedMonth, -1);
    let income = 0;
    let expense = 0;
    let prevIncome = 0;
    let prevExpense = 0;
    let allTimeBalance = 0;

    transactions.forEach((t) => {
      allTimeBalance += t.type === 'income' ? t.amount : -t.amount;
      if (t.date.startsWith(selectedMonth)) {
        if (t.type === 'income') income += t.amount;
        else expense += t.amount;
      } else if (t.date.startsWith(prevKey)) {
        if (t.type === 'income') prevIncome += t.amount;
        else prevExpense += t.amount;
      }
    });

    const net = income - expense;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    const expenseDelta =
      prevExpense > 0 ? Math.round(((expense - prevExpense) / prevExpense) * 100) : null;
    const incomeDelta =
      prevIncome > 0 ? Math.round(((income - prevIncome) / prevIncome) * 100) : null;

    return { income, expense, net, savingsRate, expenseDelta, incomeDelta, allTimeBalance };
  }, [transactions, selectedMonth]);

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

  const categoryBreakdown = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map)
      .map(([id, value]) => {
        const cat = getCategoryById(id);
        return { id, name: cat.label, color: cat.color, value };
      })
      .sort((a, b) => b.value - a.value);
  }, [transactions, selectedMonth]);

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .filter((t) => t.date.startsWith(selectedMonth))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .slice(0, 6);
  }, [transactions, selectedMonth]);

  const topBudgets = useMemo(() => {
    const spentMap = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
      .forEach((t) => {
        spentMap[t.category] = (spentMap[t.category] || 0) + t.amount;
      });
    return EXPENSE_CATEGORIES.filter((c) => (Number(budgets[c.id]) || 0) > 0)
      .map((c) => {
        const spent = spentMap[c.id] || 0;
        const limit = Number(budgets[c.id]) || 0;
        const pct = Math.round((spent / limit) * 100);
        return { ...c, spent, limit, pct };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4);
  }, [transactions, budgets, selectedMonth]);

  const meta = PAGE_META[activeTab];

  if (!authLoading && !user && !offlineMode) {
    return (
      <>
        <LoginScreen
          authBusy={authBusy}
          onSignInEmail={signInWithEmail}
          onSignUpEmail={signUpWithEmail}
          onSignInGoogle={signInWithGoogle}
          onContinueOffline={handleContinueOffline}
        />
        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={16} color="#10b981" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onAddClick={openAddModal}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignInGoogle={signInWithGoogle}
        onOpenSignIn={handleOpenSignIn}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h2 className="page-title">{meta.title}</h2>
              <p className="page-subtitle hide-mobile">{meta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            {activeTab !== 'settings' && (
              <div className="month-picker">
                <button
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <span>{formatMonthLabel(selectedMonth)}</span>
                <button
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            <button
              className="icon-btn"
              title="Toggle theme"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
            >
              {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={16} strokeWidth={2.4} />
              <span className="hide-mobile">Add New</span>
            </button>
          </div>
        </header>

        <main className="content">
          {activeTab === 'dashboard' && (
            <>
              {autoTrackStatus.supported && !autoTrackStatus.permissionGranted && (
                <div
                  className="card"
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                    background: 'var(--primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--primary) 30%, var(--border))',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                    <BellRing size={19} color="var(--primary)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                        Turn on Auto-Track for payments
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Automatically reduce your wallet balance from GPay, PhonePe, Paytm &amp; bank alerts
                      </div>
                    </div>
                  </div>
                  <button className="btn btn-primary" onClick={() => setActiveTab('autotrack')}>
                    Set up Auto-Track
                  </button>
                </div>
              )}

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Total Balance</span>
                    <div className="stat-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      <Wallet size={18} />
                    </div>
                  </div>
                  <div className="stat-value tabular">
                    {formatCurrency(monthStats.allTimeBalance, settings.currency)}
                  </div>
                  <div className="stat-meta">
                    <span className={`pill ${monthStats.net >= 0 ? 'pill-income' : 'pill-expense'}`}>
                      {monthStats.net >= 0 ? '+' : '-'}
                      {formatCurrency(Math.abs(monthStats.net), settings.currency, true)}
                    </span>
                    <span>net this month</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Monthly Income</span>
                    <div className="stat-icon" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div className="stat-value tabular" style={{ color: 'var(--income)' }}>
                    {formatCurrency(monthStats.income, settings.currency)}
                  </div>
                  <div className="stat-meta">
                    {monthStats.incomeDelta !== null ? (
                      <>
                        <span className={`pill ${monthStats.incomeDelta >= 0 ? 'pill-income' : 'pill-expense'}`}>
                          {monthStats.incomeDelta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                          {Math.abs(monthStats.incomeDelta)}%
                        </span>
                        <span>vs last month</span>
                      </>
                    ) : (
                      <span>No prior month data</span>
                    )}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Monthly Expenses</span>
                    <div className="stat-icon" style={{ background: 'var(--expense-soft)', color: 'var(--expense)' }}>
                      <TrendingDown size={18} />
                    </div>
                  </div>
                  <div className="stat-value tabular" style={{ color: 'var(--expense)' }}>
                    {formatCurrency(monthStats.expense, settings.currency)}
                  </div>
                  <div className="stat-meta">
                    {monthStats.expenseDelta !== null ? (
                      <>
                        <span className={`pill ${monthStats.expenseDelta <= 0 ? 'pill-income' : 'pill-expense'}`}>
                          {monthStats.expenseDelta > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                          {Math.abs(monthStats.expenseDelta)}%
                        </span>
                        <span>vs last month</span>
                      </>
                    ) : (
                      <span>No prior month data</span>
                    )}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Savings Rate</span>
                    <div className="stat-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
                      <Target size={18} />
                    </div>
                  </div>
                  <div className="stat-value tabular">{monthStats.savingsRate}%</div>
                  <div className="stat-meta">
                    <span>
                      Goal: {formatCurrency(settings.monthlySavingsGoal, settings.currency, true)}/mo
                    </span>
                  </div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Cash Flow</h3>
                      <p className="card-subtitle">Income vs. expenses over the last 6 months</p>
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10b981' }} />
                        Income
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: '#f43f5e' }} />
                        Expenses
                      </span>
                    </div>
                  </div>
                  <CashFlowChart data={cashFlowData} currency={settings.currency} />
                </div>

                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Spending Breakdown</h3>
                      <p className="card-subtitle">{formatMonthLabel(selectedMonth)}</p>
                    </div>
                    <button className="link-btn" onClick={() => setActiveTab('analytics')}>
                      Details
                    </button>
                  </div>
                  <CategoryDonutChart
                    data={categoryBreakdown}
                    total={monthStats.expense}
                    currency={settings.currency}
                  />
                </div>
              </div>

              <div className="two-col-grid">
                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Recent Transactions</h3>
                      <p className="card-subtitle">Latest activity in {formatMonthLabel(selectedMonth)}</p>
                    </div>
                    <button className="link-btn" onClick={() => setActiveTab('transactions')}>
                      View all
                    </button>
                  </div>
                  {recentTransactions.length === 0 ? (
                    <div className="empty-state" style={{ padding: '28px 12px' }}>
                      <p>No transactions this month yet.</p>
                      <button className="btn btn-primary" onClick={openAddModal}>
                        <Plus size={15} />
                        <span>Add first entry</span>
                      </button>
                    </div>
                  ) : (
                    <div className="tx-list">
                      {recentTransactions.map((tx) => {
                        const cat = getCategoryById(tx.category);
                        return (
                          <div
                            className="tx-list-item"
                            key={tx.id}
                            style={{ cursor: 'pointer' }}
                            onClick={() => openEditModal(tx)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                              <div className="cat-badge" style={{ background: cat.bg }}>
                                <CategoryIcon name={cat.icon} size={16} color={cat.color} />
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div className="tx-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {tx.title}
                                </div>
                                <div className="tx-list-meta">
                                  {cat.label} • {formatShortDate(tx.date)}
                                </div>
                              </div>
                            </div>
                            <span className={`tx-amount tabular ${tx.type}`}>
                              {tx.type === 'income' ? '+' : '-'}
                              {formatCurrency(tx.amount, settings.currency)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="card">
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">Budget Watch</h3>
                      <p className="card-subtitle">Closest categories to their monthly limit</p>
                    </div>
                    <button className="link-btn" onClick={() => setActiveTab('budgets')}>
                      Manage
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {topBudgets.map((b) => {
                      const isOver = b.spent > b.limit;
                      const isNear = !isOver && b.pct >= 80;
                      return (
                        <div key={b.id}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                              <div className="cat-badge" style={{ width: 28, height: 28, background: b.bg }}>
                                <CategoryIcon name={b.icon} size={14} color={b.color} />
                              </div>
                              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{b.label}</span>
                            </div>
                            <span className="tabular" style={{ fontSize: 12.5, color: isOver ? 'var(--expense)' : 'var(--text-secondary)', fontWeight: 600 }}>
                              {formatCurrency(b.spent, settings.currency)} / {formatCurrency(b.limit, settings.currency)}
                            </span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${Math.min(100, b.pct)}%`,
                                background: isOver ? 'var(--expense)' : isNear ? 'var(--warning)' : b.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              currency={settings.currency}
              selectedMonth={selectedMonth}
              onAdd={openAddModal}
              onEdit={openEditModal}
              onDelete={deleteTransaction}
              onNotify={notify}
            />
          )}

          {activeTab === 'autotrack' && (
            <AutoTrackView
              status={autoTrackStatus}
              onOpenSettings={openNotificationAccessSettings}
              onToggleEnabled={handleToggleAutoTrack}
              onRefresh={syncAutoTrack}
              onSimulateTest={handleSimulateAutoTrack}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              currency={settings.currency}
              onUpdateBudget={updateBudget}
              onNotify={notify}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              transactions={transactions}
              selectedMonth={selectedMonth}
              currency={settings.currency}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              transactions={transactions}
              user={user}
              syncStatus={syncStatus}
              lastSyncedAt={lastSyncedAt}
              authBusy={authBusy}
              onSignInGoogle={signInWithGoogle}
              onOpenSignIn={handleOpenSignIn}
              onSignOut={handleSignOut}
              onSyncNow={syncNow}
              onUpdateSettings={updateSettings}
              onImportTransactions={importTransactions}
              onResetSample={resetSampleData}
              onClearAll={clearAllData}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTx}
        initialData={editingTx}
        currency={settings.currency}
      />

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
