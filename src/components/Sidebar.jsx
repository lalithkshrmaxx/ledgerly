import {
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  BarChart3,
  Settings,
  Plus,
  Wallet,
  Cloud,
  CloudOff,
  RefreshCw,
  Zap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'autotrack', label: 'Auto-Track', icon: Zap },
  { id: 'budgets', label: 'Budgets', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SYNC_LABEL = {
  synced: 'Synced to cloud',
  syncing: 'Syncing...',
  error: 'Sync paused',
  local: 'Saved locally',
};

export function Sidebar({
  activeTab,
  onSelectTab,
  onAddClick,
  isOpen,
  onClose,
  user,
  syncStatus,
  authBusy,
  onSignInGoogle,
  onOpenSignIn,
}) {
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Account';
  const avatarUrl = user?.user_metadata?.avatar_url || null;

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Wallet size={20} strokeWidth={2.2} />
          </div>
          <div className="brand-text">
            <h1>Ledgerly</h1>
            <span>Personal Finance</span>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <button
              type="button"
              className="account-card"
              onClick={() => {
                onSelectTab('settings');
                onClose();
              }}
            >
              {avatarUrl ? (
                <img className="account-avatar" src={avatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                <div className="account-avatar account-avatar-fallback">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="account-info">
                <span className="account-name">{displayName}</span>
                <span className="account-sync">
                  {syncStatus === 'syncing' ? (
                    <RefreshCw size={11} className="spin" />
                  ) : syncStatus === 'error' ? (
                    <CloudOff size={11} />
                  ) : (
                    <Cloud size={11} />
                  )}
                  <span>{SYNC_LABEL[syncStatus] || 'Saved locally'}</span>
                </span>
              </div>
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={() => {
                  onOpenSignIn?.();
                  onClose();
                }}
              >
                <span>Sign In / Sync Account</span>
              </button>
            </div>
          )}

          <button
            className="sidebar-cta"
            onClick={() => {
              onAddClick();
              onClose();
            }}
          >
            <Plus size={17} strokeWidth={2.4} />
            <span>Add Transaction</span>
          </button>
        </div>
      </aside>
    </>
  );
}
