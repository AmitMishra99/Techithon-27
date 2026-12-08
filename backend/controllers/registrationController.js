import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequiredString(obj, field, maxLen = 160) {
  const raw = obj?.[field];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

function normalizePhone(rawPhone) {
  if (typeof rawPhone !== "string") return null;
  const cleaned = rawPhone.replace(/[\s()-]/g, "").trim();
  if (!PHONE_REGEX.test(cleaned)) return null;
  return cleaned;
}

function normalizeEmail(rawEmail) {
  if (typeof rawEmail !== "string") return null;
  const cleaned = rawEmail.trim().toLowerCase();
  if (cleaned.length > 160 || !EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

export const createRegistration = async (req, res) => {
  try {
    const uid = req.user?.uid;
    const verifiedEmail = normalizeEmail(req.user?.email);

    if (!uid) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!verifiedEmail) {
      return res.status(400).json({
        success: false,
        message: "Verified Firebase account must include a valid email address",
      });
    }

    const { eventId } = req.params;
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const event = await Event.findById(eventId);
    if (!event || !event.isActive) {
      return res.status(404).json({
        success: false,
        message: "Event not found or inactive",
      });
    }

    if (
      event.registrationDeadline &&
      new Date() > new Date(event.registrationDeadline)
    ) {
      return res.status(400).json({
        success: false,
        message: "Registration deadline for this event has passed",
      });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration payload",
      });
    }

    const teamName = readRequiredString(req.body, "teamName", 120);
    if (!teamName) {
      return res.status(400).json({
        success: false,
        message: "Team name is required",
      });
    }

    const rawLeader = req.body.leader;
    if (!isPlainObject(rawLeader)) {
      return res.status(400).json({
        success: false,
        message: "Leader details are required",
      });
    }

    const leaderName = readRequiredString(rawLeader, "name", 120);
    const leaderPhone = normalizePhone(rawLeader.phone);
    const leaderCollegeName = readRequiredString(rawLeader, "collegeName", 200);
    const leaderBranch = readRequiredString(rawLeader, "branch", 120);
    const leaderYear = readRequiredString(rawLeader, "year", 60);

    if (!leaderName || !leaderCollegeName || !leaderBranch || !leaderYear) {
      return res.status(400).json({
        success: false,
        message:
          "Leader name, collegeName, branch, and year are required",
      });
    }

    if (!leaderPhone) {
      return res.status(400).json({
        success: false,
        message: "Leader phone number must be a valid 10 to 15 digit number",
      });
    }

    const rawMembers =
      req.body.members === undefined ? [] : req.body.members;
    if (!Array.isArray(rawMembers)) {
      return res.status(400).json({
        success: false,
        message: "Members must be an array",
      });
    }

    const teamSize = 1 + rawMembers.length;

    if (event.registrationType === "individual") {
      if (rawMembers.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Individual events cannot include additional team members",
        });
      }
    } else if (event.registrationType === "team") {
      if (teamSize < event.minTeamSize) {
        return res.status(400).json({
          success: false,
          message: `Team size must be at least ${event.minTeamSize} (including team leader)`,
        });
      }
      if (teamSize > event.maxTeamSize) {
        return res.status(400).json({
          success: false,
          message: `Team size cannot exceed ${event.maxTeamSize} (including team leader)`,
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: "Unsupported event registration type",
      });
    }

    const seenEmails = new Set([verifiedEmail]);
    const sanitizedMembers = [];

    for (let i = 0; i < rawMembers.length; i += 1) {
      const rawMember = rawMembers[i];
      if (!isPlainObject(rawMember)) {
        return res.status(400).json({
          success: false,
          message: `Member #${i + 1} must be a valid object`,
        });
      }

      const memberName = readRequiredString(rawMember, "name", 120);
      const memberEmail = normalizeEmail(rawMember.email);
      const memberPhone = normalizePhone(rawMember.phone);
      const memberCollegeName = readRequiredString(rawMember, "collegeName", 200);
      const memberBranch = readRequiredString(rawMember, "branch", 120);
      const memberYear = readRequiredString(rawMember, "year", 60);

      if (
        !memberName ||
        !memberCollegeName ||
        !memberBranch ||
        !memberYear
      ) {
        return res.status(400).json({
          success: false,
          message: `Member #${i + 1} must include name, collegeName, branch, and year`,
        });
      }

      if (!memberEmail) {
        return res.status(400).json({
          success: false,
          message: `Member #${i + 1} has an invalid email address`,
        });
      }

      if (seenEmails.has(memberEmail)) {
        return res.status(400).json({
          success: false,
          message: `Duplicate email address for member #${i + 1}`,
        });
      }
      seenEmails.add(memberEmail);

      if (!memberPhone) {
        return res.status(400).json({
          success: false,
          message: `Member #${i + 1} phone number must be a valid 10 to 15 digit number`,
        });
      }

      sanitizedMembers.push({
        name: memberName,
        email: memberEmail,
        phone: memberPhone,
        collegeName: memberCollegeName,
        branch: memberBranch,
        year: memberYear,
      });
    }

    const existingRegistration = await Registration.findOne({
      eventId: event._id,
      "leader.userId": uid,
    }).select("_id");

    if (existingRegistration) {
      return res.status(409).json({
        success: false,
        message: "You have already registered for this event",
      });
    }

    const registration = await Registration.create({
      eventId: event._id,
      teamName,
      leader: {
        userId: uid,
        name: leaderName,
        email: verifiedEmail,
        phone: leaderPhone,
        collegeName: leaderCollegeName,
        branch: leaderBranch,
        year: leaderYear,
      },
      members: sanitizedMembers,
      teamSize,
      registrationStatus: "submitted",
    });

    return res.status(201).json({
      success: true,
      message: "Registration completed successfully",
      registration: {
        registrationId: registration._id,
        eventId: registration.eventId,
        teamName: registration.teamName,
        teamSize: registration.teamSize,
        registrationStatus: registration.registrationStatus,
      },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already registered for this event",
      });
    }

    console.error("Event registration failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to complete event registration",
    });
  }
};
