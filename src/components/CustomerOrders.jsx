import React, { useEffect, useState } from 'react';
import { Package, RefreshCw, ShoppingBag, XCircle } from 'lucide-react';
import { api } from '../utils/api.js';
import { formatMoney } from '../utils/pricing.js';

const STEPS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export default function CustomerOrders({ onBrowseShop }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOrders() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getOrders();
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleCancel(orderId) {
    try {
      await api.cancelOrder(orderId);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="container" style={{ padding: '28px 20px 60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.65rem' }}>My Orders</h1>
          <p style={{ margin: 0, color: 'var(--ink-subtle)', fontSize: '0.9rem' }}>
            Track shipments, applied offers, and order status updates in real time.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadOrders}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 56 }}>
          <ShoppingBag size={44} style={{ margin: '0 auto 12px', color: 'var(--ink-subtle)' }} />
          <h3 style={{ margin: '0 0 6px' }}>No orders placed yet</h3>
          <p style={{ color: 'var(--ink-subtle)', margin: '0 0 16px' }}>
            Browse the storefront to grab active deals and place your first order.
          </p>
          <button type="button" className="btn btn-primary" onClick={onBrowseShop}>
            Start Shopping
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {orders.map((order) => {
            const stepIndex = STEPS.indexOf(order.status);
            return (
              <article key={order.id} className="panel">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingBottom: 14,
                    borderBottom: '1px solid var(--border)',
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Package size={17} />
                      <strong style={{ fontSize: '1.02rem' }}>{order.order_number}</strong>
                      <span className={`status-badge status-${order.status}`}>{order.status}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-subtle)', marginTop: 4 }}>
                      Placed on {new Date(order.created_at + 'Z').toLocaleString()} • Deliver to{' '}
                      {order.shipping_address}, {order.city} {order.postal_code}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.18rem', fontWeight: 800 }}>{formatMoney(order.total_amount)}</div>
                    {order.total_discount > 0 && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--success)', fontWeight: 600 }}>
                        Saved {formatMoney(order.total_discount)} with offers
                      </div>
                    )}
                  </div>
                </div>

                {order.status !== 'cancelled' && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 6,
                      marginBottom: 16,
                    }}
                  >
                    {STEPS.map((st, idx) => {
                      const reached = stepIndex >= idx;
                      return (
                        <div key={st} style={{ textAlign: 'center' }}>
                          <div
                            style={{
                              height: 5,
                              borderRadius: 999,
                              background: reached ? 'var(--accent)' : 'var(--border)',
                              marginBottom: 5,
                            }}
                          />
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: reached ? 700 : 500,
                              color: reached ? 'var(--ink)' : 'var(--ink-subtle)',
                              textTransform: 'capitalize',
                            }}
                          >
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--surface-muted)',
                      }}
                    >
                      <img
                        src={item.product_image || '/uploads/seed/real/headphones.jpg'}
                        alt={item.product_title}
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 2,
                          objectFit: 'contain',
                          background: '#fff',
                          border: '1px solid #eee',
                          padding: 2,
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.product_title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                          Qty: {item.quantity} × {formatMoney(item.unit_sale_price)}
                          {item.offer_label ? ` • ${item.offer_label}` : ''} • Seller:{' '}
                          {item.store_name || item.seller_name}
                        </div>
                      </div>
                      <span className={`status-badge status-${item.item_status}`}>{item.item_status}</span>
                      <strong style={{ minWidth: 70, textAlign: 'right' }}>
                        {formatMoney(item.line_total)}
                      </strong>
                    </div>
                  ))}
                </div>

                {['pending', 'confirmed'].includes(order.status) && (
                  <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() => handleCancel(order.id)}
                    >
                      <XCircle size={14} /> Cancel Order
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
