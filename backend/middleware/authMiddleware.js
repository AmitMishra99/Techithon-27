import { getFirebaseAuth } from "../config/firebase.js";
import User from "../models/User.js";

export function createVerifyFirebaseToken(getAuthFn = getFirebaseAuth) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;

      if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const idToken = authHeader.slice(7).trim();
      if (!idToken) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const auth = getAuthFn();
      if (!auth) {
        console.error("Firebase Admin is not configured in environment variables");
        return res.status(503).json({
          success: false,
          message: "Authentication service is temporarily unavailable",
        });
      }

      const decodedToken = await auth.verifyIdToken(idToken);

      if (!decodedToken?.uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      req.user = {
        uid: decodedToken.uid,
        email: typeof decodedToken.email === "string" ? decodedToken.email : "",
        emailVerified: decodedToken.email_verified === true,
        name: typeof decodedToken.name === "string" ? decodedToken.name : "",
        picture: typeof decodedToken.picture === "string" ? decodedToken.picture : "",
        firebase: {
          sign_in_provider: decodedToken.firebase?.sign_in_provider || "unknown",
        },
      };

      return next();
    } catch (error) {
      const code =
        typeof error?.code === "string"
          ? error.code
          : typeof error?.errorInfo?.code === "string"
            ? error.errorInfo.code
            : "";

      if (code.startsWith("auth/")) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      console.error("Unexpected authentication error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Internal server error during authentication",
      });
    }
  };
}

export function createRequireVerifiedEmail() {
  return (req, res, next) => {
    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (req.user.emailVerified !== true) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message:
          "Please verify your email address before registering or making payments.",
      });
    }

    return next();
  };
}

export function createRequireAdmin(UserModel = User) {
  return async (req, res, next) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const userRecord = await UserModel.findOne({ uid }).select("role");
      if (!userRecord || userRecord.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Admin access is required for this operation",
        });
      }

      req.user.role = userRecord.role;
      return next();
    } catch (error) {
      console.error("Admin authorization error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Failed to verify authorization",
      });
    }
  };
}

export const verifyFirebaseToken = createVerifyFirebaseToken();
export const requireVerifiedEmail = createRequireVerifiedEmail();
export const requireAdmin = createRequireAdmin();
