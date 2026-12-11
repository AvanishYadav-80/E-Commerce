export function formatMoney(amount) {
  const num = Number(amount) || 0;
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function computeClientOfferPricing({ mrp, offer_type = 'none', offer_value = 0 }) {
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
    basePrice > 0 && discountAmount > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;

  return {
    mrp: basePrice,
    sale_price: salePrice,
    discount_amount: discountAmount,
    discount_percent: discountPercent,
    has_offer: discountAmount > 0,
  };
}

export function getOfferBadgeText(product) {
  if (!product.has_offer) return '';
  if (product.offer_label && product.offer_label.trim()) {
    return product.offer_label.trim();
  }
  if (product.offer_type === 'percent') {
    return `${product.discount_percent}% off`;
  }
  return `Save ${formatMoney(product.discount_amount)}`;
}
