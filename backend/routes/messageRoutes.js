const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { listMessages, sendMessage } = require('../controllers/messageController');

router.get('/:id/messages', requireAuth, requireRole('candidate', 'recruiter'), listMessages);
router.post(
  '/:id/messages',
  requireAuth,
  requireRole('candidate', 'recruiter'),
  [body('content').notEmpty().withMessage('Message content is required')],
  sendMessage
);

module.exports = router;
