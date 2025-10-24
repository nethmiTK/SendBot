const pool = require("../models/db");

// Add new template (already includes user_id)
const addTemplate = async (req, res) => {
    try {
        const { name, message } = req.body;
        const user_id = req.user?.id;

        if (!user_id) return res.status(401).json({ error: "Unauthorized: User ID missing" });

        if (!name || !message) {
            return res.status(400).json({ error: "All fields are required" });
        }

        const [result] = await pool.execute(
  `INSERT INTO smstemplates (user_id, template_name, template_content, created_at, updated_at)
   VALUES (?, ?, ?, CONVERT_TZ(NOW(), '+00:00', '+05:30'), CONVERT_TZ(NOW(), '+00:00', '+05:30'))`,
  [user_id, name, message]
);


        return res.status(201).json({ message: "Template added", id: result.insertId });
    } catch (error) {
        console.error("Add Template Error:", error);
        return res.status(500).json({ error: "Server error" });
    }
};

// Get all templates by user
const listTemplates = async (req, res) => {
    try {
        const user_id = req.user?.id;

        const [templates] = await pool.execute(
            `SELECT * FROM smstemplates WHERE user_id = ? ORDER BY id DESC`,
            [user_id]
        );

        res.json(templates);
    } catch (error) {
        console.error("List Templates Error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

// Get single template by id and user
const getTemplate = async (req, res) => {
    try {
        const user_id = req.user?.id;
        const { id } = req.params;

        const [templates] = await pool.execute(
            `SELECT * FROM smstemplates WHERE id = ? AND user_id = ?`,
            [id, user_id]
        );

        if (templates.length === 0) {
            return res.status(404).json({ error: "Template not found" });
        }

        res.json(templates[0]);
    } catch (error) {
        console.error("Get Template Error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

// Update template by id and user
const updateTemplate = async (req, res) => {
    try {
        const user_id = req.user?.id ?? null;
        const { id } = req.params;
        const { name, message } = req.body;

        // Handle possible undefined values
        const safeName = name ?? null;
        const safeMessage = message ?? null;
        const safeId = id ?? null;

        if (!user_id || !safeId) {
            return res.status(400).json({ error: "Invalid user or template ID" });
        }

        const [result] = await pool.execute(
            `UPDATE smstemplates 
   SET template_name = ?, template_content = ?, updated_at = CONVERT_TZ(NOW(), '+00:00', '+05:30')
   WHERE id = ? AND user_id = ?`,
            [safeName, safeMessage, safeId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Template not found or not authorized" });
        }

        res.json({ message: "Template updated" });
    } catch (error) {
        console.error("Update Template Error:", error);
        res.status(500).json({ error: "Server error" });
    }
};


// Delete template by id and user
const deleteTemplate = async (req, res) => {
    try {
        const user_id = req.user?.id;
        const { id } = req.params;

        const [result] = await pool.execute(
            `DELETE FROM smstemplates WHERE id = ? AND user_id = ?`,
            [id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Template not found or not authorized" });
        }

        res.json({ message: "Template deleted" });
    } catch (error) {
        console.error("Delete Template Error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

// Get only template names for the logged-in user
const listTemplateNames = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const [templates] = await pool.execute(
      `SELECT id, template_name, template_content FROM smstemplates WHERE user_id = ? ORDER BY id DESC`,
      [user_id]
    );
    res.json(templates);
  } catch (error) {
    console.error("List Template Names Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};


module.exports = {
    addTemplate,
    listTemplates,
    getTemplate,
    updateTemplate,
    deleteTemplate,
    listTemplateNames,
};
