import { Router } from "express";
import {
  createRegistration,
  getMyRegistrations,
} from "../controllers/registrationController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/my", verifyFirebaseToken, getMyRegistrations);
router.post("/:eventId", verifyFirebaseToken, createRegistration);

export default router;
