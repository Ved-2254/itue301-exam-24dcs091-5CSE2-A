import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { authHeader, errorMessage } from '../services/api';
import { BASE_CHARGE, EXPRESS_MULTIPLIER, PER_KG, calculateCharge } from '../utils/charge';

const EMPTY_FORM = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };

export default function BookParcelPage() {
  const { token } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    api
      .get('/hubs')
      .then(({ data }) => setHubs(data.data))
      .catch(() => setHubsError('Unable to load hubs. Please try again.'))
      .finally(() => setHubsLoading(false));
  }, []);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Derived during render from the form state: not stored in its own state variable.
  const weight = Number(form.weightKg);
  const weightValid = form.weightKg !== '' && weight >= 0.1 && weight <= 30;
  const estimate = weightValid ? calculateCharge(weight, form.serviceType) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post(
        '/parcels',
        { ...form, destinationCity: form.destinationCity.trim(), weightKg: weight },
        authHeader(token)
      );
      setBooked(data.data);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(errorMessage(err, 'Could not book the parcel.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Book a parcel</h1>
        <p className="muted">The charge is confirmed by the server when you book.</p>
      </header>

      {booked && (
        <div className="confirmation" role="status">
          <span className="label">Booked: tracking ID</span>
          <p className="confirmation__id">{booked.trackingId}</p>
          <p>
            ₹{booked.charge} · {booked.weightKg} kg to {booked.destinationCity}.{' '}
            <Link to="/my-parcels">View in my parcels</Link>
          </p>
        </div>
      )}

      <div className="book">
        <form className="panel book__form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="label">Origin hub</span>
            <select name="originHubId" value={form.originHubId} onChange={update} required disabled={hubsLoading}>
              <option value="">{hubsLoading ? 'Loading hubs…' : 'Select a hub'}</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name}, {hub.city} {hub.isOperational ? '' : '(not operational)'}
                </option>
              ))}
            </select>
            {hubsError && <span className="field__error">{hubsError}</span>}
          </label>

          <label className="field">
            <span className="label">Destination city</span>
            <input name="destinationCity" value={form.destinationCity} onChange={update} required />
          </label>

          <label className="field">
            <span className="label">Weight (kg)</span>
            <input
              name="weightKg"
              type="number"
              min="0.1"
              max="30"
              step="0.1"
              inputMode="decimal"
              value={form.weightKg}
              onChange={update}
              required
            />
            <span className="field__hint">Between 0.1 and 30 kg</span>
          </label>

          <fieldset className="field service">
            <legend className="label">Service type</legend>
            {['standard', 'express'].map((type) => (
              <label key={type} className={`service__option ${form.serviceType === type ? 'is-active' : ''}`}>
                <input type="radio" name="serviceType" value={type} checked={form.serviceType === type} onChange={update} />
                <span>{type === 'express' ? 'Express (×1.5)' : 'Standard'}</span>
              </label>
            ))}
          </fieldset>

          {error && (
            <p className="alert alert--error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking…' : 'Book parcel'}
          </button>
        </form>

        <aside className="receipt" aria-live="polite">
          <span className="label">Estimate</span>
          <dl className="receipt__lines">
            <div>
              <dt>Base</dt>
              <dd className="mono">₹{BASE_CHARGE}</dd>
            </div>
            <div>
              <dt>Weight {weightValid ? `${weight} kg × ₹${PER_KG}` : ''}</dt>
              <dd className="mono">{weightValid ? `₹${PER_KG * weight}` : '—'}</dd>
            </div>
            <div>
              <dt>Service</dt>
              <dd className="mono">{form.serviceType === 'express' ? `×${EXPRESS_MULTIPLIER}` : '×1'}</dd>
            </div>
          </dl>
          <p className="receipt__total">
            Estimated charge: <strong className="mono">₹{estimate ?? '__'}</strong>
          </p>
          {!weightValid && form.weightKg !== '' && <p className="field__error">Weight must be 0.1–30 kg</p>}
        </aside>
      </div>
    </div>
  );
}
