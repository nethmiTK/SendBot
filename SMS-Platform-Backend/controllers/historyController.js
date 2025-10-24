const pool = require("../models/db");

const getAllMessageHistory = async (req, res) => {
  try {
    const { view } = req.query; // "detail" or "summary"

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
        sm.message_content AS message_content,
        sm.status,
        sm.sent_at
      FROM sent_messages sm
      LEFT JOIN receivers r ON sm.receiver_id = r.id
      LEFT JOIN smsmasks m ON sm.mask_id = m.id
      LEFT JOIN smstemplates t ON sm.template_id = t.id
    `);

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
    `);

    // Merge with source type
    let allMessages = [
      ...individualRows.map(m => ({ source: "individual", ...m })),
      ...bulkMsgRows.map(m => ({ source: "bulk_message", ...m }))
    ];

    if (view === "summary") {
      // Deduplicate for summary mode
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

    // Sort by sent_at DESC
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


module.exports = { getAllMessageHistory, getReceiverMessageHistory };
