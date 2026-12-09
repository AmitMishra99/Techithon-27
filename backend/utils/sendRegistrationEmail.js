import {
  getMailerFrom,
  getTransporter,
  isMailerConfigured,
} from "../config/mailer.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderText(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

function formatPaymentDate(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) {
    return "Just now";
  }
  return `${date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  })} IST`;
}

function resolvePaymentSummary(registration, isIndividual) {
  const fee = Math.max(0, Number(registration?.registrationFee) || 0);
  const paymentDateDisplay = formatPaymentDate(
    registration?.paymentDate || registration?.createdAt
  );

  if (fee <= 0) {
    return {
      isFree: true,
      amountPaidDisplay: "FREE",
      paymentIdDisplay: "N/A (Free Event)",
      paymentDateDisplay,
      statusBadge: "CONFIRMED",
      statusDisplay: "Free Entry",
      statusBg: "rgba(16, 185, 129, 0.16)",
      statusColor: "#34d399",
      statusBorder: "rgba(16, 185, 129, 0.45)",
      confirmationLine: isIndividual
        ? "Your individual registration has been successfully confirmed."
        : "Your team registration has been successfully confirmed.",
    };
  }

  const formattedAmount = `₹${fee.toLocaleString("en-IN")}`;
  const paymentId =
    typeof registration?.razorpayPaymentId === "string" &&
    registration.razorpayPaymentId.trim()
      ? registration.razorpayPaymentId.trim()
      : "Verified";

  return {
    isFree: false,
    amountPaidDisplay: formattedAmount,
    paymentIdDisplay: paymentId,
    paymentDateDisplay,
    statusBadge: "PAID & CONFIRMED",
    statusDisplay: "PAID",
    statusBg: "rgba(16, 185, 129, 0.16)",
    statusColor: "#34d399",
    statusBorder: "rgba(16, 185, 129, 0.45)",
    confirmationLine: isIndividual
      ? "Your individual registration and payment have been successfully confirmed."
      : "Your team registration and payment have been successfully confirmed.",
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function resolveReceiptRecipients(registration) {
  const recipients = [];
  const seen = new Set();

  const addRecipient = (rawEmail, role) => {
    const normalized =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (!normalized || !EMAIL_REGEX.test(normalized) || seen.has(normalized)) {
      return;
    }
    seen.add(normalized);
    recipients.push({ email: normalized, role });
  };

  addRecipient(registration?.leader?.email, "leader");

  const members = Array.isArray(registration?.members)
    ? registration.members
    : [];
  for (const member of members) {
    addRecipient(member?.email, "member");
  }

  return recipients;
}

function renderSummaryRow(label, value, accentColor = "#f8fafc") {
  return `
    <tr>
      <td style="padding: 9px 0; border-bottom: 1px solid #1e293b; font-size: 12px; color: #94a3b8; width: 42%; vertical-align: top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding: 9px 0; border-bottom: 1px solid #1e293b; font-size: 13px; color: ${accentColor}; font-weight: 600; text-align: right; word-break: break-word; vertical-align: top;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

export function buildRegistrationReceiptEmail(registration) {
  const regNumber = registration?.registrationNumber || "N/A";
  const eventName = registration?.eventName || "TECHITHON'27 Event";
  const teamName = registration?.teamName?.trim() || "";
  const leaderName = registration?.leader?.name?.trim() || "Participant";
  const memberCount = Array.isArray(registration?.members)
    ? registration.members.length
    : 0;
  const teamSize = Math.max(1, Number(registration?.teamSize) || 1 + memberCount);
  const isIndividual =
    registration?.registrationType === "individual" ||
    (teamSize <= 1 && memberCount === 0);
  const payment = resolvePaymentSummary(registration, isIndividual);
  const teamLabel = isIndividual ? "Team / Handle" : "Team Name";
  const leaderLabel = isIndividual ? "Participant Name" : "Team Leader";
  const registrationTypeLabel = isIndividual
    ? "Individual (1 Participant)"
    : `Team (${teamSize} Participants)`;

  const subject = sanitizeHeaderText(
    `Registration Confirmed | ${eventName} | TECHITHON'27`
  );

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #060913; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #060913; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; width: 100%; background-color: #0f172a; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden;">
          <tr>
            <td style="height: 4px; background: linear-gradient(90deg, #00f0ff 0%, #38bdf8 50%, #7c3aed 100%); font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <tr>
            <td style="padding: 22px 24px 18px 24px; background: linear-gradient(180deg, #111c36 0%, #0f172a 100%); border-bottom: 1px solid #1e293b;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: top;">
                    <div style="font-size: 21px; font-weight: 800; letter-spacing: 0.08em; color: #f8fafc;">
                      TECHITHON<span style="color: #00f0ff;">'27</span>
                    </div>
                    <div style="font-size: 12px; color: #94a3b8; margin-top: 3px;">
                      Atharva University &middot; Official Receipt
                    </div>
                  </td>
                  <td align="right" style="vertical-align: top;">
                    <span style="display: inline-block; padding: 5px 11px; border-radius: 999px; background-color: ${payment.statusBg}; border: 1px solid ${payment.statusBorder}; color: ${payment.statusColor}; font-size: 10px; font-weight: 700; letter-spacing: 0.08em;">
                      &#9679; ${escapeHtml(payment.statusBadge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding: 22px 24px;">
              <div style="font-size: 16px; font-weight: 700; color: #f8fafc; margin-bottom: 6px;">
                Thank you for registering for TECHITHON'27!
              </div>
              <p style="margin: 0 0 18px 0; font-size: 13px; line-height: 1.6; color: #cbd5e1;">
                ${escapeHtml(payment.confirmationLine)}
              </p>

              <!-- Registration Summary -->
              <div style="background-color: #0b1222; border: 1px solid #1e293b; border-radius: 12px; padding: 14px 16px;">
                <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 8px;">
                  Registration Receipt
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                  ${renderSummaryRow("Registration Number", regNumber, "#00f0ff")}
                  ${renderSummaryRow("Event Name", eventName)}
                  ${renderSummaryRow("Participation Type", registrationTypeLabel)}
                  ${teamName ? renderSummaryRow(teamLabel, teamName, "#a78bfa") : ""}
                  ${renderSummaryRow(leaderLabel, leaderName)}
                </table>
              </div>

              <!-- Payment Summary -->
              <div style="margin-top: 16px; background-color: #0b1222; border: 1px solid #334155; border-radius: 12px; padding: 14px 16px;">
                <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #a78bfa; font-weight: 700; margin-bottom: 8px;">
                  Payment Summary
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                  ${renderSummaryRow("Amount Paid", payment.amountPaidDisplay, "#00f0ff")}
                  ${renderSummaryRow("Payment ID", payment.paymentIdDisplay)}
                  <tr>
                    <td style="padding: 9px 0 2px 0; font-size: 12px; color: #94a3b8; width: 42%; vertical-align: top;">
                      Payment Date
                    </td>
                    <td style="padding: 9px 0 2px 0; font-size: 13px; color: #f8fafc; font-weight: 600; text-align: right; word-break: break-word; vertical-align: top;">
                      ${escapeHtml(payment.paymentDateDisplay)}
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding: 16px 24px 20px 24px; background-color: #090f1d; border-top: 1px solid #1e293b; text-align: center;">
              <div style="font-size: 12px; color: #cbd5e1;">
                Keep your registration number (<strong style="color: #00f0ff;">${escapeHtml(regNumber)}</strong>) handy for event check-in.
              </div>
              <div style="font-size: 11px; color: #64748b; margin-top: 6px;">
                TECHITHON'27 &middot; Atharva College of Engineering, Mumbai
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `TECHITHON'27 - Official Registration Receipt`,
    ``,
    `Thank you for registering for TECHITHON'27!`,
    payment.confirmationLine,
    ``,
    `REGISTRATION DETAILS`,
    `- Registration Number: ${regNumber}`,
    `- Event Name: ${eventName}`,
    `- Participation Type: ${registrationTypeLabel}`,
    ...(teamName ? [`- ${teamLabel}: ${teamName}`] : []),
    `- ${leaderLabel}: ${leaderName}`,
    ``,
    `PAYMENT SUMMARY`,
    `- Status: ${payment.statusDisplay}`,
    `- Amount Paid: ${payment.amountPaidDisplay}`,
    `- Payment ID: ${payment.paymentIdDisplay}`,
    `- Payment Date: ${payment.paymentDateDisplay}`,
    ``,
    `Keep your registration number (${regNumber}) handy for check-in.`,
    `TECHITHON'27 - Atharva University / Atharva College of Engineering, Mumbai`,
  ].join("\n");

  return { subject, html, text };
}

export async function sendRegistrationEmail(registration, options = {}) {
  const recipients = resolveReceiptRecipients(registration);
  if (recipients.length === 0) {
    return {
      success: false,
      overallStatus: "failed",
      sentCount: 0,
      failedCount: 0,
      totalRecipients: 0,
      results: [],
      error: "No verified recipient email address available",
    };
  }

  const transporterOverride = options.transporter;
  const skipConfigCheck = Boolean(transporterOverride);

  if (!skipConfigCheck && !isMailerConfigured()) {
    const reason = "SMTP email service is not configured";
    console.warn(
      `Confirmation email skipped for ${registration.registrationNumber}: SMTP credentials not configured.`
    );
    return {
      success: false,
      overallStatus: "failed",
      sentCount: 0,
      failedCount: recipients.length,
      totalRecipients: recipients.length,
      results: recipients.map((recipient) => ({
        email: recipient.email,
        role: recipient.role,
        status: "failed",
        sentAt: null,
        error: reason,
      })),
      error: reason,
    };
  }

  const transporter = transporterOverride || getTransporter();
  if (!transporter) {
    const reason = "Email transporter unavailable";
    return {
      success: false,
      overallStatus: "failed",
      sentCount: 0,
      failedCount: recipients.length,
      totalRecipients: recipients.length,
      results: recipients.map((recipient) => ({
        email: recipient.email,
        role: recipient.role,
        status: "failed",
        sentAt: null,
        error: reason,
      })),
      error: reason,
    };
  }

  const fromAddress = options.from || getMailerFrom();
  const { subject, html, text } = buildRegistrationReceiptEmail(registration);

  const results = [];
  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    try {
      const info = await transporter.sendMail({
        from: fromAddress,
        to: recipient.email,
        subject,
        text,
        html,
      });

      sentCount += 1;
      results.push({
        email: recipient.email,
        role: recipient.role,
        status: "sent",
        sentAt: new Date(),
        messageId: info?.messageId,
        error: "",
      });
    } catch (error) {
      failedCount += 1;
      const safeError =
        sanitizeHeaderText(error?.message || "Email delivery failed").slice(0, 240) ||
        "Email delivery failed";

      console.error(
        `Failed to send registration email for ${registration.registrationNumber} to ${recipient.role} (${recipient.email}):`,
        safeError
      );

      results.push({
        email: recipient.email,
        role: recipient.role,
        status: "failed",
        sentAt: null,
        error: safeError,
      });
    }
  }

  const overallStatus =
    sentCount > 0 && failedCount === 0
      ? "sent"
      : sentCount > 0
        ? "partial"
        : "failed";

  return {
    success: overallStatus === "sent",
    overallStatus,
    sentCount,
    failedCount,
    totalRecipients: recipients.length,
    results,
  };
}
