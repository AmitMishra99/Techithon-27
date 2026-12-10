import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type NextOrObserver,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './config';

export function subscribeToAuthState(
  callback: NextOrObserver<User | null>,
): Unsubscribe {
  if (!auth) {
    if (typeof callback === 'function') {
      callback(null);
    } else if (callback.next) {
      callback.next(null);
    }
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGooglePopup(): Promise<User> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await setPersistence(auth, browserLocalPersistence);
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signUpWithEmailPassword({
  fullName,
  email,
  password,
}: {
  fullName: string;
  email: string;
  password: string;
}): Promise<User> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await setPersistence(auth, browserLocalPersistence);
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  const cleanName = fullName.trim();
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }
  await sendEmailVerification(credential.user);
  await credential.user.getIdToken(true);
  return auth.currentUser ?? credential.user;
}

export async function signInWithEmailPassword({
  email,
  password,
  rememberMe = true,
}: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<User> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence,
  );
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  return credential.user;
}

export async function sendVerificationEmailToUser(user: User): Promise<void> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await sendEmailVerification(user);
}

export async function reloadCurrentUser(user: User): Promise<User> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await reload(user);
  const latestUser = auth.currentUser ?? user;
  await latestUser.getIdToken(true);
  return latestUser;
}

export async function sendPasswordReset(email: string): Promise<void> {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutCurrentUser(): Promise<void> {
  if (!auth) return;
  return signOut(auth);
}
