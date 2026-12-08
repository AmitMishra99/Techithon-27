import { createRemoteJWKSet, jwtVerify } from "jose";

const projectId = process.env.FIREBASE_PROJECT_ID;
const firebaseJwks = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export const verifyFirebaseToken = async (req, res, next) => {
  try {
    if (!projectId) {
      return res.status(503).json({
        message: "Firebase project ID is not configured on the server",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization token is required" });
    }

    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      return res.status(401).json({ message: "Authorization token is required" });
    }

    const { payload } = await jwtVerify(idToken, firebaseJwks, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    });

    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      return res.status(401).json({ message: "Invalid Firebase user identity" });
    }

    req.firebaseUser = {
      ...payload,
      uid: payload.sub,
      email_verified: payload.email_verified === true,
      firebase: payload.firebase || {},
    };

    return next();
  } catch (error) {
    console.error("Firebase token verification failed:", error.message);
    return res.status(401).json({ message: "Invalid or expired authentication token" });
  }
};
