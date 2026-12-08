import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { authHeader, errorMessage } from '../services/api';
import JourneyTrack from '../components/JourneyTrack';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const nextStatus = (status) => {
  const i = FLOW.indexOf(status);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
};

// Loaded with React.lazy, so this file ships as its own JS chunk, fetched only on /agent.
export default function AgentPanel() {
  const { token, role } = useAuth();
  const isAdmin = role === 'admin';
  const [parcels, setParcels] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const requests = [api.get('/parcels', authHeader(token)), api.get('/hubs')];
    if (isAdmin) requests.push(api.get('/customers', authHeader(token))); // admin-only endpoint
    Promise.all(requests)
      .then(([p, h, c]) => {
        setParcels(p.data.data);
        setHubs(h.data.data);
        if (c) setAccounts(c.data.data);
      })
      .catch((err) => setError(errorMessage(err, 'Unable to load agent data.')))
      .finally(() => setLoading(false));
  }, [token, isAdmin]);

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

  const counts = FLOW.map((status) => ({ status, count: parcels.filter((p) => p.status === status).length }));
  const STEP_NAMES = { booked: 'Booked', 'in-transit': 'In transit', 'out-for-delivery': 'Out for delivery', delivered: 'Delivered' };

  return (
    <div className="page">
      {loading && <p className="loading">Loading dispatch data…</p>}
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {!loading && (
        <>
          <section className="module stats stats--four" aria-label="Parcels by status">
            {counts.map(({ status, count }) => (
              <div className="stat" key={status}>
                <p className="stat__value">{count}</p>
                <p className="stat__label">{STEP_NAMES[status]}</p>
              </div>
            ))}
          </section>

          <div className="split split--dispatch">
            <section className="module" aria-labelledby="queue-title">
              <header className="module__head">
                <h2 id="queue-title" className="module__title">
                  Status updates <span className="count">{parcels.length}</span>
                </h2>
              </header>
              <p className="module__hint">Each parcel moves one step forward at a time.</p>
              {parcels.length === 0 ? (
                <p className="module__hint">No parcels booked yet.</p>
              ) : (
                <ul className="queue">
                  {parcels.map((p) => {
                    const next = nextStatus(p.status);
                    return (
                      <li key={p._id} className="queue__row">
                        <div className="queue__identity">
                          <p className="queue__dest">
                            {p.originHubId?.city || '–'} to {p.destinationCity}
                          </p>
                          <p className="queue__meta">
                            <span className="tracking">{p.trackingId}</span>
                            <span>{p.customerId?.name || 'Unknown customer'}</span>
                          </p>
                        </div>
                        <JourneyTrack status={p.status} />
                        <div className="queue__action">
                          {next && (
                            <button
                              type="button"
                              className="btn btn--secondary btn--small"
                              onClick={() => advance(p)}
                              disabled={busyId === p._id}
                            >
                              Mark {STEP_NAMES[next].toLowerCase()}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <aside className="module" aria-labelledby="hubs-title">
              <h2 id="hubs-title" className="module__title">
                Hubs
              </h2>
              <p className="module__hint">Closed hubs cannot accept new bookings.</p>
              <ul className="hub-list">
                {hubs.map((hub) => (
                  <li key={hub._id}>
                    <div>
                      <p className="hub-list__name">{hub.name}</p>
                      <p className="hub-list__meta">
                        <span>
                          <span className={hub.isOperational ? 'dot dot--green' : 'dot dot--grey'} aria-hidden="true" />
                          {hub.isOperational ? 'Operational' : 'Closed'}
                        </span>
                        <span>{hub.city} {hub.pincode}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--quiet btn--small"
                      onClick={() => toggleHub(hub)}
                      disabled={busyId === hub._id}
                    >
                      {hub.isOperational ? 'Close' : 'Reopen'}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          {isAdmin && (
            <section className="module" aria-labelledby="accounts-title">
              <header className="module__head">
                <h2 id="accounts-title" className="module__title">
                  Accounts <span className="count">{accounts.length}</span>
                </h2>
              </header>
              <p className="module__hint">Visible to admins only. Staff accounts are created by the seed script.</p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Phone</th>
                      <th scope="col">Role</th>
                      <th scope="col">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((a) => (
                      <tr key={a._id}>
                        <td>{a.name}</td>
                        <td>{a.email}</td>
                        <td className="num">{a.phone || '–'}</td>
                        <td>
                          <span className="role-tag">{a.role}</span>
                        </td>
                        <td className="num">{new Date(a.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
