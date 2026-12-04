import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useRef, useState } = window.React;

const SPANISH_WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export function Navbar({
  business,
  cartCount,
  cartSubtotal,
  onOpenCart,
  onOpenOrderTracking,
  activeView,
  onNavigate,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const hoursRef = useRef(null);

  const isOpen = Boolean(business?.is_currently_open);
  const hoursList = business?.hours || [];
  const todayName = SPANISH_WEEKDAYS[new Date().getDay()];
  const todaySchedule = hoursList.find((h) => h.day === todayName) || hoursList[0];

  useEffect(() => {
    const onDocClick = (e) => {
      if (hoursRef.current && !hoursRef.current.contains(e.target)) {
        setHoursOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setHoursOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const navItems = [
    { label: "Inicio", href: "#inicio" },
    { label: "La Carta", href: "#menu" },
    { label: "Armar", href: "#personalizador" },
    { label: "El Local", href: "#local" },
  ];

  const handleNav = (item) => {
    setMobileMenuOpen(false);
    setHoursOpen(false);
    if (activeView !== "store") {
      onNavigate("store", item.href);
    } else {
      const el = document.querySelector(item.href);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return html`
    <header class="sticky top-0 z-40 bg-roti-void/95 backdrop-blur-sm border-b border-white/10">
      <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
        <!-- Brand Mark + Collapsible Open/Closed Hours Dropdown -->
        <div class="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <a
            href="#inicio"
            onClick=${(e) => {
              e.preventDefault();
              onNavigate("store", "#inicio");
            }}
            class="flex items-center gap-2.5 sm:gap-3 group min-w-0"
          >
            <img
              src="/static/images/logo-rb.svg"
              alt="Roti Bombal"
              class="w-8 h-8 sm:w-11 sm:h-11 rounded-full border border-white/15 group-hover:border-roti-amber transition shrink-0"
            />
            <div class="leading-none min-w-0">
              <span class="font-display font-extrabold text-sm sm:text-xl tracking-tight text-roti-cream whitespace-nowrap block">
                ROTI BOMBAL
              </span>
              <p class="hidden sm:block text-[10px] text-roti-stone tracking-widest uppercase mt-1 truncate">
                ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}
              </p>
            </div>
          </a>

          <!-- Interactive Open/Closed Status + Schedule Dropdown -->
          <div class="relative shrink-0" ref=${hoursRef}>
            <button
              type="button"
              onClick=${() => setHoursOpen((v) => !v)}
              aria-expanded=${hoursOpen}
              aria-label="Ver horarios de atención"
              class=${`inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border transition ${
                isOpen
                  ? "border-roti-green/50 bg-roti-green/10 text-emerald-300 hover:border-emerald-400"
                  : "border-white/20 bg-white/5 text-roti-cream hover:border-roti-amber"
              }`}
            >
              <span class=${`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-emerald-400 animate-pulse" : "bg-roti-amber"}`}></span>
              <span>${isOpen ? "Abierto" : "Cerrado"}</span>
              <span class="hidden md:inline text-roti-stone/80 font-normal">
                · ${todaySchedule?.enabled ? `${todaySchedule.open}–${todaySchedule.close}` : "Hoy cerrado"}
              </span>
              <svg class=${`w-3 h-3 transition-transform ${hoursOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            ${hoursOpen &&
            html`
              <div class="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-72 sm:w-80 bg-roti-espresso border border-white/15 shadow-2xl p-4 z-50 rounded-md animate-fade-up">
                <div class="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                  <div class="flex items-center gap-2">
                    <span class=${`w-2 h-2 rounded-full ${isOpen ? "bg-emerald-400" : "bg-roti-ember"}`}></span>
                    <p class="text-xs font-extrabold uppercase tracking-wider text-white">
                      ${isOpen ? "Cocina Abierta Ahora" : "Local Cerrado Ahora"}
                    </p>
                  </div>
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-roti-amber">
                    San Rafael
                  </span>
                </div>

                <div class="divide-y divide-white/5 text-xs">
                  ${hoursList.map((h) => {
                    const isToday = h.day === todayName;
                    return html`
                      <div
                        key=${h.day}
                        class=${`flex items-center justify-between py-2 px-2 rounded ${
                          isToday ? "bg-roti-amber/10" : ""
                        }`}
                      >
                        <span class=${isToday ? "font-bold text-roti-amber" : "text-roti-cream font-medium"}>
                          ${h.day} ${isToday ? "(Hoy)" : ""}
                        </span>
                        <span class=${h.enabled ? "text-white font-semibold" : "text-roti-ember font-semibold"}>
                          ${h.enabled ? `${h.open} a ${h.close} hs` : "Cerrado"}
                        </span>
                      </div>
                    `;
                  })}
                </div>

                <p class="text-[11px] text-roti-stone mt-3 pt-2 border-t border-white/10">
                  ${business?.address || "Av. Domingo Bombal y San Juan"} · Delivery y Take Away
                </p>
              </div>
            `}
          </div>
        </div>

        <!-- Editorial Navigation Links -->
        <nav class="hidden lg:flex items-center gap-5">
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

        <!-- Actions (NO Admin next to Cart — Admin stays inside dropdown/footer) -->
        <div class="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick=${() => handleNav({ href: "#recomendador" })}
            class="hidden sm:inline-flex items-center gap-1.5 border border-white/25 hover:border-roti-amber text-roti-cream hover:text-roti-amber font-semibold px-3 py-2 rounded-full text-xs transition whitespace-nowrap"
          >
            <${Icon} name="compass" className="w-3.5 h-3.5 text-roti-amber" />
            <span>¿No sabes qué pedir?</span>
          </button>

          <button
            onClick=${onOpenCart}
            class="inline-flex items-center gap-2 bg-roti-amber hover:bg-amber-400 text-roti-void font-bold px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm transition active:scale-95"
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
            onClick=${() => handleNav({ href: "#recomendador" })}
            class="w-full text-left px-3 py-3 text-sm font-semibold text-roti-amber border-b border-white/5 flex items-center justify-between"
          >
            <span>¿No sabes qué pedir?</span>
            <${Icon} name="compass" className="w-4 h-4" />
          </button>
          <button
            onClick=${() => {
              setMobileMenuOpen(false);
              onOpenOrderTracking();
            }}
            class="w-full text-left px-3 py-3 text-sm font-semibold text-roti-cream hover:text-roti-amber border-b border-white/5 flex items-center justify-between"
          >
            <span>Estado del pedido</span>
            <${Icon} name="bag" className="w-4 h-4 text-roti-stone" />
          </button>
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

export function MobileBottomBar({ cartCount, cartSubtotal, onOpenCart, onOpenOrderTracking, activeView }) {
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
        onClick=${() => jump("#recomendador")}
        class="flex-1 py-1.5 text-[11px] font-semibold text-roti-stone hover:text-roti-amber flex flex-col items-center gap-1"
      >
        <${Icon} name="compass" className="w-4 h-4" />
        <span>¿Qué pedir?</span>
      </button>
      <button
        onClick=${onOpenOrderTracking}
        class="flex-1 py-1.5 text-[11px] font-semibold text-roti-stone hover:text-white flex flex-col items-center gap-1"
      >
        <${Icon} name="clock" className="w-4 h-4" />
        <span>Estado</span>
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
