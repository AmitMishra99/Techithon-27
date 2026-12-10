import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth';
import { apiFetch } from './api';

export interface UserRegistrationSummary {
  registrationId: string;
  registrationNumber: string;
  eventId: string;
  eventName: string;
  eventCategory: string;
  registrationType: 'individual' | 'team';
  teamName: string;
  teamSize: number;
  registrationFee: number;
  paymentStatus: 'not_applicable' | 'pending' | 'paid' | 'failed';
  razorpayPaymentId?: string;
  paymentDate?: string | null;
  registrationStatus: string;
  participantRole: 'leader' | 'member';
}

export function isConfirmedRegistration(
  registration: UserRegistrationSummary | null | undefined,
): boolean {
  if (!registration) return false;
  return (
    registration.paymentStatus === 'paid' ||
    registration.paymentStatus === 'not_applicable'
  );
}

export function isPendingPaymentRegistration(
  registration: UserRegistrationSummary | null | undefined,
): boolean {
  if (!registration) return false;
  return (
    registration.participantRole === 'leader' &&
    (registration.paymentStatus === 'pending' ||
      registration.paymentStatus === 'failed')
  );
}

export function useMyRegistrations() {
  const { user, authReady, needsEmailVerification } = useAuth();
  const [registrationsByEventId, setRegistrationsByEventId] = useState<
    Record<string, UserRegistrationSummary>
  >({});
  const activeUidRef = useRef<string | null>(null);

  const fetchMyRegistrations = useCallback(
    async (signal?: AbortSignal) => {
      if (!user || needsEmailVerification) {
        setRegistrationsByEventId({});
        return;
      }

      const requestUid = user.uid;
      try {
        const idToken = await user.getIdToken();
        if (signal?.aborted || activeUidRef.current !== requestUid) return;

        const response = await apiFetch('/api/registrations/my', {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          signal,
        });

        const contentType = response.headers.get('content-type') || '';
        if (!response.ok || !contentType.includes('application/json')) {
          return;
        }

        const payload = (await response.json()) as {
          success?: boolean;
          offline?: boolean;
          registrations?: UserRegistrationSummary[];
        };

        if (
          signal?.aborted ||
          activeUidRef.current !== requestUid ||
          payload.offline ||
          !payload.success ||
          !Array.isArray(payload.registrations)
        ) {
          return;
        }

        const mapped: Record<string, UserRegistrationSummary> = {};
        for (const reg of payload.registrations) {
          if (!reg.eventId) continue;
          const existing = mapped[reg.eventId];
          if (!existing || (isConfirmedRegistration(reg) && !isConfirmedRegistration(existing))) {
            mapped[reg.eventId] = reg;
          }
        }
        setRegistrationsByEventId(mapped);
      } catch {
        // Non-blocking: keep UI usable if offline or aborted
      }
    },
    [user, needsEmailVerification],
  );

  useEffect(() => {
    activeUidRef.current = user?.uid ?? null;
    if (!authReady) return;

    if (!user || needsEmailVerification) {
      setRegistrationsByEventId({});
      return;
    }

    const controller = new AbortController();
    void fetchMyRegistrations(controller.signal);
    return () => controller.abort();
  }, [authReady, user, needsEmailVerification, fetchMyRegistrations]);

  const upsertRegistration = useCallback((registration: UserRegistrationSummary) => {
    if (!registration.eventId) return;
    setRegistrationsByEventId((prev) => ({
      ...prev,
      [registration.eventId]: registration,
    }));
  }, []);

  const refreshRegistrations = useCallback(() => {
    void fetchMyRegistrations();
  }, [fetchMyRegistrations]);

  return {
    registrationsByEventId,
    upsertRegistration,
    refreshRegistrations,
  };
}
