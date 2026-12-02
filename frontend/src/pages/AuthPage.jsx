import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage } from '../lib/api.js';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const { success, error: notifyError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState(null);

  const destination = location.state?.from || '/';

  const setField = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setDetails(null);
    try {
      if (isRegister) {
        await register(form);
        success('Welcome to Margin. Your account is ready.');
      } else {
        await login({ email: form.email, password: form.password });
        success('Welcome back.');
      }
      navigate(destination, { replace: true });
    } catch (requestError) {
      setDetails(requestError.details?.fieldErrors || null);
      notifyError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-page shell">
      <div className="auth-card">
        <p className="eyebrow">
          <span className="eyebrow__mark" aria-hidden="true" />
          {isRegister ? 'Join the journal' : 'Welcome back'}
        </p>
        <h1>{isRegister ? 'Start writing your story.' : 'Good to see you again.'}</h1>
        <p className="auth-card__lede">
          {isRegister
            ? 'Create an account to publish stories, save what you love and join the conversation.'
            : 'Log in to get back to your reading and writing.'}
        </p>

        <form onSubmit={submit} className="auth-form" noValidate>
          {isRegister && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                value={form.name}
                onChange={setField('name')}
                placeholder="Ada Lovelace"
                autoComplete="name"
                required
              />
              {details?.name && <small className="field__error">{details.name[0]}</small>}
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={setField('email')}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            {details?.email && <small className="field__error">{details.email[0]}</small>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={setField('password')}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {details?.password && (
              <small className="field__error">{details.password[0]}</small>
            )}
          </div>

          <button
            className="button button--primary button--full"
            type="submit"
            disabled={busy}
          >
            {busy
              ? 'One moment…'
              : isRegister
                ? 'Create my account'
                : 'Log in'}
            {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </form>

        <p className="auth-card__switch">
          {isRegister ? 'Already have an account?' : 'New to Margin?'}{' '}
          <Link to={isRegister ? '/login' : '/register'} state={location.state}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>

      <aside className="auth-aside">
        <div>
          <span className="auth-aside__mark" aria-hidden="true">m.</span>
          <blockquote>
            “The purpose of writing is to make the reader see what the writer
            sees.”
          </blockquote>
          <p className="auth-aside__attribution">— A good reminder</p>
        </div>
        <div className="auth-aside__footer">
          <span>Ideas worth keeping.</span>
          <span>Est. today</span>
        </div>
      </aside>
    </section>
  );
}
