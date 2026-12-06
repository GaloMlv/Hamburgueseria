import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useState } = window.React;

const DEFAULT_SHOWCASE_ITEMS = [
  {
    key: "lomos",
    tab: "Lomos al disco",
    caption: "Lomo Copado · Vacío al disco desmenuzado con papas fritas",
    price: 18000,
    image: "/static/images/lomo-argentino.webp",
  },
  {
    key: "burgers",
    tab: "Hamburguesas",
    caption: "Copada · Doble medallón, panceta, doble cheddar y huevo con papas",
    price: 13000,
    image: "/static/images/hero-burger.webp",
  },
  {
    key: "milanesas",
    tab: "Milanesas & Chorilomo",
    caption: "Sándwich de Milanesa completo y Chorilomo gratinado",
    price: 14000,
    image: "/static/images/milanesa-sandwich.webp",
  },
  {
    key: "papas",
    tab: "Pizzas, Empanadas & Papas",
    caption: "Pizzas artesanales, empanadas al horno y papas con cheddar y panceta",
    price: 8000,
    image: "/static/images/pizzas.webp",
  },
];

export function Hero({ business, showcaseItems }) {
  const items = Array.isArray(showcaseItems) && showcaseItems.length ? showcaseItems : DEFAULT_SHOWCASE_ITEMS;
  const [activeIdx, setActiveIdx] = useState(0);
  const current = items[activeIdx] || items[0];

  const scrollTo = (id) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return html`
    <section id="inicio" class="relative bg-roti-void topo-curves editorial-grid-lines border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-16 lg:py-24">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-8 items-center">
          <!-- Left Editorial Typography Column -->
          <div class="lg:col-span-6 space-y-4 sm:space-y-6 animate-fade-up">
            <div class="flex items-center gap-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-stone">
              <span class="w-5 sm:w-6 h-px bg-roti-amber"></span>
              <span>San Rafael, Mendoza · ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}</span>
            </div>

            <h1 class="font-display font-black text-3xl sm:text-5xl xl:text-[3.4rem] leading-[1.02] tracking-tight text-roti-cream uppercase">
              <span class="block">Lomos al disco.</span>
              <span class="block">Burgers y viandas.</span>
              <span class="block text-roti-amber">A la plancha.</span>
            </h1>

            <p class="text-xs sm:text-base text-roti-stone max-w-lg leading-relaxed">
              Cocina de rotisería en la esquina de <span class="text-roti-cream font-medium">Av. Domingo Bombal y San Juan</span>:
              lomos de vacío desmenuzado, hamburguesas con papas fritas, sándwiches de milanesa,
              chorilomos, pizzas, empanadas y viandas diarias.
            </p>

            <!-- Crisp Editorial CTAs -->
            <div class="flex flex-wrap items-center gap-2 sm:gap-3 pt-1 sm:pt-2">
              <button
                onClick=${() => scrollTo("#menu")}
                class="inline-flex items-center gap-1.5 sm:gap-2 bg-roti-amber hover:bg-amber-400 text-roti-void font-bold text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3.5 rounded-md transition"
              >
                <span>Ver la carta</span>
                <${Icon} name="arrow-right" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                onClick=${() => scrollTo("#personalizador")}
                class="inline-flex items-center gap-1.5 sm:gap-2 bg-transparent hover:bg-white/5 text-roti-cream border border-white/25 hover:border-roti-amber font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3.5 rounded-md transition"
              >
                <span>Armar mi burger/lomo</span>
              </button>

              <button
                onClick=${() => scrollTo("#recomendador")}
                class="inline-flex items-center gap-1.5 sm:gap-2 bg-roti-espresso hover:bg-white/10 text-roti-amber border border-roti-amber/40 hover:border-roti-amber font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3.5 rounded-md transition"
              >
                <${Icon} name="compass" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>¿No sabes qué pedir?</span>
              </button>
            </div>

            <!-- Quiet Operational Metadata -->
            <div class="hidden sm:grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg text-xs">
              <div>
                <p class="text-roti-stone uppercase tracking-wider text-[10px]">Todos los días</p>
                <p class="text-roti-cream font-semibold mt-0.5">09:30 a 00:00 hs</p>
              </div>
              <div>
                <p class="text-roti-stone uppercase tracking-wider text-[10px]">Modalidades</p>
                <p class="text-roti-cream font-semibold mt-0.5">Delivery & Take Away</p>
              </div>
              <div>
                <p class="text-roti-stone uppercase tracking-wider text-[10px]">WhatsApp oficial</p>
                <p class="text-roti-cream font-semibold mt-0.5">+54 9 260 409-9002</p>
              </div>
            </div>
          </div>

          <!-- Right Clean Seamless Culinary Showcase -->
          <div class="lg:col-span-6 space-y-2.5 sm:space-y-4 animate-fade-up-delay">
            <div class="relative overflow-hidden bg-roti-void">
              <img
                src=${current.image}
                alt=${current.caption}
                class="w-full h-[180px] sm:h-[360px] lg:h-[440px] object-cover object-center transition-opacity duration-300"
              />
              <!-- Subtle edge fade into #111111 background (no boxed frame, no floating cards) -->
              <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-roti-void via-transparent to-roti-void/40"></div>
              <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-roti-void via-transparent to-roti-void/30"></div>
            </div>

            <!-- Clean Editorial Caption + Category Selector -->
            <div class="flex flex-wrap items-baseline justify-between gap-2 border-t border-white/10 pt-3">
              <p class="text-xs text-roti-cream font-medium">${current.caption}</p>
              <span class="text-xs font-bold text-roti-amber">Desde ${formatARS(current.price)}</span>
            </div>

            <div class="flex items-center justify-between sm:hidden text-[10px] font-semibold uppercase tracking-wider text-roti-amber/85">
              <span>Categorías destacadas</span>
              <span>Deslizá →</span>
            </div>
            <div class="flex items-center gap-4 overflow-x-auto roti-hscroll pb-2">
              ${items.map(
                (item, idx) => html`
                  <button
                    key=${item.key}
                    onClick=${() => setActiveIdx(idx)}
                    class=${`shrink-0 text-xs font-semibold pb-1.5 border-b-2 transition ${
                      idx === activeIdx
                        ? "text-roti-amber border-roti-amber"
                        : "text-roti-stone border-transparent hover:text-white"
                    }`}
                  >
                    ${item.tab}
                  </button>
                `
              )}
            </div>
            <p class="text-[10px] text-roti-stone/60">
              Imágenes ilustrativas · Reemplazables por fotografías propias desde /admin
            </p>
          </div>
        </div>
      </div>
    </section>
  `;
}
