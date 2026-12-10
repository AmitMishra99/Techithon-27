const BREVO_EMAIL_API_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_ACCOUNT_API_URL = "https://api.brevo.com/v3/account";
const DEFAULT_REQUEST_TIMEOUT_MS = 10000;
const DEFAULT_RETRY_DELAYS_MS = [500, 1500];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeEnvValue(value) {
  if (typeof value !== "string") return "";
  let cleaned = value.replace(/[\r\n]+/g, "").trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function sanitizeHeaderText(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

function parseFromHeader(rawFrom) {
  const cleaned = sanitizeEnvValue(rawFrom);
  if (!cleaned) {
    return { name: "", email: "" };
  }

  const angleMatch = cleaned.match(/^(.*?)\s*<([^<>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].replace(/^["']|["']$/g, "").trim(),
      email: angleMatch[2].trim().toLowerCase(),
    };
  }

  return {
    name: "",
    email: cleaned.toLowerCase(),
  };
}

function maskApiKey(apiKey) {
  if (!apiKey) return "";
  if (apiKey.length <= 12) return "****";
  return `${apiKey.slice(0, 8)}****${apiKey.slice(-4)}`;
}

export function readMailConfig(env = process.env) {
  const apiKey = sanitizeEnvValue(env.BREVO_API_KEY);
  const parsedFrom = parseFromHeader(env.EMAIL_FROM);

  const senderEmail = (
    sanitizeEnvValue(env.EMAIL_FROM_EMAIL) ||
    sanitizeEnvValue(env.BREVO_SENDER_EMAIL) ||
    parsedFrom.email ||
    ""
  ).toLowerCase();

  const senderName =
    sanitizeEnvValue(env.EMAIL_FROM_NAME) ||
    sanitizeEnvValue(env.BREVO_SENDER_NAME) ||
    parsedFrom.name ||
    "TECHITHON'27";

  const replyToEmail = sanitizeEnvValue(env.EMAIL_REPLY_TO).toLowerCase();

  const legacySmtpDetected = Boolean(
    sanitizeEnvValue(env.EMAIL_HOST) ||
      sanitizeEnvValue(env.EMAIL_USER) ||
      sanitizeEnvValue(env.EMAIL_PASS)
  );

  const issues = [];
  if (!apiKey) {
    issues.push("BREVO_API_KEY is not set");
  } else if (apiKey.startsWith("xsmtpsib-")) {
    issues.push(
      "BREVO_API_KEY appears to be an SMTP key (xsmtpsib-*). Use a Brevo v3 REST API key (xkeysib-*)."
    );
  }

  if (!senderEmail) {
    issues.push("EMAIL_FROM_EMAIL (or EMAIL_FROM) is not set");
  } else if (!EMAIL_REGEX.test(senderEmail)) {
    issues.push("EMAIL_FROM_EMAIL / EMAIL_FROM does not contain a valid email");
  }

  if (replyToEmail && !EMAIL_REGEX.test(replyToEmail)) {
    issues.push("EMAIL_REPLY_TO does not contain a valid email");
  }

  const configured = Boolean(
    apiKey &&
      !apiKey.startsWith("xsmtpsib-") &&
      senderEmail &&
      EMAIL_REGEX.test(senderEmail)
  );

  return {
    provider: "brevo",
    apiKey,
    apiKeyMasked: maskApiKey(apiKey),
    senderName,
    senderEmail,
    replyToEmail:
      replyToEmail && EMAIL_REGEX.test(replyToEmail) ? replyToEmail : "",
    from: senderEmail ? `${senderName} <${senderEmail}>` : "",
    configured,
    issues,
    legacySmtpDetected,
  };
}

export const isMailerConfigured = (env = process.env) => {
  return readMailConfig(env).configured;
};

export const getMailerFrom = (env = process.env) => {
  return readMailConfig(env).from;
};

export const getMailerDiagnostics = (env = process.env) => {
  const config = readMailConfig(env);
  return {
    provider: config.provider,
    configured: config.configured,
    apiKeyMasked: config.apiKeyMasked,
    senderName: config.senderName,
    senderEmail: config.senderEmail,
    issues: config.issues,
    legacySmtpDetected: config.legacySmtpDetected,
  };
};

function defaultDelay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableNetworkError(error) {
  if (!error) return false;
  if (error.name === "AbortError" || error.name === "TimeoutError") {
    return true;
  }

  const code = String(error.code || error.cause?.code || "").toUpperCase();
  if (
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "EPIPE" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "UND_ERR_HEADERS_TIMEOUT" ||
    code === "UND_ERR_SOCKET"
  ) {
    return true;
  }

  const msg = String(error.message || "").toLowerCase();
  return (
    msg.includes("fetch failed") ||
    msg.includes("timeout") ||
    msg.includes("network") ||
    msg.includes("socket")
  );
}

function isRetryableHttpStatus(status) {
  return status === 429 || (status >= 500 && status <= 599);
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function verifyMailerConnection(options = {}) {
  const env = options.env || process.env;
  const fetchFn = options.fetchFn || globalThis.fetch;
  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 8000;

  const config = readMailConfig(env);
  if (!config.configured) {
    console.warn(
      "Email service skipped: Brevo transactional email configuration is incomplete.",
      {
        issues: config.issues,
        legacySmtpDetected: config.legacySmtpDetected,
      }
    );
    return false;
  }

  if (typeof fetchFn !== "function") {
    console.error("Email verification failed: fetch API is unavailable.");
    return false;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(BREVO_ACCOUNT_API_URL, {
      method: "GET",
      headers: {
        "api-key": config.apiKey,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (response.ok) {
      const account = await parseJsonSafe(response);
      console.log(
        `Brevo transactional email API verified and ready (sender: ${config.from}${
          account?.email ? `, account: ${account.email}` : ""
        })`
      );
      return true;
    }

    const body = await parseJsonSafe(response);
    const brevoMsg = sanitizeHeaderText(
      body?.message || body?.code || `HTTP ${response.status}`
    );

    if (response.status === 401 || response.status === 403) {
      console.error(
        `Brevo API authentication failed (HTTP ${response.status}, key=${config.apiKeyMasked}): ${brevoMsg}. Verify BREVO_API_KEY and authorized IPs in Brevo Security settings.`
      );
    } else {
      console.error(
        `Brevo API verification failed (HTTP ${response.status}): ${brevoMsg}`
      );
    }
    return false;
  } catch (error) {
    console.error(
      "Brevo API connection verification failed:",
      sanitizeHeaderText(error?.message || error)
    );
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function sendTransactionalEmail(payload, options = {}) {
  const env = options.env || process.env;
  const fetchFn = options.fetchFn || globalThis.fetch;
  const delayFn = options.delayFn || defaultDelay;
  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_REQUEST_TIMEOUT_MS;
  const retryDelaysMs = Array.isArray(options.retryDelaysMs)
    ? options.retryDelaysMs
    : DEFAULT_RETRY_DELAYS_MS;

  const config = readMailConfig(env);
  if (!config.configured) {
    const err = new Error(
      config.issues[0] || "Brevo email service is not configured"
    );
    err.code = "EMAIL_NOT_CONFIGURED";
    err.retryable = false;
    throw err;
  }

  if (typeof fetchFn !== "function") {
    const err = new Error("Global fetch API is unavailable for Brevo requests");
    err.code = "FETCH_UNAVAILABLE";
    err.retryable = false;
    throw err;
  }

  const recipients = Array.isArray(payload?.to)
    ? payload.to
        .map((r) =>
          typeof r === "string"
            ? { email: r.trim().toLowerCase() }
            : {
                email: String(r?.email || "")
                  .trim()
                  .toLowerCase(),
                ...(r?.name ? { name: sanitizeHeaderText(r.name) } : {}),
              }
        )
        .filter((r) => r.email && EMAIL_REGEX.test(r.email))
    : [];

  if (recipients.length === 0) {
    const err = new Error("No valid email recipient provided");
    err.code = "INVALID_RECIPIENT";
    err.retryable = false;
    throw err;
  }

  const customFrom = parseFromHeader(options.from);
  const senderEmail =
    customFrom.email && EMAIL_REGEX.test(customFrom.email)
      ? customFrom.email
      : config.senderEmail;
  const senderName = customFrom.name || config.senderName;

  const requestBody = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    to: recipients,
    subject: sanitizeHeaderText(payload?.subject || ""),
    htmlContent: String(payload?.htmlContent || payload?.html || ""),
    textContent: String(payload?.textContent || payload?.text || ""),
    ...(config.replyToEmail ? { replyTo: { email: config.replyToEmail } } : {}),
    ...(Array.isArray(payload?.tags) && payload.tags.length > 0
      ? { tags: payload.tags }
      : {}),
  };

  const maxAttempts = 1 + retryDelaysMs.length;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchFn(BREVO_EMAIL_API_URL, {
        method: "POST",
        headers: {
          "api-key": config.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data = await parseJsonSafe(response);

      if (response.ok) {
        return {
          messageId: data?.messageId || "",
          statusCode: response.status,
          attempts: attempt,
          provider: "brevo",
        };
      }

      const apiCode = sanitizeHeaderText(data?.code || "");
      const apiMessage = sanitizeHeaderText(
        data?.message || `Brevo API error (HTTP ${response.status})`
      );
      const error = new Error(
        `Brevo API HTTP ${response.status}${apiCode ? ` [${apiCode}]` : ""}: ${apiMessage}`
      );
      error.statusCode = response.status;
      error.code = apiCode || `HTTP_${response.status}`;
      error.retryable = isRetryableHttpStatus(response.status);
      error.attempts = attempt;
      lastError = error;

      if (!error.retryable || attempt === maxAttempts) {
        throw error;
      }

      const retryAfterSec = Number(response.headers?.get?.("retry-after"));
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 5000)
          : retryDelaysMs[attempt - 1];

      console.warn(
        `Brevo transient error on attempt ${attempt}/${maxAttempts} (HTTP ${response.status}): ${apiMessage}. Retrying in ${delayMs}ms...`
      );
      await delayFn(delayMs);
    } catch (error) {
      clearTimeout(timeoutId);
      const retryable =
        error?.retryable !== undefined
          ? Boolean(error.retryable)
          : isRetryableNetworkError(error);

      if (error?.attempts === undefined) {
        error.attempts = attempt;
      }
      error.retryable = retryable;
      lastError = error;

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const delayMs = retryDelaysMs[attempt - 1];
      console.warn(
        `Brevo network error on attempt ${attempt}/${maxAttempts}: ${sanitizeHeaderText(
          error?.message || error
        )}. Retrying in ${delayMs}ms...`
      );
      await delayFn(delayMs);
    }
  }

  throw lastError || new Error("Brevo email delivery failed");
}
