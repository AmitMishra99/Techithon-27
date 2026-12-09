import User from "../models/User.js";

function formatUserResponse(user) {
  return {
    uid: user.uid,
    name: user.name || "",
    email: user.email,
    photoURL: user.photoURL || "",
    provider: user.provider || "unknown",
    role: user.role,
  };
}

export function createAuthController(overrides = {}) {
  const UserModel = overrides.UserModel || User;

  const syncUser = async (req, res) => {
    try {
      const verifiedUser = req.user;

      if (!verifiedUser?.uid || !verifiedUser?.email) {
        return res.status(400).json({
          success: false,
          message: "Verified account must include a valid user ID and email",
        });
      }

      const provider = verifiedUser.firebase?.sign_in_provider || "unknown";
      const fallbackName = verifiedUser.email.split("@")[0] || "";
      const resolvedName = verifiedUser.name?.trim() || fallbackName;

      const user = await UserModel.findOneAndUpdate(
        { uid: verifiedUser.uid },
        {
          $set: {
            name: resolvedName,
            email: verifiedUser.email.trim().toLowerCase(),
            photoURL: verifiedUser.picture || "",
            provider,
          },
          $setOnInsert: {
            uid: verifiedUser.uid,
            role: "student",
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      return res.status(200).json({
        success: true,
        message: "User synchronized successfully",
        user: formatUserResponse(user),
      });
    } catch (error) {
      console.error("User synchronization failed:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to synchronize user",
      });
    }
  };

  const getCurrentUser = async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const user = await UserModel.findOne({ uid });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        user: formatUserResponse(user),
      });
    } catch (error) {
      console.error("Failed to fetch authenticated user:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch user profile",
      });
    }
  };

  return { syncUser, getCurrentUser };
}

const defaultAuthController = createAuthController();

export const syncUser = defaultAuthController.syncUser;
export const getCurrentUser = defaultAuthController.getCurrentUser;
