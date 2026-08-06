const express = require('express');
const router = express.Router();
const { listJobs, getJob } = require('../controllers/jobController');

router.get('/', listJobs);
router.get('/:id', getJob);

module.exports = router;
