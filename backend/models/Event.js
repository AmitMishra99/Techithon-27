import mongoose from "mongoose";

const subEventSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    format: { type: String, required: true, trim: true },
    teamSize: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    filterGroup: {
      type: String,
      enum: ["hardware", "software", "arena"],
      default: "software",
    },
    icon: {
      type: String,
      trim: true,
      default: "terminal",
    },
    accent: {
      type: String,
      enum: ["primary", "secondary", "tertiary"],
      default: "primary",
    },
    rotateDirection: {
      type: String,
      enum: ["cw", "ccw"],
      default: "cw",
    },
    registrationType: {
      type: String,
      enum: ["individual", "team"],
      required: true,
    },
    minTeamSize: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    maxTeamSize: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    registrationFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    venue: {
      type: String,
      trim: true,
      default: "Atharva College of Engineering, Mumbai",
    },
    prizePool: {
      type: String,
      trim: true,
      default: "TBA",
    },
    scheduleSlot: {
      type: String,
      trim: true,
      default: "March 18–20, 2027",
    },
    eligibility: {
      type: String,
      trim: true,
      default: "College Students with Valid ID",
    },
    subEvents: {
      type: [subEventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.pre("validate", function () {
  if (this.registrationType === "individual") {
    this.minTeamSize = 1;
    this.maxTeamSize = 1;
  } else if (this.minTeamSize > this.maxTeamSize) {
    this.invalidate(
      "minTeamSize",
      "Minimum team size cannot exceed maximum team size"
    );
  }
});

const Event = mongoose.model("Event", eventSchema);

export default Event;
