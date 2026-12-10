import "dotenv/config";
import {
  getMailerDiagnostics,
  verifyMailerConnection,
} from "../config/mailer.js";
import { sendRegistrationEmail } from "../utils/sendRegistrationEmail.js";

function readTestRecipientArg() {
  const flag = process.argv.find((arg) => arg.startsWith("--send-test="));
  if (!flag) return "";
  return flag.slice("--send-test=".length).trim().toLowerCase();
}

async function run() {
  const diagnostics = getMailerDiagnostics();
  console.log("Brevo email configuration diagnostics:", diagnostics);

  const verified = await verifyMailerConnection();
  if (!verified) {
    process.exitCode = 1;
    return;
  }

  const testRecipient = readTestRecipientArg();
  if (!testRecipient) {
    return;
  }

  const syntheticRegistration = {
    registrationNumber: `TECH27-TEST-${Date.now().toString().slice(-4)}`,
    eventName: "Hackithon 24H (Email Test)",
    eventCategory: "AI & Software",
    registrationType: "individual",
    teamName: "DiagnosticCheck",
    teamSize: 1,
    registrationFee: 0,
    paymentStatus: "not_applicable",
    createdAt: new Date(),
    leader: {
      name: "TECHITHON Diagnostic",
      email: testRecipient,
    },
    members: [],
  };

  console.log(`Sending test registration confirmation email to ${testRecipient}...`);
  const result = await sendRegistrationEmail(syntheticRegistration);
  console.log("Test registration email result:", {
    success: result.success,
    overallStatus: result.overallStatus,
    sentCount: result.sentCount,
    failedCount: result.failedCount,
    results: result.results,
  });

  if (!result.success) {
    process.exitCode = 1;
  }
}

void run();
