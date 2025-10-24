const pool = require("../models/db");

/**
 * Get all customer reports for admin panel
 */
const getCustomerReports = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Get filters from query parameters
    const { searchTerm, template, mask, startDate, endDate, messageType, viewMode } = req.query;

    // Build query conditions
    let individualConditions = [];
    let individualParams = [];
    let bulkConditions = [];
    let bulkParams = [];

    // Search term filter
    if (searchTerm) {
      individualConditions.push('(r.first_name LIKE ? OR r.last_name LIKE ? OR r.contact_number LIKE ? OR sm.message_content LIKE ?)');
      individualParams.push(`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`);
      
      bulkConditions.push('(r.first_name LIKE ? OR r.last_name LIKE ? OR r.contact_number LIKE ? OR bm.message_content LIKE ?)');
      bulkParams.push(`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`);
    }

    // Template filter
    if (template) {
      individualConditions.push('t.template_name = ?');
      individualParams.push(template);
      
      bulkConditions.push('t.template_name = ?');
      bulkParams.push(template);
    }

    // Mask filter
    if (mask) {
      individualConditions.push('m.sms_mask = ?');
      individualParams.push(mask);
      
      bulkConditions.push('m.sms_mask = ?');
      bulkParams.push(mask);
    }

    // Date range filter
    if (startDate && endDate) {
      individualConditions.push('sm.sent_at BETWEEN ? AND ?');
      individualParams.push(`${startDate} 00:00:00`, `${endDate} 23:59:59`);
      
      bulkConditions.push('bm.sent_at BETWEEN ? AND ?');
      bulkParams.push(`${startDate} 00:00:00`, `${endDate} 23:59:59`);
    }

    // Message type filter
    if (messageType) {
      // This will be handled after retrieving the data
    }

    // Build individual messages query
    let individualQuery = `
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
        sm.sent_at,
        'individual' AS source
      FROM sent_messages sm
      LEFT JOIN receivers r ON sm.receiver_id = r.id
      LEFT JOIN smsmasks m ON sm.mask_id = m.id
      LEFT JOIN smstemplates t ON sm.template_id = t.id
    `;

    if (individualConditions.length > 0) {
      individualQuery += ` WHERE ${individualConditions.join(' AND ')}`;
    }

    // Build bulk messages query
    let bulkQuery = `
      SELECT 
        bm.id,
        r.id AS receiver_id,
        r.first_name,
        r.last_name,
        r.contact_number,
        m.sms_mask,
        t.template_name,
        bm.message_content,
        bm.status,
        bm.sent_at,
        'bulk_message' AS source
      FROM bulksmsmessages bm
      LEFT JOIN receivers r ON bm.receiver_id = r.id
      LEFT JOIN bulksmssent bs ON bm.bulk_sms_id = bs.id
      LEFT JOIN smsmasks m ON bs.sms_mask_id = m.id
      LEFT JOIN smstemplates t ON bs.template_id = t.id
    `;

    if (bulkConditions.length > 0) {
      bulkQuery += ` WHERE ${bulkConditions.join(' AND ')}`;
    }

    // Execute queries
    const [individualResults] = await pool.execute(individualQuery, individualParams);
    const [bulkResults] = await pool.execute(bulkQuery, bulkParams);

    // Combine results
    let allMessages = [...individualResults, ...bulkResults];

    // Apply message type filter if needed
    if (messageType) {
      allMessages = allMessages.filter(msg => msg.source === messageType);
    }

    // Apply view mode filter (summary vs detail)
    if (viewMode === 'summary') {
      const latestMessagesMap = new Map();
      for (const msg of allMessages) {
        const key = msg.receiver_id;
        if (!latestMessagesMap.has(key) || new Date(msg.sent_at) > new Date(latestMessagesMap.get(key).sent_at)) {
          latestMessagesMap.set(key, msg);
        }
      }
      allMessages = Array.from(latestMessagesMap.values());
    }

    // Sort by sent_at DESC
    allMessages.sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));

    // Format response
    const formattedMessages = allMessages.map(msg => ({
      id: msg.id,
      receiver_id: msg.receiver_id,
      first_name: msg.first_name,
      last_name: msg.last_name,
      contact_number: msg.contact_number,
      sms_mask: msg.sms_mask,
      template_name: msg.template_name,
      message_content: msg.message_content,
      status: msg.status,
      sent_at: msg.sent_at,
      source: msg.source
    }));

    res.json(formattedMessages);
  } catch (error) {
    console.error("Error fetching customer reports:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * Get receiver message history for admin panel
 */
const getReceiverHistory = async (req, res) => {
  try {
    const { receiverId } = req.params;
    if (!receiverId) {
      return res.status(400).json({ message: "Receiver ID required" });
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
        bm.message_content,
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
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * Get template options for filtering
 */
const getTemplateOptions = async (req, res) => {
  try {
    const [templates] = await pool.execute(`
      SELECT DISTINCT template_name FROM smstemplates
    `);
    
    const templateOptions = templates.map(t => t.template_name);
    res.json(templateOptions);
  } catch (error) {
    console.error("Error fetching template options:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * Get mask options for filtering
 */
const getMaskOptions = async (req, res) => {
  try {
    const [masks] = await pool.execute(`
      SELECT DISTINCT sms_mask FROM smsmasks
    `);
    
    const maskOptions = masks.map(m => m.sms_mask);
    res.json(maskOptions);
  } catch (error) {
    console.error("Error fetching mask options:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

/**
 * Get all receivers for admin panel
 */
const getAllReceivers = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Get filters from query parameters
    const { searchTerm } = req.query;

    // Build query conditions
    let conditions = [];
    let params = [];

    // Search term filter
    if (searchTerm) {
      conditions.push('(r.first_name LIKE ? OR r.last_name LIKE ? OR r.contact_number LIKE ?)');
      params.push(`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`);
    }

    // Build query
    let query = `
      SELECT 
        r.id,
        r.first_name,
        r.last_name,
        r.contact_number,
        r.email,
        r.created_at,
        (SELECT COUNT(*) FROM sent_messages WHERE receiver_id = r.id) AS individual_messages_count,
        (SELECT COUNT(*) FROM bulksmsmessages WHERE receiver_id = r.id) AS bulk_messages_count
      FROM receivers r
    `;

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY r.created_at DESC`;

    // Execute query
    const [receivers] = await pool.execute(query, params);

    // Format response
    const formattedReceivers = receivers.map(r => ({
      id: r.id,
      first_name: r.first_name,
      last_name: r.last_name,
      contact_number: r.contact_number,
      email: r.email,
      created_at: r.created_at,
      total_messages: r.individual_messages_count + r.bulk_messages_count,
      individual_messages_count: r.individual_messages_count,
      bulk_messages_count: r.bulk_messages_count
    }));

    res.json(formattedReceivers);
  } catch (error) {
    console.error("Error fetching receivers:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports = { 
  getCustomerReports, 
  getReceiverHistory, 
  getTemplateOptions, 
  getMaskOptions,
  getAllReceivers
};
