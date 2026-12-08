const router = require('express').Router();
const { getCustomers } = require('../controllers/customerController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

router.get('/', authGuard, authorize('admin'), getCustomers);

module.exports = router;
