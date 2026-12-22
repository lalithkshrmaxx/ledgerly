import { useState } from 'react';
import { Wallet, BellRing, Cloud, ShieldCheck } from 'lucide-react';
import { GoogleButton } from './GoogleButton';

export function LoginScreen({
  authBusy,
  onSignInEmail,
  onSignUpEmail,
  onSignInGoogle,
  onContinueOffline,
}) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'error' | 'info', text }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim() || !email.includes('@')) {
      setFeedback({ type: 'error', text: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      setFeedback({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    const res =
      mode === 'signin'
        ? await onSignInEmail(email, password)
        : await onSignUpEmail(email, password);
    if (!res?.ok) {
      setFeedback({ type: 'error', text: res?.message || 'Authentication failed.' });
    } else if (res?.message) {
      setFeedback({ type: 'info', text: res.message });
    }
  };

  const handleGoogle = async () => {
    setFeedback(null);
    const res = await onSignInGoogle();
    if (res && !res.ok && res.message) {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark login-logo">
            <Wallet size={28} strokeWidth={2.1} />
          </div>
          <h1>Ledgerly</h1>
          <p>Auto-track UPI &amp; bank payments with private cloud sync.</p>
        </div>

        <div className="segmented" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={mode === 'signin' ? 'active-income' : ''}
            style={mode === 'signin' ? { color: 'var(--primary)' } : undefined}
            onClick={() => {
              setMode('signin');
              setFeedback(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active-income' : ''}
            style={mode === 'signup' ? { color: 'var(--primary)' } : undefined}
            onClick={() => {
              setMode('signup');
              setFeedback(null);
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="email"
            className="input"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            className="input"
            placeholder="Password (min 6 characters)"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {feedback && (
            <div
              style={{
                fontSize: 12.5,
                padding: '9px 11px',
                borderRadius: 9,
                background: feedback.type === 'error' ? 'var(--expense-soft)' : 'var(--income-soft)',
                color: feedback.type === 'error' ? 'var(--expense)' : 'var(--income)',
                lineHeight: 1.45,
              }}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', height: 42 }}
            disabled={authBusy}
          >
            {authBusy ? 'Please wait...' : mode === 'signin' ? 'Sign In with Email' : 'Create Account'}
          </button>
        </form>

        <div className="login-divider">
          <span>or</span>
        </div>

        <div className="login-actions">
          <GoogleButton
            onClick={handleGoogle}
            disabled={authBusy}
            label="Continue with Google"
          />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', height: 40 }}
            onClick={onContinueOffline}
          >
            Continue offline on this device
          </button>
        </div>

        <div className="login-badges">
          <span><BellRing size={12} /> Auto-Track</span>
          <span><Cloud size={12} /> Cloud Sync</span>
          <span><ShieldCheck size={12} /> RLS Private</span>
        </div>

        <div className="login-footer">Ledgerly v1.6 &bull; Auto-Track + Email &amp; Google Auth</div>
      </div>
    </div>
  );
}
