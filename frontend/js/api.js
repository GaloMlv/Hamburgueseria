// REST API client for Roti Bombal backend

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  bootstrap: () => request("/api/bootstrap"),
  validatePromo: (code, subtotal) =>
    request("/api/promo/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    }),
  spinWheel: (clientId) =>
    request("/api/wheel/spin", {
      method: "POST",
      body: JSON.stringify({ client_id: clientId }),
    }),
  createOrder: (orderPayload) =>
    request("/api/orders", {
      method: "POST",
      body: JSON.stringify(orderPayload),
    }),
  trackOrder: (orderId) => request(`/api/orders/${encodeURIComponent(orderId)}`),

  // Admin API
  adminSession: () => request("/api/admin/session"),
  adminLogin: (password) =>
    request("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  adminLogout: () => request("/api/admin/logout", { method: "POST" }),
  adminDashboard: () => request("/api/admin/dashboard"),
  adminUploadImage: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request("/api/admin/upload", { method: "POST", body: fd });
  },
  adminUpsertCategory: (cat) =>
    request("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(cat),
    }),
  adminDeleteCategory: (id) =>
    request(`/api/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminUpsertProduct: (product) =>
    request("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(product),
    }),
  adminDeleteProduct: (id) =>
    request(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminUpdateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  adminDeleteOrder: (id) =>
    request(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminUpsertIngredient: (ing) =>
    request("/api/admin/customizer/ingredients", {
      method: "POST",
      body: JSON.stringify(ing),
    }),
  adminUpsertPromo: (promo) =>
    request("/api/admin/promotions", {
      method: "POST",
      body: JSON.stringify(promo),
    }),
  adminDeletePromo: (id) =>
    request(`/api/admin/promotions/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminUpdateSettings: (payload) =>
    request("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
