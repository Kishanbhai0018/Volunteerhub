/**
 * resetAdminPassword.js — One-time CLI script to reset an existing admin's password.
 *
 * Usage:
 *   node scripts/resetAdminPassword.js
 *
 * Reads from server/.env (or environment):
 *   MONGO_URI              — MongoDB connection string              (required)
 *   RESET_ADMIN_EMAIL      — Email of the admin whose password to reset  (required)
 *   RESET_ADMIN_PASSWORD   — New password to set (hashed before storage) (required)
 *
 * Safety rules enforced:
 *   1. Requires MONGO_URI, RESET_ADMIN_EMAIL and RESET_ADMIN_PASSWORD — exits if any is missing.
 *   2. New password must be at least 8 characters — exits with an error if not.
 *   3. Looks up the user by email AND confirms role === "admin" — will NOT reset a volunteer's password.
 *   4. Only updates the password field — email, name, role and all other fields are NEVER touched.
 *   5. Hashes the password with bcryptjs (10 salt rounds) before writing.
 *   6. Never logs or displays the plaintext password at any point.
 *   7. Exits the process automatically after completion.
 *   8. Does NOT run automatically on server start — must be invoked explicitly.
 */

"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const User     = require("../models/User");

// ─── Validate required environment variables ─────────────────────────────────

const MONGO_URI     = process.env.MONGO_URI || process.env.MONGO_URL;
const targetEmail   = (process.env.RESET_ADMIN_EMAIL || "").toLowerCase().trim();
const newPassword   = process.env.RESET_ADMIN_PASSWORD || "";

if (!MONGO_URI) {
  console.error("[resetAdminPassword] ERROR: MONGO_URI is not set in your environment.");
  process.exit(1);
}

if (!targetEmail) {
  console.error("[resetAdminPassword] ERROR: RESET_ADMIN_EMAIL is not set in your environment.");
  process.exit(1);
}

if (!newPassword) {
  console.error("[resetAdminPassword] ERROR: RESET_ADMIN_PASSWORD is not set in your environment.");
  process.exit(1);
}

if (newPassword.length < 8) {
  console.error("[resetAdminPassword] ERROR: RESET_ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

// ─── Main ────────────────────────────────────────────────────────────────────

const run = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("[resetAdminPassword] Connected to MongoDB.");

    // Find the user by email, selecting only the fields we need to verify
    const admin = await User.findOne({ email: targetEmail }).select("email name role");

    if (!admin) {
      console.error(`[resetAdminPassword] ERROR: No user found with email: ${targetEmail}`);
      process.exitCode = 1;
      return;
    }

    // Confirm the account is actually an admin — refuse to touch volunteer accounts
    if (admin.role !== "admin") {
      console.error(
        `[resetAdminPassword] ERROR: ${targetEmail} exists but has role "${admin.role}". ` +
        "This script only resets admin account passwords. Aborting."
      );
      process.exitCode = 1;
      return;
    }

    // Hash the new password — never store plaintext, never log it
    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update ONLY the password field — no other fields are touched
    await User.updateOne(
      { _id: admin._id, role: "admin" }, // double-check role at write time
      { $set: { password: hashedPassword } }
    );

    console.log("─".repeat(60));
    console.log("[resetAdminPassword] ✅ Password reset successfully.");
    console.log(`  Name  : ${admin.name}`);
    console.log(`  Email : ${admin.email}`);
    console.log(`  Role  : ${admin.role}  (unchanged)`);
    console.log(`  ID    : ${admin._id}`);
    console.log("─".repeat(60));
    console.log(
      "[resetAdminPassword] ACTION REQUIRED: Once you have confirmed login with the new\n" +
      "  password, remove RESET_ADMIN_EMAIL and RESET_ADMIN_PASSWORD from your .env file."
    );

  } catch (err) {
    console.error("[resetAdminPassword] ERROR:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("[resetAdminPassword] Disconnected from MongoDB.");
  }
};

run();

