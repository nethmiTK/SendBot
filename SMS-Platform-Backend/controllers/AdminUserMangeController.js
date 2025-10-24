
const pool = require('../models/db');

const getUsers = async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, first_name, last_name FROM users');
    
    const usersWithCounts = await Promise.all(users.map(async user => {
      const [customerCountResult] = await pool.query('SELECT COUNT(*) AS count FROM receivers WHERE user_id = ?', [user.id]);
      const customerCount = customerCountResult[0].count;
      
      const [templateCountResult] = await pool.query('SELECT COUNT(*) AS count FROM smstemplates WHERE user_id = ?', [user.id]);
      const templateCount = templateCountResult[0].count;
      
      const [maskCountResult] = await pool.query('SELECT COUNT(*) AS count FROM smsmasks WHERE user_id = ?', [user.id]);
      const maskCount = maskCountResult[0].count;
      
      const [groupCountResult] = await pool.query('SELECT COUNT(*) AS count FROM receivergroups WHERE user_id = ?', [user.id]);
      const groupCount = groupCountResult[0].count;
      
      // Sent Count
      const [sentMessagesCountResult] = await pool.query('SELECT COUNT(*) AS count FROM sent_messages WHERE user_id = ? AND status = ?', [user.id, 'sent']);
      const [bulkSmsMessagesSentCountResult] = await pool.query('SELECT COUNT(bm.id) AS count FROM bulksmsmessages bm JOIN bulksmssent bs ON bm.bulk_sms_id = bs.id WHERE bs.user_id = ? AND bm.status = ?', [user.id, 'sent']);
      const sentCount = sentMessagesCountResult[0].count + bulkSmsMessagesSentCountResult[0].count;
      
      // Failed Count
      const [failedMessagesCountResult] = await pool.query('SELECT COUNT(*) AS count FROM sent_messages WHERE user_id = ? AND status != ?', [user.id, 'sent']);
      const [bulkSmsMessagesFailedCountResult] = await pool.query('SELECT COUNT(bm.id) AS count FROM bulksmsmessages bm JOIN bulksmssent bs ON bm.bulk_sms_id = bs.id WHERE bs.user_id = ? AND bm.status = ?', [user.id, 'failed']);
      const failedCount = failedMessagesCountResult[0].count + bulkSmsMessagesFailedCountResult[0].count;
      
      return {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        customerCount: customerCount,
        groupCount: groupCount,
        templateCount: templateCount,
        maskCount: maskCount, 
        sentCount: sentCount, // Updated
        failedCount: failedCount, // Updated
      };
    }));

    res.status(200).json(usersWithCounts);
  } catch (error) {
    console.error("Error in getUsers:", error);
    res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};

module.exports = {
  getUsers
};
