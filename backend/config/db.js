import mongoose from "mongoose";

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB runtime connection error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected");
  });
}

export const connectDB = async (options = {}) => {
  const mongoUri =
    typeof options.mongoUri === "string"
      ? options.mongoUri.trim()
      : process.env.MONGO_URI?.trim();
  const connectFn = options.connectFn || ((uri, opts) => mongoose.connect(uri, opts));
  const exitOnFailure = options.exitOnFailure !== false;

  if (!mongoUri) {
    const error = new Error("MONGO_URI is not set in environment variables");
    console.error(`MongoDB connection failed: ${error.message}`);
    if (exitOnFailure) {
      process.exit(1);
    }
    throw error;
  }

  if (!options.connectFn) {
    registerConnectionListeners();
  }

  try {
    const conn = await connectFn(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    const host = conn?.connection?.host || "connected";
    console.log(`MongoDB connected: ${host}`);
    return conn;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    if (exitOnFailure) {
      process.exit(1);
    }
    throw error;
  }
};

export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
