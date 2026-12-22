import { useRef } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Moon,
  Sun,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { CURRENCIES } from '../data/categories';
import { exportTransactionsToCSV } from '../utils/format';
import { MAX_IMPORT_BYTES, MAX_IMPORT_ITEMS, sanitizeTransaction } from '../utils/validate';
import { GoogleButton } from './GoogleButton';

export function SettingsView({
  settings,
  transactions,
  user,
  syncStatus,
  lastSyncedAt,
  authBusy,
  onSignInGoogle,
  onOpenSignIn,
  onSignOut,
  onSyncNow,
  onUpdateSettings,
  onImportTransactions,
  onResetSample,
  onClearAll,
  onNotify,
}) {
  const fileRef = useRef(null);

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      onNotify('File is too large (max 5 MB)');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          onNotify('Invalid JSON format (expected an array)');
          return;
        }
        const cleaned = parsed
          .slice(0, MAX_IMPORT_ITEMS)
          .map((t, i) => sanitizeTransaction(t, `imp-${Date.now()}-${i}`))
          .filter(Boolean);
        const skipped = Math.min(parsed.length, MAX_IMPORT_ITEMS) - cleaned.length;
        if (!cleaned.length) {
          onNotify('No valid transactions found in file');
          return;
        }
        onImportTransactions(cleaned);
        onNotify(
          skipped > 0
            ? `Imported ${cleaned.length} transactions (${skipped} invalid skipped)`
            : `Imported ${cleaned.length} transactions`
        );
      } catch {
        onNotify('Could not read file');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(transactions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ledgerly-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup exported as JSON');
  };

  const avatarUrl = user?.user_metadata?.avatar_url || null;
  const displayName = user?.user_metadata?.full_name || user?.email || 'Google Account';
  const syncText =
    syncStatus === 'syncing'
      ? 'Syncing with Supabase...'
      : syncStatus === 'synced'
      ? `Synced${lastSyncedAt ? ` • ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
      : syncStatus === 'error'
      ? 'Could not reach server (saved locally)'
      : 'Local only (sign in to back up & sync)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 780 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 4 }}>
          <div>
            <h3 className="card-title">Cloud Account & Sync</h3>
            <p className="card-subtitle">
              Ledgerly v1.5 &bull; Sign in with Email or Google to back up to Supabase and sync across devices
            </p>
          </div>
          <span
            className={`pill ${
              syncStatus === 'synced'
                ? 'pill-income'
                : syncStatus === 'error'
                ? 'pill-expense'
                : 'pill-neutral'
            }`}
          >
            {syncStatus === 'syncing' ? (
              <RefreshCw size={12} className="spin" />
            ) : syncStatus === 'error' ? (
              <CloudOff size={12} />
            ) : (
              <Cloud size={12} />
            )}
            <span>{user ? syncStatus : 'offline'}</span>
          </span>
        </div>

        {user ? (
          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              {avatarUrl ? (
                <img className="account-avatar account-avatar-lg" src={avatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                <div className="account-avatar account-avatar-lg account-avatar-fallback">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <h4 style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {displayName}
                </h4>
                <p style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.email} &bull; {syncText}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-secondary"
                onClick={onSyncNow}
                disabled={syncStatus === 'syncing'}
              >
                <RefreshCw size={15} className={syncStatus === 'syncing' ? 'spin' : ''} />
                <span>Sync</span>
              </button>
              <button className="btn btn-danger" onClick={onSignOut} disabled={authBusy}>
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <h4>Not signed in</h4>
              <p>Your expenses are currently stored only on this device ({syncText})</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 }}>
              <button className="btn btn-primary" onClick={onOpenSignIn}>
                Sign In / Create Account (Email)
              </button>
              <GoogleButton
                onClick={onSignInGoogle}
                disabled={authBusy}
                label={authBusy ? 'Opening Google...' : 'Continue with Google'}
              />
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header" style={{ marginBottom: 4 }}>
          <div>
            <h3 className="card-title">Preferences</h3>
            <p className="card-subtitle">Customize how Ledgerly looks and displays numbers</p>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <h4>Display Currency</h4>
            <p>Used across dashboards, charts, budgets, and transactions</p>
          </div>
          <select
            className="select"
            style={{ width: 200 }}
            value={settings.currency}
            onChange={(e) => {
              onUpdateSettings({ currency: e.target.value });
              onNotify(`Currency updated to ${e.target.value}`);
            }}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <div>
            <h4>Appearance</h4>
            <p>Switch between light and dark interface themes</p>
          </div>
          <button
            className="btn btn-secondary"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
          >
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>{settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        <div className="setting-row">
          <div>
            <h4>Monthly Savings Goal</h4>
            <p>Target net savings you aim to keep each month</p>
          </div>
          <input
            type="number"
            className="input tabular"
            style={{ width: 160 }}
            value={settings.monthlySavingsGoal}
            onChange={(e) => onUpdateSettings({ monthlySavingsGoal: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ marginBottom: 4 }}>
          <div>
            <h3 className="card-title">Data & Backup</h3>
            <p className="card-subtitle">
              {user
                ? `Synced to your private Supabase account and cached offline (${transactions.length} transactions).`
                : `All data is stored locally on this device (${transactions.length} transactions).`}
            </p>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <h4>Export CSV</h4>
            <p>Download all transactions for Excel or Google Sheets</p>
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => {
              exportTransactionsToCSV(transactions, 'ledgerly-all-transactions.csv');
              onNotify('Exported all transactions to CSV');
            }}
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="setting-row">
          <div>
            <h4>JSON Backup & Import</h4>
            <p>Save a full backup or import previously exported transactions</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={handleExportJSON}>
              <Download size={15} />
              <span>Backup</span>
            </button>
            <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} />
              <span>Import</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportJSON}
            />
          </div>
        </div>

        <div className="setting-row">
          <div>
            <h4>Reset Sample Data</h4>
            <p>Restore the realistic demo transactions and default budgets</p>
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => {
              onResetSample();
              onNotify('Sample data restored');
            }}
          >
            <RotateCcw size={15} />
            <span>Restore Demo</span>
          </button>
        </div>

        <div className="setting-row">
          <div>
            <h4>Clear All Transactions</h4>
            <p>Remove every transaction so you can start completely fresh</p>
          </div>
          <button
            className="btn btn-danger"
            onClick={() => {
              if (window.confirm('Clear all transactions? This cannot be undone.')) {
                onClearAll();
                onNotify('All transactions cleared');
              }
            }}
          >
            <Trash2 size={15} />
            <span>Clear Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
