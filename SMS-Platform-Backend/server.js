// Load environment variables
require("dotenv").config();

// Core dependencies
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

// Database connection
require("./models/db");

// Initialize app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Import middleware
const adminMiddleware = require("./middleware/adminMiddleware");

// ---------------- ROUTES ---------------- //

// Auth routes (register, login, Google login, etc.)
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Admin routes
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/admin", require("./routes/admindashboardRoutes"));
app.use("/api/admin/profile", require("./routes/adminProfileRoutes"));
app.use("/api/admin/mask-requests", require("./routes/maskManageRoutes"));
app.use("/api/admin/mask-requests", require("./routes/adminMaskApproveRoutes"));
app.use("/api/admin", require("./routes/adminContactRoutes"));
app.use("/api/admin", require("./routes/adminMessageHistoryRoutes"));
app.use("/api/admin/user-mange", adminMiddleware, require("./routes/AdminUserMangeRoutes"));
app.use("/api/admin", require("./routes/adminReportRoutes"));
app.use("/api/admin", require("./routes/adminWalletTransactionsRoutes"));

// Template routes
app.use("/api/templates", require("./routes/templateRoutes"));

// Other feature routes
app.use("/masks", require("./routes/maskRoutes"));
app.use("/uploads", express.static("uploads")); // static file serving
app.use("/api/wallet", require("./routes/walletRoutes"));
app.use("/api/receivers", require("./routes/receiverRoutes"));
app.use("/api/groups", require("./routes/groupRoutes"));
app.use("/api/history", require("./routes/historyRoutes"));
app.use("/api/messages", require("./routes/sentRoutes"));

// ---------------------------------------- //

// Root check
app.get("/", (req, res) => {
  res.json({ success: true, message: "🚀 API is running..." });
});

// Global error handler (optional, but useful)
app.use((err, req, res, next) => {
  console.error("❌ Server error:", err.stack);
  res.status(500).json({ success: false, error: "Internal Server Error" });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
