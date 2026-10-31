require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");
const Event = require("./models/Event");
const Application = require("./models/Application");

/**
 * Development-only safe demo seed script.
 * Safeguards:
 * 1. Strictly refuses to run in production.
 * 2. Requires ALLOW_DEMO_SEED=true or --force flag to execute.
 * 3. Does NOT wipe out existing non-demo records.
 * 4. Only creates demo events/volunteers if they do not already exist.
 */
const seedData = async () => {
  if (process.env.NODE_ENV === "production") {
    console.error("CRITICAL: Seeding is strictly disabled in production environment.");
    process.exit(1);
  }

  const isExplicit = process.env.ALLOW_DEMO_SEED === "true" || process.argv.includes("--force");
  if (!isExplicit) {
    console.error(
      "Safeguard active: Seeding aborted. To seed demo data in development, provide the '--force' flag or set ALLOW_DEMO_SEED=true."
    );
    process.exit(1);
  }

  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGO_URL;
    if (!mongoUri) {
      throw new Error("MONGO_URI is required to run seed script.");
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB for safe demo data provisioning.");

    // Check if demo volunteers already exist; do not overwrite existing real user data
    const salt = await bcrypt.genSalt(10);
    const demoPassword = await bcrypt.hash("demo@volunteer123", salt);

    let user1 = await User.findOne({ email: "john@example.com" });
    if (!user1) {
      user1 = await User.create({
        name: "John Doe",
        email: "john@example.com",
        password: demoPassword,
        role: "volunteer",
        city: "Mumbai",
        skills: ["Teaching", "Mentoring"]
      });
      console.log("Provisioned demo volunteer: john@example.com");
    }

    let user2 = await User.findOne({ email: "jane@example.com" });
    if (!user2) {
      user2 = await User.create({
        name: "Jane Smith",
        email: "jane@example.com",
        password: demoPassword,
        role: "volunteer",
        city: "Delhi",
        skills: ["Medical", "First Aid"]
      });
      console.log("Provisioned demo volunteer: jane@example.com");
    }

    // Identify an admin user for event creator ownership
    const admin = await User.findOne({ role: "admin" });
    const creatorId = admin ? admin._id : user1._id;

    // Create demo events only if they do not already exist
    const demoEventsData = [
      {
        title: "Community Cleanup Drive",
        description: "Join us to clean up the local park and plant new trees. We will provide all necessary equipment.",
        location: "Central Park, Mumbai",
        category: "Environment",
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        image: "https://images.unsplash.com/photo-1618477461853-cf6ed80fbea5?auto=format&fit=crop&q=80",
        requiredVolunteers: 20,
        requiredSkills: ["Physical Work"],
        createdBy: creatorId,
        status: "open",
        registeredCount: 0
      },
      {
        title: "Free Health Camp",
        description: "Providing free basic health checkups for underprivileged children in the local community.",
        location: "Community Center, Delhi",
        category: "Healthcare",
        eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80",
        requiredVolunteers: 10,
        requiredSkills: ["Medical", "First Aid"],
        createdBy: creatorId,
        status: "open",
        registeredCount: 0
      },
      {
        title: "Weekend Tutoring for Kids",
        description: "Help teach basic math and science to primary school students over the weekend.",
        location: "Public Library, Mumbai",
        category: "Education",
        eventDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        image: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&q=80",
        requiredVolunteers: 5,
        requiredSkills: ["Teaching", "Mentoring"],
        createdBy: creatorId,
        status: "open",
        registeredCount: 0
      }
    ];

    for (const evData of demoEventsData) {
      const existing = await Event.findOne({ title: evData.title });
      if (!existing) {
        await Event.create(evData);
        console.log(`Created demo event: ${evData.title}`);
      }
    }

    console.log("Safe demo seeding complete without destructive data deletion.");
    process.exit(0);
  } catch (error) {
    console.error("Error during safe demo seeding:", error.message);
    process.exit(1);
  }
};

seedData();
