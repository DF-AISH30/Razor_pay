import { BadRequestException, Injectable } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service.js';
import type { CreateOrderDto } from '../dto/create-order.dto.js';

export interface PricedOrder {
  amountPaise: number;
  metadata: Record<string, string>;
}

/**
 * Strategy interface for calculating payable order totals.
 * Add new strategies (e.g. database catalog, coupons, subscriptions)
 * without modifying PaymentsService.
 */
export interface OrderPricingStrategy {
  supports(dto: CreateOrderDto): boolean;
  calculate(dto: CreateOrderDto): Promise<PricedOrder>;
}

@Injectable()
export class CatalogItemPricingStrategy implements OrderPricingStrategy {
  constructor(private readonly catalogService: CatalogService) {}

  supports(dto: CreateOrderDto): boolean {
    return dto.itemIds !== undefined;
  }

  async calculate(dto: CreateOrderDto): Promise<PricedOrder> {
    const itemIds = dto.itemIds ?? [];
    if (itemIds.length === 0) {
      throw new BadRequestException('Select at least one item to order');
    }

    const items = await this.catalogService.findByIds(itemIds);
    const itemsById = new Map(items.map((item) => [item.id, item]));
    const itemCounts = new Map<string, number>();
    let amountPaise = 0;

    for (const itemId of itemIds) {
      const item = itemsById.get(itemId);
      if (!item) {
        throw new BadRequestException(`Unknown item ID: ${itemId}`);
      }
      if (!item.inStock) {
        throw new BadRequestException(`Item is out of stock: ${item.name}`);
      }
      amountPaise += item.pricePaise;
      itemCounts.set(item.id, (itemCounts.get(item.id) ?? 0) + 1);
    }

    const summary = Array.from(itemCounts.entries())
      .map(([id, qty]) => `${id}x${qty}`)
      .join(',')
      .slice(0, 256);

    return {
      amountPaise,
      metadata: {
        items: summary,
        itemCount: String(itemIds.length),
      },
    };
  }
}

@Injectable()
export class DirectAmountPricingStrategy implements OrderPricingStrategy {
  supports(dto: CreateOrderDto): boolean {
    return dto.itemIds === undefined && dto.amountInr !== undefined;
  }

  async calculate(dto: CreateOrderDto): Promise<PricedOrder> {
    const amountInr = dto.amountInr ?? 0;
    const amountPaise = Math.round(amountInr * 100);
    if (
      !Number.isFinite(amountInr) ||
      amountInr < 1 ||
      Math.round(amountInr * 100) / 100 !== amountInr ||
      !Number.isSafeInteger(amountPaise)
    ) {
      throw new BadRequestException(
        'Amount must be at least ₹1 with up to 2 decimal places',
      );
    }

    return { amountPaise, metadata: {} };
  }
}

@Injectable()
export class OrderPricingService {
  private readonly strategies: readonly OrderPricingStrategy[];

  constructor(
    catalogStrategy: CatalogItemPricingStrategy,
    directAmountStrategy: DirectAmountPricingStrategy,
  ) {
    // Order matters: server-side catalog strategy always takes precedence over client amounts.
    this.strategies = [catalogStrategy, directAmountStrategy];
  }

  async calculate(dto: CreateOrderDto): Promise<PricedOrder> {
    const strategy = this.strategies.find((candidate) => candidate.supports(dto));
    if (!strategy) {
      throw new BadRequestException(
        'Provide itemIds (recommended) or amountInr to create an order',
      );
    }

    const result = await strategy.calculate(dto);
    if (!Number.isSafeInteger(result.amountPaise) || result.amountPaise < 100) {
      throw new BadRequestException(
        'Order total must be at least ₹1 (100 paise)',
      );
    }

    return result;
  }
}
