import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import JourneyTrack from '../components/JourneyTrack';
import ParcelCard from '../components/ParcelCard';
import Select from '../components/Select';
import { useAuth } from '../context/AuthContext';
import api, { authHeader, errorMessage } from '../services/api';

// Status filter options; tone matches the status pill colour.
const FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'booked', label: 'Booked', tone: 'blue' },
  { value: 'in-transit', label: 'In transit', tone: 'orange' },
  { value: 'out-for-delivery', label: 'Out for delivery', tone: 'purple' },
  { value: 'delivered', label: 'Delivered', tone: 'green' },
  { value: 'cancelled', label: 'Cancelled', tone: 'grey' },
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const handleUnauthorized = (err) => {
    if (err?.response?.status === 401) {
      logout();
      navigate('/');
      return true;
    }
    return false;
  };

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/parcels/my', authHeader(token));
        setParcels(data.data);
      } catch (err) {
        if (!handleUnauthorized(err)) setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false); // runs on success and on failure
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleCancel = async (trackingId) => {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    if (!parcel) return;
    setActionError('');
    setCancellingId(parcel._id);
    try {
      const { data } = await api.patch(`/parcels/${parcel._id}/cancel`, null, authHeader(token));
      // Replace just this parcel with the server's version: no full re-fetch.
      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? data.data : p)));
    } catch (err) {
      if (!handleUnauthorized(err)) setActionError(errorMessage(err, 'Could not cancel the parcel.'));
    } finally {
      setCancellingId(null);
    }
  };

  // Filtered at render time from the full array kept in state: no extra API call.
  const visible = filter === 'all' ? parcels : parcels.filter((p) => p.status === filter);

  // Overview values, also derived at render time.
  const latest = parcels[0];
  const inProgress = parcels.filter((p) => ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)).length;
  const delivered = parcels.filter((p) => p.status === 'delivered').length;
  const spent = parcels.filter((p) => p.status !== 'cancelled').reduce((sum, p) => sum + p.charge, 0);

  return (
    <div className="page">
      {loading && <p className="loading">Loading your parcels…</p>}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && parcels.length === 0 && (
        <section className="module empty">
          <h2 className="module__title">No parcels yet</h2>
          <p className="module__hint">Book your first parcel and its journey will show up here.</p>
          <Link to="/book" className="btn btn--primary">
            Book a parcel
          </Link>
        </section>
      )}

      {!loading && !error && latest && (
        <div className="split split--overview">
          <section className="module latest" aria-labelledby="latest-title">
            <h2 id="latest-title" className="module__title">
              Latest parcel
            </h2>
            <p className="latest__dest">{latest.destinationCity}</p>
            <p className="latest__meta">
              <span className="tracking">{latest.trackingId}</span>
              {latest.originHubId && <span>from {latest.originHubId.name}</span>}
            </p>
            <JourneyTrack status={latest.status} size="large" />
          </section>

          <section className="module stats" aria-label="Summary">
            <div className="stat">
              <p className="stat__value">{inProgress}</p>
              <p className="stat__label">In progress</p>
            </div>
            <div className="stat">
              <p className="stat__value">{delivered}</p>
              <p className="stat__label">Delivered</p>
            </div>
            <div className="stat">
              <p className="stat__value">₹{spent}</p>
              <p className="stat__label">Spent on active and delivered parcels</p>
            </div>
          </section>
        </div>
      )}

      {!loading && !error && parcels.length > 0 && (
        <section className="module" aria-labelledby="list-title">
          <header className="module__head">
            <h2 id="list-title" className="module__title">
              Your parcels <span className="count">{visible.length === parcels.length ? parcels.length : `${visible.length} of ${parcels.length}`}</span>
            </h2>
            <div className="filter">
              <Select label="Filter by status" variant="pill" value={filter} onChange={setFilter} options={FILTERS} />
            </div>
          </header>

          {actionError && (
            <p className="alert alert--error" role="alert">
              {actionError}
            </p>
          )}
          {visible.length === 0 && (
            <p className="module__hint">No parcels are {FILTERS.find((f) => f.value === filter)?.label.toLowerCase()}.</p>
          )}

          <div className="parcel-list">
            {visible.map((p) => (
              <ParcelCard
                key={p._id}
                trackingId={p.trackingId}
                destinationCity={p.destinationCity}
                weightKg={p.weightKg}
                serviceType={p.serviceType}
                status={p.status}
                charge={p.charge}
                onCancel={handleCancel}
                originHub={p.originHubId}
                busy={cancellingId === p._id}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
