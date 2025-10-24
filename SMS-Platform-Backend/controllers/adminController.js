const pool = require('../models/db');

const successResponse = (res, data = {}, message = 'Success') => {
  return res.json({
    success: true,
    message,
    data
  });
};

const errorResponse = (res, statusCode, message, details = null) => {
  return res.status(statusCode).json({
    success: false,
    error: message,
    details: process.env.NODE_ENV === 'development' ? details : undefined
  });
};

exports.getUsers = async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, username FROM users'
    );

    return successResponse(res, users, 'Users retrieved successfully');
  } catch (err) {
    console.error('Get users error:', err);
    return errorResponse(res, 500, 'Error retrieving users');
  }
};

 
exports.getSystemStats = async (req, res) => {
  try {
     const stats = {
      userStats: {},
      messageStats: {},
      templateStats: {},
     };

     const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [newUsers] = await pool.execute(
      'SELECT COUNT(*) as count FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
    );
    stats.userStats = {
      total: userCount[0].count,
      newUsersLast30Days: newUsers[0].count
    };

     const [messageCount] = await pool.execute('SELECT COUNT(*) as count FROM bulksmsmessages');
    const [sentMessages] = await pool.execute(
      'SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = "sent"'
    );
    const [failedMessages] = await pool.execute(
      'SELECT COUNT(*) as count FROM bulksmsmessages WHERE status = "failed"'
    );
    stats.messageStats = {
      total: messageCount[0].count,
      sent: sentMessages[0].count,
      failed: failedMessages[0].count,
      successRate: messageCount[0].count > 0 
        ? ((sentMessages[0].count / messageCount[0].count) * 100).toFixed(2) + '%' 
        : '0%'
    };

     const [templateCount] = await pool.execute('SELECT COUNT(*) as count FROM smstemplates');
    stats.templateStats = {
      total: templateCount[0].count
    };

    return successResponse(res, stats, 'System statistics retrieved successfully');
  } catch (err) {
    console.error('Get stats error:', err);
    return errorResponse(res, 500, 'Error retrieving system statistics');
  }
};
