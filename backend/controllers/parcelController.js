const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const AppError = require('../utils/AppError');
const calculateCharge = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

// The only allowed order. A move is valid only when newIndex === currentIndex + 1.
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const HUB_FIELDS = 'name city';

// e.g. SP1765180000000123: prefix + timestamp + 3 random digits
const generateTrackingId = () => `SP${Date.now()}${crypto.randomInt(100, 1000)}`;

// POST /api/v1/parcels  (customer)
const createParcel = async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

  const hub = await Hub.findById(originHubId);
  if (!hub) throw new AppError('Origin hub does not exist', 400);
  if (!hub.isOperational) throw new AppError(`Origin hub "${hub.name}" is not operational`, 400);

  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: req.user.id,
    originHubId: hub._id,
    destinationCity: destinationCity.trim(),
    weightKg,
    serviceType,
    charge: calculateCharge(weightKg, serviceType), // any charge sent by the client is ignored
  });

  const customer = await Customer.findById(req.user.id).select('email').lean();

  res.status(201).json({ success: true, data: parcel });

  // Fire-and-forget: the 201 is already sent; the listener does its 2s work in the background.
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer ? customer.email : 'unknown',
  });
};

// GET /api/v1/parcels/my  (customer)
const getMyParcels = async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', HUB_FIELDS);
  res.status(200).json({ success: true, count: parcels.length, data: parcels });
};

// GET /api/v1/parcels  (agent) all parcels for the agent panel
const getAllParcels = async (req, res) => {
  const parcels = await Parcel.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('originHubId', HUB_FIELDS)
    .populate('customerId', 'name email');
  res.status(200).json({ success: true, count: parcels.length, data: parcels });
};

// PATCH /api/v1/parcels/:id/cancel  (owner only, only while 'booked')
const cancelParcel = async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) throw new AppError('Parcel not found', 404);
  if (parcel.customerId.toString() !== req.user.id) {
    throw new AppError('You can only cancel your own parcels', 403);
  }
  if (parcel.status !== 'booked') {
    throw new AppError(`Only booked parcels can be cancelled (current status: ${parcel.status})`, 400);
  }

  parcel.status = 'cancelled';
  await parcel.save();
  await parcel.populate('originHubId', HUB_FIELDS);
  res.status(200).json({ success: true, data: parcel });
};

// PATCH /api/v1/parcels/:id/status  (agent) body: { status }
const updateParcelStatus = async (req, res) => {
  const { status } = req.body || {};
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) throw new AppError('Parcel not found', 404);

  const currentIndex = FLOW.indexOf(parcel.status);
  const newIndex = FLOW.indexOf(status);
  if (currentIndex === -1) throw new AppError(`A ${parcel.status} parcel cannot change status`, 400);
  if (newIndex !== currentIndex + 1) {
    const next = FLOW[currentIndex + 1];
    throw new AppError(
      next ? `Invalid move ${parcel.status} -> ${status}: next status must be ${next}` : 'Parcel is already delivered',
      400
    );
  }

  parcel.status = status;
  await parcel.save();
  await parcel.populate('originHubId', HUB_FIELDS);
  res.status(200).json({ success: true, data: parcel });
};

module.exports = { createParcel, getMyParcels, getAllParcels, cancelParcel, updateParcelStatus, FLOW };
