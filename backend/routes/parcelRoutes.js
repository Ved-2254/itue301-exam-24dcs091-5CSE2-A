const router = require('express').Router();
const c = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

// Every parcel route needs a valid token.
router.use(authGuard);

router.post('/', authorize('customer'), validateParcel, c.createParcel);
router.get('/my', authorize('customer'), c.getMyParcels);
router.get('/', authorize('agent', 'admin'), c.getAllParcels);
router.patch('/:id/cancel', c.cancelParcel); // ownership is checked in the controller (403)
router.patch('/:id/status', authorize('agent', 'admin'), c.updateParcelStatus);

module.exports = router;
