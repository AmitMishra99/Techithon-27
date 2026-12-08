import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  formatFirebaseAuthError,
  signInWithGooglePopup,
  signOutCurrentUser,
  subscribeToAuthState,
  syncStudentProfile,
} from '../firebase';

export interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const signingInRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        syncedUidRef.current = null;
        return;
      }

      if (syncedUidRef.current !== firebaseUser.uid) {
        syncedUidRef.current = firebaseUser.uid;
        void syncStudentProfile(firebaseUser).catch((error) => {
          console.error('Failed to sync student profile:', error);
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (error) {
      const friendlyMessage = formatFirebaseAuthError(error);
      if (friendlyMessage) {
        setAuthError(friendlyMessage);
      }
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    syncedUidRef.current = null;
    try {
      await signOutCurrentUser();
    } catch (error) {
      console.error('Sign out failed:', error);
      setAuthError('Could not sign out cleanly. Please try again.');
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      signingIn,
      authError,
      signIn,
      signOut,
      clearError,
    }),
    [user, authReady, signingIn, authError, signIn, signOut, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
