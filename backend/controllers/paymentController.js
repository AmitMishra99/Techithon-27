import crypto from "crypto";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Payment from "../models/Payment.js";
import Registration from "../models/Registration.js";
import {
  getRazorpayClient,
  getRazorpayDiagnostics,
  getRazorpayKeyId,
  isRazorpayConfigured,
  isRazorpayWebhookConfigured,
  normalizeRazorpayApiError,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../config/razorpay.js";
import { sendRegistrationEmail } from "../utils/sendRegistrationEmail.js";

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonEmptyString(value, maxLen = 200) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return "";
  return trimmed;
}

function formatRegistrationResponse(registration, emailStatusOverride) {
  const effectiveEmailStatus =
    emailStatusOverride || registration.emailStatus || "pending";
  const deliveryResults = Array.isArray(registration.emailDeliveryResults)
    ? registration.emailDeliveryResults
    : [];

  return {
    registrationId: registration._id,
    registrationNumber: registration.registrationNumber,
    eventId: registration.eventId,
    eventName: registration.eventName,
    eventCategory: registration.eventCategory,
    registrationType: registration.registrationType,
    teamName: registration.teamName,
    teamSize: registration.teamSize,
    registrationFee: registration.registrationFee,
    paymentStatus: registration.paymentStatus,
    razorpayOrderId: registration.razorpayOrderId || "",
    razorpayPaymentId: registration.razorpayPaymentId || "",
    paymentDate: registration.paymentDate || null,
    registrationStatus: registration.registrationStatus,
    emailStatus: effectiveEmailStatus,
    emailDeliveryResults: deliveryResults.map(
      ({ email, role, status, sentAt }) => ({
        email,
        role,
        status,
        sentAt,
      })
    ),
  };
}

function formatPaymentResponse(payment) {
  return {
    paymentRecordId: payment._id,
    registrationId: payment.registrationId,
    razorpayOrderId: payment.razorpayOrderId,
    razorpayPaymentId: payment.razorpayPaymentId || "",
    amount: payment.amount,
    currency: payment.currency,
    paymentStatus: payment.paymentStatus,
    paymentDate: payment.paymentDate || null,
  };
}

export function createPaymentController(overrides = {}) {
  const deps = {
    EventModel: overrides.EventModel || Event,
    PaymentModel: overrides.PaymentModel || Payment,
    RegistrationModel: overrides.RegistrationModel || Registration,
    getClient: overrides.getClient || getRazorpayClient,
    getDiagnostics: overrides.getDiagnostics || getRazorpayDiagnostics,
    getKeyId: overrides.getKeyId || getRazorpayKeyId,
    isConfigured: overrides.isConfigured || isRazorpayConfigured,
    isWebhookConfigured:
      overrides.isWebhookConfigured || isRazorpayWebhookConfigured,
    verifySignature:
      overrides.verifySignature || verifyRazorpayPaymentSignature,
    verifyWebhookSignature:
      overrides.verifyWebhookSignature || verifyRazorpayWebhookSignature,
    sendEmail: overrides.sendEmail || sendRegistrationEmail,
    isValidObjectId: overrides.isValidObjectId || mongoose.isValidObjectId,
  };

  async function finalizeSuccessfulPayment({
    registrationId,
    paymentRecordId,
    orderId,
    paymentId,
    signature = "",
    method = "",
    eventKey = "",
  }) {
    const now = new Date();

    const paymentUpdate = {
      razorpayPaymentId: paymentId,
      paymentStatus: "paid",
      paymentDate: now,
      failureCode: "",
      failureDescription: "",
    };
    if (signature) {
      paymentUpdate.razorpaySignature = signature;
    }
    if (method) {
      paymentUpdate.method = method;
    }

    const paymentUpdateOp = { $set: paymentUpdate };
    if (eventKey) {
      paymentUpdateOp.$addToSet = { webhookEventsProcessed: eventKey };
    }

    const updatedPayment = await deps.PaymentModel.findOneAndUpdate(
      { _id: paymentRecordId, paymentStatus: { $ne: "paid" } },
      paymentUpdateOp,
      { returnDocument: "after" }
    );

    if (!updatedPayment && eventKey) {
      await deps.PaymentModel.findByIdAndUpdate(paymentRecordId, {
        $addToSet: { webhookEventsProcessed: eventKey },
      });
    }

    const newlyPaidRegistration = await deps.RegistrationModel.findOneAndUpdate(
      { _id: registrationId, paymentStatus: { $ne: "paid" } },
      {
        $set: {
          paymentStatus: "paid",
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          paymentDate: now,
        },
      },
      { returnDocument: "after" }
    );

    if (!newlyPaidRegistration) {
      const existingRegistration =
        await deps.RegistrationModel.findById(registrationId);
      const existingPayment = await deps.PaymentModel.findById(paymentRecordId);
      return {
        alreadyProcessed: true,
        registration: existingRegistration,
        payment: existingPayment,
        emailDispatched: false,
      };
    }

    if (newlyPaidRegistration.emailStatus === "sent") {
      const latestPayment =
        updatedPayment || (await deps.PaymentModel.findById(paymentRecordId));
      return {
        alreadyProcessed: false,
        registration: newlyPaidRegistration,
        payment: latestPayment,
        emailDispatched: false,
        emailStatus: "sent",
      };
    }

    let emailResult = {
      success: false,
      overallStatus: "failed",
      sentCount: 0,
      failedCount: 0,
      results: [],
    };

    try {
      emailResult = await deps.sendEmail(newlyPaidRegistration);
    } catch (emailError) {
      console.error(
        `Unexpected error dispatching confirmation emails for ${newlyPaidRegistration.registrationNumber}:`,
        emailError?.message || emailError
      );
    }

    const emailStatus =
      emailResult.overallStatus ||
      (emailResult.success ? "sent" : "failed");
    const emailSentAt =
      emailResult.sentCount > 0
        ? new Date()
        : newlyPaidRegistration.emailSentAt || null;
    const emailDeliveryResults = Array.isArray(emailResult.results)
      ? emailResult.results.map((entry) => ({
          email: entry.email,
          role: entry.role,
          status: entry.status === "sent" ? "sent" : "failed",
          sentAt: entry.sentAt || null,
          error: typeof entry.error === "string" ? entry.error : "",
        }))
      : [];

    let finalizedRegistration = newlyPaidRegistration;
    if (!emailResult.skippedDuplicate) {
      try {
        finalizedRegistration =
          (await deps.RegistrationModel.findByIdAndUpdate(
            newlyPaidRegistration._id,
            {
              $set: {
                emailStatus,
                emailSentAt,
                emailDeliveryResults,
              },
            },
            { returnDocument: "after" }
          )) || newlyPaidRegistration;
      } catch (updateError) {
        console.error(
          `Failed to update emailStatus for ${newlyPaidRegistration.registrationNumber}:`,
          updateError?.message || updateError
        );
      }
    }

    const latestPayment =
      updatedPayment || (await deps.PaymentModel.findById(paymentRecordId));

    return {
      alreadyProcessed: false,
      registration: finalizedRegistration,
      payment: latestPayment,
      emailDispatched: !emailResult.skippedDuplicate,
      emailStatus,
    };
  }

  const createOrder = async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (!isPlainObject(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment order request",
        });
      }

      const registrationId = readNonEmptyString(req.body.registrationId, 64);
      if (!registrationId || !deps.isValidObjectId(registrationId)) {
        return res.status(400).json({
          success: false,
          message: "Valid registrationId is required",
        });
      }

      const registration = await deps.RegistrationModel.findById(registrationId);
      if (!registration) {
        return res.status(404).json({
          success: false,
          message: "Registration not found",
        });
      }

      if (registration.leader?.userId !== uid) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to pay for this registration",
        });
      }

      if (registration.paymentStatus === "paid") {
        return res.status(409).json({
          success: false,
          message: "Payment has already been completed for this registration",
        });
      }

      const event = await deps.EventModel.findById(registration.eventId);
      if (!event || !event.isActive) {
        return res.status(404).json({
          success: false,
          message: "Event not found or no longer active",
        });
      }

      if (
        event.registrationDeadline &&
        new Date() > new Date(event.registrationDeadline)
      ) {
        return res.status(400).json({
          success: false,
          message: "Registration deadline for this event has passed",
        });
      }

      const authoritativeFee = Math.max(0, Number(event.registrationFee) || 0);
      if (authoritativeFee <= 0) {
        return res.status(400).json({
          success: false,
          message: "This event is free and does not require payment",
        });
      }

      if (!deps.isConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Payment service is temporarily unavailable",
        });
      }

      const razorpayClient = deps.getClient();
      const keyId = deps.getKeyId();
      if (!razorpayClient || !keyId) {
        return res.status(503).json({
          success: false,
          message: "Payment service is temporarily unavailable",
        });
      }

      const amountPaise = Math.round(authoritativeFee * 100);
      if (amountPaise < 100) {
        return res.status(400).json({
          success: false,
          message: "Order amount must be at least ₹1 for online payment",
        });
      }

      const uniqueSuffix = `${Date.now().toString(36)}-${crypto
        .randomBytes(2)
        .toString("hex")}`;
      const receipt = `${registration.registrationNumber}-${uniqueSuffix}`.slice(
        0,
        40
      );

      let razorpayOrder;
      try {
        razorpayOrder = await razorpayClient.orders.create({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: {
            registrationId: String(registration._id),
            registrationNumber: registration.registrationNumber,
            eventId: String(event._id),
          },
        });
      } catch (razorpayRawError) {
        const apiError = normalizeRazorpayApiError(razorpayRawError);
        const diagnostics = deps.getDiagnostics();
        console.error("Razorpay create-order API error:", {
          statusCode: apiError.statusCode,
          code: apiError.code,
          description: apiError.description,
          reason: apiError.reason || undefined,
          source: apiError.source || undefined,
          step: apiError.step || undefined,
          field: apiError.field || undefined,
          mode: diagnostics.mode,
          keyIdMasked: diagnostics.keyIdMasked,
          configIssues:
            diagnostics.issues.length > 0 ? diagnostics.issues : undefined,
          probableCause: apiError.probableCause || undefined,
        });

        if (apiError.isAuthOrAccessError) {
          return res.status(502).json({
            success: false,
            code: apiError.isAccessDenied
              ? "RAZORPAY_ACCESS_DENIED"
              : "RAZORPAY_AUTH_FAILED",
            message: apiError.isAccessDenied
              ? "Payment gateway denied order creation (Access Denied). Please contact the organizers or check Razorpay Test Mode account permissions and IP whitelisting."
              : "Payment gateway authentication failed. Please contact the organizers or verify Razorpay Test Mode credentials.",
          });
        }

        if (apiError.statusCode === 400) {
          return res.status(400).json({
            success: false,
            code: apiError.code || "RAZORPAY_BAD_REQUEST",
            message:
              apiError.description ||
              "Invalid payment order request parameters.",
          });
        }

        return res.status(502).json({
          success: false,
          code: "RAZORPAY_UPSTREAM_ERROR",
          message: "Unable to initiate payment right now. Please try again.",
        });
      }

      if (!razorpayOrder?.id) {
        console.error("Razorpay create-order returned response without order id");
        return res.status(502).json({
          success: false,
          code: "RAZORPAY_INVALID_RESPONSE",
          message: "Unable to initiate payment right now. Please try again.",
        });
      }

      await deps.PaymentModel.create({
        registrationId: registration._id,
        eventId: event._id,
        userId: uid,
        razorpayOrderId: razorpayOrder.id,
        amount: authoritativeFee,
        amountPaise,
        currency: "INR",
        paymentStatus: "pending",
      });

      const updatedRegistration =
        (await deps.RegistrationModel.findOneAndUpdate(
          { _id: registration._id, paymentStatus: { $ne: "paid" } },
          {
            $set: {
              registrationFee: authoritativeFee,
              razorpayOrderId: razorpayOrder.id,
              paymentStatus: "pending",
            },
          },
          { returnDocument: "after" }
        )) || registration;

      return res.status(201).json({
        success: true,
        order: {
          orderId: razorpayOrder.id,
          amount: authoritativeFee,
          amountPaise,
          currency: "INR",
          keyId,
        },
        registration: formatRegistrationResponse(updatedRegistration),
      });
    } catch (error) {
      const apiError = normalizeRazorpayApiError(error);
      console.error("Failed to create payment order:", apiError.description);
      return res.status(500).json({
        success: false,
        message: "Unable to initiate payment right now. Please try again.",
      });
    }
  };

  const verifyPayment = async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (!isPlainObject(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment verification payload",
        });
      }

      const registrationId = readNonEmptyString(req.body.registrationId, 64);
      const orderId = readNonEmptyString(req.body.razorpay_order_id, 128);
      const paymentId = readNonEmptyString(req.body.razorpay_payment_id, 128);
      const signature = readNonEmptyString(req.body.razorpay_signature, 256);

      if (
        !registrationId ||
        !deps.isValidObjectId(registrationId) ||
        !orderId ||
        !paymentId ||
        !signature
      ) {
        return res.status(400).json({
          success: false,
          message: "Missing required payment verification parameters",
        });
      }

      if (!deps.isConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Payment verification service is temporarily unavailable",
        });
      }

      const registration = await deps.RegistrationModel.findById(registrationId);
      if (!registration) {
        return res.status(404).json({
          success: false,
          message: "Registration not found",
        });
      }

      if (registration.leader?.userId !== uid) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to verify this payment",
        });
      }

      const paymentRecord = await deps.PaymentModel.findOne({
        razorpayOrderId: orderId,
        registrationId: registration._id,
      });

      if (!paymentRecord) {
        return res.status(404).json({
          success: false,
          message: "Payment order not found for this registration",
        });
      }

      const isSignatureValid = deps.verifySignature({
        orderId,
        paymentId,
        signature,
      });

      if (!isSignatureValid) {
        await deps.PaymentModel.findOneAndUpdate(
          { _id: paymentRecord._id, paymentStatus: "pending" },
          {
            $set: {
              paymentStatus: "failed",
              failureCode: "INVALID_SIGNATURE",
              failureDescription: "Payment signature verification failed",
            },
          }
        );

        await deps.RegistrationModel.findOneAndUpdate(
          { _id: registration._id, paymentStatus: "pending" },
          { $set: { paymentStatus: "failed" } }
        );

        return res.status(400).json({
          success: false,
          message: "Payment verification failed. Please retry payment.",
        });
      }

      const duplicatePayment = await deps.PaymentModel.findOne({
        razorpayPaymentId: paymentId,
        _id: { $ne: paymentRecord._id },
      }).select("_id");

      if (duplicatePayment) {
        return res.status(409).json({
          success: false,
          message: "This payment has already been processed",
        });
      }

      if (
        paymentRecord.paymentStatus === "paid" &&
        paymentRecord.razorpayPaymentId &&
        paymentRecord.razorpayPaymentId !== paymentId
      ) {
        return res.status(409).json({
          success: false,
          message: "This order has already been completed with another payment",
        });
      }

      if (
        paymentRecord.paymentStatus === "paid" &&
        registration.paymentStatus === "paid"
      ) {
        return res.status(200).json({
          success: true,
          alreadyVerified: true,
          message: "Payment verified and registration confirmed",
          registration: formatRegistrationResponse(registration),
          payment: formatPaymentResponse(paymentRecord),
        });
      }

      const result = await finalizeSuccessfulPayment({
        registrationId: registration._id,
        paymentRecordId: paymentRecord._id,
        orderId,
        paymentId,
        signature,
      });

      return res.status(200).json({
        success: true,
        alreadyVerified: result.alreadyProcessed,
        message: "Payment verified and registration confirmed",
        registration: formatRegistrationResponse(
          result.registration,
          result.emailStatus
        ),
        payment: formatPaymentResponse(result.payment),
      });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "This payment has already been processed",
        });
      }

      console.error("Payment verification error:", error?.message || error);
      return res.status(500).json({
        success: false,
        message: "Unable to verify payment right now",
      });
    }
  };

  const recordPaymentFailure = async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (!isPlainObject(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Invalid request payload",
        });
      }

      const registrationId = readNonEmptyString(req.body.registrationId, 64);
      if (!registrationId || !deps.isValidObjectId(registrationId)) {
        return res.status(400).json({
          success: false,
          message: "Valid registrationId is required",
        });
      }

      const registration = await deps.RegistrationModel.findById(registrationId);
      if (!registration) {
        return res.status(404).json({
          success: false,
          message: "Registration not found",
        });
      }

      if (registration.leader?.userId !== uid) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (registration.paymentStatus === "paid") {
        return res.status(200).json({
          success: true,
          alreadyPaid: true,
          message: "Registration payment has already been completed",
          registration: formatRegistrationResponse(registration),
        });
      }

      const orderId = readNonEmptyString(req.body.razorpayOrderId, 128);
      const failureCode = readNonEmptyString(req.body.code, 80) || "PAYMENT_FAILED";
      const failureDescription =
        readNonEmptyString(req.body.reason, 240) ||
        "Payment was not completed";

      if (orderId) {
        await deps.PaymentModel.findOneAndUpdate(
          {
            razorpayOrderId: orderId,
            registrationId: registration._id,
            paymentStatus: "pending",
          },
          {
            $set: {
              paymentStatus: "failed",
              failureCode,
              failureDescription,
            },
          }
        );
      }

      const updatedRegistration =
        (await deps.RegistrationModel.findOneAndUpdate(
          { _id: registration._id, paymentStatus: "pending" },
          { $set: { paymentStatus: "failed" } },
          { returnDocument: "after" }
        )) || registration;

      return res.status(200).json({
        success: true,
        canRetry: true,
        message: "Payment was not completed. You can retry payment anytime.",
        registration: formatRegistrationResponse(updatedRegistration),
      });
    } catch (error) {
      console.error("Failed to record payment failure:", error?.message || error);
      return res.status(500).json({
        success: false,
        message: "Unable to update payment status",
      });
    }
  };

  const handleWebhook = async (req, res) => {
    try {
      if (!deps.isWebhookConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Webhook verification is not configured",
        });
      }

      const rawSignature = req.headers["x-razorpay-signature"];
      const signature =
        typeof rawSignature === "string" ? rawSignature.trim() : "";

      if (
        !signature ||
        !deps.verifyWebhookSignature({
          rawBody: req.body,
          signature,
        })
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid webhook signature",
        });
      }

      let payload;
      try {
        const rawText = Buffer.isBuffer(req.body)
          ? req.body.toString("utf8")
          : typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body || {});
        payload = JSON.parse(rawText);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid webhook JSON payload",
        });
      }

      const eventName = readNonEmptyString(payload?.event, 80);
      const paymentEntity = payload?.payload?.payment?.entity;
      const orderEntity = payload?.payload?.order?.entity;

      const orderId = readNonEmptyString(
        paymentEntity?.order_id || orderEntity?.id,
        128
      );
      const paymentId = readNonEmptyString(paymentEntity?.id, 128);
      const method = readNonEmptyString(paymentEntity?.method, 60);

      if (!orderId) {
        return res.status(200).json({ received: true, ignored: true });
      }

      const eventKey = `${eventName}:${paymentId || orderId}`;
      const paymentRecord = await deps.PaymentModel.findOne({
        razorpayOrderId: orderId,
      });

      if (!paymentRecord) {
        return res.status(200).json({ received: true, ignored: true });
      }

      if (eventName === "payment.captured" || eventName === "order.paid") {
        if (!paymentId) {
          return res.status(200).json({ received: true, ignored: true });
        }

        const reportedCurrency = readNonEmptyString(
          paymentEntity?.currency ?? orderEntity?.currency,
          12
        ).toUpperCase();
        if (reportedCurrency && reportedCurrency !== paymentRecord.currency) {
          console.error(
            `Webhook currency mismatch for order ${orderId}: expected ${paymentRecord.currency}, received ${reportedCurrency}`
          );
          return res.status(400).json({
            success: false,
            message: "Webhook payment currency mismatch",
          });
        }

        const reportedAmountPaise = Number(
          paymentEntity?.amount ?? orderEntity?.amount_paid
        );
        if (
          Number.isFinite(reportedAmountPaise) &&
          reportedAmountPaise > 0 &&
          reportedAmountPaise !== paymentRecord.amountPaise
        ) {
          console.error(
            `Webhook amount mismatch for order ${orderId}: expected ${paymentRecord.amountPaise}, received ${reportedAmountPaise}`
          );
          return res.status(400).json({
            success: false,
            message: "Webhook payment amount mismatch",
          });
        }

        if (
          paymentRecord.paymentStatus === "paid" &&
          Array.isArray(paymentRecord.webhookEventsProcessed) &&
          paymentRecord.webhookEventsProcessed.includes(eventKey)
        ) {
          return res.status(200).json({ received: true, duplicate: true });
        }

        const result = await finalizeSuccessfulPayment({
          registrationId: paymentRecord.registrationId,
          paymentRecordId: paymentRecord._id,
          orderId,
          paymentId,
          method,
          eventKey,
        });

        return res.status(200).json({
          received: true,
          duplicate: result.alreadyProcessed,
        });
      }

      if (eventName === "payment.failed") {
        if (
          Array.isArray(paymentRecord.webhookEventsProcessed) &&
          paymentRecord.webhookEventsProcessed.includes(eventKey)
        ) {
          return res.status(200).json({ received: true, duplicate: true });
        }

        const failureCode =
          readNonEmptyString(paymentEntity?.error_code, 80) ||
          "WEBHOOK_PAYMENT_FAILED";
        const failureDescription =
          readNonEmptyString(paymentEntity?.error_description, 240) ||
          "Payment failed";

        await deps.PaymentModel.findOneAndUpdate(
          { _id: paymentRecord._id, paymentStatus: "pending" },
          {
            $set: {
              paymentStatus: "failed",
              failureCode,
              failureDescription,
            },
            $addToSet: { webhookEventsProcessed: eventKey },
          }
        );

        await deps.RegistrationModel.findOneAndUpdate(
          {
            _id: paymentRecord.registrationId,
            paymentStatus: "pending",
            razorpayOrderId: orderId,
          },
          { $set: { paymentStatus: "failed" } }
        );

        return res.status(200).json({ received: true });
      }

      return res.status(200).json({ received: true, ignored: true });
    } catch (error) {
      console.error("Razorpay webhook processing error:", error?.message || error);
      return res.status(500).json({
        success: false,
        message: "Webhook processing failed",
      });
    }
  };

  return {
    createOrder,
    verifyPayment,
    recordPaymentFailure,
    handleWebhook,
  };
}

const defaultController = createPaymentController();

export const createOrder = defaultController.createOrder;
export const verifyPayment = defaultController.verifyPayment;
export const recordPaymentFailure = defaultController.recordPaymentFailure;
export const handleWebhook = defaultController.handleWebhook;
