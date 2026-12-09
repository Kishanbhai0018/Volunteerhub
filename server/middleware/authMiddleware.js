const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (
  req,
  res,
  next
) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      message: "No token provided",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select(
      "-password -mfaSecret -mfaSecretExpires -securityQuestions.answerHash"
    );
    if (!req.user) {
      return res.status(401).json({
        message: "Not authorized, user not found",
      });
    }
    if (req.user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been suspended. Please contact a Super Admin.",
      });
    }
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Not authorized, token failed",
    });
  }
};

module.exports = {
  protect,
};