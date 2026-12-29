import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_CATALOG_ITEMS } from './catalog.seed.js';
import {
  CatalogItem,
  CatalogProduct,
  CatalogProductDocument,
} from './catalog-item.schema.js';

@Injectable()
export class CatalogService implements OnModuleInit {
  constructor(
    @InjectModel(CatalogProduct.name)
    private readonly catalogModel: Model<CatalogProductDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.catalogModel.bulkWrite(
      DEFAULT_CATALOG_ITEMS.map((item) => ({
        updateOne: {
          filter: { id: item.id },
          update: { $setOnInsert: item },
          upsert: true,
        },
      })),
      { ordered: true },
    );
  }

  async findAll(): Promise<CatalogItem[]> {
    const products = await this.catalogModel
      .find({})
      .sort({ sortOrder: 1, id: 1 })
      .lean()
      .exec();

    return products.map((product) => this.toCatalogItem(product));
  }

  async findByIds(ids: string[]): Promise<CatalogItem[]> {
    const products = await this.catalogModel
      .find({ id: { $in: ids } })
      .lean()
      .exec();

    return products.map((product) => this.toCatalogItem(product));
  }

  private toCatalogItem(product: CatalogProduct): CatalogItem {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      pricePaise: product.pricePaise,
      currency: product.currency,
      inStock: product.inStock,
    };
  }
}
