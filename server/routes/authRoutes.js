const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  verifyMfa,
  verifySecurityQuestion,
  getSecurityLogs,
  logoutUser
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/roleMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
router.post("/verify-mfa", verifyMfa);

router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

router.post("/verify-question", protect, verifySecurityQuestion);

// Protected by both protect and adminOnly middleware
router.get("/security-logs", protect, adminOnly, getSecurityLogs);

module.exports = router;
