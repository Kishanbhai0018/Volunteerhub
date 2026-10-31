const Event = require("../models/Event");
const Application = require("../models/Application");
const calculateSkillMatch = require("../utils/skillMatch");

// API 1 - Create Event (Admin Only)
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      category,
      eventDate,
      image,
      requiredVolunteers,
      requiredSkills
    } = req.body;

    if (!title || !description || !location || !category || !eventDate) {
      return res.status(400).json({
        message: "Title, description, location, category, and event date are required."
      });
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      category,
      eventDate,
      image: image || "",
      requiredVolunteers: Number(requiredVolunteers) || 10,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
      status: "open",
      registeredCount: 0,
      createdBy: req.user._id
    });

    res.status(201).json(event);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
};

// API 3 - Get All Events with Advanced Search + Filters (Public Route)
const getEvents = async (req, res) => {
  try {
    const {
      search,
      category,
      location,
      status,
      page = 1,
      limit = 6
    } = req.query;

    const query = {};

    if (search) {
      query.title = {
        $regex: search,
        $options: "i"
      };
    }

    if (category && category !== "all") {
      query.category = category;
    }

    if (location) {
      query.location = {
        $regex: location,
        $options: "i"
      };
    }

    if (status && status !== "all") {
      query.status = status.toLowerCase();
    }

    const parsedLimit = Math.max(1, Math.min(50, Number(limit) || 6));
    const parsedPage = Math.max(1, Number(page) || 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const events = await Event.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit);

    const total = await Event.countDocuments(query);

    res.json({
      events,
      totalPages: Math.ceil(total / parsedLimit) || 1,
      currentPage: parsedPage,
      totalEvents: total
    });
  } catch (error) {
    throw error;
  }
};

// API 4 - Get Single Event (Public Route)
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event Not Found"
      });
    }

    res.json(event);
  } catch (error) {
    throw error;
  }
};

// API 5 - Update Event (Admin Only)
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event Not Found"
      });
    }

    // Restrict update to allowed fields only
    const allowedFields = [
      "title",
      "description",
      "location",
      "category",
      "eventDate",
      "image",
      "requiredVolunteers",
      "requiredSkills",
      "status"
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.title) updates.title = updates.title.trim();
    if (updates.description) updates.description = updates.description.trim();
    if (updates.location) updates.location = updates.location.trim();
    if (updates.requiredVolunteers !== undefined) {
      updates.requiredVolunteers = Number(updates.requiredVolunteers);
      if (isNaN(updates.requiredVolunteers) || updates.requiredVolunteers < 1) {
        return res.status(400).json({ message: "Required volunteers must be at least 1." });
      }
    }
    if (updates.status) {
      updates.status = updates.status.toLowerCase();
      if (!["open", "closed"].includes(updates.status)) {
        return res.status(400).json({ message: "Status must be either 'open' or 'closed'." });
      }
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(updatedEvent);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
};

// API 6 - Delete Event (Admin Only)
// Safely handles deletion: archives/closes event if applications already reference it
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event Not Found"
      });
    }

    // Check if any applications reference this event
    const applicationCount = await Application.countDocuments({ eventId: event._id });

    if (applicationCount > 0) {
      // Archive / close rather than destroying relational application records
      event.status = "closed";
      await event.save();

      return res.json({
        message: "Event has existing volunteer applications and has been safely closed and archived.",
        archived: true,
        event
      });
    }

    await event.deleteOne();

    res.json({
      message: "Event deleted successfully",
      deleted: true
    });
  } catch (error) {
    throw error;
  }
};

const getRecommendedEvents = async (req, res) => {
  try {
    const events = await Event.find({ status: "open" });

    const recommendations = events.map((event) => {
      const result = calculateSkillMatch(
        req.user.skills || [],
        event.requiredSkills || []
      );

      return {
        ...event.toObject(),
        matchScore: result.score,
        matchedSkills: result.matchedSkills
      };
    });

    recommendations.sort((a, b) => b.matchScore - a.matchScore);

    res.json(recommendations);
  } catch (error) {
    throw error;
  }
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getRecommendedEvents
};
