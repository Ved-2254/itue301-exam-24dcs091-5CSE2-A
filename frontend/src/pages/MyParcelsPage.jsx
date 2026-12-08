import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import api, { authHeader, errorMessage } from '../services/api';

const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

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

  return (
    <div className="page">
      <header className="page__head page__head--split">
        <div>
          <h1 className="page__title">My parcels</h1>
          {!loading && !error && (
            <p className="muted">
              {visible.length} of {parcels.length} shown
            </p>
          )}
        </div>
        <label className="field field--inline">
          <span className="label">Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {FILTERS.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'All' : f}
              </option>
            ))}
          </select>
        </label>
      </header>

      {loading && (
        <p className="loading" role="status">
          Loading your parcels…
        </p>
      )}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
      {actionError && (
        <p className="alert alert--error" role="alert">
          {actionError}
        </p>
      )}

      {!loading && !error && parcels.length === 0 && (
        <div className="empty">
          <p>No parcels yet.</p>
          <Link to="/book" className="btn btn--primary">
            Book your first parcel
          </Link>
        </div>
      )}
      {!loading && !error && parcels.length > 0 && visible.length === 0 && (
        <p className="empty">No parcels with status “{filter}”.</p>
      )}

      <div className="waybill-list">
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
            bookedAt={p.createdAt}
            busy={cancellingId === p._id}
          />
        ))}
      </div>
    </div>
  );
}
