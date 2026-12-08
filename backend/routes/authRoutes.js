import { Router } from "express";
import { getCurrentUser, syncUser } from "../controllers/authController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/sync", verifyFirebaseToken, syncUser);
router.get("/me", verifyFirebaseToken, getCurrentUser);

export default router;
