import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../services/api';
import JourneyTrack from '../components/JourneyTrack';
import Logo from '../components/Logo';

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
        <p className="login__brand">
          <span className="login__mark" aria-hidden="true">
            <Logo size={26} />
          </span>
          SwiftParcel
        </p>
        <h1 className="login__headline">Book a parcel, then watch every hand&#8209;off.</h1>
        <p className="login__lede">
          Pick an operational hub, see the price before you confirm, and follow the parcel as agents move it toward
          your door.
        </p>

        <JourneyTrack status="out-for-delivery" size="large" />

        <dl className="login__rates">
          <div>
            <dt>Base charge</dt>
            <dd>₹50</dd>
          </div>
          <div>
            <dt>Per kilogram</dt>
            <dd>₹20</dd>
          </div>
          <div>
            <dt>Express</dt>
            <dd>×1.5</dd>
          </div>
        </dl>
      </section>

      <section className="login__form" aria-labelledby="auth-title">
        <h2 id="auth-title" className="module__title">
          {isRegister ? 'Create a customer account' : 'Log in'}
        </h2>
        <p className="module__hint">
          {isRegister ? 'Agents and admins get their accounts from SwiftParcel.' : 'Customers, agents and admins all log in here.'}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label className="field">
                <span className="field__label">Full name</span>
                <input name="name" value={form.name} onChange={update} required autoComplete="name" />
              </label>
              <label className="field">
                <span className="field__label">Phone</span>
                <input name="phone" value={form.phone} onChange={update} autoComplete="tel" inputMode="tel" />
              </label>
            </>
          )}
          <label className="field">
            <span className="field__label">Email</span>
            <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
          </label>
          <label className="field">
            <span className="field__label">Password</span>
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
