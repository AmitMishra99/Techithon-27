import { getRazorpayDiagnostics } from "./razorpay.js";

export function validateBackendEnv(env = process.env) {
  const missingRequired = [];
  const warnings = [];
  const isProduction = env.NODE_ENV === "production";

  if (!env.MONGO_URI?.trim()) {
    missingRequired.push("MONGO_URI");
  }

  const rawPort = env.PORT?.trim();
  let port = 5000;
  if (rawPort) {
    const parsed = Number(rawPort);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      warnings.push("PORT is invalid; falling back to 5000");
    } else {
      port = parsed;
    }
  }

  if (
    !env.FIREBASE_PROJECT_ID?.trim() ||
    !env.FIREBASE_CLIENT_EMAIL?.trim() ||
    !env.FIREBASE_PRIVATE_KEY?.trim()
  ) {
    warnings.push("Firebase Admin environment variables are incomplete");
  }

  const razorpayDiagnostics = getRazorpayDiagnostics(env);
  if (!razorpayDiagnostics.configured) {
    warnings.push("Razorpay API credentials are incomplete");
  } else {
    for (const issue of razorpayDiagnostics.issues) {
      warnings.push(`Razorpay configuration: ${issue}`);
    }
  }

  if (!razorpayDiagnostics.webhookConfigured) {
    warnings.push("RAZORPAY_WEBHOOK_SECRET is not configured");
  }

  if (
    !env.EMAIL_HOST?.trim() ||
    !env.EMAIL_USER?.trim() ||
    !env.EMAIL_PASS?.trim()
  ) {
    warnings.push("SMTP email environment variables are incomplete");
  }

  if (
    !env.CLOUDINARY_CLOUD_NAME?.trim() ||
    !env.CLOUDINARY_API_KEY?.trim() ||
    !env.CLOUDINARY_API_SECRET?.trim()
  ) {
    warnings.push("Cloudinary environment variables are incomplete");
  }

  if (isProduction && !env.CLIENT_ORIGIN?.trim()) {
    warnings.push(
      "CLIENT_ORIGIN is not set; using built-in CORS allowlist"
    );
  }

  return {
    ok: missingRequired.length === 0,
    port,
    isProduction,
    missingRequired,
    warnings,
  };
}
