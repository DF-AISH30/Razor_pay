import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { formatInr } from '@/lib/api';
import type { CartLine } from '@/hooks/useCart';
import type { CheckoutPhase } from '@/hooks/useCheckoutFlow';
import type { OrderStatusResponse, PaymentStatus } from '@/lib/types';

const STATUS_STYLES: Record<PaymentStatus, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  AUTHORIZED: 'bg-amber-50 text-amber-700 border-amber-200',
  CREATED: 'bg-stone-100 text-stone-700 border-stone-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
};

function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

interface OrderSummaryCardProps {
  lines: CartLine[];
  totalCount: number;
  estimatedTotalPaise: number;
  phase: CheckoutPhase;
  isBusy: boolean;
  noticeMessage: string | null;
  errorMessage: string | null;
  activeOrder: OrderStatusResponse | null;
  lastPaymentId: string | null;
  orderStatus: OrderStatusResponse | null;
  checkingStatus: boolean;
  onClearCart: () => void;
  onCheckout: () => void;
  onRefreshStatus: (orderId: string) => void;
}

export function OrderSummaryCard({
  lines,
  totalCount,
  estimatedTotalPaise,
  phase,
  isBusy,
  noticeMessage,
  errorMessage,
  activeOrder,
  lastPaymentId,
  orderStatus,
  checkingStatus,
  onClearCart,
  onCheckout,
  onRefreshStatus,
}: OrderSummaryCardProps) {
  return (
    <section className="rounded-2xl border border-[#e7e2da] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <ShoppingBag className="h-4 w-4 text-[#9a3412]" />
          Your Order
          {totalCount > 0 && (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 tabular-nums">
              {totalCount}
            </span>
          )}
        </h2>
        {lines.length > 0 && !isBusy && (
          <button
            type="button"
            onClick={onClearCart}
            className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#e7e2da] bg-stone-50/70 px-4 py-8 text-center text-sm text-stone-500">
          {checkingStatus && !activeOrder
            ? 'Restoring your latest payment order...'
            : 'Add items from the menu to create a server-priced Razorpay order.'}
        </p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {lines.map(({ item, quantity, lineTotalPaise }) => (
            <li
              key={item.id}
              className="flex items-center justify-between py-2.5 text-sm"
            >
              <div className="min-w-0 pr-3">
                <p className="truncate font-medium text-stone-900">{item.name}</p>
                <p className="text-xs text-stone-500 tabular-nums">
                  {quantity} × {formatInr(item.pricePaise)}
                </p>
              </div>
              <span className="font-medium tabular-nums text-stone-900">
                {formatInr(lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 border-t border-stone-200 pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-stone-600">Estimated total</span>
          <span className="text-lg font-semibold tabular-nums text-stone-900">
            {formatInr(estimatedTotalPaise)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-stone-500">
          Only <code className="font-mono">itemIds</code> are sent on checkout. Final
          total is calculated by the NestJS server.
        </p>
      </div>

      <button
        type="button"
        disabled={lines.length === 0 || isBusy}
        onClick={onCheckout}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9a3412] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#7c2d12] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {phase === 'creating-order' && (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating server order...
          </>
        )}
        {phase === 'modal-open' && (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Complete payment in popup...
          </>
        )}
        {phase === 'verifying' && (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying signature...
          </>
        )}
        {checkingStatus && (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking saved order...
          </>
        )}
        {!isBusy && <>Pay {lines.length > 0 ? formatInr(estimatedTotalPaise) : ''}</>}
      </button>

      {phase === 'cancelled' && (
        <p className="mt-3 rounded-xl bg-stone-100 px-3 py-2 text-xs text-stone-700">
          Checkout window closed before completion. You can try paying again anytime.
        </p>
      )}

      {noticeMessage && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          <p className="font-semibold">Awaiting payment confirmation</p>
          <p className="mt-1">{noticeMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-800">
          <p className="font-semibold">Payment error</p>
          <p className="mt-1">{errorMessage}</p>
        </div>
      )}

      {activeOrder && (
        <div className="mt-4 rounded-xl border border-[#e7e2da] bg-stone-50 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-stone-800">Latest Order</span>
            <StatusBadge status={orderStatus?.status ?? activeOrder.status} />
          </div>
          <dl className="mt-2.5 space-y-1.5 text-stone-600">
            <div className="flex justify-between gap-2">
              <dt>Order ID</dt>
              <dd className="font-mono text-[11px] text-stone-900">
                {activeOrder.orderId}
              </dd>
            </div>
            {(orderStatus?.paymentId || lastPaymentId) && (
              <div className="flex justify-between gap-2">
                <dt>Payment ID</dt>
                <dd className="font-mono text-[11px] text-stone-900">
                  {orderStatus?.paymentId ?? lastPaymentId}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <dt>Server Amount</dt>
              <dd className="font-medium tabular-nums text-stone-900">
                {formatInr(activeOrder.amount)}
              </dd>
            </div>
          </dl>

          {orderStatus?.status === 'PAID' ? (
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-medium">Order confirmed and marked PAID.</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={checkingStatus}
              onClick={() => onRefreshStatus(activeOrder.orderId)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#e7e2da] bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checkingStatus ? 'animate-spin' : ''}`}
              />
              Refresh order status
            </button>
          )}
        </div>
      )}
    </section>
  );
}
