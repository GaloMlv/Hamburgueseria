import { formatARS, html } from "../utils.js";

const { useState } = window.React;

export function Navbar({
  business,
  cartCount,
  cartSubtotal,
  onOpenCart,
  activeView,
  onNavigate,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isOpen = business?.is_currently_open;

  const navItems = [
    { label: "Inicio", href: "#inicio", view: "store" },
    { label: "Menú", href: "#menu", view: "store" },
    { label: "Armá tu Roti", href: "#personalizador", view: "store", highlight: true },
    { label: "Recomendador", href: "#recomendador", view: "store" },
    { label: "Promos", href: "#promociones", view: "store" },
    { label: "Seguimiento", href: "#seguimiento", view: "store" },
  ];

  const handleNav = (item) => {
    setMobileMenuOpen(false);
    if (activeView !== "store") {
      onNavigate("store", item.href);
    } else {
      const el = document.querySelector(item.href);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return html`
    <header class="sticky top-0 z-40 backdrop-blur-md bg-roti-void/90 border-b border-white/10">
      <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
        <!-- Brand Logo + Status -->
        <a
          href="#inicio"
          onClick=${(e) => {
            e.preventDefault();
            onNavigate("store", "#inicio");
          }}
          class="flex items-center gap-2.5 sm:gap-3 group min-w-0 flex-1 md:flex-initial md:shrink-0"
        >
          <img
            src="/static/images/logo-rb.svg"
            alt="Roti Bombal"
            class="w-9 h-9 sm:w-12 sm:h-12 rounded-full ring-2 ring-roti-amber/30 group-hover:ring-roti-amber transition shrink-0"
          />
          <div class="leading-tight min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-display text-xl sm:text-3xl tracking-wide text-roti-cream truncate sm:overflow-visible">
                ROTI BOMBAL
              </span>
              <span
                class=${`hidden xl:inline-flex items-center gap-1.5 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                  isOpen
                    ? "bg-roti-green/25 text-emerald-300 border border-roti-green/50"
                    : "bg-roti-ember/20 text-orange-300 border border-roti-ember/40"
                }`}
              >
                <span class=${`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-emerald-400 animate-pulse" : "bg-orange-400"}`}></span>
                ${isOpen ? "Abierto ahora" : "Cerrado · Pedí igual"}
              </span>
            </div>
            <p class="text-[10px] sm:text-[11px] text-roti-amber font-semibold tracking-wider uppercase truncate">
              ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}
            </p>
          </div>
        </a>

        <!-- Desktop Navigation -->
        <nav class="hidden lg:flex items-center gap-1">
          ${navItems.map(
            (item) => html`
              <button
                key=${item.href}
                onClick=${() => handleNav(item)}
                class=${`whitespace-nowrap px-3 py-2 rounded-xl text-sm font-semibold transition ${
                  item.highlight
                    ? "bg-roti-amber/15 text-roti-amber hover:bg-roti-amber hover:text-roti-void border border-roti-amber/30"
                    : "text-roti-stone hover:text-roti-cream hover:bg-white/5"
                }`}
              >
                ${item.label}
              </button>
            `
          )}
        </nav>

        <!-- Actions: Admin + Cart + Mobile Toggle -->
        <div class="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            onClick=${() => onNavigate(activeView === "admin" ? "store" : "admin")}
            class=${`hidden sm:inline-flex px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition ${
              activeView === "admin"
                ? "bg-roti-green text-white border-roti-green"
                : "border-white/15 text-roti-stone hover:text-white hover:border-white/30 bg-white/5"
            }`}
            title="Panel Administrativo"
          >
            ${activeView === "admin" ? "Ver Web" : "Admin"}
          </button>

          <button
            onClick=${onOpenCart}
            class="relative inline-flex items-center gap-1.5 sm:gap-2 bg-roti-green hover:bg-roti-greenGlow text-white font-bold px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-lg shadow-roti-green/25 transition active:scale-95"
            aria-label="Abrir carrito"
          >
            <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-1.5 6h13" />
            </svg>
            <span class="hidden sm:inline text-sm">
              ${cartCount > 0 ? formatARS(cartSubtotal) : "Tu Pedido"}
            </span>
            <span class="inline-flex items-center justify-center min-w-[20px] h-[20px] sm:min-w-[22px] sm:h-[22px] px-1.5 text-xs font-extrabold rounded-full bg-roti-amber text-roti-void">
              ${cartCount}
            </span>
          </button>

          <button
            onClick=${() => setMobileMenuOpen(!mobileMenuOpen)}
            class="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-roti-cream"
            aria-label="Menú de navegación"
          >
            <svg class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              ${mobileMenuOpen
                ? html`<path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />`
                : html`<path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />`}
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Menu -->
      ${mobileMenuOpen &&
      html`
        <div class="lg:hidden border-t border-white/10 bg-roti-espresso px-4 py-3 space-y-1.5">
          ${navItems.map(
            (item) => html`
              <button
                key=${item.href}
                onClick=${() => handleNav(item)}
                class=${`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between ${
                  item.highlight
                    ? "bg-roti-amber/15 text-roti-amber border border-roti-amber/30"
                    : "text-roti-cream hover:bg-white/5"
                }`}
              >
                <span>${item.label}</span>
                <span class="text-xs text-roti-stone">→</span>
              </button>
            `
          )}
          <button
            onClick=${() => {
              setMobileMenuOpen(false);
              onNavigate(activeView === "admin" ? "store" : "admin");
            }}
            class="w-full text-left px-4 py-3 rounded-xl text-sm font-bold text-emerald-300 bg-roti-green/15 border border-roti-green/30 flex items-center justify-between"
          >
            <span>${activeView === "admin" ? "Volver a la tienda" : "Panel Administrativo"}</span>
            <span class="text-xs">🔒</span>
          </button>
        </div>
      `}
    </header>
  `;
}

export function MobileBottomBar({ cartCount, cartSubtotal, onOpenCart, activeView, onNavigate }) {
  if (activeView === "admin") return null;

  const jump = (sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return html`
    <div class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-roti-espresso/95 backdrop-blur-lg border-t border-white/10 px-3 py-2 flex items-center justify-between gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <button
        onClick=${() => jump("#menu")}
        class="flex-1 py-2 px-2 rounded-xl text-[11px] font-bold text-roti-stone hover:text-white flex flex-col items-center gap-0.5"
      >
        <span>🍔</span>
        <span>Menú</span>
      </button>
      <button
        onClick=${() => jump("#personalizador")}
        class="flex-1 py-2 px-2 rounded-xl text-[11px] font-bold text-roti-amber flex flex-col items-center gap-0.5"
      >
        <span>🔥</span>
        <span>Armar</span>
      </button>
      <button
        onClick=${() => jump("#seguimiento")}
        class="flex-1 py-2 px-2 rounded-xl text-[11px] font-bold text-roti-stone hover:text-white flex flex-col items-center gap-0.5"
      >
        <span>📍</span>
        <span>Seguir</span>
      </button>
      <button
        onClick=${onOpenCart}
        class="flex-[1.6] py-2.5 px-3 rounded-xl bg-roti-green text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-roti-green/30"
      >
        <span>Pedido (${cartCount})</span>
        <span>${formatARS(cartSubtotal)}</span>
      </button>
    </div>
  `;
}
