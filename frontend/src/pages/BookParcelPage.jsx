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
      {booked && (
        <section className="module confirmation" role="status">
          <div>
            <p className="confirmation__title">Parcel booked for {booked.destinationCity}</p>
            <p className="confirmation__id">{booked.trackingId}</p>
            <p className="module__hint">
              ₹{booked.charge} for {booked.weightKg} kg. Keep the tracking ID to follow it.
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn--secondary">
            View my parcels
          </Link>
        </section>
      )}

      <div className="split split--book">
        <section className="module" aria-labelledby="book-title">
          <h2 id="book-title" className="module__title">
            Parcel details
          </h2>
          <p className="module__hint">The server confirms the final charge when you book.</p>

          <form className="book-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field__label">Origin hub</span>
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
              <span className="field__label">Destination city</span>
              <input name="destinationCity" value={form.destinationCity} onChange={update} required />
            </label>

            <label className="field">
              <span className="field__label">Weight in kg</span>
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
              <span className="field__hint">From 0.1 to 30 kg</span>
            </label>

            <fieldset className="field service">
              <legend className="field__label">Service</legend>
              {[
                ['standard', 'Standard', 'Regular route'],
                ['express', 'Express', '1.5× the standard charge'],
              ].map(([value, title, note]) => (
                <label key={value} className={`service__option ${form.serviceType === value ? 'is-active' : ''}`}>
                  <input type="radio" name="serviceType" value={value} checked={form.serviceType === value} onChange={update} />
                  <span>
                    <span className="service__title">{title}</span>
                    <span className="service__note">{note}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            {error && (
              <p className="alert alert--error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary" disabled={submitting || hubsLoading}>
              {submitting ? 'Booking…' : 'Book parcel'}
            </button>
          </form>
        </section>

        <aside className="module estimate" aria-live="polite" aria-labelledby="estimate-title">
          <h2 id="estimate-title" className="module__title">
            Estimate
          </h2>
          <p className="estimate__total">
            <span className="estimate__label">Estimated charge: </span>
            <strong key={estimate ?? 'none'}>₹{estimate ?? '__'}</strong>
          </p>
          <dl className="estimate__lines">
            <div>
              <dt>Base charge</dt>
              <dd>₹{BASE_CHARGE}</dd>
            </div>
            <div>
              <dt>{weightValid ? `${weight} kg × ₹${PER_KG}` : `Weight × ₹${PER_KG}`}</dt>
              <dd>{weightValid ? `₹${PER_KG * weight}` : '–'}</dd>
            </div>
            <div>
              <dt>Service</dt>
              <dd>{form.serviceType === 'express' ? `×${EXPRESS_MULTIPLIER}` : '×1'}</dd>
            </div>
          </dl>
          {!weightValid && form.weightKg !== '' && <p className="field__error">Enter a weight from 0.1 to 30 kg.</p>}
        </aside>
      </div>
    </div>
  );
}
