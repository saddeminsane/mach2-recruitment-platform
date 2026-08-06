const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { myNotifications, markRead } = require('../controllers/notificationController');

router.get('/me', requireAuth, myNotifications);
router.patch('/:id/read', requireAuth, markRead);

module.exports = router;
