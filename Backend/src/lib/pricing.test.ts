import { describe, expect, it } from 'vitest';
import {
  calculateDiscount,
  calculateShippingFee,
  parseWeightGrams,
  resolveShippingZone,
  FREE_SHIPPING_THRESHOLD_PAISE,
  SHIPPING_ZONES
} from './pricing';

describe('calculateDiscount', () => {
  it('calculates percentages using whole paise rounding down', () => {
    expect(calculateDiscount(999, 'percent', 15, null)).toBe(149);
  });

  it('caps fixed discounts at the subtotal and configured maximum', () => {
    expect(calculateDiscount(500, 'fixed', 800, 300)).toBe(300);
    expect(calculateDiscount(500, 'fixed', 800, null)).toBe(500);
  });

  it('rejects invalid discount values', () => {
    expect(() => calculateDiscount(1000, 'percent', 101, null)).toThrow(RangeError);
  });
});

describe('parseWeightGrams', () => {
  it('parses numbers and strings in grams and kg', () => {
    expect(parseWeightGrams(200)).toBe(200);
    expect(parseWeightGrams('200g')).toBe(200);
    expect(parseWeightGrams('200gram')).toBe(200);
    expect(parseWeightGrams('1000g')).toBe(1000);
    expect(parseWeightGrams('1kg')).toBe(1000);
    expect(parseWeightGrams('1.5kg')).toBe(1500);
    expect(parseWeightGrams('1000kg')).toBe(1000000);
    expect(parseWeightGrams(undefined)).toBe(300);
  });
});

describe('resolveShippingZone', () => {
  it('detects Tamil Nadu by state name or pin code 600000-649999', () => {
    expect(resolveShippingZone('Tamil Nadu', '600004').code).toBe('tamil_nadu');
    expect(resolveShippingZone('TN', '641001').code).toBe('tamil_nadu');
    expect(resolveShippingZone(undefined, '600028').code).toBe('tamil_nadu');
  });

  it('detects other states and zones based on state name or pincode', () => {
    // South Zone (e.g. Karnataka / Bangalore 560001)
    expect(resolveShippingZone('Karnataka', '560001').code).toBe('south');
    // West & Central Zone (e.g. Maharashtra / Mumbai 400001)
    expect(resolveShippingZone('Maharashtra', '400001').code).toBe('west_central');
    // North Zone (e.g. Delhi 110001)
    expect(resolveShippingZone('Delhi', '110001').code).toBe('north');
    // East & North-East Zone (e.g. West Bengal / Kolkata 700001)
    expect(resolveShippingZone('West Bengal', '700001').code).toBe('east_ne');
  });
});

describe('calculateShippingFee', () => {
  // Condition 2: Overall purchase amount greater than 2000 shipping charges free
  it('gives FREE shipping only when overall purchase amount is > 2000 (> 200000 paise)', () => {
    const resOver2000 = calculateShippingFee({
      subtotalPaise: 250000, // Rs 2,500
      totalWeightGrams: 5000, // Heavy order: 5kg
      state: 'Delhi',
      postalCode: '110001'
    });
    expect(resOver2000.isFree).toBe(true);
    expect(resOver2000.feePaise).toBe(0);

    const resJustOver2000 = calculateShippingFee({
      subtotalPaise: FREE_SHIPPING_THRESHOLD_PAISE + 1,
      totalWeightGrams: 1000,
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    expect(resJustOver2000.isFree).toBe(true);
    expect(resJustOver2000.feePaise).toBe(0);

    const resExactly2000 = calculateShippingFee({
      subtotalPaise: FREE_SHIPPING_THRESHOLD_PAISE,
      totalWeightGrams: 1000,
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    expect(resExactly2000.isFree).toBe(false);
    expect(resExactly2000.feePaise).toBe(6000);
  });

  // Condition 3: Within Tamil Nadu if 500 grams means amount remains same (base rate Rs 40)
  it('keeps amount the same (Rs 40 flat) within Tamil Nadu for up to 500 grams', () => {
    const res200g = calculateShippingFee({
      subtotalPaise: 50000, // Rs 500 (< Rs 2000)
      totalWeightGrams: 200,
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    expect(res200g.feePaise).toBe(4000); // Rs 40

    const res500g = calculateShippingFee({
      subtotalPaise: 50000,
      totalWeightGrams: 500,
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    expect(res500g.feePaise).toBe(4000); // Rs 40 (same amount for <= 500g!)
  });

  // Condition 1: Based on book weight courier charges will vary
  it('varies shipping fee when book weight increases beyond 500g in Tamil Nadu', () => {
    const res200g = calculateShippingFee({
      subtotalPaise: 50000,
      totalWeightGrams: 400, // 2 books of 200g
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    expect(res200g.feePaise).toBe(4000); // Rs 40

    const res1400g = calculateShippingFee({
      subtotalPaise: 50000,
      totalWeightGrams: 1400, // 3rd book added with 1000g -> total 1400g
      state: 'Tamil Nadu',
      postalCode: '600004'
    });
    // 500g base + 2 additional 500g blocks: 4000 + 2 * 2000 = 8000 paise (Rs 80)
    expect(res1400g.feePaise).toBe(8000);
    expect(res1400g.feePaise).toBeGreaterThan(res200g.feePaise);
  });

  // Condition 3 (part 2): Other state means amount varies based on pincode and state
  it('varies shipping fee for other states based on state, pincode and weight', () => {
    const tnFee = calculateShippingFee({
      subtotalPaise: 60000,
      totalWeightGrams: 400,
      state: 'Tamil Nadu',
      postalCode: '600004'
    }).feePaise;

    const southFee = calculateShippingFee({
      subtotalPaise: 60000,
      totalWeightGrams: 400,
      state: 'Karnataka',
      postalCode: '560001'
    }).feePaise;

    const westFee = calculateShippingFee({
      subtotalPaise: 60000,
      totalWeightGrams: 400,
      state: 'Maharashtra',
      postalCode: '400001'
    }).feePaise;

    const northFee = calculateShippingFee({
      subtotalPaise: 60000,
      totalWeightGrams: 400,
      state: 'Delhi',
      postalCode: '110001'
    }).feePaise;

    const eastFee = calculateShippingFee({
      subtotalPaise: 60000,
      totalWeightGrams: 400,
      state: 'West Bengal',
      postalCode: '700001'
    }).feePaise;

    // Rates should vary across states/zones:
    // TN (40) < South (60) < West (80) < North (100) < East/NE (120)
    expect(tnFee).toBe(4000);
    expect(southFee).toBe(6000);
    expect(westFee).toBe(8000);
    expect(northFee).toBe(10000);
    expect(eastFee).toBe(12000);
  });
});
