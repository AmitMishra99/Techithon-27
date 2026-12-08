import { getFirebaseAuth } from "../config/firebase.js";

export const verifyFirebaseToken = async (req, res, next) => {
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

    const auth = getFirebaseAuth();
    if (!auth) {
      console.error("Firebase Admin is not configured in environment variables");
      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured",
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
      name: typeof decodedToken.name === "string" ? decodedToken.name : "",
      picture: typeof decodedToken.picture === "string" ? decodedToken.picture : "",
      firebase: {
        sign_in_provider: decodedToken.firebase?.sign_in_provider || "unknown",
      },
    };

    return next();
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "";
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
