const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const upload = require('../middleware/upload');
const { requireAuth, requireRole, optionalAuth } = require('../middleware/auth');
const { createApplication, myApplications } = require('../controllers/applicationController');

router.post(
  '/',
  optionalAuth,
  upload.single('cv'),
  [
    body('jobId').isInt().withMessage('jobId must be a valid job id'),
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
  ],
  createApplication
);

router.get('/me', requireAuth, requireRole('candidate'), myApplications);

module.exports = router;
