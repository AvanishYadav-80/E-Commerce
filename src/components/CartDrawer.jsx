import React from 'react';
import { ShieldCheck, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { formatMoney, roundMoney } from '../utils/pricing.js';

export default function CartDrawer({
  isOpen,
  items,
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
  const deliveryFee = subtotalSale >= 499 || items.length === 0 ? 0 : 40;
  const grandTotal = roundMoney(subtotalSale + deliveryFee);
  const freeShippingRemaining = Math.max(0, roundMoney(499 - subtotalSale));

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={20} />
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>My Cart ({totalUnits})</h2>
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
              <ShoppingBag size={44} style={{ margin: '0 auto 12px', color: 'var(--fk-blue)' }} />
              <p style={{ fontWeight: 700, margin: '0 0 6px' }}>Your cart is empty!</p>
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-subtle)', margin: 0 }}>
                Add items to your cart to avail offers and place an order.
              </p>
            </div>
          ) : (
            <>
              <div
                className="panel"
                style={{
                  marginBottom: 10,
                  padding: '10px 12px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: freeShippingRemaining === 0 ? 'var(--fk-green)' : 'var(--fk-blue)',
                }}
              >
                <Truck size={16} />
                {freeShippingRemaining === 0
                  ? 'You qualify for FREE Delivery!'
                  : `Add ${formatMoney(freeShippingRemaining)} more to get FREE Delivery`}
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
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-subtle)', marginBottom: 6 }}>
                          Seller: {product.store_name || product.seller_name}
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
              PRICE DETAILS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Price ({totalUnits} item{totalUnits > 1 ? 's' : ''})</span>
                <span>{formatMoney(subtotalMrp)}</span>
              </div>
              {totalSavings > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fk-green)', fontWeight: 600 }}>
                  <span>Discount</span>
                  <span>−{formatMoney(totalSavings)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Charges</span>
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
                <span>Total Amount</span>
                <span>{formatMoney(grandTotal)}</span>
              </div>
              {totalSavings > 0 && (
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--fk-green)' }}>
                  You will save {formatMoney(totalSavings)} on this order
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-orange"
              style={{ width: '100%', padding: '12px 16px', fontSize: '0.96rem' }}
              onClick={onCheckout}
            >
              PLACE ORDER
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
              <ShieldCheck size={14} /> Safe & Secure Payments • 100% Authentic Products
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
