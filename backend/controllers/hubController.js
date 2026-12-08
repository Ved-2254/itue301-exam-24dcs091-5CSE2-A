const Hub = require('../models/Hub');
const AppError = require('../utils/AppError');
const { cache, HUBS_KEY } = require('../utils/cache');

// GET /api/v1/hubs  served from node-cache when possible (60s TTL)
const getHubs = async (req, res) => {
  const cached = cache.get(HUBS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, count: cached.length, data: cached });
  }

  const hubs = await Hub.find().sort({ city: 1 }).lean();
  cache.set(HUBS_KEY, hubs);
  res.set('X-Cache', 'MISS');
  return res.status(200).json({ success: true, count: hubs.length, data: hubs });
};

// PATCH /api/v1/hubs/:id  (agent) flips isOperational, then invalidates the cached list
const toggleHub = async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) throw new AppError('Hub not found', 404);

  hub.isOperational = !hub.isOperational;
  await hub.save();
  cache.del(HUBS_KEY); // the next GET /hubs is a MISS and shows the updated hub

  res.status(200).json({ success: true, data: hub });
};

module.exports = { getHubs, toggleHub };
