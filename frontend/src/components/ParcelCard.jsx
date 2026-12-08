import JourneyTrack from './JourneyTrack';

// Presentational only: receives data and an onCancel callback, never calls the API itself.
// Colour map for the status pill.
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
  busy = false,
}) {
  const color = STATUS_COLORS[status] || 'grey';

  return (
    <article className="parcel-row" aria-label={`Parcel ${trackingId}`}>
      <div className="parcel-row__identity">
        <p className="parcel-row__dest">{destinationCity}</p>
        <p className="parcel-row__id">{trackingId}</p>
        {originHub && <p className="parcel-row__from">from {originHub.name}</p>}
      </div>

      <JourneyTrack status={status} />

      <dl className="parcel-row__facts">
        <div>
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>
            {serviceType === 'express' ? <span className="express-tag">EXPRESS</span> : 'Standard'}
          </dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd className="parcel-row__charge">₹{charge}</dd>
        </div>
      </dl>

      <div className="parcel-row__status">
        <span className={`status-pill status-pill--${color}`}>{STATUS_LABELS[status] || status}</span>
      </div>

      <div className="parcel-row__action">
        {status === 'booked' && onCancel && (
          <button type="button" className="btn btn--quiet" onClick={() => onCancel(trackingId)} disabled={busy}>
            {busy ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
