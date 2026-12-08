import mongoose from "mongoose";

const leaderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    collegeName: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const memberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    collegeName: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    teamName: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
      maxlength: 120,
    },
    leader: {
      type: leaderSchema,
      required: true,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    teamSize: {
      type: Number,
      required: true,
      min: 1,
    },
    registrationStatus: {
      type: String,
      enum: ["submitted"],
      default: "submitted",
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

registrationSchema.index(
  { eventId: 1, "leader.userId": 1 },
  { unique: true }
);

const Registration = mongoose.model("Registration", registrationSchema);

export default Registration;
