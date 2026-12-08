import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { upsertDefaultEvents } from "../data/eventsSeed.js";

const runSeed = async () => {
  try {
    await connectDB();
    const count = await upsertDefaultEvents();
    console.log(`Successfully synced ${count} TECHITHON'27 events into MongoDB.`);
  } catch (error) {
    console.error("Failed to seed events:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

runSeed();
