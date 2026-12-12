import React, { useState } from 'react';
import {
  ChevronDown,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  Store,
  Tag,
  User,
  Zap,
} from 'lucide-react';
import { DARK_STORE_HUBS } from '../utils/quickCommerce.js';

export default function Navbar({
  user,
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenAuth,
  onLogout,
  offersOnly,
  onToggleOffers,
  selectedHub,
  onSelectHub,
}) {
  const [hubPickerOpen, setHubPickerOpen] = useState(false);

  return (
    <header className="fk-navbar">
      <div className="container fk-navbar-inner">
        <button
          type="button"
          className="fk-brand"
          onClick={() => {
            onToggleOffers(false);
            onNavigate('shop');
          }}
        >
          <span className="fk-brand-name">FastKart</span>
          <span className="fk-brand-plus">
            <Zap size={10} color="#0f172a" fill="#0f172a" />
            <strong>MINUTES</strong> • 10–20m
          </span>
        </button>

        <div className="qc-hub-wrap">
          <button
            type="button"
            className="qc-hub-btn"
            onClick={() => setHubPickerOpen((v) => !v)}
            title="Change delivery location & dark store hub"
          >
            <div className="qc-hub-eta">
              <Zap size={13} fill="#ffe500" color="#ffe500" />
              <span>Delivery in {selectedHub.etaRange}</span>
            </div>
            <div className="qc-hub-area">
              <MapPin size={12} />
              <span>{selectedHub.area}</span>
              <ChevronDown size={13} />
            </div>
          </button>

          {hubPickerOpen && (
            <>
              <div className="qc-hub-backdrop" onClick={() => setHubPickerOpen(false)} />
              <div className="qc-hub-popover">
                <div className="qc-hub-popover-head">
                  <strong>Select Hyperlocal Dark Store</strong>
                  <span>Instant 10–20 min dispatch from nearest pod</span>
                </div>
                <div className="qc-hub-list">
                  {DARK_STORE_HUBS.map((hub) => {
                    const active = hub.id === selectedHub.id;
                    return (
                      <button
                        key={hub.id}
                        type="button"
                        className={`qc-hub-option ${active ? 'active' : ''}`}
                        onClick={() => {
                          onSelectHub(hub);
                          setHubPickerOpen(false);
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink)' }}>
                            {hub.area}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)' }}>
                            {hub.hubName} • PIN {hub.postalCode}
                          </div>
                        </div>
                        <span className="qc-eta-chip">
                          <Zap size={11} /> {hub.etaRange}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="fk-search">
          <input
            type="search"
            placeholder="Search milk, avocados, headphones, electronics in 10–20 mins..."
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeView !== 'shop') onNavigate('shop');
            }}
          />
          <button
            type="button"
            className="fk-search-btn"
            aria-label="Search"
            onClick={() => onNavigate('shop')}
          >
            <Search size={18} />
          </button>
        </div>

        <nav className="fk-nav-actions">
          {!user ? (
            <button
              type="button"
              className="fk-login-btn"
              onClick={() => onOpenAuth('login', 'customer')}
            >
              Login
            </button>
          ) : (
            <div className="fk-user-pill">
              <User size={15} />
              <span style={{ fontWeight: 600 }}>{user.name.split(' ')[0]}</span>
              <span className="fk-role-badge">
                {user.role === 'seller' ? 'Seller' : 'CX'}
              </span>
              <button
                type="button"
                title="Logout"
                onClick={onLogout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                  padding: 2,
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
          )}

          {user?.role === 'seller' ? (
            <button
              type="button"
              className={`fk-nav-link ${activeView === 'seller' ? 'active' : ''}`}
              onClick={() => onNavigate('seller')}
            >
              <Store size={16} />
              Seller Hub
            </button>
          ) : (
            <button
              type="button"
              className="fk-nav-link"
              onClick={() => onOpenAuth('register', 'seller')}
            >
              <Store size={16} />
              Become a Seller
            </button>
          )}

          <button
            type="button"
            className={`fk-nav-link ${activeView === 'shop' && offersOnly ? 'active' : ''}`}
            onClick={() => {
              onToggleOffers(!offersOnly);
              onNavigate('shop');
            }}
          >
            <Tag size={15} />
            Top Offers
          </button>

          {user && (
            <button
              type="button"
              className={`fk-nav-link ${activeView === 'orders' ? 'active' : ''}`}
              onClick={() => onNavigate('orders')}
            >
              <Package size={15} />
              Orders
            </button>
          )}

          <button
            type="button"
            className="fk-cart-btn"
            onClick={onOpenCart}
            aria-label="Open cart"
          >
            <ShoppingCart size={19} />
            {cartCount > 0 && <span className="fk-cart-badge">{cartCount}</span>}
            <span>Cart</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
