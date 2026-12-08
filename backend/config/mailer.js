import nodemailer from "nodemailer";

let cachedTransporter = null;

function readMailConfig() {
  const host = process.env.EMAIL_HOST?.trim() || "";
  const rawPort = Number(process.env.EMAIL_PORT?.trim() || "587");
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
  const user = process.env.EMAIL_USER?.trim() || "";
  const pass = process.env.EMAIL_PASS?.trim() || "";
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (user ? `TECHITHON'27 <${user}>` : "");

  return { host, port, user, pass, from };
}

export const isMailerConfigured = () => {
  const { host, user, pass } = readMailConfig();
  return Boolean(host && user && pass);
};

export const getMailerFrom = () => {
  return readMailConfig().from;
};

export const getTransporter = () => {
  if (!isMailerConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    const { host, port, user, pass } = readMailConfig();
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  }

  return cachedTransporter;
};

export const verifyMailerConnection = async () => {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(
      "Email service skipped: SMTP environment variables are not configured in .env."
    );
    return false;
  }

  try {
    await transporter.verify();
    console.log("SMTP email transporter verified and ready");
    return true;
  } catch (error) {
    console.error("SMTP connection verification failed:", error.message);
    return false;
  }
};
