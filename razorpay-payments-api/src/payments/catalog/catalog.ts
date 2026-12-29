export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  currency: 'INR';
  inStock: boolean;
}

export const CATALOG_ITEMS: readonly CatalogItem[] = [
  {
    id: 'espresso',
    name: 'Single-Origin Espresso',
    description: 'Rich, velvety double shot pulled from Chikmagalur Arabica beans.',
    category: 'Hot Coffee',
    pricePaise: 12000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'cappuccino',
    name: 'Artisan Cappuccino',
    description: 'Balanced espresso topped with steamed milk and dense microfoam.',
    category: 'Hot Coffee',
    pricePaise: 18000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'cold-brew',
    name: 'Classic Cold Brew',
    description: 'Slow-steeped for 18 hours for smooth chocolate and caramel notes.',
    category: 'Cold Coffee',
    pricePaise: 22000,
    currency: 'INR',
    inStock: true,
  },
  {
    id: 'croissant',
    name: 'Butter Croissant',
    description: 'Flaky, golden laminated pastry baked fresh every morning.',
    category: 'Bakery',
    pricePaise: 15000,
    currency: 'INR',
    inStock: true,
  },
];

export const CATALOG_ITEMS_BY_ID = new Map<string, CatalogItem>(
  CATALOG_ITEMS.map((item) => [item.id, item]),
);
