const pool = require("../models/db");

const getContactReports = async (req, res) => {
  try {
    const { searchTerm, template, mask, startDate, endDate, messageType, viewMode, userId } = req.query;

    let individualQuery = `
      SELECT 
        sm.id,
        sm.user_id,
        r.id AS receiver_id,
        r.first_name,
        r.last_name,
        r.contact_number,
        m.sms_mask,
        t.template_name,
        sm.message_content AS message_content,
        sm.status,
        sm.sent_at
      FROM sent_messages sm
      LEFT JOIN receivers r ON sm.receiver_id = r.id
      LEFT JOIN smsmasks m ON sm.mask_id = m.id
      LEFT JOIN smstemplates t ON sm.template_id = t.id
      WHERE 1=1
    `;
    let bulkQuery = `
      SELECT 
        bm.id,
        bs.user_id,
        r.id AS receiver_id,
        r.first_name,
        r.last_name,
        r.contact_number,
        m.sms_mask,
        t.template_name,
        bm.sms_content AS message_content,
        bm.status,
        bm.sent_at
      FROM bulksmsmessages bm
      LEFT JOIN receivers r ON bm.receiver_id = r.id
      LEFT JOIN bulksmssent bs ON bm.bulk_sms_id = bs.id
      LEFT JOIN smsmasks m ON bs.sms_mask_id = m.id
      LEFT JOIN smstemplates t ON bs.template_id = t.id
      WHERE 1=1
    `;
    const individualQueryParams = [];
    const bulkQueryParams = [];

    if (userId) {
      individualQuery += ` AND sm.user_id = ?`;
      bulkQuery += ` AND bs.user_id = ?`;
      individualQueryParams.push(userId);
      bulkQueryParams.push(userId);
    }

    if (searchTerm) {
      const searchPattern = `%${searchTerm}%`;
      individualQuery += ` AND (
        r.first_name LIKE ? OR
        r.last_name LIKE ? OR
        r.contact_number LIKE ? OR
        m.sms_mask LIKE ? OR
        t.template_name LIKE ? OR
        sm.message_content LIKE ?
      )`;
      bulkQuery += ` AND (
        r.first_name LIKE ? OR
        r.last_name LIKE ? OR
        r.contact_number LIKE ? OR
        m.sms_mask LIKE ? OR
        t.template_name LIKE ? OR
        bm.sms_content LIKE ?
      )`;
      const searchParams = [searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern];
      individualQueryParams.push(...searchParams);
      bulkQueryParams.push(...searchParams);
    }

    if (template) {
      individualQuery += ` AND t.template_name = ?`;
      bulkQuery += ` AND t.template_name = ?`;
      individualQueryParams.push(template);
      bulkQueryParams.push(template);
    }

    if (mask) {
      individualQuery += ` AND m.sms_mask = ?`;
      bulkQuery += ` AND m.sms_mask = ?`;
      individualQueryParams.push(mask);
      bulkQueryParams.push(mask);
    }

    if (startDate) {
      individualQuery += ` AND DATE(sm.sent_at) >= ?`;
      bulkQuery += ` AND DATE(bm.sent_at) >= ?`;
      individualQueryParams.push(startDate);
      bulkQueryParams.push(startDate);
    }

    if (endDate) {
      individualQuery += ` AND DATE(sm.sent_at) <= ?`;
      bulkQuery += ` AND DATE(bm.sent_at) <= ?`;
      individualQueryParams.push(endDate);
      bulkQueryParams.push(endDate);
    }

    let individualMessages = [];
    let bulkMessages = [];

    if (!messageType || messageType === "individual") {
      const [rows] = await pool.execute(individualQuery, individualQueryParams);
      individualMessages = rows.map(m => ({ source: "individual", ...m }));
    }

    if (!messageType || messageType === "bulk_message") {
      const [rows] = await pool.execute(bulkQuery, bulkQueryParams);
      bulkMessages = rows.map(m => ({ source: "bulk_message", ...m }));
    }

    let allMessages = [
      ...individualMessages,
      ...bulkMessages
    ];

    if (viewMode === "summary") {
      const latestMessagesMap = new Map();
      for (const msg of allMessages) {
        const key = msg.receiver_id || msg.contact_number;
        if (!latestMessagesMap.has(key)) {
          latestMessagesMap.set(key, msg);
        } else {
          const existing = latestMessagesMap.get(key);
          if (new Date(msg.sent_at) > new Date(existing.sent_at)) {
            latestMessagesMap.set(key, msg);
          }
        }
      }
      allMessages = Array.from(latestMessagesMap.values());
    }

    allMessages.sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));

    res.json(allMessages);
  } catch (error) {
    console.error("Error fetching unified message history:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

const getReceiverMessageHistory = async (req, res) => {
  try {
    const { receiverId } = req.params;
    if (!receiverId) {
      return res.status(400).json({ success: false, error: "Receiver ID required" });
    }

    // Individual messages
    const [individualRows] = await pool.execute(`
      SELECT 
        sm.id,
        r.id AS receiver_id,
        r.first_name,
        r.last_name,
        r.contact_number,
        m.sms_mask,
        t.template_name,
        sm.message_content,
        sm.status,
        sm.sent_at
      FROM sent_messages sm
      LEFT JOIN receivers r ON sm.receiver_id = r.id
      LEFT JOIN smsmasks m ON sm.mask_id = m.id
      LEFT JOIN smstemplates t ON sm.template_id = t.id
      WHERE sm.receiver_id = ?
    `, [receiverId]);

    // Bulk messages
    const [bulkMsgRows] = await pool.execute(`
      SELECT 
        bm.id,
        r.id AS receiver_id,
        r.first_name,
        r.last_name,
        r.contact_number,
        m.sms_mask,
        t.template_name,
        bm.sms_content AS message_content,
        bm.status,
        bm.sent_at
      FROM bulksmsmessages bm
      LEFT JOIN receivers r ON bm.receiver_id = r.id
      LEFT JOIN bulksmssent bs ON bm.bulk_sms_id = bs.id
      LEFT JOIN smsmasks m ON bs.sms_mask_id = m.id
      LEFT JOIN smstemplates t ON bs.template_id = t.id
      WHERE bm.receiver_id = ?
    `, [receiverId]);

    const allMessages = [
      ...individualRows.map(m => ({ ...m, source: "individual" })),
      ...bulkMsgRows.map(m => ({ ...m, source: "bulk" }))
    ];

    // Sort newest first
    allMessages.sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));

    res.json(allMessages);
  } catch (error) {
    console.error("Error fetching receiver messages:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

const getTemplateOptions = async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT DISTINCT template_name FROM smstemplates WHERE template_name IS NOT NULL");
    res.json(rows.map(row => row.template_name));
  } catch (error) {
    console.error("Error fetching template options:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

const getMaskOptions = async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT DISTINCT sms_mask FROM smsmasks WHERE sms_mask IS NOT NULL");
    res.json(rows.map(row => row.sms_mask));
  } catch (error) {
    console.error("Error fetching mask options:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

const getUserOptions = async (req, res) => {
  try {
    // Only get users, not admins, by querying the users table
    const [rows] = await pool.execute(
      "SELECT id, username, first_name, last_name FROM users"
    );
    res.json(rows);
  } catch (error) {
    console.error("Error fetching user options:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

const getCustomerDetails = async (req, res) => {
  res.status(501).json({ success: false, error: "Not Implemented" });
};

const exportContactReports = async (req, res) => {
  res.status(501).json({ success: false, error: "Not Implemented" });
};

const getUserMasks = async (req, res) => {
  res.status(501).json({ success: false, error: "Not Implemented" });
};

const getUserTemplates = async (req, res) => {
  res.status(501).json({ success: false, error: "Not Implemented" });
};

const getReceiverDetails = async (req, res) => {
  res.status(501).json({ success: false, error: "Not Implemented" });
};

module.exports = { 
  getContactReports, 
  getReceiverMessageHistory, 
  getTemplateOptions, 
  getMaskOptions, 
  getUserOptions, 
  getCustomerDetails, 
  exportContactReports, 
  getUserMasks, 
  getUserTemplates, 
  getReceiverDetails 
}; 