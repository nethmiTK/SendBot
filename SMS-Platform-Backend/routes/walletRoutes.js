// routes/walletRoutes.js
const express = require("express");
const router = express.Router();
const { requestTopUp, getHistory, getBalance } = require("../controllers/walletController");
const authMiddleware = require("../middleware/auth");
const upload = require("../middleware/uploadMiddleware"); // ✅ use custom multer config

// Top-up route with file upload
router.post("/topup", authMiddleware, upload.single("proof"), requestTopUp);

// Get history
router.get("/history", authMiddleware, getHistory);

// Get balance
router.get("/balance", authMiddleware, getBalance);

module.exports = router;
