import type {
  CreateOrderResponse,
  RazorpayErrorPayload,
  RazorpaySuccessResponse,
} from './types';

export interface RazorpayCheckoutCallbacks {
  onSuccess: (response: RazorpaySuccessResponse) => void | Promise<void>;
  onDismiss: () => void;
  onFailed: (reason: string, paymentId: string | null) => void;
}

export interface RazorpayCheckoutParams {
  order: CreateOrderResponse;
  itemCount: number;
  storeName?: string;
  themeColor?: string;
}

/**
 * Adapter around the browser-global Razorpay Checkout.js SDK.
 * Keeps third-party window globals out of React components and hooks.
 */
export function openRazorpayCheckout(
  params: RazorpayCheckoutParams,
  callbacks: RazorpayCheckoutCallbacks,
): void {
  if (typeof window === 'undefined' || typeof window.Razorpay !== 'function') {
    throw new Error(
      'Razorpay Checkout script did not load. Please check your connection and refresh.',
    );
  }

  const { order, itemCount, storeName = 'BrewPay Coffee', themeColor = '#9a3412' } =
    params;

  const instance = new window.Razorpay({
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    name: storeName,
    description: `${itemCount} item${itemCount === 1 ? '' : 's'} · ${order.receipt}`,
    order_id: order.orderId,
    theme: { color: themeColor },
    handler: callbacks.onSuccess,
    modal: {
      ondismiss: callbacks.onDismiss,
    },
  });

  instance.on('payment.failed', (event: RazorpayErrorPayload) => {
    const reason =
      event.error?.description ||
      event.error?.reason ||
      'Payment failed inside Razorpay Checkout.';
    callbacks.onFailed(reason, event.error?.metadata?.payment_id ?? null);
  });

  instance.open();
}
