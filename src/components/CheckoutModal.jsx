import React, { useState } from 'react';
import { CheckCircle2, Clock, CreditCard, MapPin, Smartphone, Store, Truck, X, Zap } from 'lucide-react';
import { api } from '../utils/api.js';
import { formatMoney, roundMoney } from '../utils/pricing.js';
import { EXPRESS_DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../utils/quickCommerce.js';

const DELIVERY_NOTES = ['Leave at door', 'Call on arrival', "Don't ring doorbell", 'Hand to security'];

export default function CheckoutModal({
  user,
  items,
  selectedHub,
  isDirectBuy = false,
  onClose,
  onOrderPlaced,
  onViewOrders,
}) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState(selectedHub?.city || 'Bengaluru');
  const [postalCode, setPostalCode] = useState(selectedHub?.postalCode || '560038');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const subtotalMrp = roundMoney(items.reduce((s, i) => s + i.product.mrp * i.quantity, 0));
  const subtotalSale = roundMoney(items.reduce((s, i) => s + i.product.sale_price * i.quantity, 0));
  const savings = roundMoney(Math.max(0, subtotalMrp - subtotalSale));
  const deliveryFee = subtotalSale >= FREE_DELIVERY_THRESHOLD ? 0 : EXPRESS_DELIVERY_FEE;
  const total = roundMoney(subtotalSale + deliveryFee);
  const estimatedMins = items.reduce(
    (max, i) => Math.max(max, Math.min(20, Math.max(10, Number(i.product.delivery_mins) || 12))),
    selectedHub?.etaMins || 12
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fullAddress = deliveryNote
        ? `${shippingAddress.trim()} (${deliveryNote})`
        : shippingAddress.trim();
      const payload = {
        customer_name: customerName,
        customer_phone: customerPhone,
        shipping_address: fullAddress,
        city,
        postal_code: postalCode,
        payment_method: paymentMethod,
        hub_name: selectedHub?.hubName || `${city} Dark Store`,
        delivery_slot: `${estimatedMins} Mins Express`,
      };
      if (isDirectBuy) {
        payload.items = items.map((i) => ({ product_id: i.product.id, quantity: i.quantity }));
      }
      const res = await api.placeOrder(payload);
      setPlacedOrder(res.order);
      onOrderPlaced(res.order, isDirectBuy);
    } catch (err) {
      setError(err.message || 'Unable to place order.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{placedOrder ? 'Express Order Confirmed!' : '10–20 Min Express Checkout'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {placedOrder ? (
          <div style={{ textAlign: 'center', padding: '18px 8px' }}>
            <CheckCircle2 size={54} style={{ color: 'var(--fk-green)', margin: '0 auto 12px' }} />
            <div className="qc-eta-chip" style={{ fontSize: '0.88rem', padding: '6px 14px', marginBottom: 10 }}>
              <Zap size={14} fill="currentColor" /> Arriving in ~{placedOrder.eta_minutes || estimatedMins} minutes!
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
              Packing Started for {placedOrder.customer_name}
            </h3>
            <p style={{ color: 'var(--ink-muted)', margin: '0 0 18px' }}>
              Order ID <strong>{placedOrder.order_number}</strong> has been routed to{' '}
              <strong>{placedOrder.hub_name || 'your nearest dark store'}</strong>.
            </p>
            <div
              className="panel"
              style={{
                maxWidth: 440,
                margin: '0 auto 20px',
                textAlign: 'left',
                background: 'var(--surface-muted)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>Total Payable</span>
                <strong>{formatMoney(placedOrder.total_amount)}</strong>
              </div>
              {placedOrder.total_discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, color: 'var(--fk-green)' }}>
                  <span>You Saved</span>
                  <strong>{formatMoney(placedOrder.total_discount)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>Delivery Partner</span>
                <span style={{ fontWeight: 600 }}>
                  {placedOrder.rider_name || 'Express Rider'} ({placedOrder.rider_phone || 'Assigned'})
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Deliver To</span>
                <span style={{ fontWeight: 600 }}>{placedOrder.city} ({placedOrder.postal_code})</span>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={onViewOrders || onClose}>
              Track Live Countdown in My Orders
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 24,
            }}
          >
            <div>
              {error && <div className="error-banner">{error}</div>}

              <div className="qc-delivery-banner" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#065f46' }}>
                  <Zap size={16} fill="#059669" color="#059669" />
                  <span>Superfast Arrival in ~{estimatedMins} Minutes</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Store size={12} /> Dispatch Hub: {selectedHub?.hubName || 'Nearest Express Dark Store'}
                </div>
              </div>

              <h3 style={{ margin: '0 0 12px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={17} color="var(--fk-blue)" /> Drop-off Location
              </h3>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-input"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">10-Digit Mobile Number</label>
                  <input
                    className="form-input"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Flat / House No., Building, Street *</label>
                <input
                  className="form-input"
                  required
                  placeholder="e.g. Flat 304, Oakwood Apts, 100ft Road"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City / Zone</label>
                  <input
                    className="form-input"
                    required
                    placeholder="e.g. Bengaluru"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">PIN Code</label>
                  <input
                    className="form-input"
                    required
                    placeholder="e.g. 560038"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Rider Instructions (optional)</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {DELIVERY_NOTES.map((note) => (
                    <button
                      key={note}
                      type="button"
                      className={`chip ${deliveryNote === note ? 'active' : ''}`}
                      onClick={() => setDeliveryNote((prev) => (prev === note ? '' : note))}
                    >
                      {note}
                    </button>
                  ))}
                </div>
              </div>

              <h3 style={{ margin: '14px 0 10px', fontSize: '1rem' }}>Instant Payment</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { id: 'upi', label: 'UPI (Instant)', Icon: Smartphone },
                  { id: 'card', label: 'Credit / Debit Card', Icon: CreditCard },
                  { id: 'cod', label: 'Pay on Delivery', Icon: Truck },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={`role-card ${paymentMethod === id ? 'selected' : ''}`}
                    style={{ padding: 10, textAlign: 'center' }}
                    onClick={() => setPaymentMethod(id)}
                  >
                    <Icon size={16} style={{ margin: '0 auto 4px' }} />
                    <strong style={{ fontSize: '0.76rem' }}>{label}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel" style={{ background: '#fafafa', display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-subtle)', marginBottom: 10 }}>
                EXPRESS ORDER SUMMARY
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.86rem' }}
                  >
                    <span style={{ color: 'var(--ink-muted)' }}>
                      {product.title} × <strong>{quantity}</strong>
                      <span style={{ display: 'block', fontSize: '0.73rem', color: 'var(--fk-green)' }}>
                        <Clock size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        {product.delivery_mins || 12} mins
                      </span>
                    </span>
                    <span style={{ fontWeight: 600, flexShrink: 0 }}>
                      {formatMoney(product.sale_price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>Item Total (MRP)</span>
                  <span>{formatMoney(subtotalMrp)}</span>
                </div>
                {savings > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fk-green)', fontWeight: 600 }}>
                    <span>Instant Discount</span>
                    <span>−{formatMoney(savings)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>Express Delivery ({estimatedMins} mins)</span>
                  <span style={{ color: deliveryFee === 0 ? 'var(--fk-green)' : 'inherit', fontWeight: 600 }}>
                    {deliveryFee === 0 ? 'FREE' : formatMoney(deliveryFee)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    paddingTop: 8,
                    borderTop: '1px dashed var(--border)',
                    marginBottom: 14,
                  }}
                >
                  <span>Total Payable</span>
                  <span>{formatMoney(total)}</span>
                </div>

                <button
                  type="submit"
                  className="btn btn-orange"
                  style={{ width: '100%', padding: '12px 16px' }}
                  disabled={loading}
                >
                  <Zap size={16} />
                  {loading
                    ? 'DISPATCHING TO DARK STORE...'
                    : `PLACE ${estimatedMins}-MIN ORDER • ${formatMoney(total)}`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
