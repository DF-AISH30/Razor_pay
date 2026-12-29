'use client';

import { Coffee, ShieldCheck } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { useCart } from '@/hooks/useCart';
import { useCatalog } from '@/hooks/useCatalog';
import { useCheckoutFlow } from '@/hooks/useCheckoutFlow';
import { FlowTracker } from './FlowTracker';
import { MenuGrid } from './MenuGrid';
import { OrderSummaryCard } from './OrderSummaryCard';

export function CheckoutStorefront() {
  const catalog = useCatalog();
  const cart = useCart(catalog.items);
  const checkout = useCheckoutFlow(cart.clear);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b border-[#e7e2da] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#9a3412] text-white shadow-xs">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-stone-900">
              BrewPay Storefront
            </h1>
            <p className="text-sm text-stone-500">
              Next.js checkout powered by server-priced NestJS &amp; Razorpay APIs
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2da] bg-white px-3 py-1.5 text-stone-600">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Server-side pricing
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2da] bg-white px-3 py-1.5 font-mono text-[11px] text-stone-600">
            {API_BASE_URL}
          </span>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        <MenuGrid
          items={catalog.items}
          loading={catalog.loading}
          error={catalog.error}
          quantities={cart.quantities}
          disabled={checkout.isBusy}
          onRetry={() => void catalog.reload()}
          onUpdateQuantity={cart.updateQuantity}
        />

        <aside className="space-y-5 lg:col-span-5">
          <OrderSummaryCard
            lines={cart.lines}
            totalCount={cart.totalCount}
            estimatedTotalPaise={cart.estimatedTotalPaise}
            phase={checkout.phase}
            isBusy={checkout.isBusy}
            noticeMessage={checkout.noticeMessage}
            errorMessage={checkout.errorMessage}
            activeOrder={checkout.activeOrder}
            lastPaymentId={checkout.lastPaymentId}
            orderStatus={checkout.orderStatus}
            checkingStatus={checkout.checkingStatus}
            onClearCart={cart.clear}
            onCheckout={() => void checkout.startCheckout(cart.itemIds)}
            onRefreshStatus={(orderId) =>
              void checkout.refreshOrderStatus(orderId)
            }
          />
          <FlowTracker steps={checkout.flowSteps} />
        </aside>
      </div>
    </div>
  );
}
