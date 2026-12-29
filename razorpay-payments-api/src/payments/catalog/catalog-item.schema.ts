import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  currency: 'INR';
  inStock: boolean;
}

export interface CatalogItemSeed extends CatalogItem {
  sortOrder: number;
}

export type CatalogProductDocument = HydratedDocument<CatalogProduct>;

@Schema({ timestamps: true, collection: 'catalog_items' })
export class CatalogProduct {
  @Prop({ required: true, unique: true, trim: true })
  id: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ required: true, min: 100 })
  pricePaise: number;

  @Prop({ required: true, enum: ['INR'], default: 'INR' })
  currency: 'INR';

  @Prop({ required: true, default: true })
  inStock: boolean;

  @Prop({ required: true, min: 0, default: 0 })
  sortOrder: number;
}

export const CatalogProductSchema =
  SchemaFactory.createForClass(CatalogProduct);

CatalogProductSchema.index({ sortOrder: 1, id: 1 });
