const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { listProjects, myProjects } = require('../controllers/projectController');

router.get('/', listProjects);
router.get('/me', requireAuth, requireRole('client'), myProjects);

module.exports = router;
