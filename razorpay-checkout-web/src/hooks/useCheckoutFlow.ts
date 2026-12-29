'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ApiError,
  createOrder,
  fetchOrderStatus,
  formatInr,
  verifyPayment,
} from '@/lib/api';
import { openRazorpayCheckout } from '@/lib/razorpay-checkout.adapter';
import type { OrderStatusResponse } from '@/lib/types';
import type { FlowStep, StepState } from '@/components/FlowTracker';

export type CheckoutPhase =
  | 'idle'
  | 'creating-order'
  | 'modal-open'
  | 'verifying'
  | 'paid'
  | 'authorized'
  | 'pending-confirmation'
  | 'failed'
  | 'cancelled';

const VERIFY_FALLBACK_MESSAGE =
  "We couldn't verify your payment yet. If money was deducted, we will confirm your order shortly.";
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 12;
const ACTIVE_ORDER_STORAGE_KEY = 'razorpay-checkout.active-order-id';

interface FlowStepStates {
  order: StepState;
  razorpay: StepState;
  verify: StepState;
  webhook: StepState;
}

const INITIAL_STEPS: FlowStepStates = {
  order: 'idle',
  razorpay: 'idle',
  verify: 'idle',
  webhook: 'idle',
};

export function useCheckoutFlow(onOrderPaid: () => void) {
  const [phase, setPhase] = useState<CheckoutPhase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<OrderStatusResponse | null>(null);
  const [lastPaymentId, setLastPaymentId] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<OrderStatusResponse | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [stepStates, setStepStates] = useState<FlowStepStates>(INITIAL_STEPS);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollCountRef = useRef(0);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    pollCountRef.current = 0;
  }, []);

  const clearSavedOrderId = useCallback(() => {
    try {
      window.localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
    } catch {
      setNoticeMessage(
        'The order status was updated, but this browser could not clear its saved recovery ID.',
      );
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  const refreshOrderStatus = useCallback(
    async (orderId: string) => {
      setCheckingStatus(true);
      try {
        const latest = await fetchOrderStatus(orderId);
        setActiveOrder(latest);
        setOrderStatus(latest);
        if (latest.paymentId) {
          setLastPaymentId(latest.paymentId);
        }

        if (latest.status === 'PAID') {
          stopPolling();
          setPhase('paid');
          setNoticeMessage(null);
          setErrorMessage(null);
          clearSavedOrderId();
          setStepStates((prev) => ({ ...prev, webhook: 'done' }));
          onOrderPaid();
        } else if (latest.status === 'AUTHORIZED') {
          setPhase('authorized');
        } else if (latest.status === 'FAILED') {
          stopPolling();
          setPhase('failed');
          setErrorMessage(latest.failureReason || 'Payment failed.');
          clearSavedOrderId();
          setStepStates((prev) => ({ ...prev, webhook: 'error' }));
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          stopPolling();
        }
      } finally {
        setCheckingStatus(false);
      }
    },
    [clearSavedOrderId, onOrderPaid, stopPolling],
  );

  const startWebhookPolling = useCallback(
    (orderId: string) => {
      stopPolling();
      pollCountRef.current = 0;
      setStepStates((prev) => ({ ...prev, webhook: 'active' }));

      pollTimerRef.current = setInterval(() => {
        pollCountRef.current += 1;
        if (pollCountRef.current > MAX_POLL_ATTEMPTS) {
          stopPolling();
          setStepStates((prev) =>
            prev.webhook === 'active' ? { ...prev, webhook: 'warning' } : prev,
          );
          return;
        }
        void refreshOrderStatus(orderId);
      }, POLL_INTERVAL_MS);
    },
    [refreshOrderStatus, stopPolling],
  );

  useEffect(() => {
    let cancelled = false;
    let savedOrderId: string | null;

    try {
      savedOrderId = window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    } catch {
      setErrorMessage('Browser storage is unavailable; checkout recovery is disabled.');
      return;
    }

    if (!savedOrderId?.trim()) {
      return;
    }

    setCheckingStatus(true);
    setNoticeMessage('Restoring your latest payment order...');

    const restoreOrder = async () => {
      try {
        const latest = await fetchOrderStatus(savedOrderId);
        if (cancelled) {
          return;
        }

        setActiveOrder(latest);
        setOrderStatus(latest);
        if (latest.paymentId) {
          setLastPaymentId(latest.paymentId);
        }

        if (latest.status === 'PAID') {
          setPhase('paid');
          setNoticeMessage(null);
          setErrorMessage(null);
          clearSavedOrderId();
          setStepStates({
            order: 'done',
            razorpay: 'done',
            verify: 'done',
            webhook: 'done',
          });
          onOrderPaid();
        } else if (latest.status === 'FAILED') {
          setPhase('failed');
          setErrorMessage(latest.failureReason || 'Payment failed.');
          setNoticeMessage(null);
          clearSavedOrderId();
          setStepStates({
            order: 'done',
            razorpay: 'error',
            verify: 'idle',
            webhook: 'error',
          });
        } else {
          const isAuthorized = latest.status === 'AUTHORIZED';
          setPhase(isAuthorized ? 'authorized' : 'pending-confirmation');
          setNoticeMessage(
            isAuthorized
              ? 'Your payment is authorized and awaiting capture confirmation.'
              : 'Your previous order is still awaiting payment confirmation. We will keep checking its status.',
          );
          setStepStates({
            order: 'done',
            razorpay: isAuthorized ? 'done' : 'warning',
            verify: 'idle',
            webhook: 'active',
          });
          startWebhookPolling(latest.orderId);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          clearSavedOrderId();
          setErrorMessage('The saved payment order was not found. Please start checkout again.');
        } else {
          setErrorMessage(
            error instanceof Error
              ? `Unable to restore the saved payment order: ${error.message}`
              : 'Unable to restore the saved payment order.',
          );
        }
        setNoticeMessage(null);
      } finally {
        if (!cancelled) {
          setCheckingStatus(false);
        }
      }
    };

    void restoreOrder();

    return () => {
      cancelled = true;
    };
  }, [clearSavedOrderId, onOrderPaid, startWebhookPolling]);

  const isBusy =
    phase === 'creating-order' ||
    phase === 'modal-open' ||
    phase === 'verifying' ||
    checkingStatus;

  const startCheckout = useCallback(
    async (itemIds: string[]) => {
      if (itemIds.length === 0 || isBusy) {
        return;
      }

      stopPolling();
      setErrorMessage(null);
      setNoticeMessage(null);
      setOrderStatus(null);
      setLastPaymentId(null);
      setPhase('creating-order');
      setStepStates({ ...INITIAL_STEPS, order: 'active' });

      try {
        // Send ONLY itemIds so the NestJS server calculates the real total price.
        const order = await createOrder(itemIds);
        const createdOrderStatus: OrderStatusResponse = {
          orderId: order.orderId,
          amount: order.amount,
          currency: order.currency,
          receipt: order.receipt,
          status: order.status,
        };
        setActiveOrder(createdOrderStatus);
        setOrderStatus(createdOrderStatus);
        try {
          window.localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, order.orderId);
        } catch {
          setNoticeMessage(
            'This browser could not save the order for recovery after a page refresh.',
          );
        }
        setStepStates({
          order: 'done',
          razorpay: 'active',
          verify: 'idle',
          webhook: 'idle',
        });
        setPhase('modal-open');

        openRazorpayCheckout(
          { order, itemCount: itemIds.length },
          {
            onSuccess: async (response) => {
              setLastPaymentId(response.razorpay_payment_id);
              setPhase('verifying');
              setStepStates({
                order: 'done',
                razorpay: 'done',
                verify: 'active',
                webhook: 'idle',
              });

              try {
                const verification = await verifyPayment({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                });

                const nextOrderStatus: OrderStatusResponse = {
                  orderId: verification.orderId,
                  paymentId: verification.paymentId,
                  amount: order.amount,
                  currency: order.currency,
                  receipt: order.receipt,
                  status: verification.status,
                };
                setActiveOrder(nextOrderStatus);
                setOrderStatus(nextOrderStatus);

                if (verification.status === 'PAID') {
                  clearSavedOrderId();
                  setPhase('paid');
                  setStepStates({
                    order: 'done',
                    razorpay: 'done',
                    verify: 'done',
                    webhook: 'done',
                  });
                  onOrderPaid();
                } else if (verification.status === 'AUTHORIZED') {
                  setPhase('authorized');
                  setNoticeMessage(
                    'Payment is authorized and awaiting capture confirmation from Razorpay.',
                  );
                  setStepStates({
                    order: 'done',
                    razorpay: 'done',
                    verify: 'done',
                    webhook: 'active',
                  });
                  startWebhookPolling(order.orderId);
                } else {
                  clearSavedOrderId();
                  setPhase('failed');
                  setErrorMessage('Payment failed. No order was confirmed.');
                  setStepStates({
                    order: 'done',
                    razorpay: 'error',
                    verify: 'error',
                    webhook: 'idle',
                  });
                }
              } catch {
                // Treat client verification failure as untrusted; await webhook confirmation.
                setPhase('pending-confirmation');
                setNoticeMessage(VERIFY_FALLBACK_MESSAGE);
                setStepStates({
                  order: 'done',
                  razorpay: 'done',
                  verify: 'warning',
                  webhook: 'active',
                });
                startWebhookPolling(order.orderId);
              }
            },
            onDismiss: () => {
              setPhase((current) =>
                current === 'modal-open' ? 'cancelled' : current,
              );
              setStepStates((prev) =>
                prev.razorpay === 'active'
                  ? { ...prev, razorpay: 'warning' }
                  : prev,
              );
            },
            onFailed: (reason, paymentId) => {
              setPhase('failed');
              setErrorMessage(reason);
              setLastPaymentId(paymentId);
              setStepStates({
                order: 'done',
                razorpay: 'error',
                verify: 'idle',
                webhook: 'idle',
              });
            },
          },
        );
      } catch (error) {
        setPhase('failed');
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to start checkout.',
        );
        setStepStates((prev) => ({
          ...prev,
          order: prev.order === 'active' ? 'error' : prev.order,
        }));
      }
    },
    [clearSavedOrderId, isBusy, onOrderPaid, startWebhookPolling, stopPolling],
  );

  const flowSteps = useMemo<FlowStep[]>(
    () => [
      {
        id: 'order',
        label: 'Create order on server (itemIds)',
        detail: activeOrder
          ? `${activeOrder.orderId} · ${formatInr(activeOrder.amount)}`
          : 'Backend fetches catalog prices & creates Razorpay order',
        state: stepStates.order,
      },
      {
        id: 'razorpay',
        label: 'Pay inside Razorpay Checkout',
        detail: lastPaymentId
          ? `Payment ID: ${lastPaymentId}`
          : 'Opens secure modal using keyId & orderId',
        state: stepStates.razorpay,
      },
      {
        id: 'verify',
        label: 'Verify HMAC-SHA256 signature',
        detail:
          stepStates.verify === 'done'
            ? 'Signature & Razorpay payment details verified'
            : stepStates.verify === 'warning'
              ? 'Client verification failed — awaiting webhook'
              : 'POST /payments/verify checks signature server-side',
        state: stepStates.verify,
      },
      {
        id: 'webhook',
        label: 'Async webhook confirmation',
        detail:
          orderStatus?.status === 'PAID'
            ? 'Confirmed PAID in backend database'
            : stepStates.webhook === 'active'
              ? 'Polling backend status for webhook update...'
              : 'POST /payments/webhooks/razorpay can confirm independently',
        state: stepStates.webhook,
      },
    ],
    [activeOrder, lastPaymentId, orderStatus?.status, stepStates],
  );

  return {
    phase,
    isBusy,
    errorMessage,
    noticeMessage,
    activeOrder,
    lastPaymentId,
    orderStatus,
    checkingStatus,
    flowSteps,
    startCheckout,
    refreshOrderStatus,
  };
}
