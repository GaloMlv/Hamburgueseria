import { api } from "./api.js";
import { AdminPanel } from "./components/AdminPanel.js";
import { BrandAndLocation, Footer } from "./components/BrandAndLocation.js";
import { BurgerCustomizer } from "./components/BurgerCustomizer.js";
import { BurgerRecommender } from "./components/BurgerRecommender.js";
import { CartDrawer } from "./components/CartDrawer.js";
import { Hero } from "./components/Hero.js";
import { MenuSection } from "./components/MenuSection.js";
import { MobileBottomBar, Navbar } from "./components/Navbar.js";
import { OrderTracker } from "./components/OrderTracker.js";
import { PromosAndWheel } from "./components/PromosAndWheel.js";
import { html } from "./utils.js";

const { useEffect, useState } = window.React;

const CART_STORAGE_KEY = "roti_bombal_cart_v1";

function App() {
  const [bootstrap, setBootstrap] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [activeView, setActiveView] = useState(() =>
    window.location.pathname.startsWith("/admin") ? "admin" : "store"
  );
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [presetBurger, setPresetBurger] = useState(null);
  const [appliedPromoCode, setAppliedPromoCode] = useState("");
  const [trackOrderId, setTrackOrderId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("track") || "RB-DEMO1";
  });
  const [toast, setToast] = useState("");

  const fetchData = async () => {
    try {
      const data = await api.bootstrap();
      setBootstrap(data);
    } catch (err) {
      setLoadError(err.message || "Error cargando el menú");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    if (window.location.pathname.startsWith("/personalizar")) {
      setTimeout(() => document.querySelector("#personalizador")?.scrollIntoView({ behavior: "smooth" }), 350);
    } else if (window.location.pathname.startsWith("/seguimiento") || window.location.search.includes("track=")) {
      setTimeout(() => document.querySelector("#seguimiento")?.scrollIntoView({ behavior: "smooth" }), 350);
    }
  }, [bootstrap]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  const handleNavigate = (view, hashTarget) => {
    setActiveView(view);
    const nextUrl = view === "admin" ? "/admin" : "/";
    window.history.pushState({}, "", nextUrl);
    if (view === "store" && hashTarget) {
      setTimeout(() => {
        document.querySelector(hashTarget)?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const addToCart = (newItem) => {
    setCart((prev) => {
      // Merge identical non-custom items without different notes
      if (!newItem.is_custom_burger) {
        const idx = prev.findIndex(
          (it) =>
            it.product_id === newItem.product_id &&
            it.variant_name === newItem.variant_name &&
            JSON.stringify(it.removed_ingredients || []) === JSON.stringify(newItem.removed_ingredients || []) &&
            (it.notes || "") === (newItem.notes || "")
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + (newItem.quantity || 1) };
          return next;
        }
      }
      return [...prev, newItem];
    });
    showToast(`✓ ${newItem.title} agregado al pedido`);
  };

  const updateCartQty = (index, delta) => {
    setCart((prev) =>
      prev
        .map((it, idx) => (idx === index ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0)
    );
  };

  const removeCartItem = (index) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCustomizeBurger = (burger) => {
    setPresetBurger(burger);
    setActiveView("store");
    setTimeout(() => {
      document.querySelector("#personalizador")?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const handleApplyPromoCode = (code) => {
    setAppliedPromoCode(code);
    setCartOpen(true);
    showToast(`Cupón ${code} listo para aplicar en tu pedido`);
  };

  if (loadError) {
    return html`
      <div class="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-roti-void">
        <p class="font-display text-3xl text-roti-amber">Ups, algo falló al cargar Roti Bombal</p>
        <p class="text-sm text-roti-stone mt-2">${loadError}</p>
        <button onClick=${fetchData} class="mt-4 px-5 py-2.5 rounded-xl bg-roti-green text-white font-bold text-sm">
          Reintentar
        </button>
      </div>
    `;
  }

  if (!bootstrap) {
    return html`
      <div class="min-h-screen flex flex-col items-center justify-center bg-roti-void text-roti-cream p-6">
        <img src="/static/images/logo-rb.svg" alt="Roti Bombal" class="w-20 h-20 mb-4 animate-pulse" />
        <p class="font-display tracking-widest text-2xl text-roti-amber">CARGANDO CARTA DE ROTI BOMBAL...</p>
      </div>
    `;
  }

  const cartCount = cart.reduce((acc, it) => acc + Number(it.quantity || 1), 0);
  const cartSubtotal = cart.reduce((acc, it) => acc + Number(it.unit_price || 0) * Number(it.quantity || 1), 0);
  const featuredBurger =
    bootstrap.products.find((p) => p.id === bootstrap.featured_burger_id) ||
    bootstrap.products.find((p) => p.id === "ae1debc6") ||
    bootstrap.products[0];

  return html`
    <div class="min-h-screen bg-roti-void bg-smoke-grid text-roti-cream flex flex-col">
      <${Navbar}
        business=${bootstrap.business}
        cartCount=${cartCount}
        cartSubtotal=${cartSubtotal}
        onOpenCart=${() => setCartOpen(true)}
        activeView=${activeView}
        onNavigate=${handleNavigate}
      />

      <main class="flex-1">
        ${activeView === "admin"
          ? html`
              <${AdminPanel}
                onBackToStore=${() => handleNavigate("store")}
                onDataChanged=${fetchData}
              />
            `
          : html`
              <${Hero}
                business=${bootstrap.business}
                featuredBurger=${featuredBurger}
                onOrderFeatured=${(p) =>
                  addToCart({
                    product_id: p.id,
                    title: p.title,
                    variant_name: "",
                    quantity: 1,
                    unit_price: p.price,
                    image_url: p.image_url,
                    customizations: [],
                    removed_ingredients: [],
                    notes: "",
                  })
                }
              />

              <${MenuSection}
                categories=${bootstrap.categories}
                products=${bootstrap.products}
                onAddToCart=${addToCart}
                onOpenCustomizerWithBurger=${handleCustomizeBurger}
              />

              <${BurgerCustomizer}
                ingredients=${bootstrap.customizer_ingredients}
                customizerConfig=${bootstrap.customizer_config}
                presetBurger=${presetBurger}
                onClearPreset=${() => setPresetBurger(null)}
                onAddToCart=${addToCart}
              />

              <${BurgerRecommender}
                products=${bootstrap.products}
                onAddToCart=${addToCart}
                onCustomizeBurger=${handleCustomizeBurger}
              />

              <${PromosAndWheel}
                promotions=${bootstrap.promotions}
                products=${bootstrap.products}
                featuredBurgerId=${bootstrap.featured_burger_id}
                wheelConfig=${bootstrap.wheel_config}
                wheelPrizes=${bootstrap.wheel_prizes}
                onApplyPromoCode=${handleApplyPromoCode}
                onAddToCart=${addToCart}
              />

              <${OrderTracker} initialOrderId=${trackOrderId} />

              <${BrandAndLocation} business=${bootstrap.business} />
            `}
      </main>

      ${activeView !== "admin" &&
      html`<${Footer} business=${bootstrap.business} onNavigate=${handleNavigate} />`}

      <${MobileBottomBar}
        cartCount=${cartCount}
        cartSubtotal=${cartSubtotal}
        onOpenCart=${() => setCartOpen(true)}
        activeView=${activeView}
        onNavigate=${handleNavigate}
      />

      <${CartDrawer}
        open=${cartOpen}
        onClose=${() => setCartOpen(false)}
        items=${cart}
        business=${bootstrap.business}
        appliedPromoCode=${appliedPromoCode}
        onUpdateQty=${updateCartQty}
        onRemoveItem=${removeCartItem}
        onClearCart=${() => setCart([])}
        onOrderCreated=${(id) => setTrackOrderId(id)}
      />

      ${toast &&
      html`
        <div class="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 bg-roti-green text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl shadow-2xl border border-white/20 animate-fade-up">
          ${toast}
        </div>
      `}
    </div>
  `;
}

window.ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
