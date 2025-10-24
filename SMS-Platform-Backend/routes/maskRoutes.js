// routes/maskRoutes.js
const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const {
  addMask,
  listMasks,
  getMask,
  updateMask,
  deleteMask,
  listMaskNames,
  getAllMasks,
} = require("../controllers/maskController");
const authenticate = require("../middleware/authMiddleware");

router.post("/", authenticate, upload.single("br_certificate"), addMask);
router.get("/", authenticate, listMasks);
router.get("/names", authenticate, listMaskNames);
router.get("/all-masks", authenticate, getAllMasks);
router.get("/:id", authenticate, getMask);
router.put("/:id", authenticate, updateMask);
router.delete("/:id", authenticate, deleteMask);

module.exports = router;
