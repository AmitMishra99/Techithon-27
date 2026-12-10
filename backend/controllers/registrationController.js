import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration, {
  generateRegistrationNumber,
} from "../models/Registration.js";
import { sendRegistrationEmail } from "../utils/sendRegistrationEmail.js";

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

function serializeRegistration(
  registration,
  emailStatusOverride,
  emailDeliveryResultsOverride
) {
  const effectiveEmailStatus =
    emailStatusOverride || registration.emailStatus || "pending";
  const deliveryResults = Array.isArray(emailDeliveryResultsOverride)
    ? emailDeliveryResultsOverride
    : Array.isArray(registration.emailDeliveryResults)
      ? registration.emailDeliveryResults
      : [];

  return {
    registrationId: registration._id,
    registrationNumber: registration.registrationNumber,
    eventId: registration.eventId,
    eventName: registration.eventName,
    eventCategory: registration.eventCategory,
    registrationType: registration.registrationType,
    teamName: registration.teamName,
    teamSize: registration.teamSize,
    registrationFee: registration.registrationFee,
    paymentStatus: registration.paymentStatus,
    razorpayOrderId: registration.razorpayOrderId || "",
    razorpayPaymentId: registration.razorpayPaymentId || "",
    paymentDate: registration.paymentDate || null,
    registrationStatus: registration.registrationStatus,
    emailStatus: effectiveEmailStatus,
    emailDeliveryResults: deliveryResults.map(
      ({ email, role, status, sentAt }) => ({
        email,
        role,
        status,
        sentAt,
      })
    ),
  };
}

function serializeUserRegistrationSummary(registration, participantRole) {
  return {
    registrationId: String(registration._id),
    registrationNumber: registration.registrationNumber,
    eventId: String(registration.eventId),
    eventName: registration.eventName,
    eventCategory: registration.eventCategory,
    registrationType: registration.registrationType,
    teamName: registration.teamName || "",
    teamSize: registration.teamSize,
    registrationFee: registration.registrationFee,
    paymentStatus: registration.paymentStatus,
    razorpayPaymentId: registration.razorpayPaymentId || "",
    paymentDate: registration.paymentDate || null,
    registrationStatus: registration.registrationStatus,
    participantRole,
    createdAt: registration.createdAt || null,
  };
}

export function createRegistrationController(overrides = {}) {
  const deps = {
    EventModel: overrides.EventModel || Event,
    RegistrationModel: overrides.RegistrationModel || Registration,
    generateNumber: overrides.generateNumber || generateRegistrationNumber,
    sendEmail: overrides.sendEmail || sendRegistrationEmail,
    isValidObjectId: overrides.isValidObjectId || mongoose.isValidObjectId,
  };

  const dispatchFreeRegistrationEmail = async (registration) => {
    if (registration.emailStatus === "sent") {
      return {
        emailStatus: "sent",
        emailDeliveryResults: Array.isArray(registration.emailDeliveryResults)
          ? registration.emailDeliveryResults
          : [],
      };
    }

    let emailResult = {
      success: false,
      overallStatus: "failed",
      sentCount: 0,
      failedCount: 0,
      results: [],
    };

    try {
      emailResult = await deps.sendEmail(registration);
    } catch (emailError) {
      console.error(
        `Unexpected error dispatching emails for ${registration.registrationNumber}:`,
        emailError?.message || emailError
      );
    }

    const emailStatus =
      emailResult.overallStatus ||
      (emailResult.success ? "sent" : "failed");
    const emailDeliveryResults = Array.isArray(emailResult.results)
      ? emailResult.results.map((entry) => ({
          email: entry.email,
          role: entry.role,
          status: entry.status === "sent" ? "sent" : "failed",
          sentAt: entry.sentAt || null,
          error: typeof entry.error === "string" ? entry.error : "",
        }))
      : [];

    if (!emailResult.skippedDuplicate) {
      const emailSentAt =
        emailResult.sentCount > 0
          ? new Date()
          : registration.emailSentAt || null;

      try {
        await deps.RegistrationModel.findByIdAndUpdate(registration._id, {
          $set: {
            emailStatus,
            emailSentAt,
            emailDeliveryResults,
          },
        });
      } catch (updateError) {
        console.error(
          `Failed to update emailStatus for ${registration.registrationNumber}:`,
          updateError.message
        );
      }
    }

    return { emailStatus, emailDeliveryResults };
  };

  const createRegistration = async (req, res) => {
    try {
      const uid = req.user?.uid;
      const verifiedEmail = normalizeEmail(req.user?.email);

      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (req.user?.emailVerified === false) {
        return res.status(403).json({
          success: false,
          code: "EMAIL_NOT_VERIFIED",
          message:
            "Please verify your email address before registering for events.",
        });
      }

      if (!verifiedEmail) {
        return res.status(400).json({
          success: false,
          message: "Verified account must include a valid email address",
        });
      }

      const { eventId } = req.params;
      if (!deps.isValidObjectId(eventId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID",
        });
      }

      const event = await deps.EventModel.findById(eventId);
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

      const rawTeamName =
        typeof req.body.teamName === "string" ? req.body.teamName.trim() : "";

      if (event.registrationType === "team" && !rawTeamName) {
        return res.status(400).json({
          success: false,
          message: "Team name is required for team registrations",
        });
      }

      if (rawTeamName.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Team name cannot exceed 120 characters",
        });
      }

      const teamName = rawTeamName;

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

      const registrationFee = Math.max(0, Number(event.registrationFee) || 0);
      const isPaidEvent = registrationFee > 0;
      const leaderPayload = {
        userId: uid,
        name: leaderName,
        email: verifiedEmail,
        phone: leaderPhone,
        collegeName: leaderCollegeName,
        branch: leaderBranch,
        year: leaderYear,
      };

      const existingRegistration = await deps.RegistrationModel.findOne({
        eventId: event._id,
        "leader.userId": uid,
      });

      if (existingRegistration) {
        if (
          existingRegistration.paymentStatus === "paid" ||
          existingRegistration.paymentStatus === "not_applicable"
        ) {
          return res.status(409).json({
            success: false,
            message: "You have already registered for this event",
          });
        }

        // Allow resuming/retrying unpaid paid-event registration without creating duplicates
        const resumedRegistration =
          await deps.RegistrationModel.findOneAndUpdate(
            {
              _id: existingRegistration._id,
              paymentStatus: { $in: ["pending", "failed"] },
            },
            {
              $set: {
                eventName: event.title,
                eventCategory: event.category,
                registrationType: event.registrationType,
                teamName,
                leader: leaderPayload,
                members: sanitizedMembers,
                teamSize,
                registrationFee,
                paymentStatus: isPaidEvent ? "pending" : "not_applicable",
              },
            },
            { new: true }
          );

        if (!resumedRegistration) {
          return res.status(409).json({
            success: false,
            message: "You have already registered for this event",
          });
        }

        if (!isPaidEvent) {
          const { emailStatus, emailDeliveryResults } =
            await dispatchFreeRegistrationEmail(resumedRegistration);

          return res.status(200).json({
            success: true,
            requiresPayment: false,
            resumed: true,
            message: "Registration completed successfully",
            registration: serializeRegistration(
              resumedRegistration,
              emailStatus,
              emailDeliveryResults
            ),
          });
        }

        return res.status(200).json({
          success: true,
          requiresPayment: true,
          resumed: true,
          message: "Registration saved. Please complete payment to confirm.",
          registration: serializeRegistration(resumedRegistration, "pending", []),
        });
      }

      const registrationNumber = await deps.generateNumber();
      const paymentStatus = isPaidEvent ? "pending" : "not_applicable";

      const registration = await deps.RegistrationModel.create({
        registrationNumber,
        eventId: event._id,
        eventName: event.title,
        eventCategory: event.category,
        registrationType: event.registrationType,
        teamName,
        leader: leaderPayload,
        members: sanitizedMembers,
        teamSize,
        registrationFee,
        paymentStatus,
        registrationStatus: "submitted",
        emailStatus: "pending",
      });

      if (isPaidEvent) {
        return res.status(201).json({
          success: true,
          requiresPayment: true,
          message: "Registration saved. Please complete payment to confirm.",
          registration: serializeRegistration(registration, "pending", []),
        });
      }

      const { emailStatus, emailDeliveryResults } =
        await dispatchFreeRegistrationEmail(registration);

      const statusMessage =
        emailStatus === "sent"
          ? "Registration completed successfully"
          : emailStatus === "partial"
            ? "Registration completed; confirmation email sent to some participants"
            : "Registration completed, but confirmation email could not be sent";

      return res.status(201).json({
        success: true,
        requiresPayment: false,
        message: statusMessage,
        registration: serializeRegistration(
          registration,
          emailStatus,
          emailDeliveryResults
        ),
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

  const getMyRegistrations = async (req, res) => {
    try {
      const uid = req.user?.uid;
      const verifiedEmail = normalizeEmail(req.user?.email);

      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const filter = verifiedEmail
        ? {
            $or: [
              { "leader.userId": uid },
              {
                "members.email": verifiedEmail,
                paymentStatus: { $in: ["paid", "not_applicable"] },
              },
            ],
          }
        : { "leader.userId": uid };

      const query = deps.RegistrationModel.find(filter);
      const sortedRows =
        query && typeof query.sort === "function"
          ? await query.sort({ createdAt: -1 })
          : await query;

      const rows = Array.isArray(sortedRows) ? sortedRows : [];
      const registrations = rows.map((reg) => {
        const participantRole =
          reg.leader?.userId === uid ? "leader" : "member";
        return serializeUserRegistrationSummary(reg, participantRole);
      });

      return res.status(200).json({
        success: true,
        count: registrations.length,
        registrations,
      });
    } catch (error) {
      console.error("Failed to fetch user registrations:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to load your registrations",
      });
    }
  };

  return { createRegistration, getMyRegistrations };
}

const defaultRegistrationController = createRegistrationController();

export const createRegistration = defaultRegistrationController.createRegistration;
export const getMyRegistrations = defaultRegistrationController.getMyRegistrations;
