import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateOrderDto } from './create-order.dto.js';

function validateAmount(amountInr: unknown) {
  const dto = Object.assign(new CreateOrderDto(), { amountInr });
  return validateSync(dto).filter((error) => error.property === 'amountInr');
}

function validateItemIds(itemIds: unknown) {
  const dto = Object.assign(new CreateOrderDto(), { itemIds });
  return validateSync(dto).filter((error) => error.property === 'itemIds');
}

describe('CreateOrderDto', () => {
  it('accepts amounts with up to two decimal places', () => {
    expect(validateAmount(10.25)).toHaveLength(0);
  });

  it('rejects amounts below the minimum, with extra decimal places, or as strings', () => {
    expect(validateAmount(0.99)).not.toHaveLength(0);
    expect(validateAmount(10.256)).not.toHaveLength(0);
    expect(validateAmount('10')).not.toHaveLength(0);
  });

  it('accepts valid itemIds arrays', () => {
    expect(validateItemIds(['espresso', 'cappuccino'])).toHaveLength(0);
  });

  it('rejects empty or invalid itemIds arrays', () => {
    expect(validateItemIds([])).not.toHaveLength(0);
    expect(validateItemIds([''])).not.toHaveLength(0);
    expect(validateItemIds('espresso')).not.toHaveLength(0);
  });
});
