import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import {
  PaymentOrder,
  PaymentOrderDocument,
  PaymentStatus,
} from './schemas/payment-order.schema.js';
import {
  WebhookEvent,
  WebhookEventDocument,
  WebhookEventStatus,
} from './schemas/webhook-event.schema.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { CatalogService } from './catalog/catalog.service.js';
import { OrderPricingService } from './pricing/order-pricing.service.js';
import { RAZORPAY_CLIENT } from './razorpay-client.js';
import { verifyHmacSha256Signature } from './utils/signature-verifier.js';

interface RazorpayOrderResponse {
  id: string;
}

interface RazorpayPaymentResponse {
  id: string;
  order_id: string;
  amount: number | string;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  captured: boolean;
  error_description: string | null;
  error_reason: string | null;
}

interface RazorpayClient {
  orders: {
    create(params: {
      amount: number;
      currency: string;
      receipt: string;
      notes?: Record<string, string>;
    }): Promise<RazorpayOrderResponse>;
  };
  payments: {
    fetch(paymentId: string): Promise<RazorpayPaymentResponse>;
  };
}

type JsonRecord = Record<string, unknown>;

const PAYMENT_WEBHOOK_EVENTS = new Set([
  'payment.authorized',
  'payment.captured',
  'payment.failed',
  'order.paid',
]);

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDuplicateKeyError(error: unknown): boolean {
  return isRecord(error) && error.code === 11000;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly catalogService: CatalogService,
    @InjectModel(PaymentOrder.name)
    private readonly paymentOrderModel: Model<PaymentOrderDocument>,
    @InjectModel(WebhookEvent.name)
    private readonly webhookEventModel: Model<WebhookEventDocument>,
    @Inject(RAZORPAY_CLIENT)
    private readonly razorpay: RazorpayClient,
    private readonly orderPricingService: OrderPricingService,
  ) {}

  getCatalogItems() {
    return this.catalogService.findAll();
  }

  async getOrderStatus(orderId: string) {
    if (!orderId || orderId.trim().length === 0) {
      throw new BadRequestException('Order ID is required');
    }

    const order = await this.paymentOrderModel
      .findOne({ razorpayOrderId: orderId })
      .exec();
    if (!order) {
      throw new NotFoundException('Payment order was not found');
    }

    return {
      orderId: order.razorpayOrderId,
      paymentId: order.razorpayPaymentId,
      amount: order.amountPaise,
      currency: order.currency,
      receipt: order.receipt,
      status: order.status,
      failureReason: order.failureReason,
      metadata: order.metadata,
    };
  }

  async createOrder(dto: CreateOrderDto) {
    const currency = dto.currency ?? 'INR';
    if (currency !== 'INR') {
      throw new BadRequestException('Only INR payments are supported');
    }

    const { amountPaise, metadata: pricingMetadata } =
      await this.orderPricingService.calculate(dto);

    const mergedMetadata: Record<string, string> = {
      ...dto.metadata,
      ...pricingMetadata,
    };
    const notes = Object.entries(mergedMetadata);
    if (
      notes.length > 15 ||
      notes.some(
        ([key, value]) =>
          key.length > 256 ||
          typeof value !== 'string' ||
          value.length > 256,
      )
    ) {
      throw new BadRequestException(
        'Payment metadata supports up to 15 string key-value pairs of 256 characters each',
      );
    }

    const receipt = `rcpt_${Date.now()}_${randomBytes(4).toString('hex')}`;

    let razorpayOrder: RazorpayOrderResponse;
    try {
      razorpayOrder = await this.razorpay.orders.create({
        amount: amountPaise,
        currency,
        receipt,
        notes: Object.keys(mergedMetadata).length > 0 ? mergedMetadata : undefined,
      });
    } catch (error) {
      this.logger.error(
        'Razorpay order creation failed',
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Unable to create a payment order with Razorpay',
      );
    }

    let savedOrder: PaymentOrderDocument;
    try {
      savedOrder = await this.paymentOrderModel.create({
        razorpayOrderId: razorpayOrder.id,
        receipt,
        amountPaise,
        currency,
        status: PaymentStatus.CREATED,
        metadata:
          Object.keys(mergedMetadata).length > 0 ? mergedMetadata : undefined,
      });
    } catch (error) {
      this.logger.error(
        'Razorpay order could not be saved to the database',
        error instanceof Error ? error.stack : undefined,
      );
      throw new InternalServerErrorException(
        'The payment order was created but could not be saved',
      );
    }

    return {
      orderId: savedOrder.razorpayOrderId,
      amount: savedOrder.amountPaise,
      currency: savedOrder.currency,
      receipt: savedOrder.receipt,
      status: savedOrder.status,
      keyId: this.configService.getOrThrow<string>('RAZORPAY_KEY_ID'),
    };
  }

  async verifyPayment(dto: VerifyPaymentDto) {
    const keySecret = this.configService.getOrThrow<string>(
      'RAZORPAY_KEY_SECRET',
    );
    const isValid = verifyHmacSha256Signature(
      keySecret,
      `${dto.razorpay_order_id}|${dto.razorpay_payment_id}`,
      dto.razorpay_signature,
    );

    if (!isValid) {
      this.logger.warn(
        `Invalid payment signature for order=${dto.razorpay_order_id} payment=${dto.razorpay_payment_id}`,
      );
      throw new UnauthorizedException('Invalid payment signature');
    }

    const order = await this.paymentOrderModel
      .findOne({ razorpayOrderId: dto.razorpay_order_id })
      .exec();
    if (!order) {
      throw new NotFoundException('Payment order was not found');
    }

    if (order.status === PaymentStatus.PAID) {
      if (order.razorpayPaymentId !== dto.razorpay_payment_id) {
        throw new ConflictException('This order has already been paid');
      }
      return this.paymentResult(order);
    }

    let payment: RazorpayPaymentResponse;
    try {
      payment = await this.razorpay.payments.fetch(dto.razorpay_payment_id);
    } catch (error) {
      this.logger.error(
        'Razorpay payment lookup failed',
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Unable to verify the payment with Razorpay',
      );
    }

    if (
      payment.id !== dto.razorpay_payment_id ||
      payment.order_id !== order.razorpayOrderId ||
      Number(payment.amount) !== order.amountPaise ||
      payment.currency !== order.currency
    ) {
      throw new BadRequestException(
        'Payment details do not match the stored order',
      );
    }

    if (payment.status === 'refunded') {
      throw new ConflictException('This payment has been refunded');
    }
    if (payment.status === 'created') {
      throw new BadRequestException('Payment has not been authorized');
    }

    const status =
      payment.status === 'captured' || payment.captured
        ? PaymentStatus.PAID
        : payment.status === 'authorized'
          ? PaymentStatus.AUTHORIZED
          : PaymentStatus.FAILED;
    const update = {
      status,
      razorpayPaymentId: payment.id,
      ...(status === PaymentStatus.FAILED
        ? {
            failureReason:
              payment.error_description ??
              payment.error_reason ??
              'Payment failed',
          }
        : {}),
    };

    const updatedOrder = await this.paymentOrderModel
      .findOneAndUpdate(
        {
          razorpayOrderId: order.razorpayOrderId,
          status: { $ne: PaymentStatus.PAID },
        },
        {
          $set: update,
          ...(status !== PaymentStatus.FAILED
            ? { $unset: { failureReason: 1 } }
            : {}),
        },
        { new: true },
      )
      .exec();

    if (!updatedOrder) {
      const currentOrder = await this.paymentOrderModel
        .findOne({ razorpayOrderId: order.razorpayOrderId })
        .exec();
      if (
        currentOrder?.status === PaymentStatus.PAID &&
        currentOrder.razorpayPaymentId === payment.id
      ) {
        return this.paymentResult(currentOrder);
      }
      throw new ConflictException(
        'Payment order status changed during verification',
      );
    }

    return this.paymentResult(updatedOrder);
  }

  async processWebhook(eventId: string, payload: JsonRecord) {
    const eventType = payload.event;
    if (typeof eventType !== 'string' || eventType.trim().length === 0) {
      throw new BadRequestException(
        'Webhook payload must include an event type',
      );
    }

    let event: WebhookEventDocument | null;
    try {
      // Idempotency pattern: the unique event ID makes webhook retries safe to acknowledge.
      event = await this.webhookEventModel
        .findOneAndUpdate(
          { eventId },
          {
            $setOnInsert: {
              eventId,
              eventType,
              payload,
              status: WebhookEventStatus.RECEIVED,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        )
        .exec();
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
      event = await this.webhookEventModel.findOne({ eventId }).exec();
    }

    if (!event) {
      throw new InternalServerErrorException(
        'Unable to persist the webhook event',
      );
    }

    if (event.status === WebhookEventStatus.PROCESSED) {
      return { received: true, duplicate: true };
    }

    await this.applyWebhookEvent(eventType, payload);
    await this.webhookEventModel
      .updateOne(
        { eventId },
        { $set: { status: WebhookEventStatus.PROCESSED } },
      )
      .exec();

    return { received: true, duplicate: false };
  }

  private async applyWebhookEvent(eventType: string, payload: JsonRecord) {
    const nestedPayload = isRecord(payload.payload) ? payload.payload : {};
    const paymentContainer = isRecord(nestedPayload.payment)
      ? nestedPayload.payment
      : {};
    const payment = isRecord(paymentContainer.entity)
      ? paymentContainer.entity
      : {};
    const orderContainer = isRecord(nestedPayload.order)
      ? nestedPayload.order
      : {};
    const order = isRecord(orderContainer.entity) ? orderContainer.entity : {};
    const orderId =
      (typeof payment.order_id === 'string' && payment.order_id) ||
      (typeof order.id === 'string' && order.id);

    if (!orderId) {
      if (PAYMENT_WEBHOOK_EVENTS.has(eventType)) {
        throw new BadRequestException(
          `Webhook event ${eventType} does not include an order ID`,
        );
      }
      return;
    }

    const paymentId = typeof payment.id === 'string' ? payment.id : undefined;
    const paymentAmount = Number(payment.amount);
    const paymentCurrency =
      typeof payment.currency === 'string' ? payment.currency : undefined;
    const isPaymentEvent = PAYMENT_WEBHOOK_EVENTS.has(eventType);

    if (
      isPaymentEvent &&
      (!paymentId || !Number.isSafeInteger(paymentAmount) || !paymentCurrency)
    ) {
      throw new BadRequestException(
        `Webhook event ${eventType} does not include valid payment details`,
      );
    }

    if (
      typeof payment.order_id === 'string' &&
      typeof order.id === 'string' &&
      payment.order_id !== order.id
    ) {
      throw new BadRequestException('Webhook order IDs do not match');
    }

    const matchingOrder = {
      razorpayOrderId: orderId,
      amountPaise: paymentAmount,
      currency: paymentCurrency,
    };

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const updatedOrder = await this.paymentOrderModel
        .findOneAndUpdate(
          {
            ...matchingOrder,
            $or: [
              { status: { $ne: PaymentStatus.PAID } },
              { razorpayPaymentId: paymentId },
            ],
          },
          {
            $set: {
              status: PaymentStatus.PAID,
              ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
            },
            $unset: { failureReason: 1 },
          },
          { new: true },
        )
        .exec();
      if (!updatedOrder) {
        this.logger.warn(
          `No matching unpaid order found for Razorpay order ${orderId}`,
        );
      }
      return;
    }

    if (eventType === 'payment.authorized' && paymentId) {
      await this.paymentOrderModel
        .findOneAndUpdate(
          {
            ...matchingOrder,
            status: { $ne: PaymentStatus.PAID },
          },
          {
            $set: {
              status: PaymentStatus.AUTHORIZED,
              razorpayPaymentId: paymentId,
            },
            $unset: { failureReason: 1 },
          },
          { new: true },
        )
        .exec();
      return;
    }

    if (eventType === 'payment.failed' && paymentId) {
      const failureReason =
        (typeof payment.error_description === 'string' &&
          payment.error_description) ||
        (typeof payment.error_reason === 'string' && payment.error_reason) ||
        'Payment failed';
      await this.paymentOrderModel
        .findOneAndUpdate(
          {
            ...matchingOrder,
            status: { $ne: PaymentStatus.PAID },
            $or: [
              { razorpayPaymentId: paymentId },
              { razorpayPaymentId: { $exists: false } },
            ],
          },
          {
            $set: {
              status: PaymentStatus.FAILED,
              razorpayPaymentId: paymentId,
              failureReason,
            },
          },
          { new: true },
        )
        .exec();
    }
  }

  private paymentResult(order: PaymentOrderDocument) {
    return {
      orderId: order.razorpayOrderId,
      paymentId: order.razorpayPaymentId,
      status: order.status,
    };
  }
}
