/**
 * createAdmin.js — One-time CLI script to create the first admin account.
 *
 * Usage:
 *   node scripts/createAdmin.js
 *
 * Reads from server/.env (or environment):
 *   MONGO_URI              — MongoDB connection string
 *   INITIAL_ADMIN_EMAIL    — Email for the first admin
 *   INITIAL_ADMIN_PASSWORD — Password (will be hashed; never logged)
 *   INITIAL_ADMIN_NAME     — Display name (optional, defaults to "System Administrator")
 *
 * Rules enforced:
 *   1. Requires a MongoDB connection — exits with an error if MONGO_URI is missing.
 *   2. Requires INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD — exits if either is missing.
 *   3. Creates the admin ONLY if no admin account exists anywhere on the platform.
 *   4. Skips creation (and exits cleanly) if an admin already exists.
 *   5. Skips creation if the target email is already registered (even as a volunteer).
 *   6. Hashes the password with bcryptjs before storing it.
 *   7. Never logs or displays the password at any point.
 *   8. Exits the process automatically after completion.
 */

"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const User     = require("../models/User");

// ─── Validate required environment variables ─────────────────────────────────

const MONGO_URI      = process.env.MONGO_URI || process.env.MONGO_URL;
const adminEmail     = (process.env.INITIAL_ADMIN_EMAIL || "").toLowerCase().trim();
const adminPassword  = process.env.INITIAL_ADMIN_PASSWORD || "";
const adminName      = (process.env.INITIAL_ADMIN_NAME || "System Administrator").trim();

if (!MONGO_URI) {
  console.error("[createAdmin] ERROR: MONGO_URI is not set in your environment.");
  process.exit(1);
}

if (!adminEmail) {
  console.error("[createAdmin] ERROR: INITIAL_ADMIN_EMAIL is not set in your environment.");
  process.exit(1);
}

if (!adminPassword) {
  console.error("[createAdmin] ERROR: INITIAL_ADMIN_PASSWORD is not set in your environment.");
  process.exit(1);
}

if (adminPassword.length < 8) {
  console.error("[createAdmin] ERROR: INITIAL_ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

// ─── Main ────────────────────────────────────────────────────────────────────

const run = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("[createAdmin] Connected to MongoDB.");

    // Guard 1: skip if any admin already exists on the platform
    const existingAdmin = await User.findOne({ role: "admin" }).select("email").lean();
    if (existingAdmin) {
      console.log(
        `[createAdmin] An admin account already exists (${existingAdmin.email}). No action taken.`
      );
      return;
    }

    // Guard 2: skip if the target email is already taken (even as a volunteer)
    const emailTaken = await User.findOne({ email: adminEmail }).select("email role").lean();
    if (emailTaken) {
      console.error(
        `[createAdmin] ERROR: ${adminEmail} is already registered as a ${emailTaken.role}. ` +
        "Remove that account first or choose a different email."
      );
      process.exitCode = 1;
      return;
    }

    // Hash the password — never log the plaintext value
    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // Create the admin account
    const admin = await User.create({
      name:       adminName,
      email:      adminEmail,
      password:   hashedPassword,
      role:       "admin",
      adminLevel: "super_admin"
    });

    console.log("─".repeat(60));
    console.log("[createAdmin] ✅ Admin account created successfully.");
    console.log(`  Name  : ${admin.name}`);
    console.log(`  Email : ${admin.email}`);
    console.log(`  Role  : ${admin.role}`);
    console.log(`  ID    : ${admin._id}`);
    console.log("─".repeat(60));
    console.log(
      "[createAdmin] ACTION REQUIRED: Once you have logged in and confirmed access,\n" +
      "  remove INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD and INITIAL_ADMIN_NAME\n" +
      "  from your .env file so the credentials are not persisted in environment variables."
    );

  } catch (err) {
    console.error("[createAdmin] ERROR:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("[createAdmin] Disconnected from MongoDB.");
  }
};

run();

