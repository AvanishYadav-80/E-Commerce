/**
 * Shared pricing and offer calculation helpers.
 */

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Computes discounted pricing metrics from a product's MRP and offer settings.
 */
export function computeOfferPricing({ mrp, offer_type = 'none', offer_value = 0 }) {
  const basePrice = Math.max(0, roundMoney(Number(mrp) || 0));
  const rawOfferVal = Math.max(0, Number(offer_value) || 0);

  let salePrice = basePrice;
  if (offer_type === 'percent' && rawOfferVal > 0) {
    const pct = Math.min(95, rawOfferVal);
    salePrice = roundMoney(basePrice * (1 - pct / 100));
  } else if (offer_type === 'flat' && rawOfferVal > 0) {
    salePrice = roundMoney(Math.max(1, basePrice - rawOfferVal));
    if (basePrice <= 1) salePrice = basePrice;
  }

  const discountAmount = roundMoney(Math.max(0, basePrice - salePrice));
  const discountPercent =
    basePrice > 0 && discountAmount > 0
      ? Math.round((discountAmount / basePrice) * 100)
      : 0;

  return {
    mrp: basePrice,
    sale_price: salePrice,
    discount_amount: discountAmount,
    discount_percent: discountPercent,
    has_offer: discountAmount > 0,
  };
}
