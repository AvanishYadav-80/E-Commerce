import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  PlusCircle,
  RefreshCw,
  Store,
  Trash2,
  User,
  Zap,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';
import { getCountdownInfo, getStatusLabel } from '../utils/quickCommerce.js';
import SellerProductForm from './SellerProductForm.jsx';

const STATUS_OPTIONS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const STEPS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

const NEXT_ACTION = {
  pending: { status: 'confirmed', label: 'Confirm Order' },
  confirmed: { status: 'packed', label: 'Mark Packed' },
  packed: { status: 'shipped', label: 'Dispatch Rider' },
  shipped: { status: 'delivered', label: 'Mark Delivered' },
};

function formatPlacedTime(createdAt) {
  if (!createdAt) return '';
  const iso = createdAt.endsWith('Z') ? createdAt : `${createdAt}Z`;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return createdAt;
  const diffMins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;
  return new Date(ms).toLocaleString();
}

export default function SellerDashboard({ user, onCatalogChanged, onNotify }) {
  const [tab, setTab] = useState('orders'); // 'orders' | 'listings' | 'create'
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' | 'live' | 'delivered' | 'cancelled'
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ active_orders: 0, total_revenue: 0, units_sold: 0 });
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const initializedTabRef = useRef(false);

  const loadSellerData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError('');
    try {
      const [prodRes, ordRes] = await Promise.all([api.getSellerProducts(), api.getSellerOrders()]);
      const nextProducts = prodRes.products || [];
      const nextOrders = ordRes.orders || [];
      setProducts(nextProducts);
      setOrders(nextOrders);
      setStats(ordRes.stats || { active_orders: 0, total_revenue: 0, units_sold: 0 });

      if (!initializedTabRef.current) {
        initializedTabRef.current = true;
        const hasLive = nextOrders.some((o) => !['delivered', 'cancelled'].includes(o.seller_status));
        setTab(hasLive || nextOrders.length > 0 ? 'orders' : 'listings');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSellerData();
  }, [loadSellerData]);

  useEffect(() => {
    const pollId = setInterval(() => {
      loadSellerData({ silent: true });
    }, 8000);
    const onFocus = () => loadSellerData({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(pollId);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadSellerData]);

  useEffect(() => {
    const tickId = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tickId);
  }, []);

  const liveOrders = useMemo(
    () => orders.filter((o) => !['delivered', 'cancelled'].includes(o.seller_status)),
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.seller_status === 'delivered'),
    [orders]
  );
  const cancelledOrders = useMemo(
    () => orders.filter((o) => o.seller_status === 'cancelled'),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'live') return liveOrders;
    if (orderFilter === 'delivered') return deliveredOrders;
    if (orderFilter === 'cancelled') return cancelledOrders;
    return orders;
  }, [orders, liveOrders, deliveredOrders, cancelledOrders, orderFilter]);

  async function handleDelete(product) {
    if (!window.confirm(`Remove "${product.title}" from your catalog?`)) return;
    try {
      const res = await api.deleteProduct(product.id);
      onNotify(res.message || 'Listing updated.');
      await loadSellerData({ silent: true });
      onCatalogChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(orderId, status) {
    setUpdatingOrderId(orderId);
    try {
      await api.updateSellerOrderStatus(orderId, status);
      onNotify(`Order updated to ${getStatusLabel(status)}`);
      await loadSellerData({ silent: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <section className="container qc-page-section">
      <div className="qc-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Store size={22} color="var(--fk-blue)" />
            <h1 style={{ margin: 0, fontSize: '1.55rem' }}>
              {user.store_name || `${user.name}'s Store`} — Seller Hub
            </h1>
            <span className="qc-live-sync-pill">
              <span className="qc-pulse-dot" style={{ width: 8, height: 8 }} />
              Live Auto-Sync
            </span>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-subtle)', fontSize: '0.9rem' }}>
            Manage dark-store inventory, 10–20 min delivery SLAs, offers, and instant rider dispatch.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadSellerData({ silent: true })}
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? 'qc-spin' : ''} />
            {refreshing ? 'Syncing...' : 'Refresh Orders'}
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              setEditingProduct(null);
              setTab('create');
            }}
          >
            <PlusCircle size={17} /> List New Product
          </button>
        </div>
      </div>

      {liveOrders.length > 0 && tab !== 'orders' && (
        <div className="qc-seller-alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div className="qc-pulse-dot" />
            <div>
              <strong style={{ fontSize: '0.92rem', color: '#065f46' }}>
                {liveOrders.length} Active Express Order{liveOrders.length === 1 ? '' : 's'} Ready for Dispatch
              </strong>
              <div style={{ fontSize: '0.78rem', color: '#047857' }}>
                Latest: {liveOrders[0].order_number} ({liveOrders[0].customer_name}) •{' '}
                {formatMoney(liveOrders[0].seller_total)} • {getStatusLabel(liveOrders[0].seller_status)}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => {
              setEditingProduct(null);
              setTab('orders');
            }}
          >
            <Zap size={14} /> View Orders Queue
          </button>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Sales Revenue</div>
          <div className="kpi-value">{formatMoney(stats.total_revenue)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Live Express Queue</div>
          <div className="kpi-value" style={{ color: liveOrders.length > 0 ? 'var(--fk-green)' : 'inherit' }}>
            {liveOrders.length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Units Sold</div>
          <div className="kpi-value">{stats.units_sold}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Listed Products</div>
          <div className="kpi-value">{products.length}</div>
        </div>
      </div>

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => {
            setEditingProduct(null);
            setTab('orders');
          }}
        >
          Customer Orders ({orders.length})
          {liveOrders.length > 0 && (
            <span className="qc-tab-count-badge">{liveOrders.length} live</span>
          )}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'listings' ? 'active' : ''}`}
          onClick={() => {
            setEditingProduct(null);
            setTab('listings');
          }}
        >
          My Listings ({products.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'create' ? 'active' : ''}`}
          onClick={() => {
            setEditingProduct(null);
            setTab('create');
          }}
        >
          {editingProduct ? 'Edit Product' : '+ New Listing'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {tab === 'create' && (
        <SellerProductForm
          key={editingProduct ? editingProduct.id : 'new'}
          editingProduct={editingProduct}
          onCancel={() => {
            setEditingProduct(null);
            setTab('listings');
          }}
          onSaved={async () => {
            onNotify(editingProduct ? 'Product listing updated!' : 'New product published to storefront!');
            setEditingProduct(null);
            setTab('listings');
            await loadSellerData({ silent: true });
            onCatalogChanged();
          }}
        />
      )}

      {tab === 'orders' && (
        <>
          <div className="qc-seller-filter-bar">
            {[
              { id: 'all', label: `All Orders (${orders.length})` },
              { id: 'live', label: `Active Queue (${liveOrders.length})` },
              { id: 'delivered', label: `Delivered (${deliveredOrders.length})` },
              { id: 'cancelled', label: `Cancelled (${cancelledOrders.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${orderFilter === f.id ? 'active' : ''}`}
                onClick={() => setOrderFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
              Loading customer orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 52 }}>
              <PackageCheck size={42} style={{ margin: '0 auto 10px', color: 'var(--ink-subtle)' }} />
              <h3 style={{ margin: '0 0 6px' }}>
                {orderFilter === 'all' ? 'No customer orders yet' : `No ${orderFilter} orders`}
              </h3>
              <p style={{ color: 'var(--ink-subtle)', margin: 0 }}>
                {orderFilter === 'all'
                  ? 'New customer orders for your store will appear here automatically.'
                  : 'Switch filters above to view other orders.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {filteredOrders.map((ord) => {
                const isLive = !['delivered', 'cancelled'].includes(ord.seller_status);
                const countdown = getCountdownInfo(ord, nowMs);
                const stepIndex = STEPS.indexOf(ord.seller_status);
                const nextAction = NEXT_ACTION[ord.seller_status];
                const isUpdating = updatingOrderId === ord.id;

                return (
                  <article
                    key={ord.id}
                    className={`panel qc-seller-order-card ${isLive ? 'is-live' : ''}`}
                  >
                    <div className="qc-seller-order-head">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <Package size={16} color="var(--fk-blue)" />
                          <strong style={{ fontSize: '1.05rem' }}>{ord.order_number}</strong>
                          <span className={`status-badge status-${ord.seller_status}`}>
                            {getStatusLabel(ord.seller_status)}
                          </span>
                          <span className="qc-eta-chip">
                            <Zap size={10} fill="currentColor" /> {ord.eta_minutes || 15}-Min SLA
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--ink-subtle)' }}>
                            • {formatPlacedTime(ord.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="qc-seller-order-right">
                        {isLive && (
                          <div className="qc-countdown-box" style={{ padding: '4px 10px' }}>
                            <Clock size={13} />
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                              {countdown.formatted}
                            </span>
                          </div>
                        )}
                        <strong style={{ fontSize: '1.18rem' }}>{formatMoney(ord.seller_total)}</strong>
                      </div>
                    </div>

                    <div className="qc-seller-meta-grid">
                      <div className="qc-seller-meta-item">
                        <User size={14} color="var(--fk-blue)" />
                        <div>
                          <div className="qc-meta-label">Customer</div>
                          <div className="qc-meta-value">
                            {ord.customer_name} •{' '}
                            <a href={`tel:${ord.customer_phone}`} style={{ color: 'var(--fk-blue)', textDecoration: 'none' }}>
                              <Phone size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                              {ord.customer_phone}
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="qc-seller-meta-item">
                        <MapPin size={14} color="var(--fk-orange)" />
                        <div>
                          <div className="qc-meta-label">Drop-off Address</div>
                          <div className="qc-meta-value">
                            {ord.shipping_address}, {ord.city} {ord.postal_code}
                          </div>
                        </div>
                      </div>

                      <div className="qc-seller-meta-item">
                        <Bike size={14} color="var(--fk-green)" />
                        <div>
                          <div className="qc-meta-label">Dark Store & Rider</div>
                          <div className="qc-meta-value">
                            {ord.hub_name || `${ord.city} Dark Store`}
                            {ord.rider_name ? ` • ${ord.rider_name}` : ''} •{' '}
                            <strong>{String(ord.payment_method || 'COD').toUpperCase()}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {ord.seller_status !== 'cancelled' && (
                      <div className="qc-order-steps" style={{ marginBottom: 14 }}>
                        {STEPS.map((st, idx) => {
                          const reached = stepIndex >= idx;
                          return (
                            <div key={st} className="qc-order-step">
                              <div
                                className="qc-order-step-bar"
                                style={{
                                  background: reached ? 'var(--fk-green)' : 'var(--border)',
                                }}
                              />
                              <span
                                className="qc-order-step-label"
                                style={{
                                  fontWeight: reached ? 700 : 500,
                                  color: reached ? 'var(--ink)' : 'var(--ink-subtle)',
                                }}
                              >
                                {getStatusLabel(st)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                      {ord.items.map((item) => (
                        <div key={item.id} className="qc-order-item-row">
                          <img
                            src={item.product_image || '/uploads/seed/real/headphones.jpg'}
                            alt={item.product_title}
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 2,
                              objectFit: 'contain',
                              background: '#fff',
                              border: '1px solid #eee',
                              padding: 2,
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 150 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.product_title}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                              Qty {item.quantity} × {formatMoney(item.unit_sale_price)}
                              {item.offer_label ? ` • ${item.offer_label}` : ''}
                            </div>
                          </div>
                          <strong>{formatMoney(item.line_total)}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="qc-seller-order-footer">
                      <div className="qc-seller-order-actions">
                        {nextAction && (
                          <button
                            type="button"
                            className="btn btn-orange btn-sm"
                            disabled={isUpdating}
                            onClick={() => handleStatusChange(ord.id, nextAction.status)}
                          >
                            <CheckCircle2 size={14} />
                            {isUpdating ? 'Updating...' : nextAction.label}
                            <ArrowRight size={13} />
                          </button>
                        )}
                        <select
                          className="select-control"
                          value={ord.seller_status}
                          disabled={isUpdating}
                          onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                          aria-label={`Change status for ${ord.order_number}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              Set: {getStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'listings' && (
        <>
          {loading ? (
            <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
              Loading listings...
            </div>
          ) : products.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 52 }}>
              <h3 style={{ margin: '0 0 8px' }}>You haven’t listed any items yet</h3>
              <p style={{ color: 'var(--ink-subtle)', margin: '0 0 18px' }}>
                Add your first product with photos, MRP, and promotional offers.
              </p>
              <button type="button" className="btn btn-accent" onClick={() => setTab('create')}>
                <PlusCircle size={17} /> Create First Listing
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {products.map((p) => {
                const badge = getOfferBadgeText(p);
                return (
                  <div
                    key={p.id}
                    className="panel"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 16,
                      padding: 16,
                      opacity: p.is_active ? 1 : 0.65,
                    }}
                  >
                    <img
                      src={p.images?.[0] || '/uploads/seed/real/headphones.jpg'}
                      alt={p.title}
                      style={{
                        width: 78,
                        height: 68,
                        borderRadius: 2,
                        objectFit: 'contain',
                        background: '#fff',
                        border: '1px solid #eee',
                        padding: 4,
                        flexShrink: 0,
                      }}
                    />

                    <div className="qc-seller-row-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1rem' }}>{p.title}</strong>
                        {badge && (
                          <span
                            style={{
                              background: 'var(--deal-soft)',
                              color: 'var(--deal)',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 999,
                            }}
                          >
                            {badge}
                          </span>
                        )}
                        {!p.is_active && (
                          <span className="status-badge status-cancelled">Archived / Hidden</span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          color: 'var(--ink-subtle)',
                          marginTop: 4,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          {p.category} {p.brand ? `• ${p.brand}` : ''} {p.unit_label ? `• ${p.unit_label}` : ''} • Stock:{' '}
                          <strong>{p.stock}</strong>
                        </span>
                        <span className="qc-eta-chip">
                          <Zap size={10} /> {p.delivery_mins || 12} mins SLA
                        </span>
                      </div>
                    </div>

                    <div className="qc-seller-row-price">
                      <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                        {formatMoney(p.sale_price)}
                      </div>
                      {p.has_offer && (
                        <div className="price-mrp" style={{ fontSize: '0.8rem' }}>
                          MRP {formatMoney(p.mrp)}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingProduct(p);
                          setTab('create');
                        }}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => handleDelete(p)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
