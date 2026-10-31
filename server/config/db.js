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

    if (!adminEmail || !adminPassword) {
      return;
    }

    // Check if an existing admin or user already exists with this email
    const existingUser = await User.findOne({ email: adminEmail });
    if (existingUser) {
      return;
    }

    // Provision new admin safely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    await User.create({
      name: process.env.INITIAL_ADMIN_NAME || "System Administrator",
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      city: "Central Operations",
      skills: ["Management", "Platform Administration"]
    });

    console.log(`Initial admin account provisioned safely for email: ${adminEmail}`);
  } catch (error) {
    console.error("Safe admin provisioning encountered an issue:", error.message);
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
