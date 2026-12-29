import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentOrderDocument = HydratedDocument<PaymentOrder>;

export enum PaymentStatus {
  CREATED = 'CREATED',
  AUTHORIZED = 'AUTHORIZED',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

@Schema({ timestamps: true, collection: 'payment_orders' })
export class PaymentOrder {
  @Prop({ required: true, unique: true })
  razorpayOrderId: string;

  @Prop({ index: true, sparse: true })
  razorpayPaymentId?: string;

  @Prop({ required: true, unique: true })
  receipt: string;

  @Prop({ required: true, min: 100 }) // Minimum 100 paise (₹1)
  amountPaise: number;

  @Prop({ required: true, default: 'INR' })
  currency: string;

  @Prop({
    type: String,
    enum: Object.values(PaymentStatus),
    default: PaymentStatus.CREATED,
    index: true,
  })
  status: PaymentStatus;

  @Prop()
  failureReason?: string;

  @Prop({ type: Object })
  metadata?: Record<string, string>;
}

export const PaymentOrderSchema = SchemaFactory.createForClass(PaymentOrder);
