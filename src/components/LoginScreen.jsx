import { ShieldCheck, Cloud, PieChart } from 'lucide-react';
import { Wallet } from 'lucide-react';
import { GoogleButton } from './GoogleButton';

export function LoginScreen({ authBusy, onSignInGoogle, onContinueOffline }) {
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark login-logo">
            <Wallet size={28} strokeWidth={2.1} />
          </div>
          <h1>Ledgerly</h1>
          <p>Simple, private expense tracking synced across all your devices.</p>
        </div>

        <div className="login-features">
          <div className="login-feature">
            <div className="login-feature-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              <PieChart size={17} />
            </div>
            <div>
              <strong>Track every expense &amp; budget</strong>
              <span>Instant charts, categories, and monthly limits</span>
            </div>
          </div>

          <div className="login-feature">
            <div className="login-feature-icon" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
              <Cloud size={17} />
            </div>
            <div>
              <strong>Cloud backup &amp; sync</strong>
              <span>Sign in once to access your data anywhere</span>
            </div>
          </div>

          <div className="login-feature">
            <div className="login-feature-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
              <ShieldCheck size={17} />
            </div>
            <div>
              <strong>Private by default</strong>
              <span>Protected with per-account database security</span>
            </div>
          </div>
        </div>

        <div className="login-actions">
          <GoogleButton
            onClick={onSignInGoogle}
            disabled={authBusy}
            label={authBusy ? 'Opening Google...' : 'Continue with Google'}
          />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', height: 42 }}
            onClick={onContinueOffline}
          >
            Continue offline on this device
          </button>
        </div>

        <div className="login-footer">Ledgerly v1.4 &bull; Secured by Supabase RLS</div>
      </div>
    </div>
  );
}
