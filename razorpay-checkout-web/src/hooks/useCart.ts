'use client';

import { useCallback, useMemo, useState } from 'react';
import type { CatalogItem } from '@/lib/types';

export interface CartLine {
  item: CatalogItem;
  quantity: number;
  lineTotalPaise: number;
}

const MAX_QUANTITY_PER_ITEM = 20;

export function useCart(items: CatalogItem[]) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const updateQuantity = useCallback((itemId: string, delta: number) => {
    setQuantities((prev) => {
      const nextQty = (prev[itemId] ?? 0) + delta;
      if (nextQty <= 0) {
        const { [itemId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [itemId]: Math.min(nextQty, MAX_QUANTITY_PER_ITEM) };
    });
  }, []);

  const clear = useCallback(() => setQuantities({}), []);

  const lines = useMemo<CartLine[]>(() => {
    return items
      .filter((item) => (quantities[item.id] ?? 0) > 0)
      .map((item) => {
        const quantity = quantities[item.id] ?? 0;
        return {
          item,
          quantity,
          lineTotalPaise: item.pricePaise * quantity,
        };
      });
  }, [items, quantities]);

  const itemIds = useMemo<string[]>(() => {
    const expanded: string[] = [];
    for (const line of lines) {
      for (let i = 0; i < line.quantity; i += 1) {
        expanded.push(line.item.id);
      }
    }
    return expanded;
  }, [lines]);

  const estimatedTotalPaise = useMemo(
    () => lines.reduce((sum, line) => sum + line.lineTotalPaise, 0),
    [lines],
  );

  return {
    quantities,
    lines,
    itemIds,
    totalCount: itemIds.length,
    estimatedTotalPaise,
    updateQuantity,
    clear,
  };
}
