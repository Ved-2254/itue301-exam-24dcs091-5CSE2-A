const Hub = require('../models/Hub');
const AppError = require('../utils/AppError');

// GET /api/v1/hubs
const getHubs = async (req, res) => {
  const hubs = await Hub.find().sort({ city: 1 }).lean();
  res.status(200).json({ success: true, count: hubs.length, data: hubs });
};

// PATCH /api/v1/hubs/:id  (agent) flips isOperational
const toggleHub = async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) throw new AppError('Hub not found', 404);

  hub.isOperational = !hub.isOperational;
  await hub.save();

  res.status(200).json({ success: true, data: hub });
};

module.exports = { getHubs, toggleHub };
