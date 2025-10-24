const express = require('express');
const adminContactController = require('../controllers/adminContactController');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

router.use(adminMiddleware);
router.get('/contact-reports', adminContactController.getContactReports);
router.get('/customer-details/:userId', adminContactController.getCustomerDetails);
router.get('/contact-reports/export', adminContactController.exportContactReports);
router.get('/user-masks/:userId', adminContactController.getUserMasks);
router.get('/user-templates/:userId', adminContactController.getUserTemplates);
router.get('/receiver-details/:receiverId', adminContactController.getReceiverDetails);
router.get("/history/:receiverId", adminContactController.getReceiverMessageHistory);
router.get("/template-options", adminContactController.getTemplateOptions);
router.get("/mask-options", adminContactController.getMaskOptions);
router.get("/user-options", adminContactController.getUserOptions);

module.exports = router;
