const EventEmitter = require('events');

// Custom emitter for parcel domain events. One shared instance is exported (singleton via require cache).
class ParcelEvents extends EventEmitter {}

const parcelEvents = new ParcelEvents();

// Without an 'error' listener, an emitted 'error' event would crash the process.
parcelEvents.on('error', (err) => console.error('[EVENTS] error:', err.message));

module.exports = parcelEvents;
