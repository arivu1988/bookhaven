export function calculateDiscount(
  subtotalPaise: number,
  type: 'fixed' | 'percent',
  value: number,
  maximumDiscountPaise: number | null
): number {
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 0) {
    throw new RangeError('Subtotal must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(value) || value < 0 || (type === 'percent' && value > 100)) {
    throw new RangeError('Discount value is invalid');
  }
  if (
    maximumDiscountPaise !== null &&
    (!Number.isSafeInteger(maximumDiscountPaise) || maximumDiscountPaise < 0)
  ) {
    throw new RangeError('Maximum discount must be a non-negative safe integer');
  }

  const rawDiscount = type === 'fixed'
    ? value
    : Number((BigInt(subtotalPaise) * BigInt(value)) / 100n);
  return Math.min(rawDiscount, maximumDiscountPaise ?? subtotalPaise, subtotalPaise);
}

export interface ShippingZone {
  code: 'tamil_nadu' | 'south' | 'west_central' | 'north' | 'east_ne' | 'other';
  name: string;
  baseFeePaise: number;
  incrementalFeePaise: number;
}

export const FREE_SHIPPING_THRESHOLD_PAISE = 200000; // Rs 2,000 threshold

export const SHIPPING_ZONES: Record<ShippingZone['code'], ShippingZone> = {
  tamil_nadu: {
    code: 'tamil_nadu',
    name: 'Tamil Nadu (Local Zone)',
    baseFeePaise: 4000,       // Rs 40 flat for <= 500g
    incrementalFeePaise: 2000 // Rs 20 for each additional 500g
  },
  south: {
    code: 'south',
    name: 'South Zone (Kerala, Karnataka, Andhra, Telangana)',
    baseFeePaise: 6000,       // Rs 60 base for <= 500g
    incrementalFeePaise: 3000 // Rs 30 per additional 500g
  },
  west_central: {
    code: 'west_central',
    name: 'West & Central Zone (Maharashtra, Gujarat, Goa, MP)',
    baseFeePaise: 8000,       // Rs 80 base for <= 500g
    incrementalFeePaise: 4000 // Rs 40 per additional 500g
  },
  north: {
    code: 'north',
    name: 'North Zone (Delhi, Punjab, Haryana, UP, Rajasthan)',
    baseFeePaise: 10000,      // Rs 100 base for <= 500g
    incrementalFeePaise: 5000 // Rs 50 per additional 500g
  },
  east_ne: {
    code: 'east_ne',
    name: 'East & North-East Zone (Bengal, Bihar, Odisha, NE, J&K)',
    baseFeePaise: 12000,      // Rs 120 base for <= 500g
    incrementalFeePaise: 6000 // Rs 60 per additional 500g
  },
  other: {
    code: 'other',
    name: 'National Delivery',
    baseFeePaise: 8000,       // Rs 80 base for <= 500g
    incrementalFeePaise: 4000 // Rs 40 per additional 500g
  }
};

export function parseWeightGrams(weight: string | number | undefined | null): number {
  if (typeof weight === 'number') {
    return Number.isFinite(weight) && weight > 0 ? Math.round(weight) : 300;
  }
  if (!weight) return 300;
  const str = String(weight).trim().toLowerCase();
  const kgMatch = str.match(/^([\d.]+)\s*kg/i);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1]);
    return Number.isFinite(val) && val > 0 ? Math.round(val * 1000) : 300;
  }
  const gMatch = str.match(/^([\d.]+)\s*(?:g|gram|grams)?$/i);
  if (gMatch) {
    const val = parseFloat(gMatch[1]);
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 300;
  }
  const numeric = parseFloat(str);
  return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 300;
}

export function resolveShippingZone(state?: string, postalCode?: string): ShippingZone {
  const cleanState = (state || '').trim().toLowerCase();
  const cleanPin = (postalCode || '').trim().replace(/\D/g, '');

  // 1) Tamil Nadu check: state name or PIN series 600000-649999
  if (/tamil\s*nadu|^tn$/i.test(cleanState) || /^6[0-4]\d{4}$/.test(cleanPin)) {
    return SHIPPING_ZONES.tamil_nadu;
  }

  // 2) South Zone: Kerala, Karnataka, Andhra Pradesh, Telangana, Puducherry
  if (
    /kerala|karnataka|andhra|telangana|puducherry|pondicherry/i.test(cleanState) ||
    /^(5[0-3]|5[6-9]|6[7-9])/.test(cleanPin)
  ) {
    return SHIPPING_ZONES.south;
  }

  // 3) West & Central Zone: Maharashtra, Gujarat, Goa, Madhya Pradesh, Chhattisgarh
  if (
    /maharashtra|gujarat|goa|madhya\s*pradesh|chhattisgarh/i.test(cleanState) ||
    /^(3[6-9]|4[0-9])/.test(cleanPin)
  ) {
    return SHIPPING_ZONES.west_central;
  }

  // 4) North Zone: Delhi, Haryana, Punjab, UP, Rajasthan, Uttarakhand, Chandigarh, HP
  if (
    /delhi|haryana|punjab|uttar\s*pradesh|rajasthan|uttarakhand|himachal|chandigarh/i.test(cleanState) ||
    /^(1[1-6]|2[0-8]|3[0-4])/.test(cleanPin)
  ) {
    return SHIPPING_ZONES.north;
  }

  // 5) East & North-East Zone: West Bengal, Bihar, Jharkhand, Odisha, Assam, NE states, J&K
  if (
    /west\s*bengal|bengal|bihar|jharkhand|odisha|orissa|assam|meghalaya|tripura|manipur|mizoram|nagaland|arunachal|sikkim|jammu|kashmir|ladakh|andaman/i.test(cleanState) ||
    /^(7[0-9]|8[0-5]|1[8-9])/.test(cleanPin)
  ) {
    return SHIPPING_ZONES.east_ne;
  }

  return SHIPPING_ZONES.other;
}

export interface ShippingCalculationResult {
  feePaise: number;
  isFree: boolean;
  zone: ShippingZone;
  totalWeightGrams: number;
  description: string;
}

export function calculateShippingFee(params: {
  subtotalPaise: number;
  totalWeightGrams: number;
  state?: string;
  postalCode?: string;
}): ShippingCalculationResult {
  const { subtotalPaise, state, postalCode } = params;
  const totalWeightGrams = Math.max(0, Math.round(params.totalWeightGrams));
  const zone = resolveShippingZone(state, postalCode);

  // Condition 2: Overall purchase amount is greater than 2000 (> 200,000 paise) => shipping charges free
  if (subtotalPaise > FREE_SHIPPING_THRESHOLD_PAISE || subtotalPaise === 0) {
    return {
      feePaise: 0,
      isFree: true,
      zone,
      totalWeightGrams,
      description: subtotalPaise === 0
        ? 'Free Shipping'
        : 'Complimentary Free Delivery (Order value exceeds ₹2,000)'
    };
  }

  // Condition 3: Within Tamil Nadu if <= 500 grams amount remains same (flat base rate)
  // If weight > 500 grams or other state, amount varies by weight and destination
  let feePaise = zone.baseFeePaise;
  if (totalWeightGrams > 500) {
    const additionalGrams = totalWeightGrams - 500;
    const additionalUnits = Math.ceil(additionalGrams / 500);
    feePaise += additionalUnits * zone.incrementalFeePaise;
  }

  const weightStr = totalWeightGrams >= 1000
    ? `${(totalWeightGrams / 1000).toFixed(2).replace(/\.?0+$/, '')} kg`
    : `${totalWeightGrams}g`;

  const description = zone.code === 'tamil_nadu'
    ? totalWeightGrams <= 500
      ? `Within Tamil Nadu standard courier (up to 500g): ₹${Math.round(feePaise / 100)}`
      : `Within Tamil Nadu (${weightStr}): ₹${Math.round(zone.baseFeePaise / 100)} base + extra weight = ₹${Math.round(feePaise / 100)}`
    : `Interstate delivery to ${zone.name} (${weightStr}): ₹${Math.round(feePaise / 100)}`;

  return {
    feePaise,
    isFree: false,
    zone,
    totalWeightGrams,
    description
  };
}
