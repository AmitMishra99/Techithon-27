import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  MailCheck,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from './useAuth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

function GoogleMark() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.21-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.39 3.61v2.99h3.87c2.26-2.08 3.57-5.15 3.57-8.84z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-2.99c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.08A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.18 7.18 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.63H1.27A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.08z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.63l4 3.08C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export function AuthModal() {
  const {
    user,
    signingIn,
    authError,
    emailVerified,
    authModalOpen,
    authModalView,
    closeAuthModal,
    setAuthModalView,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordResetEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOut,
    clearError,
  } = useAuth();

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Sign up form state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  // Verification screen feedback state
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !signingIn) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [authModalOpen, signingIn, closeAuthModal]);

  useEffect(() => {
    if (!authModalOpen) return;
    setLocalError(null);
    setVerificationFeedback(null);
    if (authModalView === 'verify-email') {
      setVerificationSuccess(Boolean(user && emailVerified));
    } else {
      setVerificationSuccess(false);
    }
    if (authModalView === 'forgot-password') {
      setResetSentTo(null);
      if (!resetEmail && loginEmail) {
        setResetEmail(loginEmail);
      }
    }
  }, [authModalOpen, authModalView]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!authModalOpen) return null;

  const activeError = localError || authError;

  const clearAllErrors = () => {
    setLocalError(null);
    clearError();
  };

  const handleSwitchView = (nextView: typeof authModalView) => {
    clearAllErrors();
    setVerificationFeedback(null);
    setAuthModalView(nextView);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearAllErrors();

    const trimmedEmail = loginEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setLocalError('Please enter your password.');
      return;
    }

    await signInWithEmail({
      email: trimmedEmail,
      password: loginPassword,
      rememberMe,
    });
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearAllErrors();

    const trimmedName = fullName.trim();
    const trimmedEmail = signupEmail.trim().toLowerCase();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setLocalError('Please enter your full name (2–100 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    const strengthError = validatePasswordStrength(signupPassword);
    if (strengthError) {
      setLocalError(strengthError);
      return;
    }

    if (signupPassword !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    if (!acceptedTerms) {
      setLocalError('Please accept the Terms and Conditions to create an account.');
      return;
    }

    const result = await signUpWithEmail({
      fullName: trimmedName,
      email: trimmedEmail,
      password: signupPassword,
    });
    if (result.ok) {
      setResendCooldown(30);
    }
  };

  const handleForgotPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearAllErrors();

    const trimmedEmail = resetEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError('Please enter the email address registered with your account.');
      return;
    }

    const result = await sendPasswordResetEmail(trimmedEmail);
    if (result.ok) {
      setResetSentTo(trimmedEmail);
    }
  };

  const handleCheckVerification = async () => {
    clearAllErrors();
    setVerificationFeedback(null);
    const result = await refreshVerificationStatus();
    if (!result.ok) return;

    if (result.emailVerified) {
      setVerificationSuccess(true);
      setVerificationFeedback('Your email has been verified and synced.');
    } else {
      setVerificationFeedback(
        'Email is not verified yet. Open the verification link in your inbox (or spam folder), then click Check Verification again.',
      );
    }
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0) return;
    clearAllErrors();
    setVerificationFeedback(null);
    const result = await resendVerificationEmail();
    if (result.ok) {
      setResendCooldown(30);
      setVerificationFeedback(
        `A new verification link has been sent to ${user?.email || 'your email'}.`,
      );
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-surface-container border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-primary transition-colors';

  const modalTitles: Record<typeof authModalView, { kicker: string; title: string }> = {
    login: { kicker: 'STUDENT PORTAL', title: "Sign In to TECHITHON '27" },
    signup: { kicker: 'NEW PARTICIPANT', title: 'Create Your Account' },
    'forgot-password': { kicker: 'ACCOUNT RECOVERY', title: 'Reset Password' },
    'verify-email': {
      kicker: 'EMAIL VERIFICATION',
      title: verificationSuccess ? 'Email Verified' : 'Verify Your Email',
    },
  };

  const headerInfo = modalTitles[authModalView];

  return (
    <div
      id="auth-modal"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim/80 backdrop-blur-sm p-3 sm:p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !signingIn) {
          closeAuthModal();
        }
      }}
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto no-scrollbar rounded-lg bg-surface-container-low border border-primary/70 p-4 min-[380px]:p-6 sm:p-7 flex flex-col gap-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-outline-variant/70">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="font-mono text-xs text-primary tracking-wider">
              {headerInfo.kicker}
            </span>
            <h2
              id="auth-modal-title"
              className="font-headline text-xl sm:text-headline-md text-on-surface"
            >
              {headerInfo.title}
            </h2>
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Shared Error Alert */}
        {activeError && (
          <div
            role="alert"
            className="rounded-md bg-error-container/40 border border-error/60 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-on-error-container"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
            <span className="flex-1 leading-relaxed">{activeError}</span>
            <button
              type="button"
              onClick={clearAllErrors}
              aria-label="Dismiss error"
              className="text-on-error-container hover:opacity-80 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* VIEW 1: LOGIN */}
        {authModalView === 'login' && (
          <div className="flex flex-col gap-4">
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5" noValidate>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className="font-label text-xs text-on-surface-variant">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="font-label text-xs text-on-surface-variant"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-2 font-body text-xs text-on-surface-variant cursor-pointer select-none min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#00F0FF] rounded border-outline-variant cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleSwitchView('forgot-password')}
                  className="font-label text-xs text-primary hover:underline cursor-pointer min-h-[36px] px-1"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                aria-busy={signingIn}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.01] active:scale-95 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{signingIn ? 'Signing in...' : 'Login'}</span>
              </button>
            </form>

            <div className="relative flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-outline-variant/70" />
              <span className="font-mono text-[11px] uppercase text-on-surface-variant">or</span>
              <div className="flex-1 h-px bg-outline-variant/70" />
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-md bg-surface-container border border-outline-variant hover:border-primary/80 text-on-surface font-label text-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <GoogleMark />
              <span>Continue with Google</span>
            </button>

            <p className="text-center font-body text-xs text-on-surface-variant pt-1">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => handleSwitchView('signup')}
                className="font-label text-primary hover:underline cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          </div>
        )}

        {/* VIEW 2: SIGN UP */}
        {authModalView === 'signup' && (
          <div className="flex flex-col gap-4">
            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-3.5" noValidate>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-name" className="font-label text-xs text-on-surface-variant">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-email" className="font-label text-xs text-on-surface-variant">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="signup-password"
                  className="font-label text-xs text-on-surface-variant"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showSignupPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Min. 8 characters (letters & numbers)"
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="signup-confirm-password"
                  className="font-label text-xs text-on-surface-variant"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 font-body text-xs text-on-surface-variant cursor-pointer select-none pt-0.5 leading-relaxed">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 shrink-0 accent-[#00F0FF] rounded border-outline-variant cursor-pointer"
                />
                <span>
                  I accept the TECHITHON&apos;27 Terms &amp; Conditions and agree to verify my
                  email before event registration.
                </span>
              </label>

              <button
                type="submit"
                disabled={signingIn}
                aria-busy={signingIn}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.01] active:scale-95 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{signingIn ? 'Creating Account...' : 'Create Account'}</span>
              </button>
            </form>

            <div className="relative flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-outline-variant/70" />
              <span className="font-mono text-[11px] uppercase text-on-surface-variant">or</span>
              <div className="flex-1 h-px bg-outline-variant/70" />
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-md bg-surface-container border border-outline-variant hover:border-primary/80 text-on-surface font-label text-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              <GoogleMark />
              <span>Continue with Google</span>
            </button>

            <p className="text-center font-body text-xs text-on-surface-variant pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => handleSwitchView('login')}
                className="font-label text-primary hover:underline cursor-pointer"
              >
                Login
              </button>
            </p>
          </div>
        )}

        {/* VIEW 3: FORGOT PASSWORD */}
        {authModalView === 'forgot-password' && (
          <div className="flex flex-col gap-4">
            {resetSentTo ? (
              <div className="flex flex-col gap-4 py-1">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 shrink-0 text-primary mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-headline text-base text-on-surface">
                      Password Reset Email Sent
                    </h3>
                    <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                      We sent a password reset link to{' '}
                      <span className="text-on-surface font-medium break-all">{resetSentTo}</span>.
                      Follow the link in your inbox (or spam folder) to choose a new password.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSwitchView('login')}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Login</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleForgotPasswordSubmit}
                className="flex flex-col gap-4"
                noValidate
              >
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  Enter the email address associated with your account and we will send you a link
                  to reset your password.
                </p>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reset-email" className="font-label text-xs text-on-surface-variant">
                    Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => handleSwitchView('login')}
                    className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant font-label text-sm text-on-surface-variant hover:text-on-surface inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back to Login</span>
                  </button>

                  <button
                    type="submit"
                    disabled={signingIn}
                    aria-busy={signingIn}
                    className="min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                  >
                    {signingIn && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>{signingIn ? 'Sending Link...' : 'Send Reset Link'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* VIEW 4: EMAIL VERIFICATION */}
        {authModalView === 'verify-email' && (
          <div className="flex flex-col gap-4 py-1">
            {verificationSuccess ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 shrink-0 text-primary mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <h3 className="font-headline text-base text-on-surface">
                      Account Verified &amp; Ready
                    </h3>
                    <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                      Your email{' '}
                      <span className="text-on-surface font-medium break-all">{user?.email}</span>{' '}
                      is verified. You can now register for events and complete payments.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeAuthModal}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold cursor-pointer"
                >
                  Continue
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <MailCheck className="w-6 h-6 shrink-0 text-secondary mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-headline text-base text-on-surface">
                      Verification Link Sent
                    </h3>
                    <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                      We sent a verification email to{' '}
                      <span className="text-on-surface font-medium break-all">
                        {user?.email || 'your email address'}
                      </span>
                      . Open the link in your inbox (or spam folder), then click below to refresh
                      your status.
                    </p>
                  </div>
                </div>

                {verificationFeedback && (
                  <div className="rounded-md bg-surface-container border border-primary/50 px-3.5 py-2.5 text-xs text-on-surface leading-relaxed">
                    {verificationFeedback}
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    disabled={signingIn}
                    aria-busy={signingIn}
                    onClick={() => void handleCheckVerification()}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary glow-cyan font-label text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
                  >
                    {signingIn ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{signingIn ? 'Checking...' : "I've Verified My Email"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={signingIn || resendCooldown > 0}
                    onClick={() => void handleResendVerification()}
                    className="w-full min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-label text-sm inline-flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                  >
                    <span>
                      {resendCooldown > 0
                        ? `Resend Verification Email (${resendCooldown}s)`
                        : 'Resend Verification Email'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/60 text-xs">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void signOut()}
                    className="font-label text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    Sign Out / Switch Account
                  </button>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={closeAuthModal}
                    className="font-label text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
