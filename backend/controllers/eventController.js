import mongoose from "mongoose";
import Event from "../models/Event.js";

export function createEventController(overrides = {}) {
  const EventModel = overrides.EventModel || Event;
  const isValidObjectId = overrides.isValidObjectId || mongoose.isValidObjectId;

  const getActiveEvents = async (_req, res) => {
    try {
      const events = await EventModel.find({ isActive: true })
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

  const getEventById = async (req, res) => {
    try {
      const { id } = req.params;

      if (!isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID",
        });
      }

      const event = await EventModel.findOne({ _id: id, isActive: true }).select(
        "-__v"
      );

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

  return { getActiveEvents, getEventById };
}

const defaultEventController = createEventController();

export const getActiveEvents = defaultEventController.getActiveEvents;
export const getEventById = defaultEventController.getEventById;
