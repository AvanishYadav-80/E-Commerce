async function request(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getMe: () => request('/api/auth/me'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  getCategories: () => request('/api/categories'),
  searchLiveImages: (q) => request(`/api/live-images?q=${encodeURIComponent(q || 'electronics')}`),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString();
    return request(`/api/products${query ? `?${query}` : ''}`);
  },
  getProduct: (id) => request(`/api/products/${id}`),

  getSellerProducts: () => request('/api/seller/products'),
  createProduct: (formData) => request('/api/products', { method: 'POST', body: formData }),
  updateProduct: (id, formData) => request(`/api/products/${id}`, { method: 'PUT', body: formData }),
  deleteProduct: (id) => request(`/api/products/${id}`, { method: 'DELETE' }),

  getCart: () => request('/api/cart'),
  addToCart: (product_id, quantity = 1) =>
    request('/api/cart', { method: 'POST', body: JSON.stringify({ product_id, quantity }) }),
  updateCartQty: (productId, quantity) =>
    request(`/api/cart/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeFromCart: (productId) => request(`/api/cart/${productId}`, { method: 'DELETE' }),
  syncCart: (items) => request('/api/cart/sync', { method: 'POST', body: JSON.stringify({ items }) }),

  getOrders: () => request('/api/orders'),
  placeOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  cancelOrder: (id) => request(`/api/orders/${id}/cancel`, { method: 'POST' }),

  getSellerOrders: () => request('/api/seller/orders'),
  updateSellerOrderStatus: (orderId, status) =>
    request(`/api/seller/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
