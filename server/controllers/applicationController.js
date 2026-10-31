const Application = require("../models/Application");
const Event = require("../models/Event");

/**
 * Apply for an event as an authenticated volunteer.
 * Enforces atomic concurrency safety on capacity, checks for duplicate applications,
 * and maintains consistent seat counting (Active Capacity = pending + approved).
 */
const applyEvent = async (req, res) => {
  try {
    const { eventId } = req.body;

    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required." });
    }

    // 1. Check if volunteer has already applied
    const existingApplication = await Application.findOne({
      volunteerId: req.user._id,
      eventId
    });

    if (existingApplication) {
      if (existingApplication.status === "pending") {
        return res.status(400).json({ message: "You already have a pending application for this event." });
      }
      if (existingApplication.status === "approved") {
        return res.status(400).json({ message: "You are already approved to volunteer for this event." });
      }
      if (existingApplication.status === "rejected") {
        return res.status(400).json({
          message: "Your application for this event was previously rejected. Reapplication is not permitted."
        });
      }
    }

    // 2. Concurrency-safe atomic capacity reservation
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: "open",
        $expr: { $lt: ["$registeredCount", "$requiredVolunteers"] }
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      const eventCheck = await Event.findById(eventId);
      if (!eventCheck) {
        return res.status(404).json({ message: "Event Not Found." });
      }
      if (eventCheck.status === "closed") {
        return res.status(400).json({ message: "This event is closed for applications." });
      }
      return res.status(400).json({ message: "No seats available. Event is at full capacity." });
    }

    // 3. Persist the pending application
    let application;
    try {
      application = await Application.create({
        volunteerId: req.user._id,
        eventId,
        status: "pending"
      });
    } catch (createError) {
      // Rollback atomically incremented seat on duplicate-key or other DB error
      await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
      if (createError.code === 11000) {
        return res.status(400).json({ message: "You have already applied for this event." });
      }
      throw createError;
    }

    // 4. Send asynchronous notification email
    const notificationService = require("../services/notificationService");
    try {
      await notificationService.notifyApplicationSubmitted(req.user, updatedEvent);
    } catch (emailError) {
      console.error("Email delivery notification failed for application submission:", emailError.message);
    }

    res.status(201).json({
      message: "Application submitted successfully",
      application
    });
  } catch (error) {
    throw error;
  }
};

const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      volunteerId: req.user._id
    })
      .populate("eventId")
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    throw error;
  }
};

const getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find()
      .populate("volunteerId", "name email phone city")
      .populate("eventId", "title location eventDate status")
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    throw error;
  }
};

/**
 * Review and update application status (Admin only).
 * Releasing capacity when an application is rejected.
 * Prevents already-processed applications from being re-processed.
 */
const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status. Allowed values are 'approved' or 'rejected'."
      });
    }

    const application = await Application.findById(id)
      .populate("volunteerId", "name email")
      .populate("eventId", "title registeredCount requiredVolunteers");

    if (!application) {
      return res.status(404).json({
        message: "Application Not Found"
      });
    }

    if (application.status !== "pending") {
      return res.status(400).json({
        message: `This application has already been processed as '${application.status}' and cannot be modified again.`
      });
    }

    // If rejected, release the reserved seat capacity
    if (status === "rejected" && application.eventId) {
      await Event.findByIdAndUpdate(application.eventId._id, {
        $inc: { registeredCount: -1 }
      });
    }

    // Persist new status
    application.status = status;
    await application.save();

    // Send status notification email
    const notificationService = require("../services/notificationService");
    try {
      if (status === "approved") {
        await notificationService.notifyApplicationApproved(application.volunteerId, application.eventId);
      } else if (status === "rejected") {
        await notificationService.notifyApplicationRejected(application.volunteerId, application.eventId);
      }
    } catch (emailError) {
      console.error(`Email delivery notification failed for application ${status}:`, emailError.message);
    }

    res.json({
      message: `Application ${status} successfully`,
      application
    });
  } catch (error) {
    throw error;
  }
};

const getApplicationStats = async (req, res) => {
  try {
    const applications = await Application.find({
      volunteerId: req.user._id
    });

    const applied = applications.length;
    const approved = applications.filter((app) => app.status === "approved").length;
    const pending = applications.filter((app) => app.status === "pending").length;
    const rejected = applications.filter((app) => app.status === "rejected").length;

    res.json({
      applied,
      approved,
      pending,
      rejected
    });
  } catch (error) {
    throw error;
  }
};

module.exports = {
  applyEvent,
  getMyApplications,
  getAllApplications,
  updateApplicationStatus,
  getApplicationStats
};
