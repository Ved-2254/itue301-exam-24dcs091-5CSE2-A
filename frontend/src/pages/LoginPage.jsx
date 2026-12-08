import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';

const homeFor = (role) => (role === 'agent' || role === 'admin' ? '/agent' : '/my-parcels');

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (token) return <Navigate to={homeFor(role)} replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await api.post('/auth/register', form);
        setNotice('Account created. Log in with your new details.');
        setMode('login');
        setForm({ ...form, password: '' });
      } else {
        const session = await login(form.email, form.password);
        navigate(homeFor(session.role));
      }
    } catch (err) {
      setError(errorMessage(err, mode === 'login' ? 'Could not log in.' : 'Could not create the account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isRegister = mode === 'register';

  return (
    <div className="login">
      <section className="login__intro">
        <h1 className="display">
          Book it.
          <br />
          Track it.
          <br />
          Know where it is.
        </h1>
        <p className="lede">
          SwiftParcel replaces the phone-and-spreadsheet desk. Book a parcel from any operational hub, see its
          status the moment an agent moves it, and cancel while it is still at the counter.
        </p>
        <ul className="rate-card" aria-label="Rate card">
          <li>
            <span className="label">Base</span>
            <span className="mono">₹50</span>
          </li>
          <li>
            <span className="label">Per kg</span>
            <span className="mono">₹20</span>
          </li>
          <li>
            <span className="label">Express</span>
            <span className="mono">×1.5</span>
          </li>
        </ul>
      </section>

      <section className="panel login__form" aria-labelledby="auth-title">
        <h2 id="auth-title" className="panel__title">
          {isRegister ? 'Create a customer account' : 'Log in'}
        </h2>

        <form onSubmit={handleSubmit} noValidate={false}>
          {isRegister && (
            <>
              <label className="field">
                <span className="label">Full name</span>
                <input name="name" value={form.name} onChange={update} required autoComplete="name" />
              </label>
              <label className="field">
                <span className="label">Phone</span>
                <input name="phone" value={form.phone} onChange={update} autoComplete="tel" inputMode="tel" />
              </label>
            </>
          )}
          <label className="field">
            <span className="label">Email</span>
            <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
          </label>
          <label className="field">
            <span className="label">Password</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              required
              minLength={isRegister ? 6 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </label>

          {error && (
            <p className="alert alert--error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="alert alert--ok" role="status">
              {notice}
            </p>
          )}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="switch-mode">
          {isRegister ? 'Already have an account?' : 'New to SwiftParcel?'}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register');
              setError('');
              setNotice('');
            }}
          >
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </section>
    </div>
  );
}
