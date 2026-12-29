import { Model } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CATALOG_ITEMS } from './catalog.seed.js';
import { CatalogProductDocument } from './catalog-item.schema.js';
import { CatalogService } from './catalog.service.js';

describe('CatalogService', () => {
  let catalogModel: {
    bulkWrite: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
  };
  let service: CatalogService;

  beforeEach(() => {
    catalogModel = {
      bulkWrite: vi.fn().mockResolvedValue({}),
      find: vi.fn(),
    };
    service = new CatalogService(
      catalogModel as unknown as Model<CatalogProductDocument>,
    );
  });

  it('inserts default items only when their IDs are missing', async () => {
    await service.onModuleInit();

    const operations = catalogModel.bulkWrite.mock.calls[0][0];
    expect(operations).toHaveLength(DEFAULT_CATALOG_ITEMS.length);
    expect(operations[0]).toMatchObject({
      updateOne: {
        filter: { id: 'espresso' },
        update: {
          $setOnInsert: expect.objectContaining({
            pricePaise: 12000,
            inStock: true,
          }),
        },
        upsert: true,
      },
    });
  });

  it('returns catalog items without internal sort fields', async () => {
    const product = {
      id: 'espresso',
      name: 'Single-Origin Espresso',
      description: 'Rich espresso.',
      category: 'Hot Coffee',
      pricePaise: 12000,
      currency: 'INR',
      inStock: true,
      sortOrder: 1,
    };
    const exec = vi.fn().mockResolvedValue([product]);
    const lean = vi.fn().mockReturnValue({ exec });
    const sort = vi.fn().mockReturnValue({ lean });
    catalogModel.find.mockReturnValue({ sort });

    await expect(service.findAll()).resolves.toEqual([
      {
        id: 'espresso',
        name: 'Single-Origin Espresso',
        description: 'Rich espresso.',
        category: 'Hot Coffee',
        pricePaise: 12000,
        currency: 'INR',
        inStock: true,
      },
    ]);
    expect(catalogModel.find).toHaveBeenCalledWith({});
    expect(sort).toHaveBeenCalledWith({ sortOrder: 1, id: 1 });
  });
});
