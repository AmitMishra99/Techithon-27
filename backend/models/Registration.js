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

const emailDeliveryResultSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    role: {
      type: String,
      enum: ["leader", "member"],
      required: true,
    },
    status: {
      type: String,
      enum: ["sent", "failed"],
      required: true,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    error: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const Counter =
  mongoose.models.Counter || mongoose.model("Counter", counterSchema);

const registrationSchema = new mongoose.Schema(
  {
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    eventName: {
      type: String,
      required: true,
      trim: true,
    },
    eventCategory: {
      type: String,
      required: true,
      trim: true,
    },
    registrationType: {
      type: String,
      enum: ["individual", "team"],
      required: true,
    },
    teamName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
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
    registrationFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["not_applicable", "pending", "paid", "failed"],
      default: "not_applicable",
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      default: "",
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: "",
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    registrationStatus: {
      type: String,
      enum: ["submitted"],
      default: "submitted",
      immutable: true,
    },
    emailStatus: {
      type: String,
      enum: ["pending", "sent", "partial", "failed"],
      default: "pending",
    },
    emailSentAt: {
      type: Date,
      default: null,
    },
    emailDeliveryResults: {
      type: [emailDeliveryResultSchema],
      default: [],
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

export const generateRegistrationNumber = async () => {
  const counter = await Counter.findOneAndUpdate(
    { _id: "registrationNumber" },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return `TECH27-REG-${String(counter.seq).padStart(4, "0")}`;
};

const Registration = mongoose.model("Registration", registrationSchema);

export default Registration;
