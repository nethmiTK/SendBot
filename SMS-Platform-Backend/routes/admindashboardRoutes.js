// routes/admindashboardRoutes.js
const express = require('express');
const router = express.Router();
const adminMiddleware = require('../middleware/adminMiddleware');
const admindashboardController = require('../controllers/admindashboardController');

router.use(adminMiddleware);
router.get('/dashboard/cards', admindashboardController.getDashboardCards);
router.get('/dashboard/monthly-sms-counts', admindashboardController.getMonthlySmsCounts);
router.get('/dashboard/delivery-status', admindashboardController.getDeliveryStatus);
router.get('/dashboard/recent-sms-logs', admindashboardController.getRecentSmsLogs);
router.get('/dashboard/user-activity', admindashboardController.getUserActivity);
router.get('/dashboard/top-users-sms', admindashboardController.getTopUsersSMSChartData);
router.get('/dashboard/new-templates-chart', admindashboardController.getNewTemplatesChartData);
router.get('/dashboard/customer-growth-chart', admindashboardController.getCustomerGrowthChartData);
router.get('/dashboard/top-users-customers-chart', admindashboardController.getTopUsersCustomersChartData);
router.get('/dashboard/campaigns-sent-chart', admindashboardController.getCampaignsSentChartData);
router.get('/dashboard/campaign-status-chart', admindashboardController.getCampaignStatusChartData);
router.get('/dashboard/customers', admindashboardController.getCustomersData);
router.get('/dashboard/template-usage', admindashboardController.getTemplateUsageData);
router.get('/dashboard/mask-usage', admindashboardController.getMaskUsageData);

module.exports = router;
