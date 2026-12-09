export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayErrorPayload {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
}

export interface RazorpayInstance {
  open: () => void;
  close?: () => void;
  on: (
    event: 'payment.failed',
    callback: (response: RazorpayErrorPayload) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let pendingScriptPromise: Promise<void> | null = null;

export function ensureRazorpayLoaded(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Payment checkout is only available in browser sessions.'));
  }

  if (typeof window.Razorpay === 'function') {
    return Promise.resolve();
  }

  if (pendingScriptPromise) {
    return pendingScriptPromise;
  }

  pendingScriptPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`,
    );

    const handleReady = () => {
      if (typeof window.Razorpay === 'function') {
        resolve();
      } else {
        pendingScriptPromise = null;
        reject(new Error('Payment gateway could not be initialized.'));
      }
    };

    const handleFailure = () => {
      pendingScriptPromise = null;
      reject(
        new Error('Unable to load payment checkout. Please check your internet connection and retry.'),
      );
    };

    if (existingScript) {
      if (typeof window.Razorpay === 'function') {
        resolve();
        return;
      }
      existingScript.addEventListener('load', handleReady, { once: true });
      existingScript.addEventListener('error', handleFailure, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.addEventListener('load', handleReady, { once: true });
    script.addEventListener('error', handleFailure, { once: true });
    document.body.appendChild(script);
  });

  return pendingScriptPromise;
}
