const router = require('express').Router();
const { getStats } = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/stats', protect, restrictTo('admin'), getStats);

module.exports = router;