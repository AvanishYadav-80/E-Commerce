import React, { useState } from 'react';
import { ShieldCheck, ShoppingCart, Star, Store, Tag, Truck, X, Zap } from 'lucide-react';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';

export default function ProductModal({ product, onClose, onAddToCart, onBuyNow }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qty, setQty] = useState(1);

  if (!product) return null;
  const images = product.images?.length ? product.images : ['/uploads/seed/real/headphones.jpg'];
  const activeImg = images[selectedIdx] || images[0];
  const offerText = getOfferBadgeText(product);
  const outOfStock = product.stock <= 0;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', fontWeight: 600 }}>
              Home › {product.category} {product.brand ? `› ${product.brand}` : ''}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 24,
          }}
        >
          <div>
            <div
              style={{
                border: '1px solid #f0f0f0',
                padding: 18,
                background: '#fff',
                height: 310,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <img
                src={activeImg}
                alt={product.title}
                style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
              />
              {offerText && (
                <span className="fk-deal-tag" style={{ top: 10, bottom: 'auto', left: 10 }}>
                  {offerText}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {images.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    style={{
                      width: 60,
                      height: 60,
                      padding: 4,
                      border: i === selectedIdx ? '2px solid var(--fk-blue)' : '1px solid var(--border)',
                      background: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </button>
                ))}
              </div>
            )}

            {!outOfStock && (
              <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-amber"
                  style={{ flex: 1, padding: '13px 16px' }}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                >
                  <ShoppingCart size={17} />
                  ADD TO CART
                </button>
                <button
                  type="button"
                  className="btn btn-orange"
                  style={{ flex: 1, padding: '13px 16px' }}
                  onClick={() => onBuyNow(product, qty)}
                >
                  <Zap size={17} />
                  BUY NOW
                </button>
              </div>
            )}
          </div>

          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 500, lineHeight: 1.35 }}>
              {product.title}
            </h2>

            <div className="fk-rating-row" style={{ marginBottom: 14 }}>
              <span className="fk-rating-pill">
                {Number(product.rating || 4.4).toFixed(1)}
                <Star size={10} fill="#fff" />
              </span>
              <span className="fk-review-count">
                {Number(product.reviews_count || 120).toLocaleString('en-IN')} Ratings & Reviews
              </span>
              <span className="fk-assured" style={{ marginLeft: 4 }}>
                <ShieldCheck size={12} /> Assured
              </span>
            </div>

            {product.has_offer && (
              <div style={{ color: 'var(--fk-green)', fontWeight: 700, fontSize: '0.84rem', marginBottom: 4 }}>
                Special Price
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14 }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                {formatMoney(product.sale_price)}
              </span>
              {product.has_offer && (
                <>
                  <span className="fk-price-mrp" style={{ fontSize: '1rem' }}>
                    {formatMoney(product.mrp)}
                  </span>
                  <span className="fk-price-off" style={{ fontSize: '0.96rem' }}>
                    {product.discount_percent}% off
                  </span>
                </>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>Available offers</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
                {product.has_offer && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Tag size={14} color="var(--fk-green)" />
                    <span>
                      <strong>Seller Offer:</strong> Save {formatMoney(product.discount_amount)} ({offerText})
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Truck size={14} color="var(--fk-blue)" />
                  <span>
                    <strong>Delivery:</strong> Free Express Delivery on orders ₹499 and above
                  </span>
                </div>
              </div>
            </div>

            {!outOfStock && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Quantity:</span>
                <div className="qty-stepper">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                    −
                  </button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(product.stock, q + 1))}>
                    +
                  </button>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--fk-green)', fontWeight: 600 }}>
                  {product.stock} left in stock
                </span>
              </div>
            )}

            <div
              style={{
                padding: '10px 12px',
                background: 'var(--surface-muted)',
                borderRadius: 2,
                fontSize: '0.84rem',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Store size={15} color="var(--fk-blue)" />
              <span>
                Seller: <strong style={{ color: 'var(--fk-blue)' }}>{product.store_name || product.seller_name}</strong>
              </span>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 4 }}>Description</div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                {product.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
