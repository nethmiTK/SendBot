const express = require('express');
const router = express.Router();
const maskManageController = require('../controllers/maskManageController');
const authMiddleware = require('../middleware/authMiddleware');

// Admin-specific routes for managing masks
router.get('/', authMiddleware, maskManageController.getAllMaskRequests);

module.exports = router;

