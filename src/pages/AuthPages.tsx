import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PublicLayout } from '../components/Layout';
import { AlertBanner, Button, Card, useToast } from '../components/UI';

// ============================================================================
// UNIFIED LOGIN PAGE
// ============================================================================

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isSuperAdmin ? '/admin/dashboard' : '/app/dashboard', { replace: true });
    }
  }, [isAuthenticated, isSuperAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Signed in as ${user.name}.`, 'success');
      navigate(user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/app/dashboard', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 480 }}>
          <Card>
            <form className="stack-md" onSubmit={handleSubmit}>
              <div className="stack-sm">
                <span className="eyebrow" style={{ width: 'fit-content' }}>
                  <ShieldCheck size={14} /> Secure Workspace Access
                </span>
                <h2>Sign In to QAIC</h2>
                <p className="text-sm text-muted">
                  Access your organisation QA/QC workspace or platform command centre.
                </p>
              </div>

              {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

              <div className="field">
                <label htmlFor="login-email">Work Email</label>
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="inspector@company.com"
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  className="input"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <Button type="submit" variant="primary" size="lg" loading={submitting}>
                <LogIn size={17} /> Sign In
              </Button>

              <div
                className="row-between text-xs text-muted"
                style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}
              >
                <Link to="/register">Have an invite token? Activate account</Link>
                <Link to="/contact">Request a Paid Pilot</Link>
              </div>
            </form>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// INVITE / PILOT ONBOARDING ACTIVATION PAGE
// ============================================================================

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { registerWithInvite, isAuthenticated, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [inviteToken, setInviteToken] = useState(() => searchParams.get('token') || '');
  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isSuperAdmin ? '/admin/dashboard' : '/app/dashboard', { replace: true });
    }
  }, [isAuthenticated, isSuperAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await registerWithInvite({
        invite_token: inviteToken.trim(),
        email: email.trim(),
        name: name.trim(),
        password
      });
      showToast(`Workspace activated. Welcome, ${user.name}!`, 'success');
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Activation failed.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 520 }}>
          <Card>
            <form className="stack-md" onSubmit={handleSubmit}>
              <div className="stack-sm">
                <span className="eyebrow" style={{ width: 'fit-content' }}>
                  <KeyRound size={14} /> Invite Activation
                </span>
                <h2>Activate Your QAIC Account</h2>
                <p className="text-sm text-muted">
                  Enter the invite token from your pilot approval or team invitation email to set your password.
                </p>
              </div>

              {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

              <div className="field">
                <label htmlFor="reg-token">Invite Token *</label>
                <input
                  id="reg-token"
                  className="input mono"
                  required
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="INV-..."
                />
              </div>

              <div className="field">
                <label htmlFor="reg-email">Invited Email Address *</label>
                <input
                  id="reg-email"
                  type="email"
                  className="input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="reg-name">Full Name *</label>
                <input
                  id="reg-name"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Rajesh Sharma (Lead QA Inspector)"
                />
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="reg-pass">Create Password (min 8 chars) *</label>
                  <input
                    id="reg-pass"
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="reg-pass2">Confirm Password *</label>
                  <input
                    id="reg-pass2"
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" loading={submitting}>
                <UserCheck size={17} /> Activate &amp; Enter Workspace
              </Button>

              <div
                className="row-between text-xs text-muted"
                style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}
              >
                <Link to="/login">Already active? Sign In</Link>
                <Link to="/contact">Need a new Pilot? Request here</Link>
              </div>
            </form>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};
