import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { closeDB, connectDB } from "./config/db.js";
import { validateBackendEnv } from "./config/env.js";
import { verifyMailerConnection } from "./config/mailer.js";
import { verifyRazorpayConnection } from "./config/razorpay.js";
import { seedEventsIfEmpty } from "./data/eventsSeed.js";
import { seedSponsorsIfEmpty } from "./data/sponsorsSeed.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import sponsorRoutes from "./routes/sponsorRoutes.js";
import { handleWebhook } from "./controllers/paymentController.js";

export const DEFAULT_ALLOWED_ORIGINS = [
  "https://techithon-27-pearl.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:3000",
];

function normalizeOrigin(origin) {
  return typeof origin === "string" ? origin.trim().replace(/\/+$/, "") : "";
}

export function buildAllowedOrigins(env = process.env) {
  const configured = env.CLIENT_ORIGIN ? env.CLIENT_ORIGIN.split(",") : [];

  return new Set(
    [...DEFAULT_ALLOWED_ORIGINS, ...configured]
      .map(normalizeOrigin)
      .filter((origin) => Boolean(origin) && origin !== "*")
  );
}

export function createCorsOptions(allowedOrigins) {
  return {
    origin(requestOrigin, callback) {
      if (!requestOrigin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(requestOrigin);
      if (normalized && allowedOrigins.has(normalized)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
    ],
    exposedHeaders: ["Retry-After"],
    maxAge: 86400,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  };
}

export function createApp(options = {}) {
  const app = express();
  const allowedOrigins = options.allowedOrigins || buildAllowedOrigins();
  const corsMiddleware = cors(createCorsOptions(allowedOrigins));
  const webhookHandler = options.webhookHandler || handleWebhook;
  const checkDbState = options.checkDbState !== false;

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.vary("Origin");
    next();
  });

  app.use(corsMiddleware);
  app.use((req, res, next) => {
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    return next();
  });

  // Raw body parser MUST be mounted before express.json() for Razorpay webhook HMAC verification
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json", limit: "256kb" }),
    webhookHandler
  );

  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const dbConnected = checkDbState
      ? mongoose.connection.readyState === 1
      : true;
    const statusCode = dbConnected ? 200 : 503;

    return res.status(statusCode).json({
      status: dbConnected ? "ok" : "degraded",
      database: dbConnected ? "connected" : "disconnected",
      message: "TECHITHON'27 backend is running",
    });
  });

  const authLimiter =
    options.authLimiter ||
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: 60,
      message: "Too many authentication requests. Please try again shortly.",
    });

  const registrationLimiter =
    options.registrationLimiter ||
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: 60,
      message: "Too many registration attempts. Please try again shortly.",
    });

  const paymentLimiter =
    options.paymentLimiter ||
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: 40,
      message: "Too many payment requests. Please try again shortly.",
    });

  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/payments", paymentLimiter, paymentRoutes);
  app.use("/api/registrations", registrationLimiter, registrationRoutes);
  app.use("/api/sponsors", sponsorRoutes);

  app.use((_req, res) => {
    return res.status(404).json({
      success: false,
      message: "API route not found",
    });
  });

  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.too.large") {
      return res.status(413).json({
        success: false,
        message: "Request payload exceeds allowed size limit",
      });
    }

    if (err instanceof SyntaxError && err?.status === 400 && "body" in err) {
      return res.status(400).json({
        success: false,
        message: "Malformed JSON request body",
      });
    }

    console.error("Unhandled server error:", err?.message || err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  });

  return app;
}

const startServer = async () => {
  const envStatus = validateBackendEnv();
  if (!envStatus.ok) {
    console.error(
      `Missing required environment variables: ${envStatus.missingRequired.join(", ")}`
    );
    process.exit(1);
  }

  for (const warning of envStatus.warnings) {
    console.warn(`Configuration notice: ${warning}`);
  }

  await connectDB();
  await seedEventsIfEmpty();
  await seedSponsorsIfEmpty();
  void verifyMailerConnection();
  void verifyRazorpayConnection();

  const app = createApp();
  const server = app.listen(envStatus.port, () => {
    console.log(`Server running on port ${envStatus.port}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down server gracefully...`);
    server.close(async () => {
      try {
        await closeDB();
        process.exit(0);
      } catch (closeErr) {
        console.error("Error closing MongoDB connection:", closeErr.message);
        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
};

const currentFilePath = fileURLToPath(import.meta.url);
const executedFilePath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (executedFilePath && currentFilePath === executedFilePath) {
  void startServer();
}
