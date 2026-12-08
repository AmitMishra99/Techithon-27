export { app, auth, db, googleProvider, isFirebaseConfigured } from './config';
export {
  formatFirebaseAuthError,
  handleFirestoreError,
  OperationType,
  type FirestoreErrorInfo,
} from './errors';
export {
  signInWithGooglePopup,
  signOutCurrentUser,
  subscribeToAuthState,
} from './authService';
export {
  syncStudentProfile,
  type StudentProfile,
} from './studentProfileService';
