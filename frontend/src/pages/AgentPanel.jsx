import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { authHeader, errorMessage } from '../services/api';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const nextStatus = (status) => {
  const i = FLOW.indexOf(status);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
};

// Loaded with React.lazy, so this file ships as its own JS chunk, fetched only on /agent.
export default function AgentPanel() {
  const { token } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/parcels', authHeader(token)), api.get('/hubs')])
      .then(([p, h]) => {
        setParcels(p.data.data);
        setHubs(h.data.data);
      })
      .catch((err) => setError(errorMessage(err, 'Unable to load agent data.')))
      .finally(() => setLoading(false));
  }, [token]);

  const advance = async (parcel) => {
    setBusyId(parcel._id);
    setError('');
    try {
      const { data } = await api.patch(
        `/parcels/${parcel._id}/status`,
        { status: nextStatus(parcel.status) },
        authHeader(token)
      );
      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? { ...p, status: data.data.status } : p)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const toggleHub = async (hub) => {
    setBusyId(hub._id);
    setError('');
    try {
      const { data } = await api.patch(`/hubs/${hub._id}`, null, authHeader(token));
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? data.data : h)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Agent panel</h1>
        <p className="muted">Status updates move one step forward: booked → in-transit → out-for-delivery → delivered.</p>
      </header>

      {loading && (
        <p className="loading" role="status">
          Loading agent data…
        </p>
      )}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {!loading && (
        <>
          <section className="agent-section" aria-labelledby="status-updates">
            <h2 id="status-updates" className="section-title">
              Status updates
            </h2>
            {parcels.length === 0 ? (
              <p className="empty">No parcels booked yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="manifest">
                  <thead>
                    <tr>
                      <th scope="col">Tracking ID</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Route</th>
                      <th scope="col">Status</th>
                      <th scope="col">
                        <span className="visually-hidden">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((p) => {
                      const next = nextStatus(p.status);
                      return (
                        <tr key={p._id}>
                          <td className="mono">{p.trackingId}</td>
                          <td>{p.customerId?.name || '—'}</td>
                          <td>
                            {p.originHubId?.city || '—'} → {p.destinationCity}
                          </td>
                          <td>{p.status}</td>
                          <td className="manifest__action">
                            {next && (
                              <button
                                type="button"
                                className="btn btn--outline btn--small"
                                onClick={() => advance(p)}
                                disabled={busyId === p._id}
                              >
                                Mark {next}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="agent-section" aria-labelledby="hubs-title">
            <h2 id="hubs-title" className="section-title">
              Hubs
            </h2>
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id}>
                  <span>
                    <strong>{hub.name}</strong> <span className="muted mono">{hub.pincode}</span>
                  </span>
                  <span className={hub.isOperational ? 'hub-state hub-state--on' : 'hub-state'}>
                    {hub.isOperational ? 'Operational' : 'Closed'}
                  </span>
                  <button
                    type="button"
                    className="btn btn--outline btn--small"
                    onClick={() => toggleHub(hub)}
                    disabled={busyId === hub._id}
                  >
                    {hub.isOperational ? 'Close hub' : 'Reopen hub'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
