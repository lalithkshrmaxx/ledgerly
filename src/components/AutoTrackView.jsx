import { useState } from 'react';
import {
  BellRing,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Play,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

const SUPPORTED_APPS = [
  'Google Pay',
  'PhonePe',
  'Paytm',
  'BHIM UPI',
  'Amazon Pay',
  'CRED',
  'WhatsApp Pay',
  'HDFC Bank',
  'SBI YONO',
  'ICICI iMobile',
  'Axis Mobile',
  'Kotak 811',
  'Bank SMS Alerts',
];

export function AutoTrackView({
  status,
  onOpenSettings,
  onToggleEnabled,
  onRefresh,
  onSimulateTest,
}) {
  const [sampleText, setSampleText] = useState('Paid ₹250 to Zomato via UPI');
  const [testing, setTesting] = useState(false);

  const isActive = status.supported && status.permissionGranted && status.enabled;

  const handleTest = async (e) => {
    e.preventDefault();
    if (!sampleText.trim()) return;
    setTesting(true);
    try {
      await onSimulateTest(sampleText.trim());
    } finally {
      setTesting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
      <div className="card">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              className="stat-icon"
              style={{
                background: isActive ? 'var(--income-soft)' : 'var(--warning-soft)',
                color: isActive ? 'var(--income)' : 'var(--warning)',
              }}
            >
              <BellRing size={19} />
            </div>
            <div>
              <h3 className="card-title">Automatic Expense Tracking</h3>
              <p className="card-subtitle">
                Reads payment notifications on your phone and updates your wallet balance automatically
              </p>
            </div>
          </div>

          <span
            className={`pill ${
              !status.supported
                ? 'pill-neutral'
                : isActive
                ? 'pill-income'
                : 'pill-warning'
            }`}
          >
            {!status.supported
              ? 'Android Only'
              : isActive
              ? 'Active'
              : status.permissionGranted
              ? 'Paused'
              : 'Setup Needed'}
          </span>
        </div>

        {!status.supported ? (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Install <strong>Ledgerly.apk v1.5</strong> on your Android phone to enable automatic payment notification tracking.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="setting-row" style={{ paddingTop: 4 }}>
              <div>
                <h4>1. Notification Access Permission</h4>
                <p>
                  {status.permissionGranted
                    ? 'Granted — Ledgerly can detect bank and UPI payment alerts.'
                    : 'Tap Enable and switch ON "Ledgerly" in Android Notification Access.'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {status.permissionGranted ? (
                  <span className="pill pill-income" style={{ padding: '6px 12px' }}>
                    <CheckCircle2 size={14} /> Enabled
                  </span>
                ) : (
                  <button className="btn btn-primary" onClick={onOpenSettings}>
                    <ExternalLink size={15} />
                    <span>Enable Access</span>
                  </button>
                )}
              </div>
            </div>

            <div className="setting-row">
              <div>
                <h4>2. Auto-Deduct on Payments</h4>
                <p>Automatically add debit expenses (and credit income) as notifications arrive</p>
              </div>
              <button
                className={`btn ${status.enabled ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onToggleEnabled(!status.enabled)}
              >
                <span>{status.enabled ? 'Tracking ON' : 'Tracking OFF'}</span>
              </button>
            </div>

            <div className="setting-row" style={{ paddingBottom: 4 }}>
              <div>
                <h4>Detected Activity</h4>
                <p>
                  {status.lastEvent
                    ? `Last event: ${status.lastEvent}`
                    : 'No auto-detected transactions yet'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="pill pill-neutral tabular">
                  {status.detectedCount || 0} detected
                </span>
                <button className="icon-btn" onClick={onRefresh} title="Check status & sync">
                  <RefreshCw size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {status.supported && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h3 className="card-title">Try It Right Now (Test Simulator)</h3>
              <p className="card-subtitle">
                Runs a sample payment alert through the real Android parser and deducts it from your balance immediately
              </p>
            </div>
          </div>

          <form onSubmit={handleTest} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="text"
              className="input"
              maxLength={180}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder="e.g., Paid ₹450 to Swiggy via UPI"
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={testing}>
                <Play size={14} />
                <span>{testing ? 'Testing...' : 'Simulate Payment Notification'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSampleText('Rs 1,200 debited from A/c XX1234 to Blinkit via UPI')}
              >
                Sample Debit
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSampleText('You received ₹5,000 from Freelance Client')}
              >
                Sample Credit
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">Supported Payment &amp; Bank Apps</h3>
            <p className="card-subtitle">Plus any bank SMS or notification showing an amount + debit/credit phrase</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {SUPPORTED_APPS.map((name) => (
            <span key={name} className="pill pill-neutral" style={{ padding: '6px 10px', fontSize: 12.5 }}>
              {name}
            </span>
          ))}
        </div>

        <div
          style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 10,
            background: 'var(--income-soft)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            fontSize: 12.5,
            lineHeight: 1.5,
          }}
        >
          <ShieldCheck size={17} color="var(--income)" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text)' }}>100% Private &amp; On-Device:</strong> Notifications are parsed locally inside Ledgerly. OTP codes, cashback offers, failed payments, and collect requests are automatically ignored. Raw notification text is never sent to any server.
          </div>
        </div>

        {status.supported && !status.permissionGranted && (
          <div
            style={{
              marginTop: 12,
              padding: 11,
              borderRadius: 10,
              background: 'var(--warning-soft)',
              display: 'flex',
              gap: 9,
              alignItems: 'center',
              fontSize: 12.5,
              color: 'var(--text-secondary)',
            }}
          >
            <AlertCircle size={16} color="var(--warning)" style={{ flexShrink: 0 }} />
            <span>
              On Android 13+, if Ledgerly appears greyed out under Notification Access: open <strong>App Info → ⋮ (top-right) → Allow restricted settings</strong>, then come back and enable it.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
