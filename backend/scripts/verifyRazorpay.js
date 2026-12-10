import "dotenv/config";
import {
  getRazorpayClient,
  getRazorpayDiagnostics,
  getRazorpayKeySecret,
  normalizeRazorpayApiError,
  verifyRazorpayConnection,
  verifyRazorpayPaymentSignature,
} from "../config/razorpay.js";
import crypto from "crypto";

async function run() {
  const shouldCreateTestOrder = process.argv.includes("--test-order");
  const diagnostics = getRazorpayDiagnostics();

  console.log("Razorpay configuration diagnostics:", {
    configured: diagnostics.configured,
    webhookConfigured: diagnostics.webhookConfigured,
    mode: diagnostics.mode,
    keyIdMasked: diagnostics.keyIdMasked,
    issues: diagnostics.issues,
  });

  const verification = await verifyRazorpayConnection({ checkLiveApi: true });
  if (!verification.ok) {
    process.exitCode = 1;
    return;
  }

  if (shouldCreateTestOrder) {
    if (diagnostics.mode !== "test") {
      console.error(
        "Refusing --test-order because Razorpay is not in TEST MODE (rzp_test_*)."
      );
      process.exitCode = 1;
      return;
    }

    const client = getRazorpayClient();
    try {
      const order = await client.orders.create({
        amount: 10000,
        currency: "INR",
        receipt: `diag-${Date.now()}`.slice(0, 40),
        notes: { purpose: "techithon_test_mode_diagnostic" },
      });

      const syntheticPaymentId = `pay_diag_${Date.now()}`;
      const signature = crypto
        .createHmac("sha256", getRazorpayKeySecret())
        .update(`${order.id}|${syntheticPaymentId}`)
        .digest("hex");
      const signatureValid = verifyRazorpayPaymentSignature({
        orderId: order.id,
        paymentId: syntheticPaymentId,
        signature,
      });

      console.log("Razorpay Test Mode order creation & HMAC verification passed:", {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        signatureValid,
      });
    } catch (error) {
      const apiError = normalizeRazorpayApiError(error);
      console.error("Razorpay Test Mode --test-order failed:", apiError);
      process.exitCode = 1;
    }
  }
}

void run();
