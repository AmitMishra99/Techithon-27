import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';

export interface StudentProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}

function isFirestoreUnavailable(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    code === 'not-found' ||
    code === 'failed-precondition' ||
    message.includes('the client is offline') ||
    message.includes('does not exist')
  );
}

export async function syncStudentProfile(user: User): Promise<void> {
  if (!db || !user.email || !user.emailVerified) return;

  const docPath = `students/${user.uid}`;
  const studentRef = doc(db, 'students', user.uid);
  const rawDisplayName =
    user.displayName?.trim() ||
    user.email.split('@')[0]?.trim() ||
    'Techie';
  const displayName = rawDisplayName.slice(0, 100);
  const email = user.email.trim().slice(0, 160);
  const photoURL = user.photoURL ? user.photoURL.trim().slice(0, 500) : '';

  let existingSnap;
  try {
    existingSnap = await getDoc(studentRef);
  } catch (error) {
    if (isFirestoreUnavailable(error)) return;
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(studentRef, {
        uid: user.uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      if (isFirestoreUnavailable(error)) return;
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  } else {
    try {
      await updateDoc(studentRef, {
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      if (isFirestoreUnavailable(error)) return;
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }
}
