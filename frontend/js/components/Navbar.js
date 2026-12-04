import { Icon } from "../icons.js";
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
    { label: "Inicio", href: "#inicio" },
    { label: "La Carta", href: "#menu" },
    { label: "Armar Burger", href: "#personalizador" },
    { label: "Recomendador", href: "#recomendador" },
    { label: "Seguimiento", href: "#seguimiento" },
    { label: "El Local", href: "#local" },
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
    <header class="sticky top-0 z-40 bg-roti-void/95 backdrop-blur-sm border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        <!-- Brand Mark -->
        <a
          href="#inicio"
          onClick=${(e) => {
            e.preventDefault();
            onNavigate("store", "#inicio");
          }}
          class="flex items-center gap-3 group min-w-0 flex-1 md:flex-initial md:shrink-0"
        >
          <img
            src="/static/images/logo-rb.svg"
            alt="Roti Bombal"
            class="w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-white/15 group-hover:border-roti-amber transition shrink-0"
          />
          <div class="leading-none min-w-0">
            <div class="flex items-center gap-2.5">
              <span class="font-display font-extrabold text-lg sm:text-xl tracking-tight text-roti-cream truncate">
                ROTI BOMBAL
              </span>
              <span
                class=${`hidden xl:inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full border shrink-0 ${
                  isOpen
                    ? "border-roti-green/50 text-emerald-300"
                    : "border-white/15 text-roti-stone"
                }`}
              >
                <span class=${`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-emerald-400" : "bg-roti-amber"}`}></span>
                ${isOpen ? "Abierto" : "09:30 – 00:00"}
              </span>
            </div>
            <p class="text-[10px] text-roti-stone tracking-widest uppercase mt-1 truncate">
              ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}
            </p>
          </div>
        </a>

        <!-- Editorial Navigation Links -->
        <nav class="hidden lg:flex items-center gap-6">
          ${navItems.map(
            (item) => html`
              <button
                key=${item.href}
                onClick=${() => handleNav(item)}
                class="whitespace-nowrap py-1 text-sm font-medium text-roti-stone hover:text-roti-cream border-b-2 border-transparent hover:border-roti-amber transition"
              >
                ${item.label}
              </button>
            `
          )}
        </nav>

        <!-- Actions -->
        <div class="flex items-center gap-3 shrink-0">
          <button
            onClick=${() => onNavigate(activeView === "admin" ? "store" : "admin")}
            class=${`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase transition ${
              activeView === "admin"
                ? "text-roti-amber"
                : "text-roti-stone hover:text-white"
            }`}
            title="Panel Administrativo"
          >
            <${Icon} name="lock" className="w-3.5 h-3.5" />
            <span>${activeView === "admin" ? "Ver Tienda" : "Admin"}</span>
          </button>

          <button
            onClick=${onOpenCart}
            class="inline-flex items-center gap-2 bg-roti-amber hover:bg-amber-400 text-roti-void font-bold px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm transition active:scale-95"
            aria-label="Abrir carrito"
          >
            <${Icon} name="bag" className="w-4 h-4" />
            <span class="hidden sm:inline">
              ${cartCount > 0 ? formatARS(cartSubtotal) : "Pedido"}
            </span>
            <span class="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-extrabold rounded-full bg-roti-void text-roti-amber">
              ${cartCount}
            </span>
          </button>

          <button
            onClick=${() => setMobileMenuOpen(!mobileMenuOpen)}
            class="lg:hidden p-2 text-roti-cream hover:text-roti-amber transition"
            aria-label="Menú de navegación"
          >
            <${Icon} name=${mobileMenuOpen ? "x" : "menu"} className="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown -->
      ${mobileMenuOpen &&
      html`
        <div class="lg:hidden border-t border-white/10 bg-roti-espresso px-4 py-4 space-y-1">
          ${navItems.map(
            (item) => html`
              <button
                key=${item.href}
                onClick=${() => handleNav(item)}
                class="w-full text-left px-3 py-3 text-sm font-semibold text-roti-cream hover:text-roti-amber border-b border-white/5 flex items-center justify-between"
              >
                <span>${item.label}</span>
                <${Icon} name="arrow-right" className="w-4 h-4 text-roti-stone" />
              </button>
            `
          )}
          <button
            onClick=${() => {
              setMobileMenuOpen(false);
              onNavigate(activeView === "admin" ? "store" : "admin");
            }}
            class="w-full text-left px-3 py-3 text-sm font-semibold text-roti-amber flex items-center justify-between"
          >
            <span>${activeView === "admin" ? "Volver a la tienda" : "Panel Administrativo"}</span>
            <${Icon} name="lock" className="w-4 h-4" />
          </button>
        </div>
      `}
    </header>
  `;
}

export function MobileBottomBar({ cartCount, cartSubtotal, onOpenCart, activeView }) {
  if (activeView === "admin") return null;

  const jump = (sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return html`
    <div class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-roti-void/95 backdrop-blur-md border-t border-white/10 px-3 py-2 flex items-center justify-between gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <button
        onClick=${() => jump("#menu")}
        class="flex-1 py-1.5 text-[11px] font-semibold text-roti-stone hover:text-white flex flex-col items-center gap-1"
      >
        <${Icon} name="sliders" className="w-4 h-4" />
        <span>La Carta</span>
      </button>
      <button
        onClick=${() => jump("#personalizador")}
        class="flex-1 py-1.5 text-[11px] font-semibold text-roti-stone hover:text-roti-amber flex flex-col items-center gap-1"
      >
        <${Icon} name="layers" className="w-4 h-4" />
        <span>Armar</span>
      </button>
      <button
        onClick=${() => jump("#seguimiento")}
        class="flex-1 py-1.5 text-[11px] font-semibold text-roti-stone hover:text-white flex flex-col items-center gap-1"
      >
        <${Icon} name="compass" className="w-4 h-4" />
        <span>Seguir</span>
      </button>
      <button
        onClick=${onOpenCart}
        class="flex-[1.5] py-2.5 px-3 rounded-full bg-roti-amber text-roti-void font-extrabold text-xs flex items-center justify-center gap-1.5"
      >
        <${Icon} name="bag" className="w-3.5 h-3.5" />
        <span>${cartCount} · ${formatARS(cartSubtotal)}</span>
      </button>
    </div>
  `;
}
