import React, { useState } from 'react';
import { Heart, Star, Zap } from 'lucide-react';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';

export default function ProductCard({ product, cartQuantity = 0, onView, onAddToCart, onUpdateQty }) {
  const [liked, setLiked] = useState(false);
  const offerText = getOfferBadgeText(product);
  const coverImage = product.images?.[0] || '/uploads/seed/real/headphones.jpg';
  const outOfStock = product.stock <= 0;
  const deliveryMins = product.delivery_mins || 12;

  return (
    <article className="fk-product-card">
      <button
        type="button"
        className={`fk-wishlist-btn ${liked ? 'liked' : ''}`}
        onClick={() => setLiked((v) => !v)}
        aria-label="Toggle wishlist"
      >
        <Heart size={15} fill={liked ? '#ef4444' : 'none'} />
      </button>

      <div className="fk-product-img-wrap" onClick={() => onView(product)}>
        <img src={coverImage} alt={product.title} loading="lazy" />
        <span className="qc-card-eta">
          <Zap size={10} fill="currentColor" /> {deliveryMins} MINS
        </span>
        {offerText && <span className="fk-deal-tag">{offerText}</span>}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          fontSize: '0.72rem',
          color: 'var(--ink-subtle)',
          marginBottom: 4,
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {product.brand || product.category}
        </span>
        {product.unit_label && <span className="qc-unit-pill">{product.unit_label}</span>}
      </div>

      <h3 className="fk-product-title" onClick={() => onView(product)}>
        {product.title}
      </h3>

      <div className="fk-rating-row" style={{ marginBottom: 6 }}>
        <span className="fk-rating-pill">
          {Number(product.rating || 4.4).toFixed(1)}
          <Star size={10} fill="#fff" />
        </span>
        <span className="fk-review-count">
          ({Number(product.reviews_count || 120).toLocaleString('en-IN')})
        </span>
      </div>

      <div className="qc-card-footer">
        <div className="qc-card-prices">
          <span className="fk-price-sale">{formatMoney(product.sale_price)}</span>
          {product.has_offer ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span className="fk-price-mrp">{formatMoney(product.mrp)}</span>
              <span className="fk-price-off">{product.discount_percent}% off</span>
            </div>
          ) : (
            <span style={{ fontSize: '0.7rem', color: 'var(--fk-green)', fontWeight: 600 }}>
              {outOfStock ? 'Out of stock' : 'In stock'}
            </span>
          )}
        </div>

        {cartQuantity > 0 ? (
          <div className="qc-card-stepper">
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, cartQuantity - 1)}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span>{cartQuantity}</span>
            <button
              type="button"
              disabled={cartQuantity >= product.stock}
              onClick={() => onUpdateQty(product.id, cartQuantity + 1)}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="qc-add-btn"
            disabled={outOfStock}
            onClick={() => onAddToCart(product, 1)}
          >
            {outOfStock ? 'OUT' : '+ ADD'}
          </button>
        )}
      </div>
    </article>
  );
}
