const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

// Simulates sending an SMS. Takes 2 seconds, but runs after the HTTP response has been sent.
const sendBookingNotification = async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${now()} -> ${email}: parcel ${trackingId} booked to ${destinationCity}`);
    await delay(2000);
    console.log(`[NOTIFY] done  ${now()} -> ${email}: SMS sent for ${trackingId}`);
  } catch (err) {
    // A failure here must never crash the server.
    console.error(`[NOTIFY] failed ${now()} for ${trackingId}: ${err.message}`);
  }
};

parcelEvents.on('parcel-booked', sendBookingNotification);

module.exports = sendBookingNotification;
