const express = require("express");
const router = express.Router();
const { getAllMessageHistory, getReceiverMessageHistory } = require("../controllers/historyController");

router.get("/", getAllMessageHistory);
router.get("/:receiverId", getReceiverMessageHistory);

module.exports = router;
