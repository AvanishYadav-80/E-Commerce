import React from 'react';
import { Clock, ShieldCheck, ShoppingBag, Trash2, X, Zap } from 'lucide-react';
import { formatMoney, roundMoney } from '../utils/pricing.js';
import { EXPRESS_DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../utils/quickCommerce.js';

export default function CartDrawer({
  isOpen,
  items,
  selectedHub,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
}) {
  if (!isOpen) return null;

  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalMrp = roundMoney(items.reduce((sum, item) => sum + item.product.mrp * item.quantity, 0));
  const subtotalSale = roundMoney(items.reduce((sum, item) => sum + item.product.sale_price * item.quantity, 0));
  const totalSavings = roundMoney(Math.max(0, subtotalMrp - subtotalSale));
  const deliveryFee = subtotalSale >= FREE_DELIVERY_THRESHOLD || items.length === 0 ? 0 : EXPRESS_DELIVERY_FEE;
  const grandTotal = roundMoney(subtotalSale + deliveryFee);
  const freeShippingRemaining = Math.max(0, roundMoney(FREE_DELIVERY_THRESHOLD - subtotalSale));
  const maxEta = items.reduce(
    (max, item) => Math.max(max, Math.min(20, Math.max(10, Number(item.product.delivery_mins) || 12))),
    selectedHub?.etaMins || 12
  );

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShoppingBag size={20} />
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>My Cart ({totalUnits})</h2>
            </div>
            {items.length > 0 && (
              <div style={{ fontSize: '0.75rem', opacity: 0.92, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={12} fill="#ffe500" color="#ffe500" />
                Delivery in <strong>{maxEta} mins</strong> • {selectedHub?.area || 'Nearest Hub'}
              </div>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none' }}
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: '56px 16px' }}>
              <Zap size={44} style={{ margin: '0 auto 12px', color: 'var(--fk-blue)' }} />
              <p style={{ fontWeight: 700, margin: '0 0 6px' }}>Your express basket is empty!</p>
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-subtle)', margin: 0 }}>
                Add daily essentials, snacks, or electronics for 10–20 min doorstep delivery.
              </p>
            </div>
          ) : (
            <>
              <div className="qc-delivery-banner" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.84rem', color: '#065f46' }}>
                  <Clock size={16} color="#059669" />
                  <span>Shipment of {totalUnits} item{totalUnits > 1 ? 's' : ''} in {maxEta} mins</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: freeShippingRemaining === 0 ? '#047857' : 'var(--fk-blue)', fontWeight: 600, marginTop: 4 }}>
                  {freeShippingRemaining === 0
                    ? '✓ Unlocked FREE 10–20 min express delivery!'
                    : `Add ${formatMoney(freeShippingRemaining)} more for FREE 10–20 min delivery`}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="panel" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <img
                        src={product.images?.[0] || '/uploads/seed/real/headphones.jpg'}
                        alt={product.title}
                        style={{
                          width: 72,
                          height: 72,
                          objectFit: 'contain',
                          border: '1px solid #f0f0f0',
                          padding: 4,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: '0.88rem', marginBottom: 4 }}>
                          {product.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span>{product.unit_label || product.store_name || product.seller_name}</span>
                          <span className="qc-eta-chip">
                            <Zap size={10} /> {product.delivery_mins || 12} mins
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontWeight: 700, fontSize: '1rem' }}>
                            {formatMoney(product.sale_price * quantity)}
                          </span>
                          {product.has_offer && (
                            <>
                              <span className="price-mrp" style={{ fontSize: '0.8rem' }}>
                                {formatMoney(product.mrp * quantity)}
                              </span>
                              <span className="price-save">{product.discount_percent}% off</span>
                            </>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div className="qty-stepper">
                            <button type="button" onClick={() => onUpdateQty(product.id, quantity - 1)}>
                              −
                            </button>
                            <span>{quantity}</span>
                            <button
                              type="button"
                              disabled={quantity >= product.stock}
                              onClick={() => onUpdateQty(product.id, quantity + 1)}
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ color: 'var(--ink)', fontWeight: 600, fontSize: '0.8rem', border: 'none', cursor: 'pointer' }}
                            onClick={() => onRemove(product.id)}
                          >
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            REMOVE
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-subtle)', marginBottom: 8 }}>
              BILL DETAILS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Item Total (MRP)</span>
                <span>{formatMoney(subtotalMrp)}</span>
              </div>
              {totalSavings > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fk-green)', fontWeight: 600 }}>
                  <span>Instant Savings</span>
                  <span>−{formatMoney(totalSavings)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Express Delivery ({maxEta} mins)</span>
                <span style={{ color: deliveryFee === 0 ? 'var(--fk-green)' : 'inherit', fontWeight: 600 }}>
                  {deliveryFee === 0 ? 'FREE' : formatMoney(deliveryFee)}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  paddingTop: 8,
                  borderTop: '1px dashed var(--border)',
                }}
              >
                <span>To Pay</span>
                <span>{formatMoney(grandTotal)}</span>
              </div>
              {totalSavings > 0 && (
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--fk-green)' }}>
                  You save {formatMoney(totalSavings)} + get it in {maxEta} mins!
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-orange"
              style={{ width: '100%', padding: '12px 16px', fontSize: '0.96rem' }}
              onClick={onCheckout}
            >
              <Zap size={16} /> PROCEED TO {maxEta}-MIN CHECKOUT
            </button>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                marginTop: 8,
                fontSize: '0.74rem',
                color: 'var(--ink-subtle)',
              }}
            >
              <ShieldCheck size={14} /> Dispatched from {selectedHub?.hubName || 'local dark store'}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
