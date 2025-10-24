const pool = require("../models/db");

// Utility function: split message into chunks of given size
const splitMessage = (text, size = 160) => {
  const chunks = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.substring(i, i + size));
  }
  return chunks;
};

// Send message to individual receiver
const sendIndividualSms = async (req, res) => {
  try {
    const { template_id, mask_id, custom_message, variables, receiver_id, group_id } = req.body;
    const user_id = req.user.id;

    if (!mask_id) {
      return res.status(400).json({ error: "mask_id is required" });
    }

    // Check if mask is approved
    const [maskCheck] = await pool.query(
      "SELECT status FROM smsmasks WHERE id = ? AND user_id = ?",
      [mask_id, user_id]
    );

    if (!maskCheck || maskCheck.length === 0) {
      return res.status(404).json({ error: "Mask not found" });
    }

    if (maskCheck[0].status !== "active") {
      return res.status(400).json({ error: "Cannot use this mask. It is not active." });
    }

    let messageContent = "";
    let templateIdToStore = null;

    // Prepare message content
    if (template_id) {
      const [template] = await pool.query(
        "SELECT template_content FROM smstemplates WHERE id = ? AND user_id = ?",
        [template_id, user_id]
      );

      if (!template || template.length === 0) {
        return res.status(404).json({ error: "Template not found" });
      }

      messageContent = template[0].template_content;
      templateIdToStore = template_id;

      if (variables && typeof variables === "object") {
        for (const [key, value] of Object.entries(variables)) {
          const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g");
          messageContent = messageContent.replace(regex, value);
        }
      }
    } else if (custom_message) {
      messageContent = custom_message;
    } else {
      return res.status(400).json({ error: "Either template_id or custom_message is required" });
    }

    // Split into 160-char chunks
    const messageParts = splitMessage(messageContent, 160);

    let receivers = [];
    if (group_id) {
      // Fetch all receivers for the group
      const [rows] = await pool.query(
        "SELECT receiver_id FROM receivergroupmappings WHERE group_id = ?",
        [group_id]
      );
      receivers = rows.map((r) => r.receiver_id);
    } else if (receiver_id) {
      receivers = [receiver_id];
    } else {
      return res.status(400).json({ error: "Either receiver_id or group_id is required" });
    }

    // Insert SMS for each receiver, for each chunk
    const insertedIds = [];
    for (const r_id of receivers) {
      for (const part of messageParts) {
        const [result] = await pool.query(
          `INSERT INTO sent_messages 
           (user_id, receiver_id, group_id, mask_id, template_id, message_content, status, sent_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
          [user_id, r_id, group_id || null, mask_id, templateIdToStore, part, "sent"]
        );
        insertedIds.push(result.insertId);
      }
    }

    return res.status(201).json({
      message: "SMS stored successfully",
      totalParts: messageParts.length,
      sentMessageIds: insertedIds,
      data: {
        user_id,
        receiver_ids: receivers,
        group_id,
        mask_id,
        template_id: templateIdToStore,
        message_content: messageContent, // original full message
      },
    });
  } catch (err) {
    console.error("Error sending SMS:", err);
    return res.status(500).json({ error: "Server error" });
  }
};


// Send message to multiple groups
const sendGroupMessage = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const user_id = req.user?.id;
    const { group_ids, member_ids, mask_id, template_id, custom_message } = req.body;

    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized: User ID missing" });
    }

    // Validate required fields
    if (!group_ids || !Array.isArray(group_ids) || group_ids.length === 0 || !mask_id) {
      return res.status(400).json({ error: "Groups array and Mask are required" });
    }

    if (!template_id && !custom_message) {
      return res.status(400).json({ 
        error: "Either template or custom message is required" 
      });
    }

    await connection.beginTransaction();

    // Verify all groups belong to user
    const placeholders = group_ids.map(() => '?').join(',');
    const [groups] = await connection.execute(
      `SELECT id, group_name FROM receivergroups 
       WHERE id IN (${placeholders}) AND user_id = ?`,
      [...group_ids, user_id]
    );

    if (groups.length !== group_ids.length) {
      await connection.rollback();
      return res.status(404).json({ error: "One or more groups not found" });
    }

    // Get mask details
    const [masks] = await connection.execute(
      `SELECT * FROM smsmasks WHERE id = ? AND user_id = ? AND status = 'active'`,
      [mask_id, user_id]
    );

    if (masks.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Active mask not found" });
    }

    const mask = masks[0];

    let messageContent = custom_message;

    // If using template, get template content
    if (template_id && !custom_message) {
      const [templates] = await connection.execute(
        `SELECT * FROM smstemplates WHERE id = ? AND user_id = ?`,
        [template_id, user_id]
      );

      if (templates.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: "Template not found" });
      }

      messageContent = templates[0].template_content;
    }

    // Get all receivers from all selected groups
    let receiversQuery = `
      SELECT DISTINCT r.* FROM receivers r
      JOIN receivergroupmappings rgm ON r.id = rgm.receiver_id
      WHERE rgm.group_id IN (${placeholders})
        AND r.user_id = ?
        AND r.status = 'active'
    `;

    let queryValues = [...group_ids, user_id];

    // Filter by selected members if provided
    if (member_ids && Array.isArray(member_ids) && member_ids.length > 0) {
      const memberPlaceholders = member_ids.map(() => '?').join(',');
      receiversQuery += ` AND r.id IN (${memberPlaceholders})`;
      queryValues = [...queryValues, ...member_ids];
    }

    const [receivers] = await connection.execute(receiversQuery, queryValues);

    if (receivers.length === 0) {
      await connection.rollback();
      return res.status(400).json({ error: "No active receivers found" });
    }

    // Create bulk SMS entry
    const [bulkResult] = await connection.execute(
      `INSERT INTO bulksmssent 
       (user_id, sms_mask_id, template_id, sent_at, customer_count)
       VALUES (?, ?, ?, CONVERT_TZ(NOW(), '+00:00', '+05:30'), ?)`,
      [
        user_id,
        mask_id,
        template_id || null,
        receivers.length
      ]
    );

    const bulkSmsId = bulkResult.insertId;

    // Send to each receiver and store in bulk messages table
    const messageIds = [];
    const failedMessages = [];

    for (const receiver of receivers) {
      try {
        // Here you would call your SMS gateway API for each receiver
        console.log(`Sending message to ${receiver.contact_number}:`);
        console.log(`From: ${mask.sms_mask}`);
        console.log(`Message: ${messageContent}`);

        // Store each sent message in bulksmsmessages
        const [result] = await connection.execute(
          `INSERT INTO bulksmsmessages 
           (bulk_sms_id, receiver_id, sms_content, status, sent_at)
           VALUES (?, ?, ?, 'sent', CONVERT_TZ(NOW(), '+00:00', '+05:30'))`,
          [
            bulkSmsId,
            receiver.id,
            messageContent
          ]
        );

        messageIds.push(result.insertId);

      } catch (error) {
        console.error(`Failed to send to ${receiver.contact_number}:`, error);
        failedMessages.push({
          receiver_id: receiver.id,
          contact_number: receiver.contact_number,
          error: error.message
        });

        // Store failed message
        await connection.execute(
          `INSERT INTO bulksmsmessages 
           (bulk_sms_id, receiver_id, sms_content, status, sent_at)
           VALUES (?, ?, ?, 'failed', CONVERT_TZ(NOW(), '+00:00', '+05:30'))`,
          [
            bulkSmsId,
            receiver.id,
            messageContent
          ]
        );
      }
    }

    await connection.commit();

    res.status(201).json({ 
      message: `Bulk SMS sent successfully`,
      bulk_sms_id: bulkSmsId,
      total_recipients: receivers.length,
      successful: messageIds.length,
      failed: failedMessages.length,
      failed_messages: failedMessages,
      group_names: groups.map(g => g.group_name)
    });

  } catch (error) {
    await connection.rollback();
    console.error("Error sending group message:", error);
    res.status(500).json({ error: "Server error" });
  } finally {
    connection.release();
  }
};

// Get details of a specific bulk message
const getBulkMessageDetails = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { bulk_id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const offset = (page - 1) * limit;

    // Verify user owns this bulk message
    const [bulkOwnership] = await pool.execute(
      `SELECT id FROM bulksmssent WHERE id = ? AND user_id = ?`,
      [bulk_id, user_id]
    );

    if (bulkOwnership.length === 0) {
      return res.status(404).json({ error: "Bulk message not found" });
    }

    // Get bulk message details
    const [bulkDetails] = await pool.execute(
      `SELECT 
        bs.*,
        sm.sms_mask,
        st.template_name
       FROM bulksmssent bs
       LEFT JOIN smsmasks sm ON bs.sms_mask_id = sm.id
       LEFT JOIN smstemplates st ON bs.template_id = st.id
       WHERE bs.id = ?`,
      [bulk_id]
    );

    // Get individual messages with pagination
    const [messages] = await pool.execute(
      `SELECT 
        bsm.*,
        r.first_name,
        r.last_name,
        r.contact_number
       FROM bulksmsmessages bsm
       LEFT JOIN receivers r ON bsm.receiver_id = r.id
       WHERE bsm.bulk_sms_id = ?
       ORDER BY bsm.sent_at DESC
       LIMIT ? OFFSET ?`,
      [bulk_id, parseInt(limit), offset]
    );

    // Get total count for pagination
    const [totalCount] = await pool.execute(
      `SELECT COUNT(*) as total FROM bulksmsmessages WHERE bulk_sms_id = ?`,
      [bulk_id]
    );

    res.json({
      bulk_details: bulkDetails[0],
      messages: messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].total,
        pages: Math.ceil(totalCount[0].total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching bulk message details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Get sent message history
const getMessageHistory = async (req, res) => {
  try {
    const user_id = req.user?.id;

    const [receivers] = await pool.execute(
      `SELECT r.id AS receiver_id,
              r.first_name,
              r.last_name,
              r.contact_number,
              m.sms_mask,
              t.template_name,
              g.group_name
       FROM sent_messages sm
       LEFT JOIN receivers r ON sm.receiver_id = r.id
       LEFT JOIN smsmasks m ON sm.mask_id = m.id
       LEFT JOIN smstemplates t ON sm.template_id = t.id
       LEFT JOIN receivergroups g ON sm.group_id = g.id
       WHERE sm.user_id = ?
       GROUP BY r.id, r.first_name, r.last_name, r.contact_number, m.sms_mask, t.template_name, g.group_name
       ORDER BY r.first_name ASC`,
      [user_id]
    );

    res.json(receivers);
  } catch (error) {
    console.error("Error fetching unique users:", error);
    res.status(500).json({ error: "Server error" });
  }
};


// Get group message history
const getGroupMessageHistory = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { page = 1, limit = 10 } = req.query;

    const offset = (page - 1) * limit;

    // Get bulk SMS history with pagination
    const [bulkMessages] = await pool.execute(
      `SELECT 
        bs.id,
        bs.sent_at,
        bs.customer_count,
        sm.sms_mask,
        st.template_name,
        COUNT(CASE WHEN bsm.status = 'sent' THEN 1 END) as successful_count,
        COUNT(CASE WHEN bsm.status = 'failed' THEN 1 END) as failed_count
       FROM bulksmssent bs
       LEFT JOIN smsmasks sm ON bs.sms_mask_id = sm.id
       LEFT JOIN smstemplates st ON bs.template_id = st.id
       LEFT JOIN bulksmsmessages bsm ON bs.id = bsm.bulk_sms_id
       WHERE bs.user_id = ?
       GROUP BY bs.id
       ORDER BY bs.sent_at DESC
       LIMIT ? OFFSET ?`,
      [user_id, parseInt(limit), offset]
    );

    // Get total count for pagination
    const [totalCount] = await pool.execute(
      `SELECT COUNT(*) as total FROM bulksmssent WHERE user_id = ?`,
      [user_id]
    );

    res.json({
      bulk_messages: bulkMessages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].total,
        pages: Math.ceil(totalCount[0].total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching group message history:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Fetch all users (only active by user_id)
const getUserData = async (req, res) => {
  try {
    const userId = req.user?.id; // assuming user id comes from auth middleware

    const [rows] = await pool.execute(
      `
      SELECT 
        r.*,
        u.username,
        GROUP_CONCAT(g.group_name) AS receiver_groups
      FROM receivers r
      JOIN users u ON r.user_id = u.id
      LEFT JOIN receivergroupmappings rgm ON r.id = rgm.receiver_id
      LEFT JOIN receivergroups g ON rgm.group_id = g.id
      WHERE r.user_id = ? 
        AND r.status = 'active'
      GROUP BY r.id
      ORDER BY r.created_at DESC
      `,
      [userId]   // pass userId safely to query
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "No active receivers found" });
    }

    res.json(rows);
  } catch (error) {
    console.error("Error fetching receivers:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// Fetch members of selected groups
const getGroupMembers = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { group_ids } = req.body;

    if (!user_id) return res.status(401).json({ error: "Unauthorized" });
    if (!group_ids || !Array.isArray(group_ids) || group_ids.length === 0)
      return res.status(400).json({ error: "group_ids array is required" });

    const placeholders = group_ids.map(() => "?").join(",");

    const [members] = await pool.execute(
      `SELECT DISTINCT r.id, r.first_name, r.last_name, r.contact_number, r.status
       FROM receivers r
       JOIN receivergroupmappings rgm ON r.id = rgm.receiver_id
       WHERE rgm.group_id IN (${placeholders}) 
         AND r.user_id = ?
         AND r.status = 'active'`,
      [...group_ids, user_id]
    );

    res.json(members);
  } catch (err) {
    console.error("Error fetching group members:", err);
    res.status(500).json({ error: "Server error" });
  }
};

const getReceiverMessageHistory = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { receiver_id } = req.params;
    
    if (!receiver_id) {
      return res.status(400).json({ error: "Receiver ID is required" });
    }
    
    const [messages] = await pool.execute(
      `SELECT sm.*, 
              r.first_name, r.last_name, r.contact_number,
              m.sms_mask,
              t.template_name,
              g.group_name
       FROM sent_messages sm
       LEFT JOIN receivers r ON sm.receiver_id = r.id
       LEFT JOIN smsmasks m ON sm.mask_id = m.id
       LEFT JOIN smstemplates t ON sm.template_id = t.id
       LEFT JOIN receivergroups g ON sm.group_id = g.id
       WHERE sm.user_id = ? AND sm.receiver_id = ?
       ORDER BY sm.sent_at DESC`,
      [user_id, receiver_id]
    );
    
    // Format the messages for the frontend
    const formattedMessages = messages.map(msg => {
      const fullMessage = msg.message_content || "";
      const previewLength = 50; // you can change this to 30, 100, etc.
      const preview =
        fullMessage.length > previewLength
          ? fullMessage.substring(0, previewLength) + "..."
          : fullMessage;

      return {
        id: msg.id,
        customer_name: `${msg.first_name || ''} ${msg.last_name || ''}`.trim(),
        contact_number: msg.contact_number,
        status: msg.status,
        sms_content: fullMessage,   // full message (in case you need it later)
        sms_preview: preview,       // short preview for showing in table
        sent_at: msg.sent_at,
        sms_mask: msg.sms_mask,
        template_name: msg.template_name
      };
    });
    
    res.json(formattedMessages);
  } catch (error) {
    console.error("Error fetching receiver message history:", error);
    res.status(500).json({ error: "Server error" });
  }
};


module.exports = {
  sendIndividualSms,
  getMessageHistory,
  sendGroupMessage,
  getReceiverMessageHistory,
  getBulkMessageDetails,
  getGroupMessageHistory,
  getUserData,
  getGroupMembers
};
