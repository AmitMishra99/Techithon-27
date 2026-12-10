import crypto from "crypto";
import Razorpay from "razorpay";

let cachedRazorpayClient = null;
let cachedKeySignature = "";

export function sanitizeRazorpayCredential(rawValue) {
  if (typeof rawValue !== "string") {
    return { value: "", hadFormattingNoise: false };
  }

  let cleaned = rawValue.trim();
  let hadFormattingNoise = cleaned !== rawValue;

  if (/[\r\n]/.test(cleaned)) {
    cleaned = cleaned.replace(/[\r\n]+/g, "").trim();
    hadFormattingNoise = true;
  }

  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"') && cleaned.length >= 2) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'") && cleaned.length >= 2)
  ) {
    cleaned = cleaned.slice(1, -1).trim();
    hadFormattingNoise = true;
  }

  return { value: cleaned, hadFormattingNoise };
}

export function readRazorpayConfig(env = process.env) {
  const keyIdResult = sanitizeRazorpayCredential(env?.RAZORPAY_KEY_ID);
  const keySecretResult = sanitizeRazorpayCredential(env?.RAZORPAY_KEY_SECRET);
  const webhookSecretResult = sanitizeRazorpayCredential(
    env?.RAZORPAY_WEBHOOK_SECRET
  );

  return {
    keyId: keyIdResult.value,
    keySecret: keySecretResult.value,
    webhookSecret: webhookSecretResult.value,
    rawKeyIdHadNoise: keyIdResult.hadFormattingNoise,
    rawKeySecretHadNoise: keySecretResult.hadFormattingNoise,
    rawWebhookSecretHadNoise: webhookSecretResult.hadFormattingNoise,
  };
}

export function maskRazorpayKeyId(keyId = "") {
  if (typeof keyId !== "string" || !keyId.trim()) {
    return "(missing)";
  }
  const trimmed = keyId.trim();
  if (trimmed.length <= 12) {
    return `${trimmed.slice(0, 4)}****`;
  }
  return `${trimmed.slice(0, 9)}****${trimmed.slice(-4)}`;
}

export function getRazorpayDiagnostics(env = process.env) {
  const {
    keyId,
    keySecret,
    webhookSecret,
    rawKeyIdHadNoise,
    rawKeySecretHadNoise,
    rawWebhookSecretHadNoise,
  } = readRazorpayConfig(env);

  const issues = [];
  let hasBlockingConfigError = false;

  let mode = "missing";
  if (keyId) {
    if (keyId.startsWith("rzp_test_")) {
      mode = "test";
    } else if (keyId.startsWith("rzp_live_")) {
      mode = "live";
    } else {
      mode = "invalid";
    }
  }

  if (!keyId) {
    issues.push("RAZORPAY_KEY_ID is missing");
    hasBlockingConfigError = true;
  } else if (mode === "invalid") {
    issues.push(
      "RAZORPAY_KEY_ID does not start with rzp_test_ or rzp_live_ (check that Merchant ID or Key Secret was not pasted into RAZORPAY_KEY_ID)"
    );
    hasBlockingConfigError = true;
  }

  if (!keySecret) {
    issues.push("RAZORPAY_KEY_SECRET is missing");
    hasBlockingConfigError = true;
  } else {
    if (keySecret.startsWith("rzp_test_") || keySecret.startsWith("rzp_live_")) {
      issues.push(
        "RAZORPAY_KEY_SECRET starts with rzp_test_ or rzp_live_ (Key ID and Key Secret appear swapped or Key ID was pasted twice)"
      );
      hasBlockingConfigError = true;
    } else if (keySecret.length < 16) {
      issues.push(
        "RAZORPAY_KEY_SECRET appears unusually short for a Razorpay API key secret"
      );
    }
  }

  if (keyId && keySecret && keyId === keySecret) {
    issues.push("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are identical");
    hasBlockingConfigError = true;
  }

  if (rawKeyIdHadNoise) {
    issues.push(
      "RAZORPAY_KEY_ID contained wrapping quotes, newlines, or surrounding whitespace (auto-sanitized)"
    );
  }
  if (rawKeySecretHadNoise) {
    issues.push(
      "RAZORPAY_KEY_SECRET contained wrapping quotes, newlines, or surrounding whitespace (auto-sanitized)"
    );
  }
  if (rawWebhookSecretHadNoise) {
    issues.push(
      "RAZORPAY_WEBHOOK_SECRET contained wrapping quotes, newlines, or surrounding whitespace (auto-sanitized)"
    );
  }

  return {
    configured: Boolean(keyId && keySecret),
    webhookConfigured: Boolean(webhookSecret),
    mode,
    keyIdMasked: maskRazorpayKeyId(keyId),
    issues,
    hasBlockingConfigError,
  };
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

function attachRazorpayResponseInterceptor(client) {
  const rq = client?.api?.rq;
  if (!rq || rq.__techithonInterceptorAttached) {
    return;
  }

  rq.__techithonInterceptorAttached = true;
  if (rq.defaults && !rq.defaults.timeout) {
    rq.defaults.timeout = 15000;
  }

  rq.interceptors?.response?.use(
    (response) => response,
    (axiosError) => {
      if (!axiosError || typeof axiosError !== "object") {
        return Promise.reject(axiosError);
      }

      if (!axiosError.response) {
        axiosError.response = {
          status: 502,
          data: {
            error: {
              code: axiosError.code || "NETWORK_ERROR",
              description:
                axiosError.message || "Network error contacting Razorpay API",
            },
          },
        };
      } else {
        const rawStatus = axiosError.response.status;
        const rawData = axiosError.response.data;
        if (typeof rawData === "string" || !rawData?.error) {
          const rawSnippet =
            typeof rawData === "string"
              ? rawData
                  .replace(/<[^>]+>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim()
                  .slice(0, 280)
              : "";
          const accessDenied =
            rawStatus === 403 || /access\s*denied/i.test(rawSnippet);

          axiosError.response = {
            ...axiosError.response,
            data: {
              error: {
                code: accessDenied ? "ACCESS_DENIED" : "UPSTREAM_HTTP_ERROR",
                description:
                  rawSnippet ||
                  (rawStatus === 403
                    ? "Access Denied"
                    : `Razorpay HTTP ${rawStatus || "error"}`),
                reason: accessDenied
                  ? "upstream_403_or_waf_access_denied"
                  : "non_json_gateway_response",
              },
            },
          };
        }
      }

      return Promise.reject(axiosError);
    }
  );
}

export const getRazorpayClient = () => {
  const { keyId, keySecret } = readRazorpayConfig();
  if (!keyId || !keySecret) {
    return null;
  }

  const nextSignature = crypto
    .createHash("sha256")
    .update(`${keyId}\0${keySecret}`)
    .digest("hex");

  if (!cachedRazorpayClient || cachedKeySignature !== nextSignature) {
    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    attachRazorpayResponseInterceptor(client);
    cachedRazorpayClient = client;
    cachedKeySignature = nextSignature;
  }

  return cachedRazorpayClient;
};

export function normalizeRazorpayApiError(error) {
  const statusCode = Number.isFinite(Number(error?.statusCode))
    ? Number(error.statusCode)
    : Number.isFinite(Number(error?.response?.status))
      ? Number(error.response.status)
      : null;

  const rawErrorObj = error?.error || error?.response?.data?.error || null;
  const code =
    typeof rawErrorObj?.code === "string" && rawErrorObj.code.trim()
      ? rawErrorObj.code.trim()
      : typeof error?.code === "string" && error.code.trim()
        ? error.code.trim()
        : "UNKNOWN_ERROR";

  const description =
    typeof rawErrorObj?.description === "string" && rawErrorObj.description.trim()
      ? rawErrorObj.description.trim()
      : typeof error?.message === "string" && error.message.trim()
        ? error.message.trim()
        : "Unknown Razorpay API error";

  const reason =
    typeof rawErrorObj?.reason === "string" ? rawErrorObj.reason.trim() : "";
  const source =
    typeof rawErrorObj?.source === "string" ? rawErrorObj.source.trim() : "";
  const step =
    typeof rawErrorObj?.step === "string" ? rawErrorObj.step.trim() : "";
  const field =
    typeof rawErrorObj?.field === "string" ? rawErrorObj.field.trim() : "";

  const isAccessDenied =
    statusCode === 403 ||
    code === "ACCESS_DENIED" ||
    /access\s*denied/i.test(description);
  const isAuthenticationFailed =
    statusCode === 401 || /authentication\s*failed/i.test(description);
  const isAuthOrAccessError = isAccessDenied || isAuthenticationFailed;

  let probableCause = "";
  if (isAccessDenied && statusCode === 400) {
    probableCause =
      "Razorpay returned HTTP 400 BAD_REQUEST_ERROR (Access Denied). Credentials loaded and passed Basic Auth, but Razorpay denied POST /v1/orders: check if IP Whitelisting is enabled on your Razorpay account/API key (blocking Render outbound IPs), if the merchant account/Orders feature is restricted or unactivated, or regenerate a standard Test Mode API key pair in Razorpay Dashboard -> Account & Settings -> API Keys.";
  } else if (isAccessDenied) {
    probableCause =
      `Razorpay returned Access Denied (${statusCode ?? "403"}). Verify IP whitelisting, ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET belong to the same Razorpay account and Test Mode (rzp_test_*), and verify Orders API permission is active.`;
  } else if (isAuthenticationFailed) {
    probableCause =
      "Razorpay rejected Basic Auth (401 Authentication failed). Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are an exact, active pair from the same Razorpay account and mode (Test vs Live).";
  }

  return {
    statusCode,
    code,
    description,
    reason,
    source,
    step,
    field,
    isAccessDenied,
    isAuthenticationFailed,
    isAuthOrAccessError,
    probableCause,
  };
}

export async function verifyRazorpayConnection({
  client = getRazorpayClient(),
  env = process.env,
  checkLiveApi = true,
} = {}) {
  const diagnostics = getRazorpayDiagnostics(env);

  if (!diagnostics.configured) {
    console.warn(
      "Razorpay verification skipped: RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured."
    );
    return { ok: false, skipped: true, diagnostics, apiError: null };
  }

  for (const issue of diagnostics.issues) {
    console.warn(`Razorpay config notice (${diagnostics.keyIdMasked}): ${issue}`);
  }

  if (diagnostics.hasBlockingConfigError) {
    return { ok: false, skipped: false, diagnostics, apiError: null };
  }

  if (!checkLiveApi || !client) {
    return { ok: true, skipped: true, diagnostics, apiError: null };
  }

  try {
    await client.orders.all({ count: 1 });
    console.log(
      `Razorpay ${diagnostics.mode.toUpperCase()} mode verified and ready (${diagnostics.keyIdMasked})`
    );
    return { ok: true, skipped: false, diagnostics, apiError: null };
  } catch (error) {
    const apiError = normalizeRazorpayApiError(error);
    console.error(
      `Razorpay ${diagnostics.mode.toUpperCase()} verification failed (${diagnostics.keyIdMasked}): status=${apiError.statusCode ?? "unknown"} code=${apiError.code} description="${apiError.description}"${apiError.probableCause ? ` | ${apiError.probableCause}` : ""}`
    );
    return { ok: false, skipped: false, diagnostics, apiError };
  }
}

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
  const { value: cleanSecret } = sanitizeRazorpayCredential(keySecret);
  if (
    typeof orderId !== "string" ||
    typeof paymentId !== "string" ||
    typeof signature !== "string" ||
    !orderId.trim() ||
    !paymentId.trim() ||
    !signature.trim() ||
    !cleanSecret
  ) {
    return false;
  }

  const payload = `${orderId.trim()}|${paymentId.trim()}`;
  const expectedSignature = crypto
    .createHmac("sha256", cleanSecret)
    .update(payload)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, signature);
};

export const verifyRazorpayWebhookSignature = ({
  rawBody,
  signature,
  webhookSecret = getRazorpayWebhookSecret(),
}) => {
  const { value: cleanWebhookSecret } =
    sanitizeRazorpayCredential(webhookSecret);
  if (
    (!Buffer.isBuffer(rawBody) && typeof rawBody !== "string") ||
    typeof signature !== "string" ||
    !signature.trim() ||
    !cleanWebhookSecret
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
    .createHmac("sha256", cleanWebhookSecret)
    .update(bodyBuffer)
    .digest("hex");

  return timingSafeHexEqual(expectedSignature, signature);
};
