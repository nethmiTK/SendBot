const express = require("express");
const router = express.Router();
const { addReceiver, getAllReceivers, deleteReceiver, updateReceiver, getReceiverById,importReceivers,getMessageCounts } = require("../controllers/receiverController");
const authenticate = require("../middleware/authMiddleware");

// POST /api/receivers/add
router.post("/add", authenticate, addReceiver);

// GET /api/receivers
router.get("/", authenticate, getAllReceivers);
router.get("/message-counts", authenticate, getMessageCounts);
router.post("/import", authenticate, importReceivers);
router.delete("/:id", authenticate, deleteReceiver);
router.put("/:id", authenticate, updateReceiver);
router.get("/:id", authenticate, getReceiverById);


module.exports = router;