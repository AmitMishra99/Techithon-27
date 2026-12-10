import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogIn,
  MailCheck,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../auth';
import { type AccentTone, type EventCategoryItem } from '../data/festivalData';
import { apiFetch } from '../utils/api';
import { ensureRazorpayLoaded } from '../utils/razorpayCheckout';
import {
  isConfirmedRegistration,
  isPendingPaymentRegistration,
  type UserRegistrationSummary,
} from '../utils/useMyRegistrations';
import { useWaitCursor } from '../utils/waitCursor';

interface EventRegistrationModalProps {
  event: EventCategoryItem | null;
  existingRegistration?: UserRegistrationSummary | null;
  onRegistrationUpdated?: (registration: UserRegistrationSummary) => void;
  onRefreshRegistrations?: () => void;
  onClose: () => void;
}

interface MemberFormState {
  name: string;
  email: string;
  phone: string;
  collegeName: string;
  branch: string;
  year: string;
}

interface PendingPaymentState {
  registrationId: string;
  registrationNumber: string;
  eventTitle: string;
  teamName: string;
  teamSize: number;
  registrationFee: number;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
}

interface RegistrationSuccessState {
  registrationNumber: string;
  eventTitle: string;
  teamName: string;
  teamSize: number;
  registrationStatus: string;
  paymentStatus: string;
  amountPaid: number;
  paymentId: string;
}

const EMPTY_MEMBER: MemberFormState = {
  name: '',
  email: '',
  phone: '',
  collegeName: '',
  branch: '',
  year: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const MODAL_ACCENT_MAP: Record<
  AccentTone,
  { border: string; accentText: string; primaryBtn: string }
> = {
  primary: {
    border: 'border-primary/70',
    accentText: 'text-primary',
    primaryBtn:
      'bg-primary text-on-primary glow-cyan focus-visible:outline-primary',
  },
  secondary: {
    border: 'border-secondary/70',
    accentText: 'text-secondary',
    primaryBtn:
      'bg-secondary text-on-secondary glow-magenta focus-visible:outline-secondary',
  },
  tertiary: {
    border: 'border-tertiary/70',
    accentText: 'text-tertiary',
    primaryBtn:
      'bg-tertiary text-on-tertiary glow-blue focus-visible:outline-tertiary',
  },
};

function formatDeadline(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'TBA';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatFee(fee: number): string {
  return fee === 0 ? 'Free' : `₹${fee.toLocaleString('en-IN')}`;
}

function createInitialMembers(event: EventCategoryItem | null): MemberFormState[] {
  if (!event || event.registrationType === 'individual') {
    return [];
  }
  const requiredExtra = Math.max(0, event.minTeamSize - 1);
  return Array.from({ length: requiredExtra }, () => ({ ...EMPTY_MEMBER }));
}

export function EventRegistrationModal({
  event,
  existingRegistration = null,
  onRegistrationUpdated,
  onRefreshRegistrations,
  onClose,
}: EventRegistrationModalProps) {
  const {
    user,
    signingIn,
    authError,
    needsEmailVerification,
    authModalOpen,
    openAuthModal,
    signInWithGoogle,
    refreshVerificationStatus,
    resendVerificationEmail,
    signOut,
    clearError,
  } = useAuth();

  const [teamName, setTeamName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [leaderCollegeName, setLeaderCollegeName] = useState('');
  const [leaderBranch, setLeaderBranch] = useState('');
  const [leaderYear, setLeaderYear] = useState('');
  const [members, setMembers] = useState<MemberFormState[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [awaitingCheckout, setAwaitingCheckout] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PendingPaymentState | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<RegistrationSuccessState | null>(null);
  const isMountedRef = useRef(true);
  const hydratedRegKeyRef = useRef<string | null>(null);

  const isBusy = submitting || verifyingPayment;
  useWaitCursor(isBusy || signingIn);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!event) return;
    hydratedRegKeyRef.current = null;
    clearError();
    setTeamName(existingRegistration?.teamName || '');
    setLeaderName(user?.displayName?.trim() || user?.email?.split('@')[0] || '');
    setLeaderPhone('');
    setLeaderCollegeName('');
    setLeaderBranch('');
    setLeaderYear('');
    setMembers(createInitialMembers(event));
    setFormError(null);
    setSubmitting(false);
    setVerifyingPayment(false);
    setAwaitingCheckout(false);
    setPaymentError(null);
    setGateNotice(null);
    setPendingPayment(null);
    setConfirmation(null);
  }, [event?.id, user?.uid, clearError]);

  useEffect(() => {
    if (!event || !existingRegistration) return;
    const regKey = `${existingRegistration.registrationId}:${existingRegistration.paymentStatus}`;
    if (hydratedRegKeyRef.current === regKey) return;

    if (isConfirmedRegistration(existingRegistration)) {
      hydratedRegKeyRef.current = regKey;
      setPendingPayment(null);
      setConfirmation({
        registrationNumber: existingRegistration.registrationNumber,
        eventTitle: event.title,
        teamName: existingRegistration.teamName || event.title,
        teamSize: existingRegistration.teamSize,
        registrationStatus: existingRegistration.registrationStatus || 'submitted',
        paymentStatus:
          existingRegistration.paymentStatus === 'not_applicable'
            ? 'Free'
            : existingRegistration.paymentStatus,
        amountPaid:
          existingRegistration.paymentStatus === 'not_applicable'
            ? 0
            : existingRegistration.registrationFee,
        paymentId:
          existingRegistration.razorpayPaymentId ||
          (existingRegistration.paymentStatus === 'not_applicable'
            ? 'Free Entry'
            : 'Verified'),
      });
      return;
    }

    if (
      isPendingPaymentRegistration(existingRegistration) &&
      user &&
      !confirmation &&
      !submitting &&
      !awaitingCheckout &&
      !verifyingPayment
    ) {
      hydratedRegKeyRef.current = regKey;
      setTeamName((prev) => prev || existingRegistration.teamName || '');
      setPendingPayment({
        registrationId: existingRegistration.registrationId,
        registrationNumber: existingRegistration.registrationNumber,
        eventTitle: event.title,
        teamName: existingRegistration.teamName || event.title,
        teamSize: existingRegistration.teamSize,
        registrationFee: existingRegistration.registrationFee || event.registrationFee,
        leaderName: user.displayName?.trim() || user.email?.split('@')[0] || '',
        leaderEmail: user.email || '',
        leaderPhone: '',
      });
    }
  }, [
    event,
    existingRegistration,
    user,
    confirmation,
    submitting,
    awaitingCheckout,
    verifyingPayment,
  ]);

  useEffect(() => {
    if (!event) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !verifyingPayment && !awaitingCheckout && !authModalOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [event, onClose, verifyingPayment, awaitingCheckout, authModalOpen]);

  if (!event) return null;

  const styles = MODAL_ACCENT_MAP[event.accent];
  const isIndividual = event.registrationType === 'individual';
  const currentTeamSize = 1 + members.length;
  const canAddMember = !isIndividual && currentTeamSize < event.maxTeamSize;
  const canRemoveMember = !isIndividual && currentTeamSize > event.minTeamSize;

  const handleMemberChange = (
    index: number,
    field: keyof MemberFormState,
    value: string,
  ) => {
    setMembers((prev) =>
      prev.map((member, idx) => (idx === index ? { ...member, [field]: value } : member)),
    );
  };

  const handleAddMember = () => {
    if (!canAddMember) return;
    setFormError(null);
    setMembers((prev) => [...prev, { ...EMPTY_MEMBER }]);
  };

  const handleRemoveMember = (index: number) => {
    if (!canRemoveMember) return;
    setFormError(null);
    setMembers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || submitting) return;
    setFormError(null);

    const trimmedTeamName = teamName.trim();
    if (!trimmedTeamName) {
      setFormError('Team name is required.');
      return;
    }

    const trimmedLeader = {
      name: leaderName.trim(),
      phone: leaderPhone.replace(/[\s()-]/g, '').trim(),
      collegeName: leaderCollegeName.trim(),
      branch: leaderBranch.trim(),
      year: leaderYear.trim(),
    };

    if (
      !trimmedLeader.name ||
      !trimmedLeader.collegeName ||
      !trimmedLeader.branch ||
      !trimmedLeader.year
    ) {
      setFormError('Please fill in all team leader details.');
      return;
    }

    if (!PHONE_REGEX.test(trimmedLeader.phone)) {
      setFormError('Leader phone number must be 10 to 15 digits.');
      return;
    }

    const leaderEmail = (user.email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(leaderEmail)) {
      setFormError('Your signed-in account must include a valid email address.');
      return;
    }

    const seenEmails = new Set<string>([leaderEmail]);
    const sanitizedMembers: MemberFormState[] = [];

    if (!isIndividual) {
      if (currentTeamSize < event.minTeamSize) {
        setFormError(
          `Team size must be at least ${event.minTeamSize} (including the team leader).`,
        );
        return;
      }
      if (currentTeamSize > event.maxTeamSize) {
        setFormError(
          `Team size cannot exceed ${event.maxTeamSize} (including the team leader).`,
        );
        return;
      }

      for (let i = 0; i < members.length; i += 1) {
        const m = members[i];
        const cleanedMember: MemberFormState = {
          name: m.name.trim(),
          email: m.email.trim().toLowerCase(),
          phone: m.phone.replace(/[\s()-]/g, '').trim(),
          collegeName: m.collegeName.trim(),
          branch: m.branch.trim(),
          year: m.year.trim(),
        };

        if (
          !cleanedMember.name ||
          !cleanedMember.collegeName ||
          !cleanedMember.branch ||
          !cleanedMember.year
        ) {
          setFormError(`Please complete all academic and contact fields for Member #${i + 1}.`);
          return;
        }

        if (!EMAIL_REGEX.test(cleanedMember.email)) {
          setFormError(`Please enter a valid email address for Member #${i + 1}.`);
          return;
        }

        if (seenEmails.has(cleanedMember.email)) {
          setFormError(`Duplicate email address detected for Member #${i + 1}.`);
          return;
        }
        seenEmails.add(cleanedMember.email);

        if (!PHONE_REGEX.test(cleanedMember.phone)) {
          setFormError(`Member #${i + 1} phone number must be 10 to 15 digits.`);
          return;
        }

        sanitizedMembers.push(cleanedMember);
      }
    }

    setSubmitting(true);
    setPaymentError(null);

    try {
      const targetEventId = event._id || event.id;
      if (!OBJECT_ID_REGEX.test(targetEventId)) {
        setFormError('This event is temporarily unavailable. Please refresh and try again.');
        return;
      }

      const sendRegistration = async (forceRefresh: boolean) => {
        const idToken = await user.getIdToken(forceRefresh);
        return apiFetch(`/api/registrations/${targetEventId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            teamName: trimmedTeamName,
            leader: trimmedLeader,
            members: isIndividual ? [] : sanitizedMembers,
          }),
        });
      };

      let response = await sendRegistration(false);
      if (response.status === 401) {
        response = await sendRegistration(true);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setFormError('Registration service is temporarily unavailable. Please try again shortly.');
        return;
      }

      const payload = (await response.json()) as {
        success?: boolean;
        offline?: boolean;
        requiresPayment?: boolean;
        code?: string;
        message?: string;
        registration?: {
          registrationId: string;
          registrationNumber?: string;
          teamName?: string;
          teamSize: number;
          registrationFee?: number;
          paymentStatus?: string;
          registrationStatus: string;
        };
      };

      if (payload.offline) {
        setFormError(
          'Registration service is temporarily unavailable. Please try again in a moment.',
        );
        return;
      }

      if (!response.ok || !payload.success || !payload.registration) {
        if (response.status === 403 && payload.code === 'EMAIL_NOT_VERIFIED') {
          void refreshVerificationStatus();
        }
        if (response.status === 409) {
          onRefreshRegistrations?.();
        }
        setFormError(payload.message || 'Registration could not be completed. Please try again.');
        return;
      }

      const reg = payload.registration;
      const fee = Number(reg.registrationFee ?? event.registrationFee ?? 0);

      if (!payload.requiresPayment || fee <= 0) {
        onRegistrationUpdated?.({
          registrationId: reg.registrationId,
          registrationNumber: reg.registrationNumber || reg.registrationId,
          eventId: targetEventId,
          eventName: event.title,
          eventCategory: event.category,
          registrationType: event.registrationType,
          teamName: reg.teamName || trimmedTeamName,
          teamSize: reg.teamSize,
          registrationFee: 0,
          paymentStatus: 'not_applicable',
          registrationStatus: reg.registrationStatus || 'submitted',
          participantRole: 'leader',
        });
        setConfirmation({
          registrationNumber: reg.registrationNumber || reg.registrationId,
          eventTitle: event.title,
          teamName: reg.teamName || trimmedTeamName,
          teamSize: reg.teamSize,
          registrationStatus: reg.registrationStatus,
          paymentStatus: 'Free',
          amountPaid: 0,
          paymentId: 'Free Entry',
        });
        return;
      }

      const pendingData: PendingPaymentState = {
        registrationId: reg.registrationId,
        registrationNumber: reg.registrationNumber || reg.registrationId,
        eventTitle: event.title,
        teamName: reg.teamName || trimmedTeamName,
        teamSize: reg.teamSize,
        registrationFee: fee,
        leaderName: trimmedLeader.name,
        leaderEmail: leaderEmail,
        leaderPhone: trimmedLeader.phone,
      };

      onRegistrationUpdated?.({
        registrationId: reg.registrationId,
        registrationNumber: reg.registrationNumber || reg.registrationId,
        eventId: targetEventId,
        eventName: event.title,
        eventCategory: event.category,
        registrationType: event.registrationType,
        teamName: reg.teamName || trimmedTeamName,
        teamSize: reg.teamSize,
        registrationFee: fee,
        paymentStatus: 'pending',
        registrationStatus: reg.registrationStatus || 'submitted',
        participantRole: 'leader',
      });
      setPendingPayment(pendingData);
      await initiateRazorpayCheckout(pendingData);
    } catch {
      setFormError('Unable to complete registration right now. Please check your connection and try again.');
    } finally {
      if (isMountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const reportPaymentFailure = async (
    registrationId: string,
    razorpayOrderId: string,
    code: string,
    reason: string,
  ) => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      await apiFetch('/api/payments/failure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          registrationId,
          razorpayOrderId,
          code,
          reason,
        }),
      });
    } catch {
      // Non-blocking audit notification; user can still retry directly
    }
  };

  const initiateRazorpayCheckout = async (pending: PendingPaymentState) => {
    if (!user) return;
    setSubmitting(true);
    setPaymentError(null);

    try {
      const requestOrder = async (forceRefresh: boolean) => {
        const idToken = await user.getIdToken(forceRefresh);
        return apiFetch('/api/payments/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            registrationId: pending.registrationId,
          }),
        });
      };

      let orderResponse = await requestOrder(false);
      if (orderResponse.status === 401) {
        orderResponse = await requestOrder(true);
      }

      const contentType = orderResponse.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setPaymentError('Payment gateway is temporarily unavailable. Please try again shortly.');
        return;
      }

      const orderPayload = (await orderResponse.json()) as {
        success?: boolean;
        code?: string;
        message?: string;
        order?: {
          orderId: string;
          amount: number;
          amountPaise: number;
          currency: string;
          keyId: string;
        };
      };

      if (!orderResponse.ok || !orderPayload.success || !orderPayload.order) {
        if (orderResponse.status === 403 && orderPayload.code === 'EMAIL_NOT_VERIFIED') {
          void refreshVerificationStatus();
        }
        setPaymentError(
          orderPayload.message || 'Unable to create payment order. Please retry.',
        );
        return;
      }

      await ensureRazorpayLoaded();
      if (!window.Razorpay) {
        setPaymentError('Payment checkout failed to initialize. Please retry.');
        return;
      }

      const { order } = orderPayload;
      let paymentCallbackStarted = false;
      let failureRecorded = false;

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: "TECHITHON'27",
        description: `${pending.eventTitle} · ${pending.teamName}`,
        order_id: order.orderId,
        prefill: {
          name: pending.leaderName,
          email: pending.leaderEmail,
          contact: pending.leaderPhone,
        },
        notes: {
          registrationNumber: pending.registrationNumber,
          event: pending.eventTitle,
        },
        theme: {
          color: '#00f0ff',
        },
        modal: {
          escape: true,
          backdropclose: false,
          ondismiss: () => {
            if (!isMountedRef.current || paymentCallbackStarted) return;
            setAwaitingCheckout(false);
            setSubmitting(false);
            if (!failureRecorded) {
              failureRecorded = true;
              void reportPaymentFailure(
                pending.registrationId,
                order.orderId,
                'PAYMENT_CANCELLED',
                'Checkout closed before completing payment',
              );
            }
            setPaymentError(
              'Payment was cancelled before completion. Your registration details are saved — click Retry Payment to finish.',
            );
          },
        },
        handler: async (rzpResponse) => {
          paymentCallbackStarted = true;
          if (!isMountedRef.current) return;
          setAwaitingCheckout(false);
          setVerifyingPayment(true);
          setPaymentError(null);

          try {
            const verifyPayment = async (forceRefresh: boolean) => {
              const freshToken = await user.getIdToken(forceRefresh);
              return apiFetch('/api/payments/verify', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${freshToken}`,
                },
                body: JSON.stringify({
                  registrationId: pending.registrationId,
                  razorpay_order_id: rzpResponse.razorpay_order_id,
                  razorpay_payment_id: rzpResponse.razorpay_payment_id,
                  razorpay_signature: rzpResponse.razorpay_signature,
                }),
              });
            };

            let verifyRes = await verifyPayment(false);
            if (verifyRes.status === 401) {
              verifyRes = await verifyPayment(true);
            }

            const verifyContentType = verifyRes.headers.get('content-type') || '';
            if (!verifyContentType.includes('application/json')) {
              setPaymentError(
                'Unable to verify payment right now. Please contact support or retry.',
              );
              return;
            }

            const verifyPayload = (await verifyRes.json()) as {
              success?: boolean;
              message?: string;
              registration?: {
                registrationNumber?: string;
                teamName?: string;
                teamSize?: number;
                registrationFee?: number;
                paymentStatus?: string;
                razorpayPaymentId?: string;
                registrationStatus?: string;
              };
              payment?: {
                razorpayPaymentId?: string;
                amount?: number;
                paymentStatus?: string;
              };
            };

            if (!verifyRes.ok || !verifyPayload.success || !verifyPayload.registration) {
              setPaymentError(
                verifyPayload.message ||
                  'Payment verification could not be confirmed. Please retry payment.',
              );
              return;
            }

            const confirmedReg = verifyPayload.registration;
            const confirmedPaymentId =
              verifyPayload.payment?.razorpayPaymentId ||
              confirmedReg.razorpayPaymentId ||
              rzpResponse.razorpay_payment_id;
            const confirmedAmount =
              verifyPayload.payment?.amount ?? pending.registrationFee;
            onRegistrationUpdated?.({
              registrationId: pending.registrationId,
              registrationNumber:
                confirmedReg.registrationNumber || pending.registrationNumber,
              eventId: event._id || event.id,
              eventName: pending.eventTitle,
              eventCategory: event.category,
              registrationType: event.registrationType,
              teamName: confirmedReg.teamName || pending.teamName,
              teamSize: confirmedReg.teamSize ?? pending.teamSize,
              registrationFee: confirmedAmount,
              paymentStatus: 'paid',
              razorpayPaymentId: confirmedPaymentId,
              registrationStatus: confirmedReg.registrationStatus || 'submitted',
              participantRole: 'leader',
            });
            setPendingPayment(null);
            setConfirmation({
              registrationNumber:
                confirmedReg.registrationNumber || pending.registrationNumber,
              eventTitle: pending.eventTitle,
              teamName: confirmedReg.teamName || pending.teamName,
              teamSize: confirmedReg.teamSize ?? pending.teamSize,
              registrationStatus: confirmedReg.registrationStatus || 'submitted',
              paymentStatus: confirmedReg.paymentStatus || 'paid',
              amountPaid: confirmedAmount,
              paymentId: confirmedPaymentId,
            });
          } catch {
            if (isMountedRef.current) {
              setPaymentError(
                'Network error while verifying payment. Please retry or check again shortly.',
              );
            }
          } finally {
            if (isMountedRef.current) {
              setVerifyingPayment(false);
            }
          }
        },
      });

      rzp.on('payment.failed', (errResponse) => {
        if (!isMountedRef.current) return;
        const code = errResponse?.error?.code || 'PAYMENT_FAILED';
        const reason =
          errResponse?.error?.description ||
          errResponse?.error?.reason ||
          'Payment failed during checkout';

        failureRecorded = true;
        setAwaitingCheckout(false);
        setSubmitting(false);
        setPaymentError(`${reason}. Please retry payment to complete registration.`);
        void reportPaymentFailure(pending.registrationId, order.orderId, code, reason);
      });

      setSubmitting(false);
      setAwaitingCheckout(true);
      rzp.open();
    } catch (err) {
      if (isMountedRef.current) {
        setAwaitingCheckout(false);
        setPaymentError(
          err instanceof Error
            ? err.message
            : 'Unable to open payment checkout. Please retry.',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const inputClass =
    'w-full min-h-[42px] px-3 py-2 rounded-md bg-surface-container border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-primary transition-colors';

  return (
    <div
      id="event-registration-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 backdrop-blur-sm p-3 sm:p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !verifyingPayment && !awaitingCheckout) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-2xl max-h-[90dvh] overflow-y-auto no-scrollbar rounded-lg bg-surface-container-low border ${styles.border} p-4 min-[380px]:p-6 sm:p-8 flex flex-col gap-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)]`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant/70">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-on-surface-variant tabular-nums">
              <span className={styles.accentText}>{event.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {isIndividual
                  ? 'Individual (1)'
                  : `Team (${event.minTeamSize}–${event.maxTeamSize})`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatFee(event.registrationFee)}</span>
              <span aria-hidden="true">·</span>
              <span>Due {formatDeadline(event.registrationDeadline)}</span>
            </div>
            <h2
              id="registration-modal-title"
              className="font-headline text-xl sm:text-headline-md text-on-surface"
            >
              Register for {event.title}
            </h2>
          </div>

          <button
            type="button"
            disabled={verifyingPayment || awaitingCheckout}
            onClick={onClose}
            aria-label="Close registration dialog"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-wait"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Gate 1: User Not Logged In */}
        {!user ? (
          <div className="flex flex-col gap-5 py-2">
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-lg text-on-surface">
                Sign in to continue registration
              </h3>
              <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                Sign in with your Email &amp; Password or Google account first. As soon as your
                verified account is ready, you will proceed directly to the registration form for{' '}
                <span className="text-on-surface font-medium">{event.title}</span>.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-md bg-error-container/40 border border-error/60 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-on-error-container"
              >
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss login error"
                  className="text-on-error-container hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant font-label text-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => openAuthModal('signup')}
                className="min-h-[44px] px-4 py-2.5 rounded-md bg-surface-container border border-primary/50 hover:border-primary text-primary font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Sign Up</span>
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => openAuthModal('login')}
                className="min-h-[44px] px-4 py-2.5 rounded-md bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Login with Email</span>
              </button>
              <button
                type="button"
                disabled={signingIn}
                aria-busy={signingIn}
                onClick={() => void signInWithGoogle()}
                className={`min-h-[44px] px-5 py-2.5 rounded-md font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:cursor-wait cursor-pointer whitespace-nowrap ${styles.primaryBtn}`}
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            </div>
          </div>
        ) : needsEmailVerification ? (
          /* Gate 2: Email Verification Required Before Registration / Payment */
          <div className="flex flex-col gap-5 py-2">
            <div className="flex items-start gap-3">
              <MailCheck
                className={`w-6 h-6 shrink-0 mt-0.5 ${styles.accentText}`}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1.5">
                <h3 className="font-headline text-lg text-on-surface">
                  Verify your email to register
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  Your account{' '}
                  <span className="text-on-surface font-medium break-all">{user.email}</span> must
                  be verified before submitting event registrations or payments. Check your inbox
                  (or spam folder) for the verification link, then click below.
                </p>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-md bg-error-container/40 border border-error/60 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-on-error-container"
              >
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss verification error"
                  className="text-on-error-container hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {gateNotice && (
              <div className="rounded-md bg-surface-container border border-primary/50 px-3.5 py-2.5 text-xs text-on-surface leading-relaxed">
                {gateNotice}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signOut()}
                className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant font-label text-sm text-on-surface-variant hover:text-error transition-colors cursor-pointer whitespace-nowrap"
              >
                Switch Account
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setGateNotice(null);
                  void resendVerificationEmail().then((res) => {
                    if (res.ok && isMountedRef.current) {
                      setGateNotice(
                        `Verification link sent to ${user.email || 'your email'}. Check your inbox or spam folder.`,
                      );
                    }
                  });
                }}
                className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant hover:border-primary font-label text-sm text-on-surface transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                disabled={signingIn}
                aria-busy={signingIn}
                onClick={() => {
                  setGateNotice(null);
                  void refreshVerificationStatus().then((res) => {
                    if (res.ok && !res.emailVerified && isMountedRef.current) {
                      setGateNotice(
                        'Email is not verified yet. Open the link in your inbox, then click this button again.',
                      );
                    }
                  });
                }}
                className={`min-h-[44px] px-5 py-2.5 rounded-md font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:cursor-wait cursor-pointer whitespace-nowrap ${styles.primaryBtn}`}
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{signingIn ? 'Checking...' : "I've Verified My Email"}</span>
              </button>
            </div>
          </div>
        ) : confirmation ? (
          /* Step 4: Verified Registration Confirmation */
          <div className="flex flex-col gap-5 py-2">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`w-6 h-6 shrink-0 mt-0.5 ${styles.accentText}`}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-lg text-on-surface">
                  Registration Confirmed
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  {confirmation.amountPaid > 0
                    ? isIndividual || confirmation.teamSize <= 1
                      ? 'Your payment has been verified and your confirmation receipt has been sent to your email.'
                      : 'Your payment has been verified and confirmation receipts have been sent to all team participants.'
                    : isIndividual || confirmation.teamSize <= 1
                      ? 'Your registration is confirmed and your confirmation receipt has been sent to your email.'
                      : 'Your registration is confirmed and confirmation receipts have been sent to all team participants.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md bg-surface-container border border-outline-variant p-4 font-mono text-xs tabular-nums">
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">REGISTRATION NO.</span>
                <span className={`${styles.accentText} font-semibold break-all`}>
                  {confirmation.registrationNumber}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">PAYMENT STATUS</span>
                <span className="text-emerald-400 font-semibold uppercase">
                  {confirmation.paymentStatus}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">EVENT</span>
                <span className="text-on-surface">{confirmation.eventTitle}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">
                  {isIndividual ? 'TEAM / HANDLE' : 'TEAM NAME'}
                </span>
                <span className="text-on-surface font-semibold">{confirmation.teamName}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">AMOUNT PAID</span>
                <span className="text-on-surface font-semibold">
                  {formatFee(confirmation.amountPaid)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">PAYMENT ID</span>
                <span className="text-on-surface break-all">{confirmation.paymentId}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className={`min-h-[44px] px-6 py-2.5 rounded-md font-label text-sm font-semibold cursor-pointer whitespace-nowrap ${styles.primaryBtn}`}
              >
                Done
              </button>
            </div>
          </div>
        ) : pendingPayment ? (
          /* Step 3: Payment Pending / Retry Checkout */
          <div className="flex flex-col gap-5 py-2" aria-busy={isBusy || awaitingCheckout}>
            <div className="flex items-start gap-3">
              {verifyingPayment ? (
                <Loader2
                  className={`w-6 h-6 shrink-0 mt-0.5 animate-spin ${styles.accentText}`}
                  aria-hidden="true"
                />
              ) : paymentError ? (
                <AlertCircle
                  className="w-6 h-6 shrink-0 mt-0.5 text-error"
                  aria-hidden="true"
                />
              ) : (
                <CreditCard
                  className={`w-6 h-6 shrink-0 mt-0.5 ${styles.accentText}`}
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-lg text-on-surface">
                  {verifyingPayment
                    ? 'Verifying Your Payment...'
                    : awaitingCheckout
                      ? 'Complete Payment in Checkout Window'
                      : 'Complete Payment to Confirm Registration'}
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  {verifyingPayment
                    ? 'Confirming payment signature and issuing registration receipt.'
                    : 'Pay securely via UPI, Credit/Debit Cards, Net Banking, or Wallets. Your registration details are saved safely.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md bg-surface-container border border-outline-variant p-4 font-mono text-xs tabular-nums">
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">REGISTRATION NO.</span>
                <span className={`${styles.accentText} font-semibold`}>
                  {pendingPayment.registrationNumber}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">AMOUNT PAYABLE</span>
                <span className="text-on-surface font-semibold">
                  {formatFee(pendingPayment.registrationFee)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">EVENT</span>
                <span className="text-on-surface">{pendingPayment.eventTitle}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-on-surface-variant">
                  {isIndividual ? 'TEAM / HANDLE' : 'TEAM NAME'}
                </span>
                <span className="text-on-surface font-semibold">{pendingPayment.teamName}</span>
              </div>
            </div>

            {paymentError && (
              <div
                role="alert"
                className="rounded-md bg-error-container/40 border border-error/60 px-3.5 py-2.5 text-xs text-on-error-container"
              >
                {paymentError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
              <button
                type="button"
                disabled={isBusy || awaitingCheckout}
                onClick={() => {
                  setPendingPayment(null);
                  setPaymentError(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant font-label text-sm text-on-surface-variant hover:text-on-surface transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                disabled={isBusy || awaitingCheckout}
                aria-busy={isBusy || awaitingCheckout}
                onClick={() => void initiateRazorpayCheckout(pendingPayment)}
                className={`min-h-[44px] px-6 py-2.5 rounded-md font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:cursor-wait cursor-pointer whitespace-nowrap ${styles.primaryBtn}`}
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {verifyingPayment
                    ? 'Verifying Payment...'
                    : submitting
                      ? 'Opening Checkout...'
                      : awaitingCheckout
                        ? 'Checkout Open...'
                        : paymentError
                          ? `Retry Payment (${formatFee(pendingPayment.registrationFee)})`
                          : `Proceed to Pay (${formatFee(pendingPayment.registrationFee)})`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Registration Form */
          <form
            onSubmit={handleSubmit}
            aria-busy={submitting}
            className="flex flex-col gap-6"
            noValidate
          >
            {/* Compulsory Team Name */}
            <section className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-sm font-bold text-on-surface">
                    Team Name <span className="text-error" aria-hidden="true">*</span>
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    COMPULSORY
                  </span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={teamName}
                  onChange={(e) => {
                    setTeamName(e.target.value);
                    if (formError === 'Team name is required.') {
                      setFormError(null);
                    }
                  }}
                  placeholder={
                    isIndividual
                      ? 'Enter team name or solo squad handle'
                      : 'e.g. Cyber Phoenix'
                  }
                  className={inputClass}
                />
              </label>
            </section>

            {/* Team Leader Section */}
            <section className="flex flex-col gap-3 border-t border-outline-variant/60 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-headline text-base font-bold text-on-surface">
                  {isIndividual ? 'Participant Information' : 'Team Leader Information'}
                </h3>
                <span className="font-mono text-xs text-on-surface-variant truncate max-w-full">
                  Signed in as {user.email}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">Full Name</span>
                  <input
                    type="text"
                    required
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    placeholder="Amit Mishra"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">
                    Verified Email
                  </span>
                  <input
                    type="email"
                    readOnly
                    value={user.email || ''}
                    className={`${inputClass} opacity-75 cursor-not-allowed`}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">
                    Phone Number
                  </span>
                  <input
                    type="tel"
                    required
                    value={leaderPhone}
                    onChange={(e) => setLeaderPhone(e.target.value)}
                    placeholder="9876543210"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">
                    College Name
                  </span>
                  <input
                    type="text"
                    required
                    value={leaderCollegeName}
                    onChange={(e) => setLeaderCollegeName(e.target.value)}
                    placeholder="Atharva College of Engineering"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">
                    Branch / Stream
                  </span>
                  <input
                    type="text"
                    required
                    value={leaderBranch}
                    onChange={(e) => setLeaderBranch(e.target.value)}
                    placeholder="EXTC, Computer Engineering, BSc IT"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-on-surface-variant">
                    Academic Year
                  </span>
                  <input
                    type="text"
                    required
                    value={leaderYear}
                    onChange={(e) => setLeaderYear(e.target.value)}
                    placeholder="First Year, Second Year, Third Year"
                    className={inputClass}
                  />
                </label>
              </div>
            </section>

            {/* Dynamic Team Members Section */}
            {isIndividual ? (
              <p className="font-body text-xs text-on-surface-variant border-t border-outline-variant/60 pt-4">
                This is an individual event (1 participant). No additional team members are
                needed.
              </p>
            ) : (
              <section className="flex flex-col gap-4 border-t border-outline-variant/60 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="font-headline text-base font-bold text-on-surface">
                      Additional Team Members
                    </h3>
                    <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                      Team size: {currentTeamSize} / {event.maxTeamSize} · Minimum{' '}
                      {event.minTeamSize}
                    </span>
                  </div>

                  {canAddMember && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleAddMember}
                      className="min-h-[40px] px-3.5 py-2 rounded-md bg-surface-container border border-outline-variant hover:border-primary text-primary font-label text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Add Member</span>
                    </button>
                  )}
                </div>

                {members.length === 0 ? (
                  <p className="font-body text-xs text-on-surface-variant">
                    No additional members added yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {members.map((member, index) => (
                      <div
                        key={`member-${index}`}
                        className="rounded-md bg-surface-container/60 border border-outline-variant/70 p-4 flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-on-surface">
                            Member #{index + 1}
                          </span>
                          {canRemoveMember && (
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleRemoveMember(index)}
                              className="inline-flex items-center gap-1 text-xs font-label text-error hover:opacity-80 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            aria-label={`Member ${index + 1} full name`}
                            value={member.name}
                            onChange={(e) =>
                              handleMemberChange(index, 'name', e.target.value)
                            }
                            placeholder="Full Name"
                            className={inputClass}
                          />
                          <input
                            type="email"
                            required
                            aria-label={`Member ${index + 1} email`}
                            value={member.email}
                            onChange={(e) =>
                              handleMemberChange(index, 'email', e.target.value)
                            }
                            placeholder="Email Address"
                            className={inputClass}
                          />
                          <input
                            type="tel"
                            required
                            aria-label={`Member ${index + 1} phone`}
                            value={member.phone}
                            onChange={(e) =>
                              handleMemberChange(index, 'phone', e.target.value)
                            }
                            placeholder="Phone Number (10 digits)"
                            className={inputClass}
                          />
                          <input
                            type="text"
                            required
                            aria-label={`Member ${index + 1} college name`}
                            value={member.collegeName}
                            onChange={(e) =>
                              handleMemberChange(index, 'collegeName', e.target.value)
                            }
                            placeholder="College Name"
                            className={inputClass}
                          />
                          <input
                            type="text"
                            required
                            aria-label={`Member ${index + 1} branch`}
                            value={member.branch}
                            onChange={(e) =>
                              handleMemberChange(index, 'branch', e.target.value)
                            }
                            placeholder="Branch (e.g. EXTC, BSc IT)"
                            className={inputClass}
                          />
                          <input
                            type="text"
                            required
                            aria-label={`Member ${index + 1} year`}
                            value={member.year}
                            onChange={(e) =>
                              handleMemberChange(index, 'year', e.target.value)
                            }
                            placeholder="Year (e.g. Second Year)"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {formError && (
              <div
                role="alert"
                className="rounded-md bg-error-container/40 border border-error/60 px-3.5 py-2.5 text-xs text-on-error-container"
              >
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-outline-variant/60">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-md bg-surface-container border border-outline-variant font-label text-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || !teamName.trim()}
                aria-busy={submitting}
                className={`min-h-[44px] px-6 py-2.5 rounded-md font-label text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:scale-[1.02] active:scale-95 disabled:opacity-60 ${
                  submitting ? 'disabled:cursor-wait' : 'disabled:cursor-not-allowed'
                } cursor-pointer whitespace-nowrap ${styles.primaryBtn}`}
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? 'Submitting...'
                    : `Complete Registration (${formatFee(event.registrationFee)})`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
