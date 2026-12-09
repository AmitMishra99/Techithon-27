import crypto from "crypto";
import Razorpay from "razorpay";

let cachedRazorpayClient = null;
let cachedKeySignature = "";

function readRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";

  return { keyId, keySecret, webhookSecret };
}

export const getRazorpayKeyId = () => readRazorpayConfig().keyId;

export const getRazorpayKeySecret = () => readRazorpayConfig().keySecret;

export const getRazorpayWebhookSecret = () =>
  readRazorpayConfig().webhookSecret;

export const isRazorpayConfigured = () => {
  const { keyId, keySecret } = readRazorpayConfig();
  return Boolean(keyId && keySecret);
};

export const isRazorpayWebhookConfigured = () =>
  Boolean(readRazorpayConfig().webhookSecret);

export const getRazorpayClient = () => {
  const { keyId, keySecret } = readRazorpayConfig();
  if (!keyId || !keySecret) {
    return null;
  }

  const nextSignature = `${keyId}:${keySecret.length}`;
  if (!cachedRazorpayClient || cachedKeySignature !== nextSignature) {
    cachedRazorpayClient = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    cachedKeySignature = nextSignature;
  }

  return cachedRazorpayClient;
};

function timingSafeHexEqual(expectedHex, providedHex) {
  if (
    typeof expectedHex !== "string" ||
    typeof providedHex !== "string" ||
    !expectedHex ||
    !providedHex
  ) {
    return false;
  }

  const normalizedProvided = providedHex.trim().toLowerCase();
  const normalizedExpected = expectedHex.trim().toLowerCase();

  if (normalizedExpected.length !== normalizedProvided.length) {
    return false;
  }

  const expectedBuf = Buffer.from(normalizedExpected, "utf8");
  const providedBuf = Buffer.from(normalizedProvided, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export const verifyRazorpayPaymentSignature = ({
  orderId,
  paymentId,
  signature,
  keySecret = getRazorpayKeySecret(),
}) => {
  if (
    typeof orderId !== "string" ||
    typeof paymentId !== "string" ||
    typeof signature !== "string" ||
    typeof keySecret !== "string" ||
    !orderId.trim() ||
    !paymentId.trim() ||
    !signature.trim() ||
    !keySecret.trim()
  ) {
    return false;
  }

  const payload = `${orderId.trim()}|${paymentId.trim()}`;
  const expectedSignature = crypto
    .createHmac("sha256", keySecret.trim())
    .update(payload)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, signature);
};

export const verifyRazorpayWebhookSignature = ({
  rawBody,
  signature,
  webhookSecret = getRazorpayWebhookSecret(),
}) => {
  if (
    (!Buffer.isBuffer(rawBody) && typeof rawBody !== "string") ||
    typeof signature !== "string" ||
    typeof webhookSecret !== "string" ||
    !signature.trim() ||
    !webhookSecret.trim()
  ) {
    return false;
  }

  const bodyBuffer = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(rawBody, "utf8");

  if (bodyBuffer.length === 0) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret.trim())
    .update(bodyBuffer)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, signature);
};
