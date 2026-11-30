const router = require('express').Router();
const ctrl = require('../controllers/eventController');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', ctrl.getEvents);
router.get('/:id', ctrl.getEvent);

router.post('/', protect, restrictTo('admin'), validate(schemas.createEvent), ctrl.createEvent);
router.patch('/:id', protect, restrictTo('admin'), validate(schemas.updateEvent), ctrl.updateEvent);
router.delete('/:id', protect, restrictTo('admin'), ctrl.deleteEvent);

module.exports = router;