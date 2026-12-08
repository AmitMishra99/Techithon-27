import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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

export async function signInWithGooglePopup() {
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutCurrentUser() {
  if (!auth) return;
  return signOut(auth);
}
