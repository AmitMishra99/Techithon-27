import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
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
