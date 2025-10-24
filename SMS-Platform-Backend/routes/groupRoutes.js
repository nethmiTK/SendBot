const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { createGroup, getAllGroups, getAllGroupsWithoutUser, updateGroup } = require("../controllers/groupController");

router.post("/", protect, createGroup);
router.get("/all", protect, getAllGroups);
router.get("/all-without-user", protect, getAllGroupsWithoutUser);
router.put("/:id", protect, updateGroup);

module.exports = router;
