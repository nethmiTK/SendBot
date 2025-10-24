const db = require("../models/db")

const createGroup = async (req, res) => {
  const { name } = req.body;
  const userId = req.user.id;

  if (!name) {
    return res.status(400).json({ message: "Group name is required" });
  }

  try {
    const [result] = await db.execute(
      "INSERT INTO receivergroups (user_id, group_name, created_at) VALUES (?, ?, NOW())",
      [userId, name]
    );
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    console.error("Error adding group:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const getAllGroups = async (req, res) => {
  const userId = req.user.id;

  try {
    const [groups] = await db.execute(
      `SELECT g.id, g.group_name,
              COUNT(rgm.receiver_id) AS receiver_count
       FROM receivergroups g
       LEFT JOIN receivergroupmappings rgm ON g.id = rgm.group_id
       WHERE g.user_id = ?
       GROUP BY g.id, g.group_name`,
      [userId]
    );
    res.json(groups);
  } catch (error) {
    console.error("Error fetching groups:", error);
    res.status(500).json({ message: "Server error" });
  }
};


const getAllGroupsWithoutUser = async (req, res) => {
  try {
    const [groups] = await db.execute(
      "SELECT id, group_name FROM receivergroups"
    );
    res.json(groups);
  } catch (error) {
    console.error("Error fetching all groups:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Update a group
const updateGroup = async (req, res) => {
  const { group_name } = req.body;
  const { id } = req.params;

  if (!group_name) {
    return res.status(400).json({ message: "Group name is required" });
  }

  try {
    const [result] = await pool.query(
      "UPDATE groups SET group_name = ? WHERE id = ?",
      [group_name, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Group not found" });
    }

    res.status(200).json({ message: "Group updated successfully" });
  } catch (error) {
    console.error("Error updating group:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createGroup,
  getAllGroups,
  getAllGroupsWithoutUser,
  updateGroup, // new
};

