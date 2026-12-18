import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles, ShieldCheck, CalendarCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { messageFromError } from '../services/api';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { token, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
    setShowPassword(false);
  }, [mode]);

  if (token) return <Navigate to="/app" replace />;

  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const validate = () => {
    if (isSignup) {
      const trimmedName = form.name.trim();
      if (trimmedName.length < 2 || trimmedName.length > 60) {
        return 'Name must be between 2 and 60 characters.';
      }
    }
    const email = form.email.trim();
    if (!email || !EMAIL_RE.test(email)) {
      return 'Enter a valid email address.';
    }
    if (!form.password) {
      return 'Password is required.';
    }
    if (isSignup && form.password.length < 8) {
      return 'Password must be at least 8 characters.';
    }
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      } else {
        await login({ email: form.email.trim(), password: form.password });
      }
      navigate('/app');
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <Link to="/" className="brand brand-light">
          <span className="brand-mark"><CheckCircle2 size={21} /></span>
          daymark<span className="brand-dot">.</span>
        </Link>
        <div className="aside-copy">
          <span className="pill pill-light"><Sparkles size={13} /> MAKE ROOM FOR WHAT MATTERS</span>
          <h1>A little more<br /><em>focus.</em> A lot more<br />done.</h1>
          <p>Your personal space to organise the busy bits, make progress, and feel good about your day.</p>
          <div className="aside-points">
            <span><ShieldCheck size={17} /> Private by design</span>
            <span><CalendarCheck size={17} /> Your day, in order</span>
          </div>
        </div>
        <div className="aside-foot">A calmer way to get things done.</div>
      </section>

      <section className="auth-main">
        <div className="auth-card">
          <span className="eyebrow">{isSignup ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{isSignup ? 'Create your account' : 'Sign in to Daymark'}</h2>
          <p className="muted">{isSignup ? 'A clear head starts with a clear plan.' : 'Pick up right where you left off.'}</p>

          {error && <div className="alert" role="alert">{error}</div>}

          <form onSubmit={submit} className="auth-form" noValidate>
            {isSignup && (
              <label>
                Your name
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="e.g. Alex Morgan"
                  maxLength={60}
                  value={form.name}
                  onChange={change}
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                maxLength={120}
                value={form.email}
                onChange={change}
              />
            </label>
            <label>
              Password
              <div className="password-wrap">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
                  maxLength={128}
                  value={form.password}
                  onChange={change}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <button className="btn btn-primary btn-wide" disabled={busy}>
              {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'} <span>→</span>
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create one'}</Link>
          </p>
          <div className="auth-privacy">
            <ShieldCheck size={15} /> Your tasks are private to your account.
          </div>
        </div>
      </section>
    </main>
  );
}
