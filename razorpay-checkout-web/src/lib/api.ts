import type {
  CatalogItem,
  CreateOrderResponse,
  OrderStatusResponse,
  VerifyPaymentPayload,
  VerifyPaymentResponse,
} from './types';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseResponse<T>(response: Response, action: string): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as {
    message?: string | string[];
  };

  if (!response.ok) {
    const detail = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || response.statusText || 'Unexpected error';
    throw new ApiError(`${action} failed (${response.status}): ${detail}`, response.status);
  }

  return data as T;
}

export async function fetchCatalogItems(): Promise<CatalogItem[]> {
  const response = await fetch(`${API_BASE_URL}/payments/items`, {
    cache: 'no-store',
  });
  return parseResponse<CatalogItem[]>(response, 'Loading menu');
}

export async function createOrder(itemIds: string[]): Promise<CreateOrderResponse> {
  const response = await fetch(`${API_BASE_URL}/payments/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemIds, currency: 'INR' }),
  });
  return parseResponse<CreateOrderResponse>(response, 'Order creation');
}

export async function verifyPayment(
  payload: VerifyPaymentPayload,
): Promise<VerifyPaymentResponse> {
  const response = await fetch(`${API_BASE_URL}/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<VerifyPaymentResponse>(response, 'Payment verification');
}

export async function fetchOrderStatus(orderId: string): Promise<OrderStatusResponse> {
  const response = await fetch(
    `${API_BASE_URL}/payments/orders/${encodeURIComponent(orderId)}`,
    { cache: 'no-store' },
  );
  return parseResponse<OrderStatusResponse>(response, 'Order status check');
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
