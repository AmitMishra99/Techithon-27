import { Router } from "express";
import { createRegistration } from "../controllers/registrationController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/:eventId", verifyFirebaseToken, createRegistration);

export default router;
