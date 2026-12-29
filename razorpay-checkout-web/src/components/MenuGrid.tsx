import { AlertCircle, Minus, Plus, RefreshCw } from 'lucide-react';
import { API_BASE_URL, formatInr } from '@/lib/api';
import type { CatalogItem } from '@/lib/types';

interface MenuGridProps {
  items: CatalogItem[];
  loading: boolean;
  error: string | null;
  quantities: Record<string, number>;
  disabled: boolean;
  onRetry: () => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
}

export function MenuGrid({
  items,
  loading,
  error,
  quantities,
  disabled,
  onRetry,
  onUpdateQuantity,
}: MenuGridProps) {
  return (
    <main className="lg:col-span-7">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900">
          Menu
        </h2>
        {error && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9a3412] hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="h-44 animate-pulse rounded-2xl border border-[#e7e2da] bg-white/70"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Could not load menu from backend</p>
              <p className="mt-1 text-rose-700">{error}</p>
              <p className="mt-2 text-xs text-rose-600">
                Make sure <code className="font-mono">razorpay-payments-api</code> is running
                on <code className="font-mono">{API_BASE_URL}</code> with MongoDB connected.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const qty = quantities[item.id] ?? 0;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-colors ${
                  qty > 0
                    ? 'border-[#9a3412]/40 ring-1 ring-[#9a3412]/10'
                    : 'border-[#e7e2da]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                      {item.category}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        item.inStock ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {item.inStock ? 'In stock' : 'Out of stock'}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-stone-900">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-base font-semibold tabular-nums text-stone-900">
                    {formatInr(item.pricePaise)}
                  </span>

                  {qty === 0 ? (
                    <button
                      type="button"
                      disabled={!item.inStock || disabled}
                      onClick={() => onUpdateQuantity(item.id, 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[#e7e2da] bg-stone-50 p-1">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-stone-700 shadow-2xs hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-semibold tabular-nums text-stone-900">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label={`Add one ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-stone-700 shadow-2xs hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
