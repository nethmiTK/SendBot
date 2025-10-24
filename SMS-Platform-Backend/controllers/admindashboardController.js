const pool = require('../models/db');

const successResponse = (res, data = {}, message = 'Success') => {
  return res.json({
    success: true,
    message,
    data
  });
};

const errorResponse = (res, statusCode, message = 'Error', details = null) => {
  return res.status(statusCode).json({
    success: false,
    error: message,
    details: process.env.NODE_ENV === 'development' ? details : undefined
  });
};

exports.getDashboardCards = async (req, res) => {
  try {
    const [totalSmsSentResult] = await pool.execute(
      `SELECT SUM(count) as count FROM (
         SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = 'sent'
         UNION ALL
         SELECT COUNT(*) as count FROM sent_messages WHERE status = 'sent'
       ) as totalSmsCounts`
    );
    const totalSmsSent = totalSmsSentResult[0].count;

    const [bulkSmsSentResult] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = \'sent\'');
    const bulkSmsSent = bulkSmsSentResult[0].count;

    const [bulkSmsFailedResult] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = \'failed\'');
    const bulkSmsFailed = bulkSmsFailedResult[0].count;

    const [individualSmsSentResult] = await pool.execute('SELECT COUNT(*) as count FROM sent_messages WHERE status = \'sent\'');
    const individualSmsSent = individualSmsSentResult[0].count;

    const [individualSmsFailedResult] = await pool.execute('SELECT COUNT(*) as count FROM sent_messages WHERE status = \'failed\'');
    const individualSmsFailed = individualSmsFailedResult[0].count;

    const [pendingMasksResult] = await pool.execute('SELECT COUNT(*) as count FROM smsmasks WHERE status = \'pending\'');
    const pending = pendingMasksResult[0].count;

    const [totalUsersResult] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const totalUsers = totalUsersResult[0].count;

    const [newCustomersThisMonthResult] = await pool.execute(
      'SELECT COUNT(*) as count FROM receivers WHERE MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())'
    );
    const newCustomersThisMonth = newCustomersThisMonthResult[0].count;

    const [totalCustomersResult] = await pool.execute('SELECT COUNT(*) as count FROM receivers');
    const totalCustomers = totalCustomersResult[0].count;

    return successResponse(res, { totalSmsSent, bulkSmsSent, bulkSmsFailed, individualSmsSent, individualSmsFailed, totalUsers, pending, newCustomersThisMonth, totalCustomers }, 'Dashboard card data retrieved successfully');
  } catch (err) {
    console.error('Get dashboard cards error:', err);
    return errorResponse(res, 500, 'Error retrieving dashboard card data', err.message);
  }
};

exports.getDeliveryStatus = async (req, res) => {
  try {
    const [totalBulkMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages');
    const [totalIndividualMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM sent_messages');
    const totalMessages = totalBulkMessagesResult[0].count + totalIndividualMessagesResult[0].count;

    const [sentBulkMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = \'sent\'');
    const [sentIndividualMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM sent_messages WHERE status = \'sent\'');
    const sentCount = sentBulkMessagesResult[0].count + sentIndividualMessagesResult[0].count;

    const [failedBulkMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = \'failed\'');
    const [failedIndividualMessagesResult] = await pool.execute('SELECT COUNT(*) as count FROM sent_messages WHERE status = \'failed\'');
    const failedCount = failedBulkMessagesResult[0].count + failedIndividualMessagesResult[0].count;

    const deliveredCount = sentCount; 
    const pendingCount = totalMessages - sentCount - failedCount;

    const deliveryStatus = [
      { name: 'Sent', value: sentCount, percentage: totalMessages > 0 ? ((sentCount / totalMessages) * 100).toFixed(0) : 0 },
      { name: 'Failed', value: failedCount, percentage: totalMessages > 0 ? ((failedCount / totalMessages) * 100).toFixed(0) : 0 },
      { name: 'Pending', value: pendingCount, percentage: totalMessages > 0 ? ((pendingCount / totalMessages) * 100).toFixed(0) : 0 },
    ];

    return successResponse(res, deliveryStatus, 'Delivery status data retrieved successfully');
  } catch (err) {
    console.error('Get delivery status error:', err);
    return errorResponse(res, 500, 'Error retrieving delivery status data', err.message);
  }
};

 
exports.getRecentSmsLogs = async (req, res) => {
  try {
    const [recentSmsLogs] = await pool.execute(
      `SELECT
         DATE_FORMAT(sent_at, '%Y-%m-%d') as date,
         u.username as user,
         r.first_name as customer,
         smsType as smsType,
         combined_sms_logs.status as status,
         mask as mask,
         template as template,
         message_type
       FROM (
         SELECT
           bsm.sent_at,
           bss.user_id,
           bsm.receiver_id,
           (CASE
             WHEN bsm.sms_content LIKE '%{OTP}%' THEN 'OTP'
             WHEN bsm.sms_content LIKE '%discount%' THEN 'Promotional'
             ELSE 'General'
           END) COLLATE utf8mb4_general_ci as smsType,
           bsm.status COLLATE utf8mb4_general_ci as status,
           sm.sms_mask COLLATE utf8mb4_general_ci as mask,
           st.template_name COLLATE utf8mb4_general_ci as template,
           'Group' COLLATE utf8mb4_general_ci as message_type
         FROM bulksmsmessages bsm
         LEFT JOIN bulksmssent bss ON bsm.bulk_sms_id = bss.id
         LEFT JOIN smsmasks sm ON bss.sms_mask_id = sm.id
         LEFT JOIN smstemplates st ON bss.template_id = st.id
         UNION ALL
         SELECT
           sm.sent_at,
           sm.user_id,
           sm.receiver_id,
           (CASE
             WHEN sm.message_content LIKE '%{OTP}%' THEN 'OTP'
             WHEN sm.message_content LIKE '%discount%' THEN 'Promotional'
             ELSE 'General'
           END) COLLATE utf8mb4_general_ci as smsType,
           sm.status COLLATE utf8mb4_general_ci as status,
           smsm.sms_mask COLLATE utf8mb4_general_ci as mask,
           smt.template_name COLLATE utf8mb4_general_ci as template,
           'Individual' COLLATE utf8mb4_general_ci as message_type
         FROM sent_messages sm
         LEFT JOIN smsmasks smsm ON sm.mask_id = smsm.id
         LEFT JOIN smstemplates smt ON sm.template_id = smt.id
       ) AS combined_sms_logs
       LEFT JOIN users u ON combined_sms_logs.user_id = u.id
       LEFT JOIN receivers r ON combined_sms_logs.receiver_id = r.id
       ORDER BY combined_sms_logs.sent_at DESC
       LIMIT 5`
    );

    const formattedLogs = recentSmsLogs.map(log => ({
      ...log,
      status: log.status === 'sent' ? 'Sent' : (log.status === 'failed' ? 'Failed' : 'Pending'),
    }));

    return successResponse(res, formattedLogs, 'Recent SMS logs retrieved successfully');
  } catch (err) {
    console.error('Get recent SMS logs error:', err);
    if (err.sqlMessage) {
      console.error('SQL Error Message:', err.sqlMessage);
    }
    return errorResponse(res, 500, 'Error retrieving recent SMS logs', err.message);
  }
};
 
exports.getUserActivity = async (req, res) => {
  try {
    const [userActivity] = await pool.execute(
      `SELECT
         u.username as user,
         COALESCE(SUM(total_messages.totalSms), 0) as totalSms,
         COALESCE(SUM(total_messages.delivered), 0) as delivered,
         COALESCE(SUM(total_messages.failed), 0) as failed
       FROM users u
       LEFT JOIN (
         SELECT
           bss.user_id,
           COUNT(*) as totalSms,
           SUM(CASE WHEN bsm.status = 'sent' THEN 1 ELSE 0 END) as delivered,
           SUM(CASE WHEN bsm.status = 'failed' THEN 1 ELSE 0 END) as failed
         FROM bulksmssent bss
         JOIN bulksmsmessages bsm ON bss.id = bsm.bulk_sms_id
         GROUP BY bss.user_id
         UNION ALL
         SELECT
           user_id,
           COUNT(*) as totalSms,
           SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as delivered,
           SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
         FROM sent_messages
         GROUP BY user_id
       ) AS total_messages ON u.id = total_messages.user_id
       GROUP BY u.id, u.username
       ORDER BY totalSms DESC
       LIMIT 5`
    );

    const formattedUserActivity = userActivity.map(activity => ({
      ...activity,
      totalSms: activity.totalSms.toLocaleString(),
      delivered: activity.delivered.toLocaleString(),
      failed: activity.failed.toLocaleString(),
    }));

    return successResponse(res, formattedUserActivity, 'User activity data retrieved successfully');
  } catch (err) {
    console.error('Get user activity error:', err);
    return errorResponse(res, 500, 'Error retrieving user activity data', err.message);
  }
};

 
exports.getTopUsersSMSChartData = async (req, res) => {
  try {
    const [topUsersSmsData] = await pool.execute(
      `SELECT
         u.username as userName,
         COUNT(bss.id) as smsSent
       FROM users u
       LEFT JOIN bulksmssent bss ON u.id = bss.user_id
       GROUP BY u.id, u.username
       ORDER BY smsSent DESC
       LIMIT 5`
    );

    return successResponse(res, topUsersSmsData, 'Top users SMS chart data retrieved successfully');
  } catch (err) {
    console.error('Get top users SMS chart data error:', err);
    return errorResponse(res, 500, 'Error retrieving top users SMS chart data', err.message);
  }
};


exports.getNewTemplatesChartData = async (req, res) => {
  try {
    const [newTemplatesData] = await pool.execute(
      `SELECT
         DATE_FORMAT(created_at, '%b %Y') as month,
         COUNT(id) as newTemplates
       FROM smstemplates
       GROUP BY month
       ORDER BY month`
    );

    return successResponse(res, newTemplatesData, 'New templates chart data retrieved successfully');
  } catch (err) {
    console.error('Get new templates chart data error:', err);
    return errorResponse(res, 500, 'Error retrieving new templates chart data', err.message);
  }
};


exports.getCustomerGrowthChartData = async (req, res) => {
  try {
    const [customerGrowthData] = await pool.execute(
      `SELECT
         DATE_FORMAT(created_at, '%b %Y') as month,
         COUNT(id) as customersAdded
       FROM receivers
       GROUP BY month
       ORDER BY month`
    );

    return successResponse(res, customerGrowthData, 'Customer growth chart data retrieved successfully');
  } catch (err) {
    console.error('Get customer growth chart data error:', err);
    return errorResponse(res, 500, 'Error retrieving customer growth chart data', err.message);
  }
};


exports.getTopUsersCustomersChartData = async (req, res) => {
  try {
    const [topUsersCustomersData] = await pool.execute(
      `SELECT
         u.username as userName,
         COUNT(r.id) as customersAdded
       FROM users u
       LEFT JOIN receivers r ON u.id = r.user_id
       GROUP BY u.id, u.username
       ORDER BY customersAdded DESC
       LIMIT 5`
    );

    return successResponse(res, topUsersCustomersData, 'Top users adding customers chart data retrieved successfully');
  } catch (err) {
    console.error('Get top users adding customers chart data error:', err);
    return errorResponse(res, 500, 'Error retrieving top users adding customers chart data', err.message);
  }
};


exports.getCampaignsSentChartData = async (req, res) => {
  try {
    const [campaignsSentData] = await pool.execute(
      `SELECT
         DATE_FORMAT(sent_at, '%b %Y') as month,
         COUNT(id) as campaignsSent
       FROM bulksmssent
       WHERE sent_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 MONTH)
       GROUP BY month
       ORDER BY month`
    );

    return successResponse(res, campaignsSentData, 'Bulk SMS campaigns sent data retrieved successfully');
  } catch (err) {
    console.error('Get bulk SMS campaigns sent data error:', err);
    return errorResponse(res, 500, 'Error retrieving bulk SMS campaigns sent data', err.message);
  }
};

 
exports.getCampaignStatusChartData = async (req, res) => {
  try {
    const [campaignStatusData] = await pool.execute(
      `SELECT
         CASE WHEN bsm.status = 'sent' THEN 'Success' ELSE 'Failed' END as name,
         COUNT(*) as value
       FROM bulksmsmessages bsm
       WHERE bsm.sent_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 1 MONTH)
       GROUP BY name`
    );

    return successResponse(res, campaignStatusData, 'Campaign status data retrieved successfully');
  } catch (err) {
    console.error('Get campaign status data error:', err);
    return errorResponse(res, 500, 'Error retrieving campaign status data', err.message);
  }
};

 
exports.getCustomersData = async (req, res) => {
  try {
    const [customersData] = await pool.execute(
      `SELECT
         r.id as id,
         CONCAT(r.first_name, ' ', r.last_name) as name,
         r.contact_number as phone,
         u.username as addedBy,
         COUNT(CASE WHEN bsm.receiver_id IS NOT NULL THEN 1 ELSE NULL END) as totalSmsReceived,
         MAX(bsm.sent_at) as lastSmsStatusDate
       FROM receivers r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN bulksmsmessages bsm ON r.id = bsm.receiver_id
       GROUP BY r.id, r.first_name, r.last_name, r.contact_number, u.username
       ORDER BY r.created_at DESC`
    );

    const formattedCustomersData = customersData.map(customer => ({
      ...customer,
      lastSmsStatus: customer.lastSmsStatusDate ? 'Delivered' : 'N/A',
    }));

    return successResponse(res, formattedCustomersData, 'Customer data retrieved successfully');
  } catch (err) {
    console.error('Get customer data error:', err);
    return errorResponse(res, 500, 'Error retrieving customer data', err.message);
  }
};
 
exports.getTemplateUsageData = async (req, res) => {
  try {
    const [templateUsageData] = await pool.execute(
      `SELECT
         st.id as id,
         st.template_name as name,
         u.username as createdBy,
         COUNT(bss.template_id) as timesUsed,
         MAX(bss.sent_at) as lastUsedDate
       FROM smstemplates st
       LEFT JOIN users u ON st.user_id = u.id
       LEFT JOIN bulksmssent bss ON st.id = bss.template_id
       GROUP BY st.id, st.template_name, u.username
       ORDER BY timesUsed DESC`
    );

    const formattedTemplateUsageData = templateUsageData.map(template => ({
      ...template,
      lastUsed: template.lastUsedDate ? new Date(template.lastUsedDate).toLocaleDateString() : 'N/A',
    }));

    return successResponse(res, formattedTemplateUsageData, 'Template usage data retrieved successfully');
  } catch (err) {
    console.error('Get template usage data error:', err);
    return errorResponse(res, 500, 'Error retrieving template usage data', err.message);
  }
};

 
exports.getMaskUsageData = async (req, res) => {
  try {
    const [maskUsageData] = await pool.execute(
      `SELECT
         sm.id as id,
         sm.sms_mask as name,
         u.username as assignedTo,
         COUNT(bss.sms_mask_id) as smsSent,
         sm.status as status
       FROM smsmasks sm
       LEFT JOIN users u ON sm.user_id = u.id
       LEFT JOIN bulksmssent bss ON sm.id = bss.sms_mask_id
       GROUP BY sm.id, sm.sms_mask, u.username, sm.status
       ORDER BY smsSent DESC`
    );

    return successResponse(res, maskUsageData, 'Mask usage data retrieved successfully');
  } catch (err) {
    console.error('Get mask usage data error:', err);
    return errorResponse(res, 500, 'Error retrieving mask usage data', err.message);
  }
};

exports.getMonthlySmsCounts = async (req, res) => {
  try {
    const [monthlySmsCountsResult] = await pool.execute(
      `SELECT
         DATE_FORMAT(sent_at, '%Y-%m') as month,
         COUNT(*) as smsCount
       FROM (
         SELECT sent_at FROM bulksmsmessages
         UNION ALL
         SELECT sent_at FROM sent_messages
       ) as all_sms_messages
       WHERE sent_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
       GROUP BY month
       ORDER BY month`
    );

    const lastSixMonths = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      lastSixMonths.push(date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0'));
    }

    const monthlySmsCounts = lastSixMonths.map(month => {
      const existing = monthlySmsCountsResult.find(item => item.month === month);
      return { month: new Date(month + '-01').toLocaleString('default', { month: 'short' }), smsCount: existing ? existing.smsCount : 0 };
    });

    return successResponse(res, monthlySmsCounts, 'Monthly SMS counts retrieved successfully');
  } catch (err) {
    console.error('Get monthly SMS counts error:', err);
    return errorResponse(res, 500, 'Error retrieving monthly SMS counts', err.message);
  }
};
