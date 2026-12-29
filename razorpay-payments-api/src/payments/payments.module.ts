import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import Razorpay from 'razorpay';
import { CatalogService } from './catalog/catalog.service.js';
import {
  CatalogProduct,
  CatalogProductSchema,
} from './catalog/catalog-item.schema.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import {
  CatalogItemPricingStrategy,
  DirectAmountPricingStrategy,
  OrderPricingService,
} from './pricing/order-pricing.service.js';
import { RAZORPAY_CLIENT } from './razorpay-client.js';
import {
  PaymentOrder,
  PaymentOrderSchema,
} from './schemas/payment-order.schema.js';
import {
  WebhookEvent,
  WebhookEventSchema,
} from './schemas/webhook-event.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CatalogProduct.name, schema: CatalogProductSchema },
      { name: PaymentOrder.name, schema: PaymentOrderSchema },
      { name: WebhookEvent.name, schema: WebhookEventSchema },
    ]),
  ],
  controllers: [PaymentsController],
  providers: [
    {
      provide: RAZORPAY_CLIENT,
      inject: [ConfigService],
      // Factory provider centralizes SDK setup and keeps the client replaceable in tests.
      useFactory: (configService: ConfigService) =>
        new Razorpay({
          key_id: configService.getOrThrow<string>('RAZORPAY_KEY_ID'),
          key_secret: configService.getOrThrow<string>('RAZORPAY_KEY_SECRET'),
        }),
    },
    CatalogService,
    CatalogItemPricingStrategy,
    DirectAmountPricingStrategy,
    OrderPricingService,
    PaymentsService,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
