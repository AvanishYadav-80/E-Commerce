import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Coffee,
  Cookie,
  Headphones,
  Laptop,
  LayoutGrid,
  Leaf,
  Milk,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Watch,
  Zap,
} from 'lucide-react';
import AuthModal from './components/AuthModal.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import CustomerOrders from './components/CustomerOrders.jsx';
import Navbar from './components/Navbar.jsx';
import ProductCard from './components/ProductCard.jsx';
import ProductModal from './components/ProductModal.jsx';
import SellerDashboard from './components/SellerDashboard.jsx';
import { api } from './utils/api.js';
import { formatMoney, roundMoney } from './utils/pricing.js';
import { DARK_STORE_HUBS, FREE_DELIVERY_THRESHOLD } from './utils/quickCommerce.js';

const GUEST_CART_KEY = 'fastkart_guest_cart_v1';
const HUB_STORAGE_KEY = 'fastkart_hub_id_v1';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSavedHub() {
  try {
    const id = localStorage.getItem(HUB_STORAGE_KEY);
    return DARK_STORE_HUBS.find((h) => h.id === id) || DARK_STORE_HUBS[0];
  } catch {
    return DARK_STORE_HUBS[0];
  }
}

function getCategoryIcon(categoryName) {
  const lower = categoryName.toLowerCase();
  if (lower.includes('produce') || lower.includes('fresh')) return Leaf;
  if (lower.includes('dairy') || lower.includes('milk') || lower.includes('breakfast')) return Milk;
  if (lower.includes('beverage') || lower.includes('coffee')) return Coffee;
  if (lower.includes('snack') || lower.includes('munch')) return Cookie;
  if (lower.includes('care') || lower.includes('beauty')) return Sparkles;
  if (lower.includes('mobile') || lower.includes('phone')) return Smartphone;
  if (lower.includes('audio')) return Headphones;
  if (lower.includes('electr') || lower.includes('laptop')) return Laptop;
  if (lower.includes('watch')) return Watch;
  if (lower.includes('fashion') || lower.includes('foot')) return Shirt;
  if (lower.includes('home') || lower.includes('kitchen')) return Coffee;
  return ShoppingBag;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeView, setActiveView] = useState('shop'); // 'shop' | 'orders' | 'seller'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedHub, setSelectedHub] = useState(readSavedHub);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [offersOnly, setOffersOnly] = useState(false);
  const [under12Only, setUnder12Only] = useState(false);
  const [sortBy, setSortBy] = useState('fastest');

  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [authModal, setAuthModal] = useState(null);
  const [checkoutState, setCheckoutState] = useState(null);
  const [pendingActionAfterAuth, setPendingActionAfterAuth] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  function handleSelectHub(hub) {
    setSelectedHub(hub);
    try {
      localStorage.setItem(HUB_STORAGE_KEY, hub.id);
    } catch {
      // ignore storage errors
    }
    showToast(`Switched to ${hub.hubName} (${hub.etaRange})`);
  }

  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.getProducts({
          q: searchQuery,
          category: selectedCategory === 'All' ? '' : selectedCategory,
          offers: offersOnly ? 'true' : '',
          max_eta: under12Only ? '12' : '',
          sort: sortBy,
        }),
        api.getCategories(),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoadingProducts(false);
    }
  }, [searchQuery, selectedCategory, offersOnly, under12Only, sortBy, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadCatalog]);

  const loadAuthenticatedCart = useCallback(async () => {
    try {
      const guest = readGuestCart();
      if (guest.length > 0) {
        const res = await api.syncCart(
          guest.map((g) => ({ product_id: g.product_id, quantity: g.quantity }))
        );
        localStorage.removeItem(GUEST_CART_KEY);
        setCartItems(res.items || []);
      } else {
        const res = await api.getCart();
        setCartItems(res.items || []);
      }
    } catch {
      setCartItems([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getMe();
        setUser(res.user);
        if (res.user) {
          await loadAuthenticatedCart();
        } else {
          setCartItems(readGuestCart());
        }
      } catch {
        setCartItems(readGuestCart());
      } finally {
        setAuthReady(true);
      }
    })();
  }, [loadAuthenticatedCart]);

  async function handleAddToCart(product, quantity = 1) {
    if (product.stock <= 0) return;

    if (user) {
      try {
        const res = await api.addToCart(product.id, quantity);
        setCartItems(res.items || []);
        showToast(`Added "${product.title}" • ${product.delivery_mins || 12}-min delivery`);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      let next;
      if (existing) {
        next = prev.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity), product }
            : item
        );
      } else {
        next = [{ product_id: product.id, quantity: Math.min(product.stock, quantity), product }, ...prev];
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      return next;
    });
    showToast(`Added "${product.title}" • ${product.delivery_mins || 12}-min delivery`);
  }

  async function handleUpdateCartQty(productId, quantity) {
    if (user) {
      try {
        const res = await api.updateCartQty(productId, quantity);
        setCartItems(res.items || []);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    setCartItems((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((i) => i.product_id !== productId)
          : prev.map((i) =>
              i.product_id === productId
                ? { ...i, quantity: Math.min(i.product.stock, quantity) }
                : i
            );
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      return next;
    });
  }

  async function handleRemoveFromCart(productId) {
    if (user) {
      try {
        const res = await api.removeFromCart(productId);
        setCartItems(res.items || []);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    setCartItems((prev) => {
      const next = prev.filter((i) => i.product_id !== productId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      return next;
    });
  }

  function handleProceedToCheckout() {
    if (cartItems.length === 0) return;
    if (!user) {
      setCartOpen(false);
      setPendingActionAfterAuth({ type: 'checkout-cart' });
      setAuthModal({ mode: 'login', role: 'customer' });
      return;
    }
    setCartOpen(false);
    setCheckoutState({ items: cartItems, isDirectBuy: false });
  }

  function handleBuyNow(product, quantity) {
    setSelectedProduct(null);
    const directItems = [{ product_id: product.id, quantity, product }];
    if (!user) {
      setPendingActionAfterAuth({ type: 'checkout-direct', items: directItems });
      setAuthModal({ mode: 'login', role: 'customer' });
      return;
    }
    setCheckoutState({ items: directItems, isDirectBuy: true });
  }

  async function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser);
    setAuthModal(null);
    await loadAuthenticatedCart();
    showToast(`Welcome, ${loggedInUser.name}!`);

    if (pendingActionAfterAuth?.type === 'checkout-cart') {
      setPendingActionAfterAuth(null);
      const res = await api.getCart();
      if ((res.items || []).length > 0) {
        setCheckoutState({ items: res.items, isDirectBuy: false });
      }
      return;
    }
    if (pendingActionAfterAuth?.type === 'checkout-direct') {
      const items = pendingActionAfterAuth.items;
      setPendingActionAfterAuth(null);
      setCheckoutState({ items, isDirectBuy: true });
      return;
    }
    if (loggedInUser.role === 'seller') {
      setActiveView('seller');
    }
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setCartItems([]);
    setActiveView('shop');
    showToast('Logged out successfully');
  }

  const cartMap = useMemo(() => {
    const map = new Map();
    for (const item of cartItems) {
      map.set(item.product_id, item.quantity);
    }
    return map;
  }, [cartItems]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => roundMoney(cartItems.reduce((sum, item) => sum + item.product.sale_price * item.quantity, 0)),
    [cartItems]
  );

  const cartMaxEta = useMemo(
    () =>
      cartItems.reduce(
        (max, item) => Math.max(max, Math.min(20, Math.max(10, Number(item.product.delivery_mins) || 12))),
        selectedHub?.etaMins || 12
      ),
    [cartItems, selectedHub]
  );

  const activeOfferCount = useMemo(
    () => products.filter((p) => p.has_offer).length,
    [products]
  );

  return (
    <div className="qc-app-shell">
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={setActiveView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={(mode = 'login', role = 'customer') => setAuthModal({ mode, role })}
        onLogout={handleLogout}
        offersOnly={offersOnly}
        onToggleOffers={setOffersOnly}
        selectedHub={selectedHub}
        onSelectHub={handleSelectHub}
      />

      {activeView === 'shop' && (
        <div className="fk-cat-strip">
          <div className="container fk-cat-inner">
            <button
              type="button"
              className={`fk-cat-item ${selectedCategory === 'All' && !offersOnly && !under12Only ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory('All');
                setOffersOnly(false);
                setUnder12Only(false);
              }}
            >
              <span className="fk-cat-icon">
                <LayoutGrid size={19} />
              </span>
              <span>All Items</span>
            </button>

            <button
              type="button"
              className={`fk-cat-item ${under12Only ? 'active' : ''}`}
              onClick={() => setUnder12Only((v) => !v)}
            >
              <span className="fk-cat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                <Clock size={19} />
              </span>
              <span>10–12 Mins</span>
            </button>

            <button
              type="button"
              className={`fk-cat-item ${offersOnly ? 'active' : ''}`}
              onClick={() => setOffersOnly((o) => !o)}
            >
              <span className="fk-cat-icon" style={{ background: '#fff3e0', color: '#fb641b' }}>
                <Zap size={19} />
              </span>
              <span>Flash Deals</span>
            </button>

            {categories.map((cat) => {
              const Icon = getCategoryIcon(cat.category);
              return (
                <button
                  key={cat.category}
                  type="button"
                  className={`fk-cat-item ${selectedCategory === cat.category ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.category)}
                >
                  <span className="fk-cat-icon">
                    <Icon size={19} />
                  </span>
                  <span>{cat.category}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeView === 'orders' && user && (
        <CustomerOrders onBrowseShop={() => setActiveView('shop')} />
      )}

      {activeView === 'seller' && user?.role === 'seller' && (
        <SellerDashboard
          user={user}
          onCatalogChanged={loadCatalog}
          onNotify={showToast}
        />
      )}

      {activeView === 'shop' && (
        <main className="container" style={{ paddingBottom: cartCount > 0 ? 88 : 36 }}>
          <section className="fk-hero-banner">
            <div>
              <span className="fk-hero-tag">
                <Zap size={12} fill="currentColor" /> 10–20 Min Delivery • {selectedHub.hubName}
              </span>
              <h1>Groceries, Snacks & Electronics at Your Door in 10–20 Minutes</h1>
              <p>
                No more waiting days for shipping. Order from nearby hyperlocal dark stores with
                live rider tracking and Free Express Delivery on baskets ₹{FREE_DELIVERY_THRESHOLD}+.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-orange"
                  onClick={() => setUnder12Only((prev) => !prev)}
                >
                  <Zap size={16} />
                  {under12Only ? 'Show All (10–20m)' : 'Shop 10–12 Min Essentials'}
                </button>
                {user?.role === 'seller' ? (
                  <button
                    type="button"
                    className="btn"
                    style={{ background: '#fff', color: '#0f172a' }}
                    onClick={() => setActiveView('seller')}
                  >
                    <Store size={16} /> Open Dark Store Hub
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn"
                    style={{ background: '#fff', color: '#0f172a' }}
                    onClick={() => setAuthModal({ mode: 'register', role: 'seller' })}
                  >
                    <Store size={16} /> Partner Dark Store
                  </button>
                )}
              </div>
            </div>

            <div className="fk-hero-perks">
              <div className="fk-perk-box">
                <strong>10–20 Mins</strong>
                <span>Guaranteed hyperlocal arrival</span>
              </div>
              <div className="fk-perk-box">
                <strong>Free Delivery</strong>
                <span>On orders ₹{FREE_DELIVERY_THRESHOLD} & above</span>
              </div>
              <div className="fk-perk-box">
                <strong>{activeOfferCount} Flash Offers</strong>
                <span>Instant savings at checkout</span>
              </div>
              <div className="fk-perk-box">
                <strong>Live Rider ETA</strong>
                <span>Real-time countdown tracking</span>
              </div>
            </div>
          </section>

          <section className="fk-section-card">
            <div className="fk-section-head">
              <div>
                <h2>
                  {under12Only
                    ? '10–12 Min Superfast Essentials'
                    : offersOnly
                    ? 'Flash Deals & Instant Offers'
                    : selectedCategory === 'All'
                    ? `Delivering to ${selectedHub.area} in ${selectedHub.etaRange}`
                    : selectedCategory}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-subtle)' }}>
                  Showing {products.length} item{products.length === 1 ? '' : 's'} ready for immediate dispatch
                </span>
              </div>

              <div className="fk-sort-bar">
                <button
                  type="button"
                  className={`chip deal-chip ${under12Only ? 'active' : ''}`}
                  onClick={() => setUnder12Only((v) => !v)}
                >
                  ⚡ Under 12 Mins
                </button>
                <button
                  type="button"
                  className={`chip deal-chip ${offersOnly ? 'active' : ''}`}
                  onClick={() => setOffersOnly((o) => !o)}
                >
                  % Offers Only
                </button>
                <select
                  className="select-control"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="fastest">Sort: Fastest Delivery (10–20m)</option>
                  <option value="featured">Sort: Relevance / Featured</option>
                  <option value="discount">Sort: Best Discount %</option>
                  <option value="price_asc">Price — Low to High</option>
                  <option value="price_desc">Price — High to Low</option>
                  <option value="newest">Newest First</option>
                </select>
              </div>
            </div>

            {loadingProducts && authReady ? (
              <div style={{ textAlign: 'center', padding: 52, color: 'var(--ink-subtle)' }}>
                Checking dark store inventory...
              </div>
            ) : products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 56 }}>
                <h3 style={{ margin: '0 0 8px' }}>No matching items in this hub!</h3>
                <p style={{ color: 'var(--ink-subtle)', margin: '0 0 16px' }}>
                  Try clearing filters or searching for another item.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setOffersOnly(false);
                    setUnder12Only(false);
                  }}
                >
                  View All Express Items
                </button>
              </div>
            ) : (
              <div className="fk-product-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={cartMap.get(product.id) || 0}
                    onView={setSelectedProduct}
                    onAddToCart={handleAddToCart}
                    onUpdateQty={handleUpdateCartQty}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      <ProductModal
        product={selectedProduct}
        selectedHub={selectedHub}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        selectedHub={selectedHub}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onCheckout={handleProceedToCheckout}
      />

      {authModal && (
        <AuthModal
          initialMode={authModal.mode}
          initialRole={authModal.role}
          onClose={() => {
            setAuthModal(null);
            setPendingActionAfterAuth(null);
          }}
          onSuccess={handleAuthSuccess}
        />
      )}

      {checkoutState && user && (
        <CheckoutModal
          user={user}
          items={checkoutState.items}
          selectedHub={selectedHub}
          isDirectBuy={checkoutState.isDirectBuy}
          onClose={() => setCheckoutState(null)}
          onViewOrders={() => {
            setCheckoutState(null);
            setActiveView('orders');
          }}
          onOrderPlaced={async (_order, isDirect) => {
            if (!isDirect) {
              setCartItems([]);
            }
            await loadCatalog();
            showToast('Express order dispatched to dark store!');
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} color="#ffe500" />
          <span>{toast}</span>
        </div>
      )}

      {activeView === 'shop' && cartCount > 0 && !cartOpen && !checkoutState && (
        <button
          type="button"
          className="qc-floating-cart"
          onClick={() => setCartOpen(true)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingCart size={18} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 800 }}>
                {cartCount} item{cartCount === 1 ? '' : 's'} • {formatMoney(cartSubtotal)}
              </div>
              <div style={{ fontSize: '0.72rem', opacity: 0.92 }}>
                ⚡ Arriving in {cartMaxEta} mins • {selectedHub.area}
              </div>
            </div>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, fontSize: '0.86rem' }}>
            View Cart <ArrowRight size={16} />
          </span>
        </button>
      )}
    </div>
  );
}
