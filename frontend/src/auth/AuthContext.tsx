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
import { useWaitCursor } from '../utils/waitCursor';

export interface BackendUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  provider: string;
  role: string;
}

export interface AuthContextValue {
  user: User | null;
  backendUser: BackendUser | null;
  authReady: boolean;
  signingIn: boolean;
  signingOut: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserToBackend(firebaseUser: User): Promise<BackendUser | null> {
  const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || '';
  const idToken = await firebaseUser.getIdToken();
  const response = await fetch(`${apiBaseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error(`Profile sync unavailable (HTTP ${response.status})`);
    }
    return null;
  }

  const data = (await response.json()) as {
    success?: boolean;
    offline?: boolean;
    message?: string;
    user?: BackendUser;
  };

  if (data.offline) {
    return null;
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || `Profile sync failed (HTTP ${response.status})`);
  }

  return data.user ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const signingInRef = useRef(false);
  const signingOutRef = useRef(false);

  useWaitCursor(signingIn || signingOut);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        syncedUidRef.current = null;
        setBackendUser(null);
        return;
      }

      if (syncedUidRef.current !== firebaseUser.uid) {
        syncedUidRef.current = firebaseUser.uid;
        void syncStudentProfile(firebaseUser).catch((error) => {
          console.error('Failed to sync student profile:', error);
        });

        void syncUserToBackend(firebaseUser)
          .then((syncedUser) => {
            if (syncedUser) {
              setBackendUser(syncedUser);
            }
          })
          .catch(() => {
            // Silently ignore transient profile sync failures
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
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    setAuthError(null);
    syncedUidRef.current = null;
    setBackendUser(null);
    try {
      await signOutCurrentUser();
    } catch (error) {
      console.error('Sign out failed:', error);
      setAuthError('Could not sign out cleanly. Please try again.');
    } finally {
      signingOutRef.current = false;
      setSigningOut(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      backendUser,
      authReady,
      signingIn,
      signingOut,
      authError,
      signIn,
      signOut,
      clearError,
    }),
    [user, backendUser, authReady, signingIn, signingOut, authError, signIn, signOut, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
