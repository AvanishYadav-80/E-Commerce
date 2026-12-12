import React, { useEffect, useState } from 'react';
import {
  Edit3,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Store,
  Trash2,
  Zap,
} from 'lucide-react';
import { api } from '../utils/api.js';
import { formatMoney, getOfferBadgeText } from '../utils/pricing.js';
import { getStatusLabel } from '../utils/quickCommerce.js';
import SellerProductForm from './SellerProductForm.jsx';

const STATUS_OPTIONS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function SellerDashboard({ user, onCatalogChanged, onNotify }) {
  const [tab, setTab] = useState('listings'); // 'listings' | 'orders' | 'create'
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ active_orders: 0, total_revenue: 0, units_sold: 0 });
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSellerData() {
    setLoading(true);
    setError('');
    try {
      const [prodRes, ordRes] = await Promise.all([api.getSellerProducts(), api.getSellerOrders()]);
      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
      setStats(ordRes.stats || { active_orders: 0, total_revenue: 0, units_sold: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSellerData();
  }, []);

  async function handleDelete(product) {
    if (!window.confirm(`Remove "${product.title}" from your catalog?`)) return;
    try {
      const res = await api.deleteProduct(product.id);
      onNotify(res.message || 'Listing updated.');
      await loadSellerData();
      onCatalogChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(orderId, status) {
    try {
      await api.updateSellerOrderStatus(orderId, status);
      onNotify(`Order updated to ${status}`);
      await loadSellerData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="container" style={{ padding: '28px 20px 64px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 22,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={22} color="var(--fk-blue)" />
            <h1 style={{ margin: 0, fontSize: '1.55rem' }}>
              {user.store_name || `${user.name}'s Store`} — Seller Hub
            </h1>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-subtle)', fontSize: '0.9rem' }}>
            Manage dark-store inventory, 10–20 min delivery SLAs, offers, and instant rider dispatch.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadSellerData}>
            <RefreshCw size={14} /> Refresh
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

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Sales Revenue</div>
          <div className="kpi-value">{formatMoney(stats.total_revenue)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Orders</div>
          <div className="kpi-value">{stats.active_orders}</div>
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
          className={`tab-btn ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => {
            setEditingProduct(null);
            setTab('orders');
          }}
        >
          Customer Orders ({orders.length})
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
            await loadSellerData();
            onCatalogChanged();
          }}
        />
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

                    <div style={{ flex: 1, minWidth: 220 }}>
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
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span>
                          {p.category} {p.brand ? `• ${p.brand}` : ''} {p.unit_label ? `• ${p.unit_label}` : ''} • Stock: <strong>{p.stock}</strong>
                        </span>
                        <span className="qc-eta-chip">
                          <Zap size={10} /> {p.delivery_mins || 12} mins SLA
                        </span>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', minWidth: 120 }}>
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

      {tab === 'orders' && (
        <>
          {orders.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 52 }}>
              <PackageCheck size={42} style={{ margin: '0 auto 10px', color: 'var(--ink-subtle)' }} />
              <h3 style={{ margin: '0 0 6px' }}>No customer orders yet</h3>
              <p style={{ color: 'var(--ink-subtle)', margin: 0 }}>
                Orders placed by customers for your products will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {orders.map((ord) => (
                <div key={ord.id} className="panel">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingBottom: 12,
                      borderBottom: '1px solid var(--border)',
                      marginBottom: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{ord.order_number}</strong>
                        <span className={`status-badge status-${ord.seller_status}`}>
                          {getStatusLabel(ord.seller_status)}
                        </span>
                        <span className="qc-eta-chip">
                          <Zap size={10} /> {ord.eta_minutes || 15}-Min SLA
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', marginTop: 4 }}>
                        Customer: <strong>{ord.customer_name}</strong> ({ord.customer_phone}) •{' '}
                        {ord.shipping_address}, {ord.city} {ord.postal_code} • Hub:{' '}
                        <strong>{ord.hub_name || `${ord.city} Dark Store`}</strong> •{' '}
                        {ord.payment_method.toUpperCase()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong style={{ fontSize: '1.08rem' }}>{formatMoney(ord.seller_total)}</strong>
                      <select
                        className="select-control"
                        value={ord.seller_status}
                        onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            Set: {getStatusLabel(st)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {ord.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          background: 'var(--surface-muted)',
                          padding: 10,
                          borderRadius: 10,
                        }}
                      >
                        <img
                          src={item.product_image || '/uploads/seed/real/headphones.jpg'}
                          alt={item.product_title}
                          style={{ width: 46, height: 46, borderRadius: 2, objectFit: 'contain', background: '#fff', padding: 2 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.product_title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                            Qty {item.quantity} × {formatMoney(item.unit_sale_price)}
                            {item.offer_label ? ` (${item.offer_label})` : ''}
                          </div>
                        </div>
                        <strong>{formatMoney(item.line_total)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
