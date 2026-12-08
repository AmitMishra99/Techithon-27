import { Router } from "express";
import multer from "multer";
import {
  createSponsor,
  getActiveSponsors,
} from "../controllers/sponsorController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error("Only PNG, JPEG, WEBP, or SVG logo images are allowed"));
      return;
    }
    cb(null, true);
  },
});

const handleLogoUpload = (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid image upload",
      });
    }
    return next();
  });
};

const router = Router();

router.get("/", getActiveSponsors);
router.post("/", verifyFirebaseToken, handleLogoUpload, createSponsor);

export default router;
