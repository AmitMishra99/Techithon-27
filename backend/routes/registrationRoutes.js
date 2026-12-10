import { Router } from "express";
import {
  createRegistration,
  getMyRegistrations,
} from "../controllers/registrationController.js";
import {
  requireVerifiedEmail,
  verifyFirebaseToken,
} from "../middleware/authMiddleware.js";

const router = Router();

router.get("/my", verifyFirebaseToken, requireVerifiedEmail, getMyRegistrations);
router.post(
  "/:eventId",
  verifyFirebaseToken,
  requireVerifiedEmail,
  createRegistration
);

export default router;
