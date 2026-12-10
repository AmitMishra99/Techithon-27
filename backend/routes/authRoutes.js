import { Router } from "express";
import {
  getCurrentUser,
  logoutUser,
  syncUser,
} from "../controllers/authController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/sync", verifyFirebaseToken, syncUser);
router.get("/me", verifyFirebaseToken, getCurrentUser);
router.post("/logout", logoutUser);

export default router;
