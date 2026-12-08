import { Router } from "express";
import { syncFirebaseUser } from "../controllers/authController.js";
import { verifyFirebaseToken } from "../middleware/auth.js";

const router = Router();

router.post("/sync", verifyFirebaseToken, syncFirebaseUser);

export default router;
