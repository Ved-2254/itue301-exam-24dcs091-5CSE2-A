const { SERVICE_TYPES } = require('../models/Parcel');

// Rejects a bad POST /parcels body with 400 before any database call is made.
const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string') errors.push('originHubId is required');
  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity must be a non-empty string');
  }
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) errors.push('weightKg must be a number');
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${SERVICE_TYPES.join(', ')}`);
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors.join(', '), errors });
  }
  return next();
};

module.exports = validateParcel;
