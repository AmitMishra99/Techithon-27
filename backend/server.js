import "dotenv/config";
import express from "express";
import { connectDB } from "./config/db.js";
import { verifyMailerConnection } from "./config/mailer.js";
import { seedEventsIfEmpty } from "./data/eventsSeed.js";
import { seedSponsorsIfEmpty } from "./data/sponsorsSeed.js";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import sponsorRoutes from "./routes/sponsorRoutes.js";
import { handleWebhook } from "./controllers/paymentController.js";

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = new Set(
  [
    "http://localhost:3000",
    "http://localhost:5173",
    ...(process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",") : []),
  ]
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (typeof origin === "string" && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleWebhook
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "TECHITHON'27 backend is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/sponsors", sponsorRoutes);

const startServer = async () => {
  await connectDB();
  await seedEventsIfEmpty();
  await seedSponsorsIfEmpty();
  void verifyMailerConnection();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
