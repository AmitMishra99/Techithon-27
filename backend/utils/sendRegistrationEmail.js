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

function formatRegistrationDate(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) {
    return "Just now";
  }
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function resolvePaymentSummary(registrationFee, paymentStatus) {
  const fee = Number(registrationFee) || 0;
  if (fee <= 0) {
    return {
      feeDisplay: "FREE",
      totalDisplay: "FREE",
      statusDisplay: "Not Applicable",
      statusBg: "rgba(56, 189, 248, 0.14)",
      statusColor: "#38bdf8",
      statusBorder: "rgba(56, 189, 248, 0.4)",
    };
  }

  const formattedAmount = `₹${fee.toLocaleString("en-IN")}`;
  if (paymentStatus === "paid") {
    return {
      feeDisplay: formattedAmount,
      totalDisplay: formattedAmount,
      statusDisplay: "PAID",
      statusBg: "rgba(16, 185, 129, 0.16)",
      statusColor: "#34d399",
      statusBorder: "rgba(16, 185, 129, 0.45)",
    };
  }

  return {
    feeDisplay: formattedAmount,
    totalDisplay: formattedAmount,
    statusDisplay: "Pending Payment",
    statusBg: "rgba(245, 158, 11, 0.15)",
    statusColor: "#fbbf24",
    statusBorder: "rgba(245, 158, 11, 0.45)",
  };
}

export function resolveReceiptRecipients(registration) {
  const recipients = [];
  const seen = new Set();

  const addRecipient = (rawEmail, role) => {
    const normalized = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    recipients.push({ email: normalized, role });
  };

  addRecipient(registration?.leader?.email, "leader");

  const members = Array.isArray(registration?.members) ? registration.members : [];
  for (const member of members) {
    addRecipient(member?.email, "member");
  }

  return recipients;
}

function renderDetailRow(label, value, accentColor = "#f8fafc") {
  return `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; font-size: 12px; color: #94a3b8; width: 42%; vertical-align: top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; font-size: 13px; color: ${accentColor}; font-weight: 600; text-align: right; word-break: break-word; vertical-align: top;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function renderMembersHtml(registration) {
  const isTeam = registration.registrationType === "team";
  const members = Array.isArray(registration.members) ? registration.members : [];

  if (!isTeam) {
    return `
      <div style="margin-top: 24px;">
        <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 10px;">
          D. Individual Participant
        </div>
        <div style="background-color: #0b1222; border: 1px solid #1e293b; border-radius: 10px; padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #cbd5e1;">
          Registered as a solo participant (<strong style="color: #f8fafc;">${escapeHtml(registration.leader.name)}</strong>). No additional team members are required for this individual event.
        </div>
      </div>
    `;
  }

  if (members.length === 0) {
    return `
      <div style="margin-top: 24px;">
        <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 10px;">
          D. Team Members
        </div>
        <div style="background-color: #0b1222; border: 1px solid #1e293b; border-radius: 10px; padding: 14px 16px; font-size: 13px; color: #cbd5e1;">
          No additional team members listed.
        </div>
      </div>
    `;
  }

  const memberCards = members
    .map(
      (member, index) => `
      <div style="background-color: #0b1222; border: 1px solid #1e293b; border-radius: 10px; padding: 14px 16px; margin-bottom: 10px;">
        <div style="font-size: 12px; font-weight: 700; color: #a78bfa; margin-bottom: 8px; letter-spacing: 0.04em;">
          MEMBER #${index + 1} · ${escapeHtml(member.name)}
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
          ${renderDetailRow("Full Name", member.name)}
          ${renderDetailRow("Email Address", member.email)}
          ${renderDetailRow("Phone Number", member.phone)}
          ${renderDetailRow("College Name", member.collegeName)}
          ${renderDetailRow("Branch / Course", member.branch)}
          ${renderDetailRow("Academic Year", member.year)}
        </table>
      </div>
    `
    )
    .join("");

  return `
    <div style="margin-top: 24px;">
      <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 10px;">
        D. Team Members (${members.length})
      </div>
      ${memberCards}
    </div>
  `;
}

export function buildRegistrationReceiptEmail(registration) {
  const regNumber = registration.registrationNumber || "N/A";
  const eventName = registration.eventName || "TECHITHON'27 Event";
  const eventCategory = registration.eventCategory || "Competition";
  const registrationTypeLabel =
    registration.registrationType === "team" ? "Team" : "Individual";
  const teamName = registration.teamName?.trim() || "";
  const formattedDate = formatRegistrationDate(registration.createdAt);
  const payment = resolvePaymentSummary(
    registration.registrationFee,
    registration.paymentStatus
  );
  const supportEmail =
    process.env.SUPPORT_EMAIL?.trim() ||
    process.env.EMAIL_USER?.trim() ||
    "techithon.support@atharvacoe.ac.in";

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
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 640px; width: 100%; background-color: #0f172a; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: linear-gradient(90deg, #00f0ff 0%, #38bdf8 50%, #7c3aed 100%); font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- A. Header -->
          <tr>
            <td style="padding: 24px 24px 20px 24px; background: linear-gradient(180deg, #111c36 0%, #0f172a 100%); border-bottom: 1px solid #1e293b;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: top;">
                    <div style="font-size: 22px; font-weight: 800; letter-spacing: 0.08em; color: #f8fafc;">
                      TECHITHON<span style="color: #00f0ff;">'27</span>
                    </div>
                    <div style="font-size: 13px; color: #94a3b8; margin-top: 3px;">
                      TECHITHON'27 &ndash; Atharva University
                    </div>
                    <div style="font-size: 16px; font-weight: 700; color: #e2e8f0; margin-top: 12px;">
                      Registration Confirmation
                    </div>
                  </td>
                  <td align="right" style="vertical-align: top;">
                    <span style="display: inline-block; padding: 6px 12px; border-radius: 999px; background-color: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.45); color: #34d399; font-size: 11px; font-weight: 700; letter-spacing: 0.08em;">
                      &#9679; CONFIRMED
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 24px;">
              <p style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.6; color: #f1f5f9;">
                Congratulations! Your registration for <strong>TECHITHON'27</strong> has been successfully submitted.
              </p>
              <p style="margin: 0 0 22px 0; font-size: 13px; line-height: 1.6; color: #94a3b8;">
                Please find your registration receipt below. Keep your registration number safe for future communication.
              </p>

              <!-- B. Registration Information -->
              <div style="background-color: #0b1222; border: 1px solid #1e293b; border-radius: 12px; padding: 16px;">
                <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 10px;">
                  B. Registration Information
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                  ${renderDetailRow("Registration Number", regNumber, "#00f0ff")}
                  ${renderDetailRow("Event Name", eventName)}
                  ${renderDetailRow("Event Category", eventCategory)}
                  ${renderDetailRow("Registration Date", `${formattedDate} IST`)}
                  ${renderDetailRow("Registration Type", registrationTypeLabel)}
                  ${teamName ? renderDetailRow("Team Name", teamName, "#a78bfa") : ""}
                  ${renderDetailRow("Total Participants", String(registration.teamSize))}
                </table>
              </div>

              <!-- C. Team Leader Details -->
              <div style="margin-top: 20px; background-color: #0b1222; border: 1px solid #1e293b; border-radius: 12px; padding: 16px;">
                <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; font-weight: 700; margin-bottom: 10px;">
                  ${registration.registrationType === "team" ? "C. Team Leader Details" : "C. Participant Details"}
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                  ${renderDetailRow("Full Name", registration.leader.name)}
                  ${renderDetailRow("Email Address", registration.leader.email)}
                  ${renderDetailRow("Phone Number", registration.leader.phone)}
                  ${renderDetailRow("College Name", registration.leader.collegeName)}
                  ${renderDetailRow("Branch / Course", registration.leader.branch)}
                  ${renderDetailRow("Academic Year", registration.leader.year)}
                </table>
              </div>

              <!-- D. Team Members / Individual Participant -->
              ${renderMembersHtml(registration)}

              <!-- E. Payment Summary -->
              <div style="margin-top: 22px; background-color: #0b1222; border: 1px solid #334155; border-radius: 12px; padding: 16px;">
                <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #a78bfa; font-weight: 700; margin-bottom: 10px;">
                  E. Payment Summary
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
                  ${renderDetailRow("Registration Fee", payment.feeDisplay)}
                  <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; font-size: 12px; color: #94a3b8;">
                      Payment Status
                    </td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #1e293b; text-align: right;">
                      <span style="display: inline-block; padding: 3px 10px; border-radius: 999px; background-color: ${payment.statusBg}; border: 1px solid ${payment.statusBorder}; color: ${payment.statusColor}; font-size: 11px; font-weight: 700;">
                        ${escapeHtml(payment.statusDisplay)}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0 2px 0; font-size: 13px; font-weight: 700; color: #f8fafc;">
                      Total Amount
                    </td>
                    <td style="padding: 12px 0 2px 0; font-size: 16px; font-weight: 800; color: #00f0ff; text-align: right;">
                      ${escapeHtml(payment.totalDisplay)}
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>

          <!-- F. Footer -->
          <tr>
            <td style="padding: 20px 24px 24px 24px; background-color: #090f1d; border-top: 1px solid #1e293b; text-align: center;">
              <div style="font-size: 13px; font-weight: 600; color: #f1f5f9;">
                Thank you for registering for TECHITHON'27!
              </div>
              <div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">
                Atharva University &middot; Atharva College of Engineering, Malad West, Mumbai
              </div>
              <div style="font-size: 12px; color: #cbd5e1; margin-top: 10px;">
                Please keep your registration number (<strong style="color: #00f0ff;">${escapeHtml(regNumber)}</strong>) safe for check-in and future reference.
              </div>
              <div style="font-size: 11px; color: #64748b; margin-top: 10px;">
                Need help? Contact event support at ${escapeHtml(supportEmail)}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const membersText =
    registration.registrationType === "team"
      ? (registration.members || [])
          .map(
            (m, i) =>
              `  Member #${i + 1}: ${m.name} | ${m.email} | ${m.phone} | ${m.collegeName} | ${m.branch} | ${m.year}`
          )
          .join("\n") || "  No additional members."
      : `  Individual Participant: ${registration.leader.name}`;

  const text = [
    `TECHITHON'27 - Atharva University`,
    `Registration Confirmation [CONFIRMED]`,
    ``,
    `Congratulations! Your registration for TECHITHON'27 has been successfully submitted.`,
    `Please find your registration receipt below. Keep your registration number safe for future communication.`,
    ``,
    `REGISTRATION INFORMATION`,
    `- Registration Number: ${regNumber}`,
    `- Event Name: ${eventName}`,
    `- Event Category: ${eventCategory}`,
    `- Registration Date: ${formattedDate} IST`,
    `- Registration Type: ${registrationTypeLabel}`,
    ...(teamName ? [`- Team Name: ${teamName}`] : []),
    `- Total Participants: ${registration.teamSize}`,
    ``,
    `${registration.registrationType === "team" ? "TEAM LEADER DETAILS" : "PARTICIPANT DETAILS"}`,
    `- Full Name: ${registration.leader.name}`,
    `- Email Address: ${registration.leader.email}`,
    `- Phone Number: ${registration.leader.phone}`,
    `- College Name: ${registration.leader.collegeName}`,
    `- Branch / Course: ${registration.leader.branch}`,
    `- Academic Year: ${registration.leader.year}`,
    ``,
    `${registration.registrationType === "team" ? "TEAM MEMBERS" : "INDIVIDUAL PARTICIPANT"}`,
    membersText,
    ``,
    `PAYMENT SUMMARY`,
    `- Registration Fee: ${payment.feeDisplay}`,
    `- Payment Status: ${payment.statusDisplay}`,
    `- Total Amount: ${payment.totalDisplay}`,
    ``,
    `Thank you for registering for TECHITHON'27!`,
    `Atharva University / Atharva College of Engineering`,
    `Support: ${supportEmail}`,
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
