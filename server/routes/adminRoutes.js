const express = require("express");
const router = express.Router();

const {
  getAdminStats,
  getAnalytics,
  getVolunteers,
  getAdminRequests,
  approveAdminRequest,
  rejectAdminRequest,
  getAdmins,
  updateAdminLevel,
  updateAdminStatus,
  demoteAdmin
} = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/roleMiddleware");

const { superAdminOnly } = adminOnly;

router.get("/stats", protect, adminOnly, getAdminStats);
router.get("/analytics", protect, adminOnly, getAnalytics);
router.get("/volunteers", protect, adminOnly, getVolunteers);
router.get("/requests", protect, adminOnly, getAdminRequests);
router.post("/requests/:id/approve", protect, adminOnly, approveAdminRequest);
router.post("/requests/:id/reject", protect, adminOnly, rejectAdminRequest);

// Multi-admin management routes (listing open to admins; mutations restricted to Super Admin)
router.get("/admins", protect, adminOnly, getAdmins);
router.patch("/admins/:id/level", protect, adminOnly, superAdminOnly, updateAdminLevel);
router.patch("/admins/:id/status", protect, adminOnly, superAdminOnly, updateAdminStatus);
router.patch("/admins/:id/demote", protect, adminOnly, superAdminOnly, demoteAdmin);

module.exports = router;
