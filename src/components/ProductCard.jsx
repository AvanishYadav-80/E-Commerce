import React, { useState } from 'react';
import { Heart, Plus, Star, Zap } from 'lucide-react';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';

export default function ProductCard({ product, cartQuantity = 0, onView, onAddToCart, onUpdateQty }) {
  const [liked, setLiked] = useState(false);
  const offerText = getOfferBadgeText(product);
  const coverImage = product.images?.[0] || '/uploads/seed/real/headphones.jpg';
  const outOfStock = product.stock <= 0;
  const deliveryMins = product.delivery_mins || 12;

  return (
    <article className="fk-product-card">
      <div className="fk-product-img-wrap" onClick={() => onView(product)}>
        <img src={coverImage} alt={product.title} loading="lazy" />
        <span className="qc-card-eta">
          <Zap size={10} fill="currentColor" /> {deliveryMins} MINS
        </span>
        <button
          type="button"
          className={`fk-wishlist-btn ${liked ? 'liked' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setLiked((v) => !v);
          }}
          aria-label="Toggle wishlist"
        >
          <Heart size={14} fill={liked ? '#ef4444' : 'none'} />
        </button>
        {offerText && <span className="fk-deal-tag">{offerText}</span>}
      </div>

      <div className="qc-card-brand">
        {product.brand || product.category}
      </div>

      <h3 className="fk-product-title" onClick={() => onView(product)}>
        {product.title}
      </h3>

      <div className="qc-card-meta-row">
        {product.unit_label ? (
          <span className="qc-unit-pill">{product.unit_label}</span>
        ) : (
          <span className="qc-unit-pill">{product.category}</span>
        )}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <span className="fk-rating-pill">
            {Number(product.rating || 4.4).toFixed(1)}
            <Star size={10} fill="#fff" />
          </span>
          <span className="fk-review-count">
            ({Number(product.reviews_count || 120).toLocaleString('en-IN')})
          </span>
        </div>
      </div>

      <div className="qc-card-footer">
        <div className="qc-card-prices">
          <div className="qc-card-price-main">
            <span className="fk-price-sale">{formatMoney(product.sale_price)}</span>
            {product.has_offer && (
              <span className="fk-price-mrp">{formatMoney(product.mrp)}</span>
            )}
          </div>
          {product.has_offer ? (
            <span className="fk-price-off">Save {product.discount_percent}%</span>
          ) : (
            <span style={{ fontSize: '0.72rem', color: outOfStock ? 'var(--deal)' : 'var(--fk-green)', fontWeight: 700 }}>
              {outOfStock ? 'Out of stock' : 'Express Ready'}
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
            <span>{cartQuantity} in Cart</span>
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
            {outOfStock ? (
              'OUT OF STOCK'
            ) : (
              <>
                <Plus size={14} strokeWidth={2.8} />
                ADD
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
}
