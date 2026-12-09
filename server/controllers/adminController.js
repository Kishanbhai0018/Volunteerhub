const User = require("../models/User");
const Event = require("../models/Event");
const Application = require("../models/Application");
const AdminRequest = require("../models/AdminRequest");
const { logSecurityEvent } = require("../utils/securityLogger");
const {
  calculateMonthlyGrowth,
  resolveAnalyticsDateRange,
  getPreviousPeriodBounds,
  buildDateMatch
} = require("../utils/analyticsHelpers");

const getAdminStats = async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments();
    
    const totalVolunteers = await User.countDocuments({
      role: "volunteer"
    });

    const totalApplications = await Application.countDocuments();

    const approvedApplications = await Application.countDocuments({
      status: "approved"
    });

    const approvalRate = totalApplications
      ? Math.round((approvedApplications / totalApplications) * 100)
      : 0;

    // Top Events
    const topEvents = await Application.aggregate([
      {
        $group: {
          _id: "$eventId",
          applications: { $sum: 1 }
        }
      },
      {
        $sort: { applications: -1 }
      },
      {
        $limit: 5
      }
    ]);
    await Event.populate(topEvents, {
      path: "_id",
      select: "title"
    });

    // Application Status
    const applicationStatus = await Application.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Category Stats
    const categoryStats = await Event.aggregate([
      {
        $group: {
          _id: "$category",
          total: { $sum: 1 }
        }
      }
    ]);

    // Trends
    const trends = await Application.aggregate([
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { "_id.month": 1 }
      }
    ]);

    const formattedTrends = trends.map(t => ({
      month: t._id.month,
      count: t.count
    }));

    res.json({
      totalEvents,
      totalVolunteers,
      totalApplications,
      approvedApplications,
      approvalRate,
      topEvents,
      applicationStatus,
      categoryStats,
      trends: formattedTrends
    });
  } catch (error) {
    throw error;
  }
};

const getAnalytics = async (req, res) => {
  try {
    const resolvedRange = resolveAnalyticsDateRange(req.query);
    if (resolvedRange.error) {
      return res.status(400).json({ message: resolvedRange.error });
    }

    const appDateMatch = buildDateMatch(resolvedRange);
    const hasDateFilter = Object.keys(appDateMatch).length > 0;
    const rangeMatchStage = hasDateFilter ? [{ $match: appDateMatch }] : [];
    const prevPeriodBounds = getPreviousPeriodBounds(resolvedRange);

    // Month boundaries for calendar Month-over-Month comparison
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPreviousMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const [
      totalVolunteers,
      pendingAdminRequests,
      eventFacetResult,
      appFacetResult,
      recentApplications
    ] = await Promise.all([
      User.countDocuments({ role: "volunteer" }),
      AdminRequest.countDocuments({ status: "pending" }),

      // Single Event aggregation for counts + dynamic categories
      Event.aggregate([
        {
          $facet: {
            counts: [
              {
                $group: {
                  _id: null,
                  totalEvents: { $sum: 1 },
                  openEvents: {
                    $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] }
                  },
                  closedEvents: {
                    $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] }
                  }
                }
              }
            ],
            categoryStats: [
              {
                $lookup: {
                  from: "applications",
                  let: { eventId: "$_id" },
                  pipeline: [
                    {
                      $match: {
                        $expr: { $eq: ["$eventId", "$$eventId"] },
                        ...appDateMatch
                      }
                    },
                    { $project: { _id: 1 } }
                  ],
                  as: "apps"
                }
              },
              {
                $group: {
                  _id: { $ifNull: ["$category", "Uncategorized"] },
                  eventCount: { $sum: 1 },
                  applicationsCount: { $sum: { $size: "$apps" } }
                }
              },
              {
                $project: {
                  _id: 0,
                  category: "$_id",
                  eventCount: 1,
                  applicationsCount: 1
                }
              },
              { $sort: { applicationsCount: -1, eventCount: -1, category: 1 } }
            ]
          }
        }
      ]),

      // Single Application aggregation across all dashboard widgets
      Application.aggregate([
        {
          $facet: {
            statusCounts: [
              ...rangeMatchStage,
              {
                $group: {
                  _id: "$status",
                  count: { $sum: 1 }
                }
              }
            ],
            trends: [
              ...rangeMatchStage,
              {
                $group: {
                  _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                  },
                  count: { $sum: 1 }
                }
              },
              { $sort: { "_id.year": 1, "_id.month": 1 } }
            ],
            topEvents: [
              ...rangeMatchStage,
              {
                $group: {
                  _id: "$eventId",
                  applicationCount: { $sum: 1 },
                  approvedCount: {
                    $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { applicationCount: -1 } },
              { $limit: 5 }
            ],
            activeVolunteers: [
              ...rangeMatchStage,
              {
                $group: {
                  _id: "$volunteerId",
                  applicationCount: { $sum: 1 },
                  approvedCount: {
                    $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { applicationCount: -1, approvedCount: -1, _id: 1 } },
              { $limit: 5 }
            ],
            pendingQueue: [
              { $match: { status: "pending" } },
              {
                $group: {
                  _id: "$eventId",
                  pendingCount: { $sum: 1 },
                  oldestSubmittedAt: {
                    $min: { $ifNull: ["$appliedAt", "$createdAt"] }
                  },
                  latestSubmittedAt: {
                    $max: { $ifNull: ["$appliedAt", "$createdAt"] }
                  }
                }
              },
              { $sort: { oldestSubmittedAt: 1, pendingCount: -1, _id: 1 } },
              { $limit: 6 }
            ],
            liveTotals: [
              {
                $group: {
                  _id: null,
                  allTimeApplications: { $sum: 1 },
                  livePendingApplications: {
                    $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] }
                  },
                  currentMonthCount: {
                    $sum: { $cond: [{ $gte: ["$createdAt", startOfCurrentMonth] }, 1, 0] }
                  },
                  prevMonthCount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $gte: ["$createdAt", startOfPreviousMonth] },
                            { $lte: ["$createdAt", endOfPreviousMonth] }
                          ]
                        },
                        1,
                        0
                      ]
                    }
                  },
                  prevPeriodCount: prevPeriodBounds
                    ? {
                        $sum: {
                          $cond: [
                            {
                              $and: [
                                { $gte: ["$createdAt", prevPeriodBounds.startDate] },
                                { $lte: ["$createdAt", prevPeriodBounds.endDate] }
                              ]
                            },
                            1,
                            0
                          ]
                        }
                      }
                    : { $sum: 0 }
                }
              }
            ]
          }
        }
      ]),

      Application.find(appDateMatch)
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("volunteerId", "name email profileImage")
        .populate("eventId", "title category")
        .lean()
    ]);

    const eventCounts = eventFacetResult?.[0]?.counts?.[0] || {};
    const totalEvents = eventCounts.totalEvents || 0;
    const openEvents = eventCounts.openEvents || 0;
    const closedEvents = eventCounts.closedEvents || 0;
    const categoryStats = eventFacetResult?.[0]?.categoryStats || [];

    const appFacets = appFacetResult?.[0] || {};
    const statusCounts = appFacets.statusCounts || [];
    const liveTotals = appFacets.liveTotals?.[0] || {};

    const statusCountMap = statusCounts.reduce((acc, item) => {
      if (item._id) acc[item._id] = item.count;
      return acc;
    }, {});

    const approvedApplications = statusCountMap.approved || 0;
    const rangePendingApplications = statusCountMap.pending || 0;
    const rejectedApplications = statusCountMap.rejected || 0;
    const totalApplications = approvedApplications + rangePendingApplications + rejectedApplications;
    const pendingApplications = liveTotals.livePendingApplications || 0;
    const allTimeApplications = liveTotals.allTimeApplications || 0;

    const approvalRate = totalApplications
      ? Math.round((approvedApplications / totalApplications) * 100)
      : 0;

    const rangeLabelMap = {
      "30d": "vs prior 30 days",
      "90d": "vs prior 90 days",
      "6m": "vs prior 6 months",
      "1y": "vs prior 12 months",
      custom: "vs prior period"
    };

    const currentMonthName = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthName = prevMonthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    const monthlyGrowthMeta = prevPeriodBounds
      ? calculateMonthlyGrowth(totalApplications, liveTotals.prevPeriodCount || 0, {
          isIncompleteCurrentPeriod: false,
          comparisonLabel: rangeLabelMap[resolvedRange.range] || "vs prior period"
        })
      : {
          ...calculateMonthlyGrowth(
            liveTotals.currentMonthCount || 0,
            liveTotals.prevMonthCount || 0,
            {
              isIncompleteCurrentPeriod: true,
              comparisonLabel: "this month vs prev month"
            }
          ),
          currentPeriodLabel: currentMonthName,
          previousPeriodLabel: prevMonthName
        };
    const monthlyGrowth = monthlyGrowthMeta.percentage;

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyApplications = (appFacets.trends || []).map((t) => {
      const monthStr = monthNames[t._id.month - 1] || `Month ${t._id.month}`;
      return {
        month: `${monthStr} ${t._id.year}`,
        applications: t.count
      };
    });

    const applicationStatus = statusCounts
      .filter((s) => s._id)
      .map((s) => ({
        name: s._id.charAt(0).toUpperCase() + s._id.slice(1),
        value: s.count
      }));

    // Populate small top-N lists in parallel
    const activeVolunteersRaw = appFacets.activeVolunteers || [];
    const topEventsRaw = appFacets.topEvents || [];
    const pendingQueueRaw = appFacets.pendingQueue || [];

    await Promise.all([
      User.populate(activeVolunteersRaw, {
        path: "_id",
        select: "name email profileImage city role"
      }),
      Event.populate(topEventsRaw, {
        path: "_id",
        select: "title category eventDate requiredVolunteers registeredCount image status"
      }),
      Event.populate(pendingQueueRaw, {
        path: "_id",
        select: "title category eventDate location status requiredVolunteers registeredCount"
      })
    ]);

    const formattedActiveVolunteers = activeVolunteersRaw
      .filter((v) => v._id)
      .map((v) => ({
        user: v._id,
        applicationCount: v.applicationCount,
        approvedCount: v.approvedCount
      }));

    const formattedTopEvents = topEventsRaw
      .filter((e) => e._id)
      .map((e) => ({
        event: e._id,
        applicationCount: e.applicationCount,
        approvedCount: e.approvedCount
      }));

    const pendingQueue = pendingQueueRaw
      .filter((q) => q._id)
      .map((q) => ({
        event: q._id,
        pendingCount: q.pendingCount,
        oldestSubmittedAt: q.oldestSubmittedAt || q.latestSubmittedAt,
        latestSubmittedAt: q.latestSubmittedAt
      }));

    const formattedRecentApplications = recentApplications
      .filter((app) => app.volunteerId && app.eventId)
      .map((app) => ({
        _id: app._id,
        volunteer: app.volunteerId,
        event: app.eventId,
        status: app.status,
        appliedAt: app.appliedAt || app.createdAt
      }));

    res.json({
      totalEvents,
      openEvents,
      closedEvents,
      totalVolunteers,
      pendingAdminRequests,
      totalApplications,
      allTimeApplications,
      approvedApplications,
      pendingApplications,
      rangePendingApplications,
      rejectedApplications,
      approvalRate,
      monthlyGrowth,
      monthlyGrowthMeta,
      monthlyApplications,
      applicationStatus,
      categoryStats,
      activeVolunteers: formattedActiveVolunteers,
      topEvents: formattedTopEvents,
      pendingQueue,
      recentApplications: formattedRecentApplications,
      appliedDateRange: {
        range: resolvedRange.range,
        startDate: resolvedRange.startDate ? resolvedRange.startDate.toISOString() : null,
        endDate: resolvedRange.endDate ? resolvedRange.endDate.toISOString() : null
      }
    });
  } catch (error) {
    throw error;
  }
};

const getVolunteers = async (req, res) => {
  try {
    const volunteers = await User.aggregate([
      { $match: { role: "volunteer" } },
      {
        $lookup: {
          from: "applications",
          localField: "_id",
          foreignField: "volunteerId",
          as: "applications"
        }
      },
      {
        $project: {
          name: 1,
          email: 1,
          phone: 1,
          city: 1,
          profileImage: 1,
          skills: 1,
          createdAt: 1,
          totalApplications: { $size: "$applications" },
          approvedApplications: {
            $size: {
              $filter: {
                input: "$applications",
                as: "app",
                cond: { $eq: ["$$app.status", "approved"] }
              }
            }
          },
          pendingApplications: {
            $size: {
              $filter: {
                input: "$applications",
                as: "app",
                cond: { $eq: ["$$app.status", "pending"] }
              }
            }
          }
        }
      },
      { $sort: { name: 1 } }
    ]);
    res.json(volunteers);
  } catch (error) {
    throw error;
  }
};

const getAdminRequests = async (req, res) => {
  try {
    const requests = await AdminRequest.find().select("-password").sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const approveAdminRequest = async (req, res) => {
  try {
    const request = await AdminRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Admin request not found" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: `Request already ${request.status}` });
    }

    const userExists = await User.findOne({ email: request.email });
    if (userExists) {
      request.status = "rejected";
      await request.save();
      return res.status(400).json({ message: "User with this email already exists. Request automatically rejected." });
    }

    // Create user in User collection
    await User.create({
      name: request.name,
      email: request.email,
      password: request.password, // Password is already hashed
      role: "admin",
      adminLevel: "admin",
      isActive: true,
      city: "Mumbai",
      skills: ["Management"]
    });

    request.status = "approved";
    await request.save();

    await logSecurityEvent({
      req,
      userId: req.user?._id,
      email: req.user?.email || request.email,
      eventType: "ADMIN_REQUEST_APPROVED",
      status: "success",
      details: `Approved admin access for ${request.email}`
    });

    res.json({ message: "Admin request approved and account created successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rejectAdminRequest = async (req, res) => {
  try {
    const request = await AdminRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Admin request not found" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: `Request already ${request.status}` });
    }

    request.status = "rejected";
    await request.save();

    await logSecurityEvent({
      req,
      userId: req.user?._id,
      email: req.user?.email || request.email,
      eventType: "ADMIN_REQUEST_REJECTED",
      status: "success",
      details: `Rejected admin request for ${request.email}`
    });

    res.json({ message: "Admin request rejected successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * List all Administrator accounts without exposing sensitive credential fields.
 */
const getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: "admin" })
      .select("_id name email role adminLevel isActive mfaEnabled city createdAt updatedAt")
      .sort({ createdAt: 1 })
      .lean();

    const formatted = admins.map((a) => ({
      ...a,
      adminLevel: a.adminLevel || "admin",
      isActive: a.isActive !== false
    }));

    const superAdminsCount = formatted.filter((a) => a.adminLevel === "super_admin" && a.isActive).length;
    const activeAdminsCount = formatted.filter((a) => a.isActive).length;
    const mfaEnabledCount = formatted.filter((a) => a.mfaEnabled).length;

    res.json({
      admins: formatted,
      canManageAdmins: req.user?.adminLevel === "super_admin",
      currentAdminId: req.user?._id,
      summary: {
        totalAdmins: formatted.length,
        superAdminsCount,
        activeAdminsCount,
        mfaEnabledCount
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Update an admin's tier (`super_admin` | `admin`). Protected by `superAdminOnly`.
 */
const updateAdminLevel = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminLevel } = req.body;

    if (!["admin", "super_admin"].includes(adminLevel)) {
      return res.status(400).json({ message: "Invalid adminLevel. Allowed values: 'admin', 'super_admin'." });
    }

    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: "You cannot change your own admin privilege level." });
    }

    const targetAdmin = await User.findById(id).select("-password -mfaSecret -mfaSecretExpires -securityQuestions.answerHash");
    if (!targetAdmin || targetAdmin.role !== "admin") {
      return res.status(404).json({ message: "Admin account not found." });
    }

    if (targetAdmin.adminLevel === "super_admin" && adminLevel !== "super_admin") {
      const remainingSuperAdmins = await User.countDocuments({
        role: "admin",
        adminLevel: "super_admin",
        isActive: { $ne: false },
        _id: { $ne: targetAdmin._id }
      });
      if (remainingSuperAdmins === 0) {
        return res.status(400).json({ message: "Cannot demote the last active Super Admin." });
      }
    }

    targetAdmin.adminLevel = adminLevel;
    await targetAdmin.save();

    await logSecurityEvent({
      req,
      userId: req.user._id,
      email: req.user.email,
      eventType: "ADMIN_LEVEL_UPDATED",
      status: "success",
      details: `Updated ${targetAdmin.email} admin level to ${adminLevel}`
    });

    res.json({
      message: `Admin level updated to ${adminLevel === "super_admin" ? "Super Admin" : "Admin"}`,
      admin: {
        _id: targetAdmin._id,
        name: targetAdmin.name,
        email: targetAdmin.email,
        role: targetAdmin.role,
        adminLevel: targetAdmin.adminLevel,
        isActive: targetAdmin.isActive !== false
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Suspend or reactivate an admin account. Protected by `superAdminOnly`.
 */
const updateAdminStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({ message: "isActive must be a boolean." });
    }

    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: "You cannot suspend your own account." });
    }

    const targetAdmin = await User.findById(id).select("-password -mfaSecret -mfaSecretExpires -securityQuestions.answerHash");
    if (!targetAdmin || targetAdmin.role !== "admin") {
      return res.status(404).json({ message: "Admin account not found." });
    }

    if (!isActive && targetAdmin.adminLevel === "super_admin") {
      const remainingSuperAdmins = await User.countDocuments({
        role: "admin",
        adminLevel: "super_admin",
        isActive: { $ne: false },
        _id: { $ne: targetAdmin._id }
      });
      if (remainingSuperAdmins === 0) {
        return res.status(400).json({ message: "Cannot suspend the last active Super Admin." });
      }
    }

    targetAdmin.isActive = isActive;
    await targetAdmin.save();

    await logSecurityEvent({
      req,
      userId: req.user._id,
      email: req.user.email,
      eventType: "ADMIN_STATUS_UPDATED",
      status: "success",
      details: `${isActive ? "Reactivated" : "Suspended"} admin account ${targetAdmin.email}`
    });

    res.json({
      message: `Admin account ${isActive ? "reactivated" : "suspended"} successfully`,
      admin: {
        _id: targetAdmin._id,
        name: targetAdmin.name,
        email: targetAdmin.email,
        role: targetAdmin.role,
        adminLevel: targetAdmin.adminLevel || "admin",
        isActive: targetAdmin.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Demote an admin account back to volunteer role. Protected by `superAdminOnly`.
 */
const demoteAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: "You cannot demote your own account." });
    }

    const targetAdmin = await User.findById(id).select("-password -mfaSecret -mfaSecretExpires -securityQuestions.answerHash");
    if (!targetAdmin || targetAdmin.role !== "admin") {
      return res.status(404).json({ message: "Admin account not found." });
    }

    if (targetAdmin.adminLevel === "super_admin") {
      const remainingSuperAdmins = await User.countDocuments({
        role: "admin",
        adminLevel: "super_admin",
        isActive: { $ne: false },
        _id: { $ne: targetAdmin._id }
      });
      if (remainingSuperAdmins === 0) {
        return res.status(400).json({ message: "Cannot demote the last active Super Admin." });
      }
    }

    targetAdmin.role = "volunteer";
    targetAdmin.adminLevel = "admin";
    await targetAdmin.save();

    await logSecurityEvent({
      req,
      userId: req.user._id,
      email: req.user.email,
      eventType: "ADMIN_ROLE_UPDATED",
      status: "success",
      details: `Demoted admin ${targetAdmin.email} to volunteer role`
    });

    res.json({ message: `${targetAdmin.name} has been demoted to volunteer role.` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};


