const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/authMiddleware");
const {
  sendIndividualSms,
  getMessageHistory,
  getUserData,
  sendGroupMessage,
  getGroupMessageHistory,
  getBulkMessageDetails,
  getGroupMembers,
  getReceiverMessageHistory
} = require("../controllers/sentController");

// Send to individual receiver
router.post("/individual", authenticate, sendIndividualSms);


// Get sent message history
router.get("/history", authenticate, getMessageHistory);
router.get("/receiver-history/:receiver_id", authenticate, getReceiverMessageHistory);

router.get("/users", authenticate, getUserData);

// Get group message history
router.get("/group/history", authenticate, getGroupMessageHistory);

// Get details of a specific bulk message
router.get("/group/details/:bulk_id", authenticate, getBulkMessageDetails);

// Send to multiple groups
router.post("/group", authenticate, sendGroupMessage);

router.post("/group-members", authenticate, getGroupMembers);

module.exports = router;