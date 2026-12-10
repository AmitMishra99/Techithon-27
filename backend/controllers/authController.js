import User from "../models/User.js";

function sanitizeDisplayName(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\t]+/g, " ").trim().slice(0, 100);
}

function formatUserResponse(user) {
  const uid = user.uid || user.firebaseUid || "";
  const fullName = user.fullName || user.name || "";
  const profilePicture = user.profilePicture || user.photoURL || "";
  const authProvider =
    user.authProvider && user.authProvider !== "unknown"
      ? user.authProvider
      : user.provider || "unknown";

  return {
    uid,
    firebaseUid: uid,
    name: fullName,
    fullName,
    email: user.email,
    photoURL: profilePicture,
    profilePicture,
    provider: authProvider,
    authProvider,
    emailVerified: Boolean(user.emailVerified),
    role: user.role,
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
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

      const normalizedEmail = verifiedUser.email.trim().toLowerCase();
      const authProvider =
        verifiedUser.firebase?.sign_in_provider || "unknown";
      const tokenName = sanitizeDisplayName(verifiedUser.name);
      const requestedName = sanitizeDisplayName(
        req.body?.fullName ?? req.body?.name
      );
      const fallbackName = normalizedEmail.split("@")[0] || "Techie";
      const resolvedName = tokenName || requestedName || fallbackName;
      const profilePicture =
        typeof verifiedUser.picture === "string"
          ? verifiedUser.picture.trim().slice(0, 500)
          : "";
      const emailVerified = verifiedUser.emailVerified === true;

      const user = await UserModel.findOneAndUpdate(
        { uid: verifiedUser.uid },
        {
          $set: {
            firebaseUid: verifiedUser.uid,
            name: resolvedName,
            fullName: resolvedName,
            email: normalizedEmail,
            photoURL: profilePicture,
            profilePicture,
            provider: authProvider,
            authProvider,
            emailVerified,
          },
          $setOnInsert: {
            uid: verifiedUser.uid,
            role: "student",
          },
        },
        {
          returnDocument: "after",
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
      if (error?.code === 11000) {
        const duplicateField = error?.keyPattern?.email
          ? "email"
          : Object.keys(error?.keyPattern || {})[0] || "";
        if (duplicateField === "email" || /email/i.test(error.message || "")) {
          return res.status(409).json({
            success: false,
            code: "EMAIL_CONFLICT",
            message:
              "An account with this email address already exists with another sign-in method.",
          });
        }
        return res.status(409).json({
          success: false,
          code: "ACCOUNT_CONFLICT",
          message: "Account synchronization conflict. Please try again.",
        });
      }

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

      let user = await UserModel.findOne({ uid });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      if (
        req.user?.emailVerified === true &&
        user.emailVerified !== true &&
        typeof UserModel.findOneAndUpdate === "function"
      ) {
        const updated = await UserModel.findOneAndUpdate(
          { uid },
          {
            $set: {
              emailVerified: true,
              firebaseUid: uid,
            },
          },
          { returnDocument: "after" }
        );
        if (updated) {
          user = updated;
        }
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

  const logoutUser = async (_req, res) => {
    return res.status(200).json({
      success: true,
      message: "Signed out successfully",
    });
  };

  return { syncUser, getCurrentUser, logoutUser };
}

const defaultAuthController = createAuthController();

export const syncUser = defaultAuthController.syncUser;
export const getCurrentUser = defaultAuthController.getCurrentUser;
export const logoutUser = defaultAuthController.logoutUser;
