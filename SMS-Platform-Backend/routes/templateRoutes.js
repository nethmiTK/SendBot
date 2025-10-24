const express = require("express");
const router = express.Router();
const {
  addTemplate,
  listTemplates,
  getTemplate,
  updateTemplate,
  deleteTemplate,
  listTemplateNames,
} = require("../controllers/templateController");
const authenticate = require("../middleware/authMiddleware");

router.post("/", authenticate, addTemplate);
router.get("/", authenticate, listTemplates);
router.get("/names", authenticate, listTemplateNames);
router.get("/:id", authenticate, getTemplate);
router.put("/:id", authenticate, updateTemplate);
router.delete("/:id", authenticate, deleteTemplate);

module.exports = router;
