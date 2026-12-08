import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { upsertDefaultSponsors } from "../data/sponsorsSeed.js";

const runSeed = async () => {
  try {
    await connectDB();
    const count = await upsertDefaultSponsors();
    console.log(
      `Successfully uploaded ${count} sponsor logos to Cloudinary and synced to MongoDB.`
    );
  } catch (error) {
    console.error("Failed to seed sponsors:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

runSeed();
