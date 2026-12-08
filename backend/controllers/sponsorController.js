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

export const getActiveSponsors = async (req, res) => {
  try {
    const sponsors = await Sponsor.find({ isActive: true })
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

export const createSponsor = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const userRecord = await User.findOne({ uid }).select("role");
    if (!userRecord || userRecord.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access is required to manage sponsors",
      });
    }

    if (!isCloudinaryConfigured()) {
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

    const accent = ALLOWED_ACCENTS.has(req.body?.accent)
      ? req.body.accent
      : "primary";
    const parsedOrder = Number(req.body?.displayOrder);
    const displayOrder = Number.isFinite(parsedOrder) ? parsedOrder : 0;

    const slugBase = toSlug(companyName) || `sponsor-${Date.now()}`;
    const publicId = `${slugBase}-${Date.now().toString(36)}`;

    const { imageUrl, imagePublicId } = await uploadSponsorLogoBuffer(
      req.file.buffer,
      publicId
    );

    const sponsor = await Sponsor.create({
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
