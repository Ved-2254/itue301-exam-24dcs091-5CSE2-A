// The four real steps of a delivery. Each step fills in as agents advance the parcel.
const STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const STEP_LABELS = ['Booked', 'In transit', 'Out for delivery', 'Delivered'];

export default function JourneyTrack({ status, size = 'small' }) {
  const current = STEPS.indexOf(status);
  const cancelled = status === 'cancelled';
  const label = cancelled
    ? 'Cancelled before dispatch'
    : `Step ${current + 1} of 4: ${STEP_LABELS[current]}`;

  return (
    <div className={`journey journey--${size} ${cancelled ? 'journey--cancelled' : ''}`} role="img" aria-label={label}>
      <ol className="journey__steps">
        {STEPS.map((step, i) => (
          <li
            key={step}
            style={{ '--i': i }}
            className={[
              'journey__step',
              // Delivered is complete: every step is filled. Otherwise the current step is highlighted.
              !cancelled && (i < current || status === 'delivered') ? 'is-done' : '',
              !cancelled && i === current && status !== 'delivered' ? 'is-current' : '',
            ].join(' ')}
          >
            {size === 'large' && <span className="journey__label">{STEP_LABELS[i]}</span>}
          </li>
        ))}
      </ol>
      {size === 'small' && <span className="journey__caption">{cancelled ? 'Cancelled' : STEP_LABELS[current]}</span>}
    </div>
  );
}
