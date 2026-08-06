const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const emailPasswordRules = [
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

// ---------- Candidate ----------
router.post(
  '/candidate/register',
  [
    body('fullName').notEmpty().withMessage('Full name is required'),
    ...emailPasswordRules,
  ],
  auth.registerCandidate
);
router.post('/candidate/login', emailPasswordRules, auth.loginCandidate);

// ---------- Client ----------
router.post(
  '/client/register',
  [
    body('companyName').notEmpty().withMessage('Company name is required'),
    ...emailPasswordRules,
  ],
  auth.registerClient
);
router.post('/client/login', emailPasswordRules, auth.loginClient);

// ---------- Recruiter ----------
router.post(
  '/recruiter/register',
  [
    body('clientId').isInt().withMessage('clientId must be a valid company id'),
    body('fullName').notEmpty().withMessage('Full name is required'),
    ...emailPasswordRules,
  ],
  auth.registerRecruiter
);
router.post('/recruiter/login', emailPasswordRules, auth.loginRecruiter);

// ---------- Current user (any role) ----------
router.get('/me', requireAuth, auth.me);

module.exports = router;
