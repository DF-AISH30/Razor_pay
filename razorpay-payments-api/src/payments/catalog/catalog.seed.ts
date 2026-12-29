import type { CatalogItemSeed } from './catalog-item.schema.js';

export const DEFAULT_CATALOG_ITEMS: readonly CatalogItemSeed[] = [
  {
    id: 'espresso',
    name: 'Single-Origin Espresso',
    description: 'Rich, velvety double shot pulled from Chikmagalur Arabica beans.',
    category: 'Hot Coffee',
    pricePaise: 12000,
    currency: 'INR',
    inStock: true,
    sortOrder: 1,
  },
  {
    id: 'cappuccino',
    name: 'Artisan Cappuccino',
    description: 'Balanced espresso topped with steamed milk and dense microfoam.',
    category: 'Hot Coffee',
    pricePaise: 18000,
    currency: 'INR',
    inStock: true,
    sortOrder: 2,
  },
  {
    id: 'cold-brew',
    name: 'Classic Cold Brew',
    description: 'Slow-steeped for 18 hours for smooth chocolate and caramel notes.',
    category: 'Cold Coffee',
    pricePaise: 22000,
    currency: 'INR',
    inStock: true,
    sortOrder: 3,
  },
  {
    id: 'croissant',
    name: 'Butter Croissant',
    description: 'Flaky, golden laminated pastry baked fresh every morning.',
    category: 'Bakery',
    pricePaise: 15000,
    currency: 'INR',
    inStock: true,
    sortOrder: 4,
  },
];
