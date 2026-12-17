import { useState } from 'react';
import { BarChart3, CheckCircle2, KanbanSquare, Layers, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthPage() {
  const { login, register, demoLogin } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    targetRole: 'Full-Stack Software Engineer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'register' && form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      setLoading(true);
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          targetRole: form.targetRole.trim(),
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    try {
      setLoading(true);
      setError('');
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Could not launch demo workspace.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand-mark">
          <span className="brand-icon">
            <Layers size={18} />
          </span>
          <span>Trackline</span>
        </div>

        <div className="auth-hero-copy">
          <h1>Keep every job application, interview round, and follow-up in focus.</h1>
          <p>
            A focused MERN workspace built to replace scattered spreadsheets with a visual
            pipeline, interview logs, follow-up reminders, and conversion analytics.
          </p>

          <ul className="auth-feature-list">
            <li>
              <span className="auth-feature-icon">
                <KanbanSquare size={14} />
              </span>
              <span>Drag-and-drop pipeline board and sortable table synced with MongoDB</span>
            </li>
            <li>
              <span className="auth-feature-icon">
                <CheckCircle2 size={14} />
              </span>
              <span>Track multi-stage interview rounds, feedback notes, and activity logs</span>
            </li>
            <li>
              <span className="auth-feature-icon">
                <BarChart3 size={14} />
              </span>
              <span>Live MongoDB aggregation analytics, follow-up radar, and CSV export</span>
            </li>
          </ul>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          MongoDB · Express.js · React · Node.js
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="input"
                  placeholder="Alex Rivera"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </div>

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-role">Target Role (optional)</label>
                <input
                  id="auth-role"
                  className="input"
                  placeholder="Full-Stack Software Engineer"
                  value={form.targetRole}
                  onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Create Free Workspace'}
            </button>
          </form>

          <div className="auth-divider">or explore instantly</div>

          <div className="demo-callout">
            <p>
              Try Trackline right away with 10 realistic sample applications, scheduled interviews,
              overdue follow-ups, and live funnel metrics.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={handleDemo}
            >
              <Sparkles size={15} />
              Launch Demo Workspace
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
