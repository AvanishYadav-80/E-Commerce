import React from 'react';
import {
  LogOut,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  User,
} from 'lucide-react';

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
}) {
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
            Explore <strong>Plus</strong>
            <Sparkles size={11} color="#ffe500" />
          </span>
        </button>

        <div className="fk-search">
          <input
            type="search"
            placeholder="Search for products, brands and more"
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
