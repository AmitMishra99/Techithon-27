import { Router } from "express";
import {
  createOrder,
  recordPaymentFailure,
  verifyPayment,
} from "../controllers/paymentController.js";
import {
  requireVerifiedEmail,
  verifyFirebaseToken,
} from "../middleware/authMiddleware.js";

const router = Router();

router.post(
  "/create-order",
  verifyFirebaseToken,
  requireVerifiedEmail,
  createOrder
);
router.post("/verify", verifyFirebaseToken, requireVerifiedEmail, verifyPayment);
router.post(
  "/failure",
  verifyFirebaseToken,
  requireVerifiedEmail,
  recordPaymentFailure
);

export default router;
