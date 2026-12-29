export type PaymentStatus = 'CREATED' | 'AUTHORIZED' | 'PAID' | 'FAILED';

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  currency: 'INR';
  inStock: boolean;
}

export interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  receipt: string;
  status: PaymentStatus;
  keyId: string;
}

export interface VerifyPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyPaymentResponse {
  orderId: string;
  paymentId?: string;
  status: PaymentStatus;
}

export interface OrderStatusResponse {
  orderId: string;
  paymentId?: string;
  amount: number;
  currency: string;
  receipt: string;
  status: PaymentStatus;
  failureReason?: string;
  metadata?: Record<string, string>;
}

export interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayErrorPayload {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
  theme?: {
    color?: string;
  };
}

export interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', callback: (payload: RazorpayErrorPayload) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
