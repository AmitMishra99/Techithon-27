import mongoose from "mongoose";
import Event from "../models/Event.js";

export const getActiveEvents = async (req, res) => {
  try {
    const events = await Event.find({ isActive: true })
      .sort({ registrationDeadline: 1, createdAt: 1 })
      .select("-__v");

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Failed to fetch active events:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch events",
    });
  }
};

export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const event = await Event.findOne({ _id: id, isActive: true }).select("-__v");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found or inactive",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("Failed to fetch event details:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch event details",
    });
  }
};
