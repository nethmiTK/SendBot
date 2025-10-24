const express = require('express');
const adminReportController = require('../controllers/adminReportController');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

// Apply admin middleware to all routes
router.use(adminMiddleware);

// Customer reports routes
router.get('/customer-reports', adminReportController.getCustomerReports);
router.get('/receiver-history/:receiverId', adminReportController.getReceiverHistory);
router.get('/template-options', adminReportController.getTemplateOptions);
router.get('/mask-options', adminReportController.getMaskOptions);
router.get('/all-receivers', adminReportController.getAllReceivers);

module.exports = router;
