import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import {
  PaymentOrderDocument,
  PaymentStatus,
} from './schemas/payment-order.schema.js';
import {
  WebhookEventDocument,
  WebhookEventStatus,
} from './schemas/webhook-event.schema.js';
import type { CatalogItem } from './catalog/catalog-item.schema.js';
import { CatalogService } from './catalog/catalog.service.js';
import {
  CatalogItemPricingStrategy,
  DirectAmountPricingStrategy,
  OrderPricingService,
} from './pricing/order-pricing.service.js';
import { PaymentsService } from './payments.service.js';

function query<T>(result: T) {
  return { exec: vi.fn().mockResolvedValue(result) };
}

const catalogFixtures: CatalogItem[] = [
  {
    id: 'espresso',
    name: 'Single-Origin Espresso',
    description: 'Rich espresso.',
    category: 'Hot Coffee',
    pricePaise: 12000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'cappuccino',
    name: 'Artisan Cappuccino',
    description: 'Espresso with steamed milk.',
    category: 'Hot Coffee',
    pricePaise: 18000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'cold-brew',
    name: 'Classic Cold Brew',
    description: 'Slow-steeped cold brew.',
    category: 'Cold Coffee',
    pricePaise: 22000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'croissant',
    name: 'Butter Croissant',
    description: 'Flaky pastry.',
    category: 'Bakery',
    pricePaise: 15000,
    currency: 'INR',
    inStock: true,
  },
];

describe('PaymentsService', () => {
  const keySecret = 'test-secret';
  let catalogService: {
    findAll: ReturnType<typeof vi.fn>;
    findByIds: ReturnType<typeof vi.fn>;
  };
  let paymentOrderModel: {
    create: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    findOneAndUpdate: ReturnType<typeof vi.fn>;
  };
  let webhookEventModel: {
    findOne: ReturnType<typeof vi.fn>;
    findOneAndUpdate: ReturnType<typeof vi.fn>;
    updateOne: ReturnType<typeof vi.fn>;
  };
  let razorpay: {
    orders: { create: ReturnType<typeof vi.fn> };
    payments: { fetch: ReturnType<typeof vi.fn> };
  };
  let service: PaymentsService;

  beforeEach(() => {
    catalogService = {
      findAll: vi.fn().mockResolvedValue(catalogFixtures),
      findByIds: vi.fn().mockImplementation((ids: string[]) =>
        Promise.resolve(catalogFixtures.filter((item) => ids.includes(item.id))),
      ),
    };
    paymentOrderModel = {
      create: vi.fn(),
      findOne: vi.fn(),
      findOneAndUpdate: vi.fn(),
    };
    webhookEventModel = {
      findOne: vi.fn(),
      findOneAndUpdate: vi.fn(),
      updateOne: vi.fn(),
    };
    razorpay = {
      orders: { create: vi.fn() },
      payments: { fetch: vi.fn() },
    };
    const configService = {
      getOrThrow: (key: string) =>
        key === 'RAZORPAY_KEY_SECRET' ? keySecret : 'rzp_test_public_key',
    } as ConfigService;

    const catalogServiceInstance = catalogService as unknown as CatalogService;
    const orderPricingService = new OrderPricingService(
      new CatalogItemPricingStrategy(catalogServiceInstance),
      new DirectAmountPricingStrategy(),
    );

    service = new PaymentsService(
      configService,
      catalogServiceInstance,
      paymentOrderModel as unknown as Model<PaymentOrderDocument>,
      webhookEventModel as unknown as Model<WebhookEventDocument>,
      razorpay,
      orderPricingService,
    );
  });

  it('creates a Razorpay order using paise and persists it', async () => {
    const order = {
      razorpayOrderId: 'order_test_123',
      amountPaise: 12345,
      currency: 'INR',
      receipt: 'rcpt_test',
      status: PaymentStatus.CREATED,
    } as PaymentOrderDocument;
    razorpay.orders.create.mockResolvedValue({ id: order.razorpayOrderId });
    paymentOrderModel.create.mockResolvedValue(order);

    const result = await service.createOrder({
      amountInr: 123.45,
      currency: 'INR',
    });

    expect(razorpay.orders.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 12345, currency: 'INR' }),
    );
    expect(paymentOrderModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        razorpayOrderId: order.razorpayOrderId,
        amountPaise: 12345,
      }),
    );
    expect(result).toMatchObject({
      orderId: order.razorpayOrderId,
      amount: 12345,
      status: PaymentStatus.CREATED,
    });
  });

  it('creates a Razorpay order using server-calculated paise from itemIds', async () => {
    const expectedPaise = 12000 * 2 + 18000;
    const order = {
      razorpayOrderId: 'order_items_123',
      amountPaise: expectedPaise,
      currency: 'INR',
      receipt: 'rcpt_items',
      status: PaymentStatus.CREATED,
    } as PaymentOrderDocument;
    razorpay.orders.create.mockResolvedValue({ id: order.razorpayOrderId });
    paymentOrderModel.create.mockResolvedValue(order);

    const result = await service.createOrder({
      itemIds: ['espresso', 'espresso', 'cappuccino'],
      currency: 'INR',
    });

    expect(razorpay.orders.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: expectedPaise,
        currency: 'INR',
        notes: { items: 'espressox2,cappuccinox1', itemCount: '3' },
      }),
    );
    expect(result).toMatchObject({
      orderId: order.razorpayOrderId,
      amount: expectedPaise,
      status: PaymentStatus.CREATED,
    });
  });

  it('uses the current MongoDB catalog price when creating an order', async () => {
    catalogService.findByIds.mockResolvedValue([
      { ...catalogFixtures[0], pricePaise: 15500 },
    ]);
    razorpay.orders.create.mockResolvedValue({ id: 'order_price_update' });
    paymentOrderModel.create.mockResolvedValue({
      razorpayOrderId: 'order_price_update',
      amountPaise: 15500,
      currency: 'INR',
      receipt: 'rcpt_price_update',
      status: PaymentStatus.CREATED,
    } as PaymentOrderDocument);

    await service.createOrder({ itemIds: ['espresso'], currency: 'INR' });

    expect(razorpay.orders.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 15500 }),
    );
  });

  it('ignores client-supplied amountInr when itemIds are provided', async () => {
    const order = {
      razorpayOrderId: 'order_tamper_123',
      amountPaise: 12000,
      currency: 'INR',
      receipt: 'rcpt_tamper',
      status: PaymentStatus.CREATED,
    } as PaymentOrderDocument;
    razorpay.orders.create.mockResolvedValue({ id: order.razorpayOrderId });
    paymentOrderModel.create.mockResolvedValue(order);

    await service.createOrder({
      itemIds: ['espresso'],
      amountInr: 1,
      currency: 'INR',
    });

    expect(razorpay.orders.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 12000 }),
    );
  });

  it('rejects unknown item IDs', async () => {
    await expect(
      service.createOrder({ itemIds: ['does-not-exist'] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(razorpay.orders.create).not.toHaveBeenCalled();
  });

  it('rejects catalog items that are out of stock', async () => {
    catalogService.findByIds.mockResolvedValue([
      { ...catalogFixtures[0], inStock: false },
    ]);

    await expect(
      service.createOrder({ itemIds: ['espresso'] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(razorpay.orders.create).not.toHaveBeenCalled();
  });

  it('returns stored order status for polling', async () => {
    paymentOrderModel.findOne.mockReturnValue(
      query({
        razorpayOrderId: 'order_poll_1',
        razorpayPaymentId: 'pay_poll_1',
        amountPaise: 18000,
        currency: 'INR',
        receipt: 'rcpt_poll_1',
        status: PaymentStatus.PAID,
      }),
    );

    const status = await service.getOrderStatus('order_poll_1');
    expect(status).toMatchObject({
      orderId: 'order_poll_1',
      paymentId: 'pay_poll_1',
      amount: 18000,
      status: PaymentStatus.PAID,
    });
  });

  it('rejects invalid payment signatures before contacting Razorpay', async () => {
    await expect(
      service.verifyPayment({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_123',
        razorpay_signature: 'invalid',
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(paymentOrderModel.findOne).not.toHaveBeenCalled();
    expect(razorpay.payments.fetch).not.toHaveBeenCalled();
  });

  it('verifies payment details and marks captured payments paid', async () => {
    const order = {
      razorpayOrderId: 'order_test_123',
      amountPaise: 12345,
      currency: 'INR',
      status: PaymentStatus.CREATED,
    } as PaymentOrderDocument;
    const updatedOrder = {
      razorpayOrderId: order.razorpayOrderId,
      amountPaise: order.amountPaise,
      currency: order.currency,
      razorpayPaymentId: 'pay_test_123',
      status: PaymentStatus.PAID,
    } as PaymentOrderDocument;
    const signature = createHmac('sha256', keySecret)
      .update('order_test_123|pay_test_123')
      .digest('hex');
    paymentOrderModel.findOne.mockReturnValue(query(order));
    paymentOrderModel.findOneAndUpdate.mockReturnValue(query(updatedOrder));
    razorpay.payments.fetch.mockResolvedValue({
      id: 'pay_test_123',
      order_id: order.razorpayOrderId,
      amount: order.amountPaise,
      currency: 'INR',
      status: 'captured',
      captured: true,
      error_description: null,
      error_reason: null,
    });

    const result = await service.verifyPayment({
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: 'pay_test_123',
      razorpay_signature: signature,
    });

    expect(razorpay.payments.fetch).toHaveBeenCalledWith('pay_test_123');
    expect(paymentOrderModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        razorpayOrderId: order.razorpayOrderId,
        status: { $ne: PaymentStatus.PAID },
      }),
      expect.objectContaining({
        $set: expect.objectContaining({ status: PaymentStatus.PAID }),
      }),
      { new: true },
    );
    expect(result).toEqual({
      orderId: order.razorpayOrderId,
      paymentId: 'pay_test_123',
      status: PaymentStatus.PAID,
    });
  });

  it('acknowledges already processed webhook event IDs without reprocessing', async () => {
    webhookEventModel.findOneAndUpdate.mockReturnValue(
      query({
        status: WebhookEventStatus.PROCESSED,
      } as WebhookEventDocument),
    );

    const result = await service.processWebhook('evt_test_123', {
      event: 'payment.captured',
    });

    expect(result).toEqual({ received: true, duplicate: true });
    expect(paymentOrderModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(webhookEventModel.updateOne).not.toHaveBeenCalled();
  });

  it('marks a captured webhook payment as paid and records it as processed', async () => {
    const updatedOrder = {
      razorpayOrderId: 'order_test_123',
      amountPaise: 12345,
      currency: 'INR',
      razorpayPaymentId: 'pay_test_123',
      status: PaymentStatus.PAID,
    } as PaymentOrderDocument;
    webhookEventModel.findOneAndUpdate.mockReturnValue(
      query({
        status: WebhookEventStatus.RECEIVED,
      } as WebhookEventDocument),
    );
    paymentOrderModel.findOneAndUpdate.mockReturnValue(query(updatedOrder));
    webhookEventModel.updateOne.mockReturnValue(query({ modifiedCount: 1 }));

    const result = await service.processWebhook('evt_test_456', {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_123',
            order_id: 'order_test_123',
            amount: 12345,
            currency: 'INR',
          },
        },
      },
    });

    expect(paymentOrderModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        razorpayOrderId: 'order_test_123',
        amountPaise: 12345,
        currency: 'INR',
      }),
      expect.objectContaining({
        $set: expect.objectContaining({
          status: PaymentStatus.PAID,
          razorpayPaymentId: 'pay_test_123',
        }),
      }),
      { new: true },
    );
    expect(webhookEventModel.updateOne).toHaveBeenCalledWith(
      { eventId: 'evt_test_456' },
      { $set: { status: WebhookEventStatus.PROCESSED } },
    );
    expect(result).toEqual({ received: true, duplicate: false });
  });

  it('recovers concurrent duplicate webhook deliveries', async () => {
    const duplicateKeyError = Object.assign(new Error('duplicate key'), {
      code: 11000,
    });
    webhookEventModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockRejectedValue(duplicateKeyError),
    });
    webhookEventModel.findOne.mockReturnValue(
      query({ status: WebhookEventStatus.PROCESSED }),
    );

    const result = await service.processWebhook('evt_test_789', {
      event: 'payment.captured',
    });

    expect(result).toEqual({ received: true, duplicate: true });
    expect(webhookEventModel.findOne).toHaveBeenCalledWith({
      eventId: 'evt_test_789',
    });
  });
});
