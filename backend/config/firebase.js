import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function getFormattedPrivateKey() {
  const rawKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!rawKey) return "";
  return rawKey.replace(/^["']|["']$/g, "").replace(/\\n/g, "\n").trim();
}

export function getFirebaseAuth() {
  if (getApps().length > 0) {
    return getAuth(getApps()[0]);
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = getFormattedPrivateKey();

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  try {
    const app = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });

    return getAuth(app);
  } catch (error) {
    console.error("Firebase Admin initialization failed:", error.message);
    return null;
  }
}
