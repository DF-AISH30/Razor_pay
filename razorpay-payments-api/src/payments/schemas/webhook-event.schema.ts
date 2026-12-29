import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type WebhookEventDocument = HydratedDocument<WebhookEvent>;

export enum WebhookEventStatus {
  RECEIVED = 'RECEIVED',
  PROCESSED = 'PROCESSED',
}

@Schema({ timestamps: true, collection: 'webhook_events' })
export class WebhookEvent {
  @Prop({ required: true, unique: true })
  eventId: string;

  @Prop({ required: true })
  eventType: string;

  @Prop({ type: Object, required: true })
  payload: Record<string, unknown>;

  @Prop({
    type: String,
    enum: Object.values(WebhookEventStatus),
    default: WebhookEventStatus.RECEIVED,
    index: true,
  })
  status: WebhookEventStatus;
}

export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);
