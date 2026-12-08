const Customer = require('../models/Customer');

// GET /api/v1/customers  (admin) every account, newest first. password has select:false, so it is never included.
const getCustomers = async (req, res) => {
  const customers = await Customer.find().sort({ createdAt: -1 }).select('name email phone role createdAt').lean();
  res.status(200).json({ success: true, count: customers.length, data: customers });
};

module.exports = { getCustomers };
