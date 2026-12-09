const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin" && req.user.isActive !== false) {
    next();
  } else {
    res.status(403).json({
      message: "Admin access only",
    });
  }
};

const superAdminOnly = (req, res, next) => {
  if (
    req.user &&
    req.user.role === "admin" &&
    req.user.isActive !== false &&
    req.user.adminLevel === "super_admin"
  ) {
    next();
  } else {
    res.status(403).json({
      message: "Super Admin privileges required for this action",
    });
  }
};

adminOnly.superAdminOnly = superAdminOnly;

module.exports = adminOnly;
