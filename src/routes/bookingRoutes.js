const router = require('express').Router();
const ctrl = require('../controllers/bookingController');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.use(protect);

router.post('/', validate(schemas.createBooking), ctrl.createBooking);
router.get('/my', ctrl.getMyBookings);
router.get('/', restrictTo('admin'), ctrl.getAllBookings);
router.get('/:id', ctrl.getBooking);
router.patch('/:id/cancel', ctrl.cancelBooking);

module.exports = router;