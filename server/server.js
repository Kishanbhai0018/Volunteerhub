require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reportRoutes = require("./routes/reportRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const mongoSanitizer = require("./middleware/mongoSanitizer");
const xssSanitizer = require("./middleware/xssSanitizer");
const { errorHandler, notFound } = require("./middleware/errorMiddleware");

/**
 * Validates critical environment variables and provides clear, actionable failure messages.
 */
const validateEnvironment = () => {
  const missing = [];
  if (!process.env.MONGO_URI && !process.env.MONGO_URL) {
    missing.push("MONGO_URI (or MONGO_URL)");
  }
  if (!process.env.JWT_SECRET) {
    missing.push("JWT_SECRET");
  }

  if (missing.length > 0) {
    console.error("=================================================");
    console.error("CRITICAL CONFIGURATION ERROR: Missing required environment variables:");
    missing.forEach((varName) => console.error(`  - ${varName}`));
    console.error("Please configure these in your server/.env file. See server/.env.example for guidance.");
    console.error("=================================================");
    if (process.env.NODE_ENV !== "test") {
      process.exit(1);
    }
  }
};

validateEnvironment();

const app = express();

// Trust reverse proxy headers (required on Render for rate-limiting & secure cookies)
app.set("trust proxy", 1);

// Connect to MongoDB if not running in isolated test mode
if (process.env.NODE_ENV !== "test") {
  connectDB();
}

// Apply security headers
app.use(helmet({
  crossOriginResourcePolicy: false // Allow loading Cloudinary images cross-origin
}));

// Configure CORS with credentials support (normalize trailing slashes & comma-separated CLIENT_URL)
const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([
  "http://localhost:5173",
  "https://volunteerhub-client.vercel.app",
  ...configuredOrigins
]));

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Anti-NoSQL Query Injection and XSS mitigation
app.use(mongoSanitizer);
app.use(xssSanitizer);

// Rate Limiting for Auth Endpoints to prevent brute-force attacks
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  message: {
    message: "Too many attempts from this IP, please try again after 15 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiter to security endpoints
app.use("/api/auth/login", authRateLimiter);
app.use("/api/auth/register", authRateLimiter);
app.use("/api/auth/verify-mfa", authRateLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/", (req, res) => {
  res.send("VolunteerHub API Running");
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`Server Running On Port ${PORT}`);
  });
}

module.exports = app;
