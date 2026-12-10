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
  reloadCurrentUser,
  sendPasswordReset,
  sendVerificationEmailToUser,
  signInWithEmailPassword,
  signInWithGooglePopup,
  signOutCurrentUser,
  signUpWithEmailPassword,
  subscribeToAuthState,
  syncStudentProfile,
} from '../firebase';
import { apiFetch } from '../utils/api';
import { useWaitCursor } from '../utils/waitCursor';

export type AuthModalView = 'login' | 'signup' | 'forgot-password' | 'verify-email';

export interface BackendUser {
  uid: string;
  firebaseUid?: string;
  name: string;
  fullName?: string;
  email: string;
  photoURL: string;
  profilePicture?: string;
  provider: string;
  authProvider?: string;
  emailVerified?: boolean;
  role: string;
}

export interface AuthActionResult {
  ok: boolean;
  emailVerified?: boolean;
  error?: string;
}

export interface AuthContextValue {
  user: User | null;
  backendUser: BackendUser | null;
  authReady: boolean;
  signingIn: boolean;
  signingOut: boolean;
  authError: string | null;
  emailVerified: boolean;
  needsEmailVerification: boolean;
  authModalOpen: boolean;
  authModalView: AuthModalView;
  openAuthModal: (view?: AuthModalView) => void;
  closeAuthModal: () => void;
  setAuthModalView: (view: AuthModalView) => void;
  signIn: () => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signUpWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  signInWithEmail: (input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<AuthActionResult>;
  sendPasswordResetEmail: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  refreshVerificationStatus: () => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserToBackend(
  firebaseUser: User,
  options: { forceRefresh?: boolean; fullName?: string } = {},
): Promise<BackendUser | null> {
  const sendSync = async (forceRefresh: boolean) => {
    const idToken = await firebaseUser.getIdToken(forceRefresh);
    return apiFetch('/api/auth/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        ...(options.fullName ? { fullName: options.fullName.trim() } : {}),
      }),
    });
  };

  let response = await sendSync(Boolean(options.forceRefresh));
  if (response.status === 401 && !options.forceRefresh) {
    response = await sendSync(true);
  }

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
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalViewState] = useState<AuthModalView>('login');
  const [authRevision, setAuthRevision] = useState(0);

  const syncedKeyRef = useRef<string | null>(null);
  const signingInRef = useRef(false);
  const signingOutRef = useRef(false);
  const activeUidRef = useRef<string | null>(null);

  useWaitCursor(signingIn || signingOut);

  const runBackendSync = useCallback(
    async (
      firebaseUser: User,
      options: { forceRefresh?: boolean; fullName?: string } = {},
    ): Promise<BackendUser | null> => {
      try {
        void syncStudentProfile(firebaseUser).catch((error) => {
          console.error('Failed to sync student profile:', error);
        });
      } catch {
        // Ignore Firestore optional sync failures
      }

      const syncedUser = await syncUserToBackend(firebaseUser, options);
      if (syncedUser && activeUidRef.current === firebaseUser.uid) {
        setBackendUser(syncedUser);
      }
      return syncedUser;
    },
    [],
  );

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      activeUidRef.current = firebaseUser?.uid ?? null;
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        syncedKeyRef.current = null;
        setBackendUser(null);
        return;
      }

      const syncKey = `${firebaseUser.uid}:${firebaseUser.emailVerified ? '1' : '0'}`;
      if (syncedKeyRef.current !== syncKey) {
        syncedKeyRef.current = syncKey;
        void runBackendSync(firebaseUser).catch(() => {
          // Silently ignore transient profile sync failures on boot
        });
      }
    });

    return () => unsubscribe();
  }, [runBackendSync]);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const openAuthModal = useCallback((view: AuthModalView = 'login') => {
    setAuthError(null);
    setAuthModalViewState(view);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    if (signingInRef.current) return;
    setAuthError(null);
    setAuthModalOpen(false);
  }, []);

  const setAuthModalView = useCallback((view: AuthModalView) => {
    setAuthError(null);
    setAuthModalViewState(view);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (signingInRef.current) return { ok: false };
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGooglePopup();
      activeUidRef.current = signedInUser.uid;
      syncedKeyRef.current = `${signedInUser.uid}:${signedInUser.emailVerified ? '1' : '0'}`;
      await runBackendSync(signedInUser).catch(() => null);
      setAuthModalOpen(false);
      return { ok: true, emailVerified: signedInUser.emailVerified };
    } catch (error) {
      const friendlyMessage = formatFirebaseAuthError(error);
      if (friendlyMessage) {
        setAuthError(friendlyMessage);
      }
      return { ok: false, error: friendlyMessage ?? undefined };
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, [runBackendSync]);

  const signUpWithEmail = useCallback(
    async ({
      fullName,
      email,
      password,
    }: {
      fullName: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      if (signingInRef.current) return { ok: false };
      signingInRef.current = true;
      setSigningIn(true);
      setAuthError(null);
      try {
        const createdUser = await signUpWithEmailPassword({
          fullName,
          email,
          password,
        });
        activeUidRef.current = createdUser.uid;
        syncedKeyRef.current = `${createdUser.uid}:${createdUser.emailVerified ? '1' : '0'}`;
        setUser(createdUser);
        setAuthRevision((prev) => prev + 1);
        await runBackendSync(createdUser, {
          forceRefresh: true,
          fullName,
        }).catch(() => null);
        setAuthModalViewState('verify-email');
        setAuthModalOpen(true);
        return { ok: true, emailVerified: createdUser.emailVerified };
      } catch (error) {
        const friendlyMessage = formatFirebaseAuthError(error);
        if (friendlyMessage) {
          setAuthError(friendlyMessage);
        }
        return { ok: false, error: friendlyMessage ?? undefined };
      } finally {
        signingInRef.current = false;
        setSigningIn(false);
      }
    },
    [runBackendSync],
  );

  const signInWithEmail = useCallback(
    async ({
      email,
      password,
      rememberMe = true,
    }: {
      email: string;
      password: string;
      rememberMe?: boolean;
    }): Promise<AuthActionResult> => {
      if (signingInRef.current) return { ok: false };
      signingInRef.current = true;
      setSigningIn(true);
      setAuthError(null);
      try {
        const loggedInUser = await signInWithEmailPassword({
          email,
          password,
          rememberMe,
        });
        activeUidRef.current = loggedInUser.uid;
        syncedKeyRef.current = `${loggedInUser.uid}:${loggedInUser.emailVerified ? '1' : '0'}`;
        setUser(loggedInUser);
        setAuthRevision((prev) => prev + 1);
        await runBackendSync(loggedInUser, { forceRefresh: true }).catch(() => null);

        if (!loggedInUser.emailVerified) {
          setAuthModalViewState('verify-email');
          setAuthModalOpen(true);
          return { ok: true, emailVerified: false };
        }

        setAuthModalOpen(false);
        return { ok: true, emailVerified: true };
      } catch (error) {
        const friendlyMessage = formatFirebaseAuthError(error);
        if (friendlyMessage) {
          setAuthError(friendlyMessage);
        }
        return { ok: false, error: friendlyMessage ?? undefined };
      } finally {
        signingInRef.current = false;
        setSigningIn(false);
      }
    },
    [runBackendSync],
  );

  const sendPasswordResetEmailHandler = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (signingInRef.current) return { ok: false };
      signingInRef.current = true;
      setSigningIn(true);
      setAuthError(null);
      try {
        await sendPasswordReset(email);
        return { ok: true };
      } catch (error) {
        const friendlyMessage = formatFirebaseAuthError(error);
        if (friendlyMessage) {
          setAuthError(friendlyMessage);
        }
        return { ok: false, error: friendlyMessage ?? undefined };
      } finally {
        signingInRef.current = false;
        setSigningIn(false);
      }
    },
    [],
  );

  const resendVerificationEmail = useCallback(async (): Promise<AuthActionResult> => {
    if (!user || signingInRef.current) {
      return { ok: false, error: 'Please sign in first.' };
    }
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);
    try {
      await sendVerificationEmailToUser(user);
      return { ok: true };
    } catch (error) {
      const friendlyMessage = formatFirebaseAuthError(error);
      if (friendlyMessage) {
        setAuthError(friendlyMessage);
      }
      return { ok: false, error: friendlyMessage ?? undefined };
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, [user]);

  const refreshVerificationStatus = useCallback(async (): Promise<AuthActionResult> => {
    if (!user || signingInRef.current) {
      return { ok: false, error: 'Please sign in first.' };
    }
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);
    try {
      const refreshedUser = await reloadCurrentUser(user);
      activeUidRef.current = refreshedUser.uid;
      syncedKeyRef.current = `${refreshedUser.uid}:${refreshedUser.emailVerified ? '1' : '0'}`;
      setUser(refreshedUser);
      setAuthRevision((prev) => prev + 1);
      await runBackendSync(refreshedUser, { forceRefresh: true }).catch(() => null);
      return { ok: true, emailVerified: refreshedUser.emailVerified };
    } catch (error) {
      const friendlyMessage = formatFirebaseAuthError(error);
      if (friendlyMessage) {
        setAuthError(friendlyMessage);
      }
      return { ok: false, error: friendlyMessage ?? undefined };
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  }, [user, runBackendSync]);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    setAuthError(null);

    try {
      const currentToken = user ? await user.getIdToken().catch(() => '') : '';
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        headers: currentToken
          ? { Authorization: `Bearer ${currentToken}` }
          : undefined,
      }).catch(() => null);

      activeUidRef.current = null;
      syncedKeyRef.current = null;
      setBackendUser(null);
      setAuthModalOpen(false);
      await signOutCurrentUser();
    } catch (error) {
      console.error('Sign out failed:', error);
      setAuthError('Could not sign out cleanly. Please try again.');
    } finally {
      signingOutRef.current = false;
      setSigningOut(false);
    }
  }, [user]);

  const isPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password'),
  );
  const emailVerified = Boolean(
    user && (user.emailVerified || !isPasswordProvider),
  );
  const needsEmailVerification = Boolean(
    user && isPasswordProvider && !user.emailVerified,
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      backendUser,
      authReady,
      signingIn,
      signingOut,
      authError,
      emailVerified,
      needsEmailVerification,
      authModalOpen,
      authModalView,
      openAuthModal,
      closeAuthModal,
      setAuthModalView,
      signIn: signInWithGoogle,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordResetEmail: sendPasswordResetEmailHandler,
      resendVerificationEmail,
      refreshVerificationStatus,
      signOut,
      clearError,
    }),
    [
      user,
      backendUser,
      authReady,
      signingIn,
      signingOut,
      authError,
      emailVerified,
      needsEmailVerification,
      authModalOpen,
      authModalView,
      authRevision,
      openAuthModal,
      closeAuthModal,
      setAuthModalView,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordResetEmailHandler,
      resendVerificationEmail,
      refreshVerificationStatus,
      signOut,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
