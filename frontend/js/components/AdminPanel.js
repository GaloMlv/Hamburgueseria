import { api } from "../api.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useState } = window.React;

const ORDER_STATUSES = ["Pendiente", "En preparación", "Listo", "Entregado"];

export function AdminPanel({ onBackToStore, onDataChanged }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [tab, setTab] = useState("orders");
  const [data, setData] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Editors state
  const [editingCat, setEditingCat] = useState(null);
  const [editingProd, setEditingProd] = useState(null);
  const [editingPromo, setEditingPromo] = useState(null);
  const [editingIng, setEditingIng] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState(null);

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const d = await api.adminDashboard();
      setData(d);
    } catch (err) {
      if (err.status === 401) setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .adminSession()
      .then((res) => {
        setAuthenticated(Boolean(res.authenticated));
        setAuthChecked(true);
        if (res.authenticated) loadDashboard();
      })
      .catch(() => setAuthChecked(true));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      await api.adminLogin(password);
      setAuthenticated(true);
      setPassword("");
      await loadDashboard();
    } catch (err) {
      setLoginError(err.message || "Credenciales inválidas.");
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setAuthenticated(false);
    setData(null);
  };

  if (!authChecked) {
    return html`<div class="min-h-[70vh] flex items-center justify-center text-roti-stone">Verificando sesión...</div>`;
  }

  if (!authenticated) {
    return html`
      <section class="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-roti-void">
        <div class="w-full max-w-md bg-roti-card border border-white/15 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
          <div class="text-center space-y-2">
            <img src="/static/images/logo-wordmark.png" alt="Roti Bombal" class="h-10 w-auto mx-auto object-contain" />
            <span class="inline-block text-[11px] font-extrabold uppercase tracking-widest text-roti-amber">
              Acceso Protegido
            </span>
            <h1 class="font-display text-4xl text-white">PANEL ADMINISTRATIVO</h1>
            <p class="text-xs text-roti-stone">
              Ingresá tu clave de administrador para gestionar productos, precios, fotos, pedidos, promociones y configuración del local.
            </p>
          </div>

          <form onSubmit=${handleLogin} class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-roti-stone mb-1.5">Contraseña de administración</label>
              <div class="relative">
                <input
                  type=${showPassword ? "text" : "password"}
                  required
                  value=${password}
                  onInput=${(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  class="w-full rounded-xl bg-roti-void border border-white/15 pl-4 pr-11 py-3 text-sm text-white focus:outline-none focus:border-roti-amber"
                />
                <button
                  type="button"
                  onClick=${() => setShowPassword((v) => !v)}
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-roti-stone hover:text-roti-amber transition p-1"
                  aria-label=${showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  ${showPassword
                    ? html`<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
                    : html`<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`}
                </button>
              </div>
            </div>
            ${loginError && html`<p class="text-xs font-bold text-orange-300">${loginError}</p>`}
            <button
              type="submit"
              class="w-full py-3.5 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold text-sm transition"
            >
              Ingresar al panel
            </button>
          </form>

          <button onClick=${onBackToStore} class="w-full text-center text-xs text-roti-stone hover:text-white">
            ← Volver a la tienda pública
          </button>
        </div>
      </section>
    `;
  }

  const biz = data?.settings?.business_info || {};
  const customCfg = data?.settings?.customizer_config || {};
  const wheelCfg = data?.settings?.wheel_config || {};
  const heroSlides = Array.isArray(data?.settings?.hero_showcase) ? data.settings.hero_showcase : [];

  const updateHeroSlide = (idx, patch) => {
    const next = heroSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setData({ ...data, settings: { ...data.settings, hero_showcase: next } });
  };

  const addHeroSlide = () => {
    const idx = heroSlides.length + 1;
    const next = [
      ...heroSlides,
      {
        key: `slide-${Date.now()}`,
        tab: `Nueva tarjeta ${idx}`,
        caption: "Descripción breve del producto o sección",
        price: 10000,
        image: "/static/images/hero-burger.webp",
      },
    ];
    setData({ ...data, settings: { ...data.settings, hero_showcase: next } });
  };

  const removeHeroSlide = (idx) => {
    if (heroSlides.length <= 1) return;
    const next = heroSlides.filter((_, i) => i !== idx);
    setData({ ...data, settings: { ...data.settings, hero_showcase: next } });
  };

  const handleUploadHeroSlidePhoto = async (idx, file) => {
    if (!file) return;
    setUploadingSlideIdx(idx);
    try {
      const res = await api.adminUploadImage(file);
      updateHeroSlide(idx, { image: res.url });
      notify("Foto del deslizador subida. Recordá guardar los cambios.");
    } catch (err) {
      notify(err.message);
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const updateOrderStatus = async (orderId, nextStatus) => {
    await api.adminUpdateOrderStatus(orderId, nextStatus);
    await loadDashboard();
    notify(`Pedido ${orderId} actualizado a "${nextStatus}"`);
  };

  const deleteOrder = async (orderId) => {
    if (!confirm(`¿Borrar definitivamente el pedido ${orderId}?`)) return;
    await api.adminDeleteOrder(orderId);
    await loadDashboard();
    notify(`Pedido ${orderId} eliminado.`);
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      await api.adminUpsertCategory(editingCat);
      setEditingCat(null);
      await loadDashboard();
      if (onDataChanged) onDataChanged();
      notify("Sección guardada correctamente.");
    } catch (err) {
      notify(err.message);
    }
  };

  const deleteCategory = async (cat) => {
    if (!confirm(`¿Borrar la sección "${cat.title}"?`)) return;
    try {
      await api.adminDeleteCategory(cat.id);
      await loadDashboard();
      if (onDataChanged) onDataChanged();
      notify("Sección eliminada.");
    } catch (err) {
      notify(err.message);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    await api.adminUpsertProduct(editingProd);
    setEditingProd(null);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Producto guardado correctamente.");
  };

  const deleteProduct = async (id) => {
    if (!confirm("¿Eliminar este producto del menú?")) return;
    await api.adminDeleteProduct(id);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Producto eliminado.");
  };

  const handleUploadPhoto = async (file) => {
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await api.adminUploadImage(file);
      setEditingProd((p) => ({ ...p, image_url: res.url, is_illustrative_image: false }));
      notify("Foto subida y optimizada.");
    } catch (err) {
      notify(err.message);
    } finally {
      setUploadingImg(false);
    }
  };

  const saveIngredient = async (e) => {
    e.preventDefault();
    await api.adminUpsertIngredient(editingIng);
    setEditingIng(null);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Ingrediente del personalizador actualizado.");
  };

  const savePromo = async (e) => {
    e.preventDefault();
    await api.adminUpsertPromo(editingPromo);
    setEditingPromo(null);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Promoción guardada.");
  };

  const deletePromo = async (id) => {
    await api.adminDeletePromo(id);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Promoción eliminada.");
  };

  const saveSettings = async (patch) => {
    await api.adminUpdateSettings(patch);
    await loadDashboard();
    if (onDataChanged) onDataChanged();
    notify("Configuración guardada.");
  };

  const tabs = [
    { id: "orders", label: `Pedidos (${data?.orders?.length || 0})` },
    { id: "products", label: `Productos (${data?.products?.length || 0})` },
    { id: "customizer", label: "Personalizador" },
    { id: "promos", label: "Cupones Promo" },
    { id: "config", label: "Configuración Local" },
  ];

  return html`
    <section class="min-h-screen bg-roti-void py-8 px-4 sm:px-6 lg:px-8">
      <div class="max-w-7xl mx-auto space-y-6">
        <!-- Admin Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-4 bg-roti-card border border-white/10 rounded-2xl p-4 sm:p-5">
          <div class="flex items-center gap-3 min-w-0">
            <img src="/static/images/logo-wordmark.png" alt="Roti Bombal" class="h-7 sm:h-8 w-auto object-contain shrink-0" />
            <div class="min-w-0">
              <h1 class="font-display text-lg sm:text-3xl text-white leading-tight break-words">ADMINISTRACIÓN ROTI BOMBAL</h1>
              <p class="text-[11px] sm:text-xs text-roti-stone">Gestión integral en vivo · SQLite persistente</p>
            </div>
          </div>
          <div class="flex items-center gap-2.5">
            ${statusMsg &&
            html`<span class="px-3 py-1.5 rounded-xl bg-roti-green/25 border border-roti-green text-emerald-300 text-xs font-bold">${statusMsg}</span>`}
            <button onClick=${onBackToStore} class="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-white border border-white/15">
              Ver web
            </button>
            <button onClick=${handleLogout} class="px-4 py-2 rounded-xl bg-roti-ember/20 hover:bg-roti-ember/30 text-xs font-bold text-orange-200 border border-roti-ember/40">
              Cerrar sesión
            </button>
          </div>
        </div>

        <!-- Tabs -->
        <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          ${tabs.map(
            (t) => html`
              <button
                key=${t.id}
                onClick=${() => setTab(t.id)}
                class=${`shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                  tab === t.id
                    ? "bg-roti-amber text-roti-void border-roti-amber"
                    : "bg-roti-card text-roti-stone border-white/10 hover:text-white"
                }`}
              >
                ${t.label}
              </button>
            `
          )}
        </div>

        ${loading && !data && html`<p class="text-roti-stone text-sm">Cargando datos del panel...</p>`}

        <!-- TAB 1: ORDERS -->
        ${data &&
        tab === "orders" &&
        html`
          <div class="space-y-4">
            ${data.orders.map(
              (ord) => html`
                <div key=${ord.id} class="bg-roti-card border border-white/10 rounded-2xl p-5 space-y-4">
                  <div class="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div class="flex items-center gap-2.5">
                        <span class="font-display text-2xl text-roti-amber">${ord.id}</span>
                        <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/10 text-white">${ord.status}</span>
                        <span class="text-xs text-roti-stone">${new Date(ord.created_at).toLocaleString("es-AR")}</span>
                      </div>
                      <p class="text-sm font-bold text-white mt-1">${ord.customer_name} · ${ord.customer_phone}</p>
                      <p class="text-xs text-roti-stone">
                        ${ord.delivery_mode}${ord.delivery_address ? ` — ${ord.delivery_address}` : ""} · ${ord.payment_method} · ${ord.schedule_type} ${ord.schedule_time}
                      </p>
                      ${ord.observations && html`<p class="text-xs text-orange-300 mt-1">Obs: ${ord.observations}</p>`}
                    </div>
                    <div class="text-right">
                      <p class="font-display text-3xl text-white">${formatARS(ord.total)}</p>
                      <div class="flex flex-wrap gap-1.5 mt-2 justify-end">
                        ${ORDER_STATUSES.map(
                          (st) => html`
                            <button
                              key=${st}
                              onClick=${() => updateOrderStatus(ord.id, st)}
                              class=${`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                                ord.status === st
                                  ? "bg-roti-green text-white border-roti-green"
                                  : "bg-roti-void text-roti-stone border-white/15 hover:text-white"
                              }`}
                            >
                              ${st}
                            </button>
                          `
                        )}
                        <button
                          onClick=${() => deleteOrder(ord.id)}
                          title="Borrar pedido"
                          class=${`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                            ord.status === "Entregado"
                              ? "bg-red-500/20 text-red-300 border-red-500/50 hover:bg-red-500 hover:text-white"
                              : "bg-roti-void text-red-300/80 border-red-500/25 hover:bg-red-500/20 hover:text-red-200"
                          }`}
                        >
                          ${ord.status === "Entregado" ? "Borrar entregado" : "Borrar"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-3 border-t border-white/10">
                    ${(ord.items || []).map(
                      (it, idx) => html`
                        <div key=${idx} class="bg-roti-espresso rounded-xl p-3 text-xs space-y-1">
                          <div class="flex justify-between font-bold text-white">
                            <span>${it.quantity}x ${it.title} ${it.variant_name ? `(${it.variant_name})` : ""}</span>
                            <span class="text-roti-amber">${formatARS(it.unit_price * it.quantity)}</span>
                          </div>
                          ${it.customizations?.length > 0 && html`<p class="text-roti-amber">Con: ${it.customizations.join(", ")}</p>`}
                          ${it.removed_ingredients?.length > 0 && html`<p class="text-orange-300">Sin: ${it.removed_ingredients.join(", ")}</p>`}
                          ${it.notes && html`<p class="text-roti-stone italic">Nota: ${it.notes}</p>`}
                        </div>
                      `
                    )}
                  </div>
                </div>
              `
            )}
          </div>
        `}

        <!-- TAB 2: PRODUCTS -->
        ${data &&
        tab === "products" &&
        html`
          <div class="space-y-4">
            <div class="flex justify-between items-center">
              <h2 class="font-display text-2xl text-white">CATÁLOGO DE PRODUCTOS</h2>
              <div class="flex flex-wrap gap-2">
                <button
                  onClick=${() =>
                    setEditingCat({
                      id: "",
                      title: "",
                      description: "",
                      sort_order: (data?.categories?.length || 0) * 10 + 10,
                      enabled: true,
                    })
                  }
                  class="px-4 py-2.5 rounded-xl bg-roti-amber hover:bg-amber-400 text-roti-void text-xs font-extrabold"
                >
                  + Nueva sección
                </button>
                <button
                  onClick=${() =>
                    setEditingProd({
                      title: "",
                      category_id: data.categories[0]?.id || "2d5542e9",
                      description: "",
                      ingredients: [],
                      price: 10000,
                      variants: [],
                      image_url: "/static/images/burger-clasica.webp",
                      is_illustrative_image: false,
                      tags: [],
                      featured: false,
                      customizable: false,
                      is_demo: false,
                      enabled: true,
                      available: true,
                      sort_order: 50,
                    })
                  }
                  class="px-4 py-2.5 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white text-xs font-extrabold"
                >
                  + Nuevo producto
                </button>
              </div>
            </div>

            ${editingCat &&
            html`
              <form onSubmit=${saveCategory} class="bg-roti-card border border-roti-amber/40 rounded-2xl p-5 space-y-4">
                <h3 class="font-display text-2xl text-roti-amber">
                  ${editingCat.id ? `Editar sección: ${editingCat.title}` : "Crear sección de la carta"}
                </h3>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div class="md:col-span-2">
                    <label class="block text-xs text-roti-stone mb-1">Nombre de la sección *</label>
                    <input
                      type="text"
                      required
                      value=${editingCat.title}
                      onInput=${(e) => setEditingCat({ ...editingCat, title: e.target.value })}
                      placeholder="Ej: Lomos al disco, Hamburguesas, Bebidas..."
                      class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Orden</label>
                    <input
                      type="number"
                      value=${editingCat.sort_order ?? 50}
                      onInput=${(e) => setEditingCat({ ...editingCat, sort_order: Number(e.target.value) })}
                      class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label class="block text-xs text-roti-stone mb-1">Descripción (opcional)</label>
                  <input
                    type="text"
                    value=${editingCat.description || ""}
                    onInput=${(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                    class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <label class="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked=${Boolean(editingCat.enabled)}
                    onChange=${(e) => setEditingCat({ ...editingCat, enabled: e.target.checked })}
                  />
                  Visible en la carta pública
                </label>
                <div class="flex gap-2">
                  <button type="submit" class="px-5 py-2.5 rounded-xl bg-roti-green text-white font-bold text-xs">Guardar sección</button>
                  <button type="button" onClick=${() => setEditingCat(null)} class="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-bold">Cancelar</button>
                </div>
              </form>
            `}

            <!-- Secciones de la Carta -->
            <div class="bg-roti-card border border-white/10 rounded-2xl p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-xl text-white">SECCIONES DE LA CARTA (${data.categories.length})</h3>
                <span class="text-[11px] text-roti-stone hidden sm:inline">Agregá, editá u ocultá categorías del menú</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                ${data.categories.map((cat) => {
                  const prodCount = data.products.filter((p) => p.category_id === cat.id).length;
                  return html`
                    <div key=${cat.id} class="bg-roti-void border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div class="flex items-center justify-between gap-2">
                          <p class="font-bold text-sm text-white truncate">${cat.title}</p>
                          <span class=${`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${cat.enabled ? "bg-roti-green/20 text-green-300" : "bg-white/10 text-roti-stone"}`}>
                            ${cat.enabled ? "Activa" : "Oculta"}
                          </span>
                        </div>
                        <p class="text-[11px] text-roti-stone mt-0.5">${prodCount} producto(s) · Orden ${cat.sort_order}</p>
                      </div>
                      <div class="flex gap-1.5 pt-1">
                        <button
                          onClick=${() => {
                            setEditingCat({ ...cat, enabled: Boolean(cat.enabled) });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-roti-amber hover:text-roti-void text-[11px] font-bold"
                        >
                          Editar
                        </button>
                        <button
                          onClick=${() => deleteCategory(cat)}
                          class="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500 hover:text-white text-red-300 text-[11px] font-bold"
                        >
                          Borrar
                        </button>
                      </div>
                    </div>
                  `;
                })}
              </div>
            </div>

            ${editingProd &&
            html`
              <form onSubmit=${saveProduct} class="bg-roti-card border border-roti-amber/40 rounded-2xl p-5 space-y-4">
                <h3 class="font-display text-2xl text-roti-amber">${editingProd.id ? `Editar: ${editingProd.title}` : "Crear producto"}</h3>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Nombre *</label>
                    <input type="text" required value=${editingProd.title} onInput=${(e) => setEditingProd({ ...editingProd, title: e.target.value })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                  </div>
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Categoría</label>
                    <select value=${editingProd.category_id} onChange=${(e) => setEditingProd({ ...editingProd, category_id: e.target.value })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white">
                      ${data.categories.map((c) => html`<option key=${c.id} value=${c.id}>${c.title}</option>`)}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Precio base (ARS)</label>
                    <input type="number" min="0" value=${editingProd.price} onInput=${(e) => setEditingProd({ ...editingProd, price: Number(e.target.value) })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs text-roti-stone mb-1">Descripción</label>
                  <textarea rows="2" value=${editingProd.description} onInput=${(e) => setEditingProd({ ...editingProd, description: e.target.value })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"></textarea>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Ingredientes (separados por coma)</label>
                    <input
                      type="text"
                      value=${Array.isArray(editingProd.ingredients) ? editingProd.ingredients.join(", ") : editingProd.ingredients}
                      onInput=${(e) => setEditingProd({ ...editingProd, ingredients: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })}
                      class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label class="block text-xs text-roti-stone mb-1">Fotografía del producto</label>
                    <div class="flex items-center gap-3">
                      <img
                        src=${editingProd.image_url || "/static/images/burger-clasica.webp"}
                        alt=${editingProd.title || "Vista previa"}
                        class="w-16 h-16 rounded-xl object-cover border border-white/15 bg-roti-void shrink-0"
                      />
                      <div class="space-y-1 min-w-0">
                        <input type="file" accept="image/*" onChange=${(e) => handleUploadPhoto(e.target.files[0])} class="max-w-full text-xs text-roti-stone file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-roti-amber file:text-roti-void file:font-bold" />
                        ${uploadingImg && html`<span class="block text-xs text-roti-amber">Subiendo...</span>`}
                      </div>
                    </div>
                  </div>
                </div>
                <div class="flex flex-wrap gap-4 text-xs">
                  <label class="flex items-center gap-2"><input type="checkbox" checked=${editingProd.enabled} onChange=${(e) => setEditingProd({ ...editingProd, enabled: e.target.checked })} /> Activo en carta</label>
                  <label class="flex items-center gap-2"><input type="checkbox" checked=${editingProd.available} onChange=${(e) => setEditingProd({ ...editingProd, available: e.target.checked })} /> Con stock</label>
                  <label class="flex items-center gap-2"><input type="checkbox" checked=${editingProd.featured} onChange=${(e) => setEditingProd({ ...editingProd, featured: e.target.checked })} /> Destacado</label>
                  <label class="flex items-center gap-2"><input type="checkbox" checked=${editingProd.is_demo} onChange=${(e) => setEditingProd({ ...editingProd, is_demo: e.target.checked })} /> Etiqueta Demo</label>
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="px-5 py-2.5 rounded-xl bg-roti-green text-white font-bold text-xs">Guardar cambios</button>
                  <button type="button" onClick=${() => setEditingProd(null)} class="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-bold">Cancelar</button>
                </div>
              </form>
            `}

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${data.products.map(
                (p) => html`
                  <div key=${p.id} class="bg-roti-card border border-white/10 rounded-2xl p-4 flex gap-3 items-start">
                    <img src=${p.image_url || "/static/images/burger-clasica.webp"} alt="" class="w-16 h-16 rounded-xl object-cover shrink-0 bg-roti-void" />
                    <div class="flex-1 min-w-0 space-y-1">
                      <div class="flex justify-between gap-2">
                        <h4 class="font-bold text-sm text-white truncate">${p.title}</h4>
                        <span class="font-display text-lg text-roti-amber">${formatARS(p.price)}</span>
                      </div>
                      <p class="text-[11px] text-roti-stone line-clamp-2">${p.description}</p>
                      <div class="flex flex-wrap gap-1.5 pt-1">
                        <button onClick=${() => { setEditingProd({ ...p }); window.scrollTo({ top: 0, behavior: "smooth" }); }} class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-roti-amber hover:text-roti-void text-[11px] font-bold">Editar</button>
                        <button
                          onClick=${async () => {
                            await api.adminUpsertProduct({ ...p, enabled: !p.enabled });
                            await loadDashboard();
                            if (onDataChanged) onDataChanged();
                          }}
                          class=${`px-2.5 py-1 rounded-lg text-[11px] font-bold ${p.enabled ? "bg-roti-green/25 text-emerald-300" : "bg-roti-ember/25 text-orange-300"}`}
                        >
                          ${p.enabled ? "Activo" : "Oculto"}
                        </button>
                        <button onClick=${() => deleteProduct(p.id)} class="px-2.5 py-1 rounded-lg bg-red-950/60 text-red-300 text-[11px] font-bold">Eliminar</button>
                      </div>
                    </div>
                  </div>
                `
              )}
            </div>
          </div>
        `}

        <!-- TAB 3: CUSTOMIZER INGREDIENTS -->
        ${data &&
        tab === "customizer" &&
        html`
          <div class="space-y-5">
            <div class="bg-roti-card border border-white/10 rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4">
              <div class="space-y-1">
                <h2 class="font-display text-2xl text-white">CONFIGURACIÓN BASE DEL PERSONALIZADOR</h2>
                <p class="text-xs text-roti-stone">Precios base para burger (incluye pan + 1 medallón + papas) y lomo individual / para compartir.</p>
              </div>
              <div class="flex flex-wrap items-end gap-3">
                <div>
                  <label class="block text-[11px] text-roti-stone mb-1">Base Burger (ARS)</label>
                  <input
                    type="number"
                    value=${customCfg.base_price || 7500}
                    onInput=${(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          customizer_config: { ...customCfg, base_price: Number(e.target.value) },
                        },
                      })
                    }
                    class="w-28 rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label class="block text-[11px] text-roti-stone mb-1">Base Lomo Ind. (ARS)</label>
                  <input
                    type="number"
                    value=${customCfg.lomo_base_price || 15500}
                    onInput=${(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          customizer_config: { ...customCfg, lomo_base_price: Number(e.target.value) },
                        },
                      })
                    }
                    class="w-28 rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label class="block text-[11px] text-roti-stone mb-1">Extra Compartir (ARS)</label>
                  <input
                    type="number"
                    value=${customCfg.lomo_share_extra || 10000}
                    onInput=${(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          customizer_config: { ...customCfg, lomo_share_extra: Number(e.target.value) },
                        },
                      })
                    }
                    class="w-28 rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <button onClick=${() => saveSettings({ customizer_config: customCfg })} class="px-4 py-2 rounded-xl bg-roti-green text-white text-xs font-bold">
                  Guardar base
                </button>
              </div>
            </div>

            <div class="flex justify-between items-center">
              <h3 class="font-display text-2xl text-white">INGREDIENTES Y CAPAS</h3>
              <button
                onClick=${() =>
                  setEditingIng({
                    group_key: "adicional",
                    name: "",
                    price: 1000,
                    layer_key: "adicional-generic",
                    is_default: false,
                    removable: true,
                    max_qty: 1,
                    enabled: true,
                  })
                }
                class="px-4 py-2 rounded-xl bg-roti-green text-white text-xs font-bold"
              >
                + Nuevo ingrediente
              </button>
            </div>

            ${editingIng &&
            html`
              <form onSubmit=${saveIngredient} class="bg-roti-card border border-roti-amber/40 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label class="block text-xs text-roti-stone mb-1">Nombre *</label>
                  <input type="text" required value=${editingIng.name} onInput=${(e) => setEditingIng({ ...editingIng, name: e.target.value })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label class="block text-xs text-roti-stone mb-1">Categoría</label>
                  <select value=${editingIng.group_key} onChange=${(e) => setEditingIng({ ...editingIng, group_key: e.target.value })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white">
                    <option value="pan">Pan Burger</option>
                    <option value="medallon">Medallón</option>
                    <option value="lomo_pan">Pan Lomo</option>
                    <option value="lomo_carne">Carne Lomo</option>
                    <option value="queso">Queso</option>
                    <option value="ingrediente">Ingrediente</option>
                    <option value="salsa">Salsa</option>
                    <option value="adicional">Adicional</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs text-roti-stone mb-1">Precio adicional (ARS)</label>
                  <input type="number" min="0" value=${editingIng.price} onInput=${(e) => setEditingIng({ ...editingIng, price: Number(e.target.value) })} class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="px-4 py-2 rounded-xl bg-roti-green text-white text-xs font-bold">Guardar</button>
                  <button type="button" onClick=${() => setEditingIng(null)} class="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">Cancelar</button>
                </div>
              </form>
            `}

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${data.customizer_ingredients.map(
                (ing) => html`
                  <div key=${ing.id} class="bg-roti-card border border-white/10 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p class="text-xs uppercase text-roti-amber font-bold">${ing.group_key}</p>
                      <p class="text-sm font-bold text-white">${ing.name}</p>
                      <p class="text-xs text-roti-stone">${formatARS(ing.price)}</p>
                    </div>
                    <div class="flex gap-1.5">
                      <button onClick=${() => { setEditingIng({ ...ing }); window.scrollTo({ top: 0, behavior: "smooth" }); }} class="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold">Editar</button>
                      <button
                        onClick=${async () => {
                          await api.adminUpsertIngredient({ ...ing, enabled: !ing.enabled });
                          await loadDashboard();
                          if (onDataChanged) onDataChanged();
                        }}
                        class=${`px-2.5 py-1 rounded-lg text-[11px] font-bold ${ing.enabled ? "bg-roti-green/25 text-emerald-300" : "bg-roti-ember/25 text-orange-300"}`}
                      >
                        ${ing.enabled ? "On" : "Off"}
                      </button>
                    </div>
                  </div>
                `
              )}
            </div>
          </div>
        `}

        <!-- TAB 4: PROMOS & CUPONES -->
        ${data &&
        tab === "promos" &&
        html`
          <div class="space-y-6">
            <div class="flex justify-between items-center">
              <div>
                <h3 class="font-display text-2xl text-white">PROMOCIONES Y CÓDIGOS DE DESCUENTO</h3>
                <p class="text-xs text-roti-stone">Administrá los cupones aplicables dentro del carrito de compras.</p>
              </div>
              <button
                onClick=${() =>
                  setEditingPromo({
                    title: "",
                    subtitle: "",
                    description: "",
                    badge: "PROMO",
                    discount_type: "percent",
                    discount_value: 10,
                    promo_code: "ROTI10",
                    is_demo: false,
                    active: true,
                  })
                }
                class="px-4 py-2 rounded-xl bg-roti-green text-white text-xs font-bold"
              >
                + Nueva promoción
              </button>
            </div>

            ${editingPromo &&
            html`
              <form onSubmit=${savePromo} class="bg-roti-card border border-roti-amber/40 rounded-2xl p-5 space-y-3">
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input type="text" required placeholder="Título" value=${editingPromo.title} onInput=${(e) => setEditingPromo({ ...editingPromo, title: e.target.value })} class="rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                  <input type="text" placeholder="Subtítulo" value=${editingPromo.subtitle} onInput=${(e) => setEditingPromo({ ...editingPromo, subtitle: e.target.value })} class="rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                  <input type="text" placeholder="Código cupón" value=${editingPromo.promo_code} onInput=${(e) => setEditingPromo({ ...editingPromo, promo_code: e.target.value.toUpperCase() })} class="rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white font-mono" />
                  <input type="number" min="0" placeholder="Valor desc." value=${editingPromo.discount_value} onInput=${(e) => setEditingPromo({ ...editingPromo, discount_value: Number(e.target.value) })} class="rounded-xl bg-roti-void border border-white/15 px-3 py-2 text-sm text-white" />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="px-4 py-2 rounded-xl bg-roti-green text-white text-xs font-bold">Guardar promo</button>
                  <button type="button" onClick=${() => setEditingPromo(null)} class="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">Cancelar</button>
                </div>
              </form>
            `}

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              ${data.promotions.map(
                (pr) => html`
                  <div key=${pr.id} class="bg-roti-card border border-white/10 rounded-2xl p-4 space-y-2">
                    <div class="flex justify-between items-start gap-2">
                      <h4 class="font-bold text-sm text-white">${pr.title}</h4>
                      <span class="font-mono text-xs text-roti-amber">${pr.promo_code}</span>
                    </div>
                    <p class="text-xs text-roti-stone">${pr.subtitle}</p>
                    <div class="flex gap-2 pt-2">
                      <button onClick=${() => { setEditingPromo({ ...pr }); window.scrollTo({ top: 0, behavior: "smooth" }); }} class="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold">Editar</button>
                      <button
                        onClick=${async () => {
                          await api.adminUpsertPromo({ ...pr, active: !pr.active });
                          await loadDashboard();
                          if (onDataChanged) onDataChanged();
                        }}
                        class=${`px-2.5 py-1 rounded-lg text-[11px] font-bold ${pr.active ? "bg-roti-green/25 text-emerald-300" : "bg-roti-ember/25 text-orange-300"}`}
                      >
                        ${pr.active ? "Activa" : "Inactiva"}
                      </button>
                      <button onClick=${() => deletePromo(pr.id)} class="px-2.5 py-1 rounded-lg bg-red-950/60 text-red-300 text-[11px] font-bold">Eliminar</button>
                    </div>
                  </div>
                `
              )}
            </div>
          </div>
        `}

        <!-- TAB 5: STORE CONFIG -->
        ${data &&
        tab === "config" &&
        html`
          <form
            onSubmit=${(e) => {
              e.preventDefault();
              saveSettings({ business_info: biz });
            }}
            class="bg-roti-card border border-white/10 rounded-2xl p-6 space-y-5"
          >
            <h2 class="font-display text-3xl text-white">CONFIGURACIÓN DEL LOCAL</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs text-roti-stone mb-1">WhatsApp oficial (formato internacional)</label>
                <input
                  type="text"
                  value=${biz.whatsapp || ""}
                  onInput=${(e) =>
                    setData({ ...data, settings: { ...data.settings, business_info: { ...biz, whatsapp: e.target.value } } })
                  }
                  class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label class="block text-xs text-roti-stone mb-1">Teléfono alternativo</label>
                <input
                  type="text"
                  value=${biz.phone || ""}
                  onInput=${(e) =>
                    setData({ ...data, settings: { ...data.settings, business_info: { ...biz, phone: e.target.value } } })
                  }
                  placeholder="Opcional"
                  class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label class="block text-xs text-roti-stone mb-1">Dirección del local</label>
                <input
                  type="text"
                  value=${biz.address || ""}
                  onInput=${(e) =>
                    setData({ ...data, settings: { ...data.settings, business_info: { ...biz, address: e.target.value } } })
                  }
                  class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label class="block text-xs text-roti-stone mb-1">Costo de envío Delivery (ARS)</label>
                <input
                  type="number"
                  min="0"
                  value=${biz.delivery_fee ?? 0}
                  onInput=${(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, business_info: { ...biz, delivery_fee: Number(e.target.value) } },
                    })
                  }
                  class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label class="block text-xs text-roti-stone mb-1">Estado de apertura</label>
                <select
                  value=${biz.store_open_override || "auto"}
                  onChange=${(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, business_info: { ...biz, store_open_override: e.target.value } },
                    })
                  }
                  class="w-full rounded-xl bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option value="auto">Automático según horario</option>
                  <option value="open">Forzar Abierto</option>
                  <option value="closed">Forzar Cerrado</option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap gap-6 text-sm">
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked=${Boolean(biz.delivery_enabled)}
                  onChange=${(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, business_info: { ...biz, delivery_enabled: e.target.checked } },
                    })
                  }
                />
                Habilitar Delivery
              </label>
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked=${Boolean(biz.pickup_enabled)}
                  onChange=${(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, business_info: { ...biz, pickup_enabled: e.target.checked } },
                    })
                  }
                />
                Habilitar Take Away (Retiro)
              </label>
            </div>

            <button type="submit" class="px-6 py-3 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold text-sm">
              Guardar configuración
            </button>
          </form>

          <form
            onSubmit=${(e) => {
              e.preventDefault();
              saveSettings({ hero_showcase: heroSlides });
            }}
            class="bg-roti-card border border-white/10 rounded-2xl p-6 space-y-5 mt-6"
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="font-display text-2xl sm:text-3xl text-white">FOTOS DEL DESLIZADOR DE INICIO</h2>
                <p class="text-xs text-roti-stone mt-1">
                  Cambiá las fotos, títulos y precios de las tarjetas principales que aparecen arriba en el inicio.
                </p>
              </div>
              <button
                type="button"
                onClick=${addHeroSlide}
                class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-roti-amber hover:text-roti-void text-xs font-bold transition"
              >
                + Agregar tarjeta
              </button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${heroSlides.map(
                (slide, idx) => html`
                  <div key=${slide.key || idx} class="bg-roti-void border border-white/10 rounded-xl p-4 space-y-3">
                    <div class="flex items-center gap-3">
                      <img
                        src=${slide.image || "/static/images/hero-burger.webp"}
                        alt=${slide.tab || "Slide"}
                        class="w-24 h-16 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <p class="text-xs font-bold text-roti-amber uppercase tracking-wider truncate">
                            ${slide.tab || `Tarjeta ${idx + 1}`}
                          </p>
                          ${heroSlides.length > 1 &&
                          html`
                            <button
                              type="button"
                              onClick=${() => removeHeroSlide(idx)}
                              class="text-[11px] font-bold text-red-300 hover:text-red-200 shrink-0"
                            >
                              Quitar
                            </button>
                          `}
                        </div>
                        <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition">
                          <input
                            type="file"
                            accept="image/*"
                            class="hidden"
                            onChange=${(e) => handleUploadHeroSlidePhoto(idx, e.target.files?.[0])}
                          />
                          <span>${uploadingSlideIdx === idx ? "Subiendo..." : "Subir nueva foto"}</span>
                        </label>
                      </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label class="block text-[11px] text-roti-stone mb-1">Pestaña</label>
                        <input
                          type="text"
                          value=${slide.tab || ""}
                          onInput=${(e) => updateHeroSlide(idx, { tab: e.target.value })}
                          class="w-full rounded-lg bg-roti-card border border-white/15 px-2.5 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label class="block text-[11px] text-roti-stone mb-1">Precio desde (ARS)</label>
                        <input
                          type="number"
                          min="0"
                          value=${slide.price ?? 0}
                          onInput=${(e) => updateHeroSlide(idx, { price: Number(e.target.value) })}
                          class="w-full rounded-lg bg-roti-card border border-white/15 px-2.5 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label class="block text-[11px] text-roti-stone mb-1">Descripción corta</label>
                      <input
                        type="text"
                        value=${slide.caption || ""}
                        onInput=${(e) => updateHeroSlide(idx, { caption: e.target.value })}
                        class="w-full rounded-lg bg-roti-card border border-white/15 px-2.5 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label class="block text-[11px] text-roti-stone mb-1">URL de imagen</label>
                      <input
                        type="text"
                        value=${slide.image || ""}
                        onInput=${(e) => updateHeroSlide(idx, { image: e.target.value })}
                        class="w-full rounded-lg bg-roti-card border border-white/15 px-2.5 py-2 text-xs text-roti-stone"
                      />
                    </div>
                  </div>
                `
              )}
            </div>
            <button type="submit" class="px-6 py-3 rounded-xl bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-sm">
              Guardar deslizador de inicio
            </button>
          </form>
        `}
      </div>
    </section>
  `;
}
