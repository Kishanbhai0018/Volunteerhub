const mongoose = require("mongoose");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

/**
 * Safe, environment-driven initial admin provisioning.
 * Only runs if environment variables INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD are provided.
 * Never overwrites existing passwords or roles, and never prints credentials in logs.
 */
const provisionInitialAdmin = async () => {
  try {
    const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.toLowerCase().trim();
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

    // Skip silently if bootstrap variables are not configured
    if (!adminEmail || !adminPassword) {
      return;
    }

    // Requirement: skip if ANY admin already exists on the platform,
    // not just the one with this specific email.
    const anyAdmin = await User.findOne({ role: "admin" });
    if (anyAdmin) {
      console.log("Admin bootstrap: an admin account already exists — skipping provisioning.");
      return;
    }

    // Also guard against a non-admin account with the same email
    const emailTaken = await User.findOne({ email: adminEmail });
    if (emailTaken) {
      console.warn(
        `Admin bootstrap: email ${adminEmail} is already registered as a volunteer — skipping.`
      );
      return;
    }

    // Hash the password — never store plaintext
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    await User.create({
      name: process.env.INITIAL_ADMIN_NAME || "System Administrator",
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      adminLevel: "super_admin"
    });

    // Log email only — never log the password
    console.log(
      `[Bootstrap] Initial admin account created for: ${adminEmail}. Remove INITIAL_ADMIN_* variables from .env after confirming login.`
    );
  } catch (error) {
    console.error("Admin bootstrap encountered an issue:", error.message);
  }
};

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL;
    if (!mongoUri) {
      throw new Error("MongoDB connection URI is not defined. Please set MONGO_URI in your environment.");
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Safe environment-driven one-time provisioning if configured
    await provisionInitialAdmin();
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
