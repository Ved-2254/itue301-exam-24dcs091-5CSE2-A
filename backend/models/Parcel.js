const mongoose = require('mongoose');

const STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const SERVICE_TYPES = ['standard', 'express'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    originHubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
    destinationCity: { type: String, required: [true, 'Destination city is required'], trim: true },
    weightKg: {
      type: Number,
      required: [true, 'Weight is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [30, 'Weight cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: { values: SERVICE_TYPES, message: 'Service type {VALUE} is not allowed' },
      default: 'standard',
    },
    charge: { type: Number, required: true, min: [0, 'Charge cannot be negative'] },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status {VALUE} is not allowed' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Compound index: "my parcels, newest first" is served straight from this index.
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
module.exports.STATUSES = STATUSES;
module.exports.SERVICE_TYPES = SERVICE_TYPES;
