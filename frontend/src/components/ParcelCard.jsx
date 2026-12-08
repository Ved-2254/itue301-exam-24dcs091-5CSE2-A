// Presentational only: receives data and an onCancel callback, never calls the API itself.
const STATUS_COLORS = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In transit',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
  bookedAt,
  busy = false,
}) {
  const color = STATUS_COLORS[status] || 'grey';

  return (
    <article className="waybill" aria-label={`Parcel ${trackingId}`}>
      <header className="waybill__head">
        <div>
          <span className="label">Tracking ID</span>
          <p className="waybill__id">{trackingId}</p>
        </div>
        <div className="waybill__tags">
          {serviceType === 'express' && <span className="express-tag">Express</span>}
          <span className={`status-pill status-pill--${color}`}>{STATUS_LABELS[status] || status}</span>
        </div>
      </header>

      <dl className="waybill__route">
        <div>
          <dt className="label">From</dt>
          <dd>{originHub ? `${originHub.name}, ${originHub.city}` : '—'}</dd>
        </div>
        <div>
          <dt className="label">To</dt>
          <dd className="waybill__dest">{destinationCity}</dd>
        </div>
      </dl>

      <dl className="waybill__facts">
        <div>
          <dt className="label">Weight</dt>
          <dd className="mono">{weightKg} kg</dd>
        </div>
        <div>
          <dt className="label">Service</dt>
          <dd>{serviceType === 'express' ? 'Express' : 'Standard'}</dd>
        </div>
        <div>
          <dt className="label">Charge</dt>
          <dd className="mono waybill__charge">₹{charge}</dd>
        </div>
      </dl>

      {(bookedAt || status === 'booked') && (
        <footer className="waybill__foot">
          {bookedAt && <span className="muted">Booked {new Date(bookedAt).toLocaleString()}</span>}
          {status === 'booked' && onCancel && (
            <button type="button" className="btn btn--outline" onClick={() => onCancel(trackingId)} disabled={busy}>
              {busy ? 'Cancelling…' : 'Cancel'}
            </button>
          )}
        </footer>
      )}
    </article>
  );
}
