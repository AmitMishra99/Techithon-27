import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    uid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: "",
    },
    fullName: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    photoURL: {
      type: String,
      trim: true,
      default: "",
    },
    profilePicture: {
      type: String,
      trim: true,
      default: "",
    },
    provider: {
      type: String,
      trim: true,
      default: "unknown",
    },
    authProvider: {
      type: String,
      trim: true,
      default: "unknown",
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("validate", function () {
  if (!this.firebaseUid && this.uid) {
    this.firebaseUid = this.uid;
  } else if (!this.uid && this.firebaseUid) {
    this.uid = this.firebaseUid;
  }

  if (!this.fullName && this.name) {
    this.fullName = this.name;
  } else if (!this.name && this.fullName) {
    this.name = this.fullName;
  }

  if (!this.profilePicture && this.photoURL) {
    this.profilePicture = this.photoURL;
  } else if (!this.photoURL && this.profilePicture) {
    this.photoURL = this.profilePicture;
  }

  if ((!this.authProvider || this.authProvider === "unknown") && this.provider) {
    this.authProvider = this.provider;
  } else if ((!this.provider || this.provider === "unknown") && this.authProvider) {
    this.provider = this.authProvider;
  }
});

const User = mongoose.model("User", userSchema);

export default User;
