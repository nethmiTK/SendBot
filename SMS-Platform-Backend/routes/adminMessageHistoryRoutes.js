const express = require('express');
const { getContactReports } = require('../controllers/adminContactController');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

router.use(adminMiddleware);
router.get('/message-history', getContactReports);

module.exports = router;
