import { Router } from "express";
import {
  createOrder,
  recordPaymentFailure,
  verifyPayment,
} from "../controllers/paymentController.js";
import { verifyFirebaseToken } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/create-order", verifyFirebaseToken, createOrder);
router.post("/verify", verifyFirebaseToken, verifyPayment);
router.post("/failure", verifyFirebaseToken, recordPaymentFailure);

export default router;
