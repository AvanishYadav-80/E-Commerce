import React, { useState } from 'react';
import { Heart, ShieldCheck, ShoppingCart, Star } from 'lucide-react';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';

export default function ProductCard({ product, cartQuantity = 0, onView, onAddToCart, onUpdateQty }) {
  const [liked, setLiked] = useState(false);
  const offerText = getOfferBadgeText(product);
  const coverImage = product.images?.[0] || '/uploads/seed/real/headphones.jpg';
  const outOfStock = product.stock <= 0;

  return (
    <article className="fk-product-card">
      <button
        type="button"
        className={`fk-wishlist-btn ${liked ? 'liked' : ''}`}
        onClick={() => setLiked((v) => !v)}
        aria-label="Toggle wishlist"
      >
        <Heart size={16} fill={liked ? '#ff4343' : 'none'} />
      </button>

      <div className="fk-product-img-wrap" onClick={() => onView(product)}>
        <img src={coverImage} alt={product.title} loading="lazy" />
        {offerText && <span className="fk-deal-tag">{offerText}</span>}
      </div>

      <div style={{ fontSize: '0.73rem', color: 'var(--ink-subtle)', marginBottom: 3 }}>
        {product.brand || product.category}
      </div>

      <h3 className="fk-product-title" onClick={() => onView(product)}>
        {product.title}
      </h3>

      <div className="fk-rating-row">
        <span className="fk-rating-pill">
          {Number(product.rating || 4.4).toFixed(1)}
          <Star size={10} fill="#fff" />
        </span>
        <span className="fk-review-count">
          ({Number(product.reviews_count || 120).toLocaleString('en-IN')})
        </span>
        <span className="fk-assured">
          <ShieldCheck size={11} />
          Assured
        </span>
      </div>

      <div className="fk-price-row">
        <span className="fk-price-sale">{formatMoney(product.sale_price)}</span>
        {product.has_offer && (
          <>
            <span className="fk-price-mrp">{formatMoney(product.mrp)}</span>
            <span className="fk-price-off">{product.discount_percent}% off</span>
          </>
        )}
      </div>

      <div className="fk-delivery-note">
        {outOfStock ? (
          <span className="stock-out">Currently Out of Stock</span>
        ) : product.sale_price >= 499 ? (
          <span>Free delivery • {product.store_name || product.seller_name}</span>
        ) : (
          <span>Delivery ₹40 (Free over ₹499)</span>
        )}
      </div>

      <div className="fk-card-actions">
        {cartQuantity > 0 ? (
          <div className="qty-stepper" style={{ width: '100%', justifyContent: 'space-between' }}>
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
            className="btn btn-amber btn-sm"
            style={{ width: '100%' }}
            disabled={outOfStock}
            onClick={() => onAddToCart(product, 1)}
          >
            <ShoppingCart size={14} />
            {outOfStock ? 'OUT OF STOCK' : 'ADD TO CART'}
          </button>
        )}
      </div>
    </article>
  );
}
