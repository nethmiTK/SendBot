const express = require('express');
const router = express.Router();
const adminMaskApproveController = require('../controllers/adminMaskApproveController');
const authMiddleware = require('../middleware/authMiddleware');

 router.put('/:id/status', authMiddleware, adminMaskApproveController.updateMaskStatus);

module.exports = router;
