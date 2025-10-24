const pool = require("../models/db");

// Add a new receiver
const addReceiver = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const {
      first_name,
      last_name,
      other_field_1,
      other_field_2,
      other_field_3,
      contact_number,
      group_ids = [],
    } = req.body;

    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized: User ID missing" });
    }


    if (!first_name || !contact_number) {
      return res.status(400).json({
        error: "First name and contact number are required",
      });
    }

    if (!group_ids || !Array.isArray(group_ids) || group_ids.length === 0) {
      return res.status(400).json({
        error: "At least one group must be assigned to the contact."
      });
    }

    await connection.beginTransaction();

    // Insert receiver
    const [result] = await connection.execute(
      `INSERT INTO receivers 
        (user_id, first_name, last_name, other_field_1, other_field_2, other_field_3, contact_number, created_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), 'active')`,
      [
        user_id,
        first_name,
        last_name || null,
        other_field_1 || null,
        other_field_2 || null,
        other_field_3 || null,
        contact_number,
      ]
    );

    const receiverId = result.insertId;

    // Insert group mappings
    if (group_ids && group_ids.length > 0) {
      // Convert group_ids to numbers if they're strings
      const groupIds = group_ids.map(id => parseInt(id)).filter(id => !isNaN(id));

      // Prepare values for bulk insert
      const values = groupIds.map(groupId => [receiverId, groupId, new Date()]);
      const placeholders = values.map(() => "(?, ?, ?)").join(", ");
      const flatValues = values.flat();

      await connection.execute(
        `INSERT INTO receivergroupmappings (receiver_id, group_id, assigned_at) VALUES ${placeholders}`,
        flatValues
      );

    }

    await connection.commit();

    return res.status(201).json({
      message: "Receiver added successfully",
      id: receiverId,
    });

  } catch (error) {
    await connection.rollback();
    console.error("Error inserting receiver:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  } finally {
    connection.release();
  }
};

// Get all receivers (with joined username)
const getAllReceivers = async (req, res) => {
  try {
    const user_id = req.user?.id;
    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized: User ID missing" });
    }

    const [rows] = await pool.execute(`
      SELECT 
  r.*,
  u.username,
  GROUP_CONCAT(g.group_name) AS receiver_groups
FROM receivers r
JOIN users u ON r.user_id = u.id
LEFT JOIN receivergroupmappings rgm ON r.id = rgm.receiver_id
LEFT JOIN receivergroups g ON rgm.group_id = g.id
WHERE r.user_id = ?
GROUP BY r.id
ORDER BY r.created_at DESC
    `, [user_id]);

    res.json(rows);
  } catch (error) {
    console.error("Error fetching receivers:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

const deleteReceiver = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the receiver exists and is inactive
    const [existing] = await pool.execute("SELECT status FROM receivers WHERE id = ?", [id]);

    if (existing.length === 0) {
      return res.status(404).json({ error: "Receiver not found" });
    }

    if (existing[0].status !== "inactive") {
      return res.status(403).json({ error: "Only inactive contacts can be deleted" });
    }

    await pool.execute("DELETE FROM receivers WHERE id = ?", [id]);
    res.status(200).json({ message: "Receiver deleted successfully" });
  } catch (error) {
    console.error("Error deleting receiver:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Add this to receiverController.js
const importReceivers = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { contacts } = req.body;
    const user_id = req.user?.id;

    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized: User ID missing" });
    }

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: "No contacts provided for import" });
    }

    await connection.beginTransaction();

    let addedCount = 0;
    const errors = [];

    for (const contact of contacts) {
      try {
        // Validate required fields
        if (!contact.first_name || !contact.contact_number || !contact.group_ids || contact.group_ids.length === 0) {
          errors.push(`Contact missing required fields: ${JSON.stringify(contact)}`);
          continue;
        }

        // Insert receiver
        const [result] = await connection.execute(
          `INSERT INTO receivers 
            (user_id, first_name, last_name, other_field_1, other_field_2, other_field_3, contact_number, created_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), 'active')`,
          [
            user_id,
            contact.first_name,
            contact.last_name || null,
            contact.other_field_1 || null,
            contact.other_field_2 || null,
            contact.other_field_3 || null,
            contact.contact_number,
          ]
        );

        const receiverId = result.insertId;

        // Insert group mappings
        const groupIds = contact.group_ids.map(id => parseInt(id)).filter(id => !isNaN(id));
        if (groupIds.length > 0) {
          const values = groupIds.map(groupId => [receiverId, groupId, new Date()]);
          const placeholders = values.map(() => "(?, ?, ?)").join(", ");
          const flatValues = values.flat();

          await connection.execute(
            `INSERT INTO receivergroupmappings (receiver_id, group_id, assigned_at) VALUES ${placeholders}`,
            flatValues
          );
        }

        addedCount++;
      } catch (error) {
        errors.push(`Failed to import contact: ${JSON.stringify(contact)}. Error: ${error.message}`);
      }
    }

    await connection.commit();

    if (errors.length > 0) {
      console.error("Errors during import:", errors);
    }

    return res.status(201).json({
      message: `Successfully imported ${addedCount} contacts`,
      addedCount,
      errorCount: errors.length,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    await connection.rollback();
    console.error("Error importing receivers:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  } finally {
    connection.release();
  }
};



const updateReceiver = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const {
      first_name,
      last_name,
      other_field_1,
      other_field_2,
      other_field_3,
      contact_number,
      status,
      group_ids = [],
    } = req.body;

    await connection.beginTransaction();


    if (!group_ids || !Array.isArray(group_ids) || group_ids.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        error: "At least one group must be assigned to the contact."
      });
    }



    // Update receiver details
    await connection.execute(
      `UPDATE receivers 
       SET first_name = ?, last_name = ?, contact_number = ?, other_field_1 = ?, 
           other_field_2 = ?, other_field_3 = ?, status = ?
       WHERE id = ?`,
      [
        first_name,
        last_name || null,
        contact_number,
        other_field_1 || null,
        other_field_2 || null,
        other_field_3 || null,
        status,
        id,
      ]
    );

    // Delete old group mappings
    await connection.execute(
      "DELETE FROM receivergroupmappings WHERE receiver_id = ?",
      [id]
    );

    // Insert new mappings (guaranteed to have at least one group)
    const groupIds = group_ids
      .map((gid) => parseInt(gid))
      .filter((gid) => !isNaN(gid));

    const now = new Date();
    const values = groupIds.map((groupId) => [id, groupId, now]);
    const placeholders = values.map(() => "(?, ?, ?)").join(", ");
    const flatValues = values.flat();

    await connection.execute(
      `INSERT INTO receivergroupmappings (receiver_id, group_id, assigned_at) VALUES ${placeholders}`,
      flatValues
    );

    await connection.commit();
    res.status(200).json({ message: "Receiver updated successfully" });

  } catch (error) {
    await connection.rollback();
    console.error("Error updating receiver:", error);
    res.status(500).json({ error: "Internal Server Error" });
  } finally {
    connection.release();
  }
};

// Get single receiver with assigned groups
const getReceiverById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT r.*, GROUP_CONCAT(rgm.group_id) AS group_ids
       FROM receivers r
       LEFT JOIN receivergroupmappings rgm 
              ON r.id = rgm.receiver_id
       WHERE r.id = ?
       GROUP BY r.id`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Receiver not found" });
    }

    const receiver = rows[0];
    receiver.group_ids = receiver.group_ids
      ? receiver.group_ids.split(",").map((gid) => parseInt(gid))
      : [];

    res.json(receiver);
  } catch (error) {
    console.error("Error fetching receiver:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// Get message counts for all receivers
const getMessageCounts = async (req, res) => {
  try {
    const user_id = req.user?.id;
    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized: User ID missing" });
    }

    const [rows] = await pool.execute(`
      SELECT 
        r.id as receiver_id,
        COALESCE(
          (SELECT COUNT(*) FROM bulksmsmessages bsm 
           JOIN bulksmssent bs ON bsm.bulk_sms_id = bs.id 
           WHERE bsm.receiver_id = r.id AND bs.user_id = ?), 0
        ) + 
        COALESCE(
          (SELECT COUNT(*) FROM sent_messages sm 
           WHERE sm.receiver_id = r.id AND sm.user_id = ?), 0
        ) as message_count
      FROM receivers r 
      WHERE r.user_id = ?
    `, [user_id, user_id, user_id]);

    res.json(rows);
  } catch (error) {
    console.error("Error fetching message counts:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

module.exports = {
  addReceiver,
  getAllReceivers,
  deleteReceiver,
  updateReceiver,
  getReceiverById,
  importReceivers,
  getMessageCounts 
};
