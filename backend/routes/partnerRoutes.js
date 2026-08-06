const express = require('express');
const router = express.Router();
const { listPartners } = require('../controllers/partnerController');

router.get('/', listPartners);

module.exports = router;
