import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  LogIn,
  LogOut,
  MailCheck,
  X,
} from 'lucide-react';
import { useAuth } from './useAuth';

export function StudentAuthControl() {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);

  const {
    user,
    backendUser,
    authReady,
    signingIn,
    signingOut,
    authError,
    needsEmailVerification,
    openAuthModal,
    signOut,
    clearError,
  } = useAuth();

  const displayName =
    backendUser?.fullName?.trim() ||
    backendUser?.name?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split('@')[0]?.trim() ||
    'Techie';
  const firstName = displayName.split(/\s+/)[0] || 'Techie';
  const avatarInitial = firstName.charAt(0).toUpperCase() || 'T';
  const providerLabel =
    backendUser?.authProvider === 'password' ||
    user?.providerData?.some((p) => p.providerId === 'password')
      ? 'Email Account'
      : 'Google Account';

  useEffect(() => {
    setAvatarError(false);
    setProfileMenuOpen(false);
  }, [user?.uid, user?.photoURL]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [profileMenuOpen]);

  const handleLoginClick = () => {
    openAuthModal('login');
  };

  const handleOpenVerifyClick = () => {
    setProfileMenuOpen(false);
    openAuthModal('verify-email');
  };

  const handleSignOutClick = async () => {
    setProfileMenuOpen(false);
    await signOut();
  };

  return (
    <div ref={profileContainerRef} className="relative">
      {!authReady ? (
        <div
          aria-hidden="true"
          className="w-24 h-10 rounded-md bg-surface-container border border-outline-variant/60 opacity-60"
        />
      ) : user ? (
        <>
          <button
            id="nav-profile-btn"
            type="button"
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 sm:gap-2.5 min-h-[40px] pl-1.5 pr-2.5 sm:pr-3 py-1 rounded-full bg-surface-container/90 hover:bg-surface-container border border-primary/50 hover:border-primary text-on-surface transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-primary/70 bg-primary/20 flex items-center justify-center shrink-0">
              {user.photoURL && !avatarError ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="font-display font-bold text-xs sm:text-sm text-primary">
                  {avatarInitial}
                </span>
              )}
            </span>
            <span className="font-label text-xs sm:text-label-lg text-on-surface whitespace-nowrap max-w-[76px] min-[380px]:max-w-[104px] sm:max-w-[150px] truncate">
              Hi {firstName}
            </span>
            {needsEmailVerification && (
              <AlertCircle
                className="w-3.5 h-3.5 text-secondary shrink-0"
                aria-label="Email verification pending"
              />
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-on-surface-variant transition-transform duration-150 shrink-0 ${
                profileMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              aria-label="Student account menu"
              className="absolute right-0 mt-2 w-68 rounded-lg bg-surface-container-high border border-outline-variant shadow-xl p-3 z-40"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-outline-variant">
                <span className="w-10 h-10 rounded-full overflow-hidden border border-primary/70 bg-primary/20 flex items-center justify-center shrink-0">
                  {user.photoURL && !avatarError ? (
                    <img
                      src={user.photoURL}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <span className="font-display font-bold text-sm text-primary">
                      {avatarInitial}
                    </span>
                  )}
                </span>
                <div className="min-w-0">
                  <p className="font-label text-sm font-semibold text-on-surface truncate">
                    {displayName}
                  </p>
                  {user.email && (
                    <p className="font-body text-xs text-on-surface-variant truncate">
                      {user.email}
                    </p>
                  )}
                  <p className="font-mono text-[10px] text-on-surface-variant/80 mt-0.5 truncate">
                    {providerLabel}
                    {needsEmailVerification ? ' · Unverified' : ' · Verified'}
                    {backendUser?.role === 'admin' ? ' · Admin' : ''}
                  </p>
                </div>
              </div>

              {needsEmailVerification && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleOpenVerifyClick}
                  className="mt-2 w-full min-h-[40px] px-3 rounded-md flex items-center gap-2 font-label text-sm text-secondary hover:bg-secondary/10 transition-colors cursor-pointer"
                >
                  <MailCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Verify Email Address</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                aria-busy={signingOut}
                onClick={handleSignOutClick}
                className="mt-1 w-full min-h-[40px] px-3 rounded-md flex items-center gap-2 font-label text-sm text-on-surface hover:text-error hover:bg-error/10 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {signingOut ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <button
          id="nav-login-btn"
          type="button"
          disabled={signingIn}
          aria-busy={signingIn}
          onClick={handleLoginClick}
          className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[40px] px-3 sm:px-4 rounded-md bg-primary/15 hover:bg-primary/25 border border-primary/60 hover:border-primary text-primary font-label text-xs sm:text-label-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {signingIn ? (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{signingIn ? 'Signing in...' : 'Login'}</span>
        </button>
      )}

      {authError && !user && (
        <div
          role="alert"
          className="absolute right-0 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-lg bg-surface-container-high border border-error/60 shadow-xl p-3 flex items-start gap-2 z-40"
        >
          <p className="font-body text-xs text-on-surface flex-1 leading-relaxed">
            {authError}
          </p>
          <button
            type="button"
            aria-label="Dismiss sign-in notice"
            onClick={clearError}
            className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
