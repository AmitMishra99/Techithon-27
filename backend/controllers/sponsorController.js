import {
  isCloudinaryConfigured,
  uploadSponsorLogoBuffer,
} from "../config/cloudinary.js";
import Sponsor from "../models/Sponsor.js";
import User from "../models/User.js";

const ALLOWED_ACCENTS = new Set(["primary", "secondary", "tertiary"]);

function toSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidImageBuffer(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return false;
  }

  if (mimetype === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimetype === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimetype === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  if (mimetype === "image/svg+xml") {
    const snippet = buffer.subarray(0, 4096).toString("utf8").toLowerCase();
    if (!snippet.includes("<svg")) {
      return false;
    }
    if (snippet.includes("<script") || /\son\w+\s*=/.test(snippet)) {
      return false;
    }
    return true;
  }

  return false;
}

export function createSponsorController(overrides = {}) {
  const SponsorModel = overrides.SponsorModel || Sponsor;
  const UserModel = overrides.UserModel || User;
  const checkCloudinary =
    overrides.isCloudinaryConfigured || isCloudinaryConfigured;
  const uploadBuffer =
    overrides.uploadSponsorLogoBuffer || uploadSponsorLogoBuffer;

  const getActiveSponsors = async (_req, res) => {
    try {
      const sponsors = await SponsorModel.find({ isActive: true })
        .sort({ displayOrder: 1, createdAt: 1 })
        .select("-__v");

      return res.status(200).json({
        success: true,
        count: sponsors.length,
        sponsors,
      });
    } catch (error) {
      console.error("Failed to fetch active sponsors:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch sponsors",
      });
    }
  };

  const createSponsor = async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (req.user?.role !== "admin") {
        const userRecord = await UserModel.findOne({ uid }).select("role");
        if (!userRecord || userRecord.role !== "admin") {
          return res.status(403).json({
            success: false,
            message: "Admin access is required to manage sponsors",
          });
        }
      }

      if (!checkCloudinary()) {
        return res.status(503).json({
          success: false,
          message: "Media storage service is temporarily unavailable",
        });
      }

      const companyName =
        typeof req.body?.companyName === "string"
          ? req.body.companyName.trim()
          : "";
      const partnerType =
        typeof req.body?.partnerType === "string"
          ? req.body.partnerType.trim()
          : "";

      if (!companyName || companyName.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Valid companyName is required (max 120 characters)",
        });
      }

      if (!partnerType || partnerType.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Valid partnerType is required (max 120 characters)",
        });
      }

      if (!req.file?.buffer) {
        return res.status(400).json({
          success: false,
          message: "Sponsor logo image file is required",
        });
      }

      if (!isValidImageBuffer(req.file.buffer, req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: "Uploaded file content does not match an allowed safe image format",
        });
      }

      const accent = ALLOWED_ACCENTS.has(req.body?.accent)
        ? req.body.accent
        : "primary";
      const parsedOrder = Number(req.body?.displayOrder);
      const displayOrder = Number.isFinite(parsedOrder) ? parsedOrder : 0;

      const slugBase = toSlug(companyName) || `sponsor-${Date.now()}`;
      const publicId = `${slugBase}-${Date.now().toString(36)}`;

      const { imageUrl, imagePublicId } = await uploadBuffer(
        req.file.buffer,
        publicId
      );

      const sponsor = await SponsorModel.create({
        slug: publicId,
        companyName,
        partnerType,
        imageUrl,
        imagePublicId,
        accent,
        displayOrder,
        isActive: true,
      });

      return res.status(201).json({
        success: true,
        sponsor,
      });
    } catch (error) {
      console.error("Failed to create sponsor:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to create sponsor",
      });
    }
  };

  return { getActiveSponsors, createSponsor };
}

const defaultSponsorController = createSponsorController();

export const getActiveSponsors = defaultSponsorController.getActiveSponsors;
export const createSponsor = defaultSponsorController.createSponsor;
