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
      throw new Error(`Backend sync unavailable (HTTP ${response.status})`);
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
    throw new Error(data.message || `Backend sync failed (HTTP ${response.status})`);
  }

  return data.user ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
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
          .catch((error) => {
            console.warn(
              'Backend MongoDB user sync skipped:',
              error instanceof Error ? error.message : error,
            );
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
    setBackendUser(null);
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
      backendUser,
      authReady,
      signingIn,
      authError,
      signIn,
      signOut,
      clearError,
    }),
    [user, backendUser, authReady, signingIn, authError, signIn, signOut, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
