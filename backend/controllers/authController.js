import User from "../models/User.js";

export const syncFirebaseUser = async (req, res) => {
  try {
    const firebaseUser = req.firebaseUser;

    const provider = firebaseUser.firebase?.sign_in_provider || "unknown";
    const allowedProviders = ["password", "google.com", "phone"];
    const normalizedProvider = allowedProviders.includes(provider)
      ? provider
      : "unknown";

    const user = await User.findOneAndUpdate(
      { firebaseUid: firebaseUser.uid },
      {
        $set: {
          name: firebaseUser.name || "",
          email: firebaseUser.email || null,
          photoURL: firebaseUser.picture || "",
          emailVerified: Boolean(firebaseUser.email_verified),
          provider: normalizedProvider,
        },
        $setOnInsert: {
          firebaseUid: firebaseUser.uid,
          role: "student",
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).select("-__v");

    return res.status(200).json({
      message: "User synchronized successfully",
      user,
    });
  } catch (error) {
    console.error("User synchronization failed:", error);
    return res.status(500).json({ message: "Unable to synchronize user" });
  }
};
