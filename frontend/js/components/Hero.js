import { formatARS, html } from "../utils.js";

export function Hero({ business, featuredBurger, onOrderFeatured }) {
  const scrollTo = (id) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return html`
    <section id="inicio" class="relative overflow-hidden bg-roti-void border-b border-white/10">
      <!-- Background Hero Food Photo (Protagonist Burger) -->
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-24">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          <!-- Left Copy Column -->
          <div class="lg:col-span-6 relative z-10 animate-fade-up space-y-6">
            <div class="inline-flex items-center gap-2.5 bg-roti-card/90 border border-roti-amber/30 rounded-full px-3.5 py-1.5 backdrop-blur-sm">
              <img src="/static/images/logo-rb.svg" alt="RB" class="w-6 h-6 rounded-full" />
              <span class="text-xs font-extrabold tracking-widest uppercase text-roti-amber">
                ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}
              </span>
              <span class="text-xs text-roti-stone hidden sm:inline">• San Rafael, Mendoza</span>
            </div>

            <h1 class="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.94] tracking-tight text-roti-cream">
              HAMBURGUESAS CON
              <span class="block text-roti-amber">ACTITUD DE PLANCHA</span>
              Y PAPAS DE VERDAD.
            </h1>

            <p class="text-base sm:text-lg text-roti-stone max-w-xl leading-relaxed">
              En <strong class="text-white">Roti Bombal</strong> cada burger y cada lomo al disco salen
              calientes, cargados de cheddar, panceta crocante, lactonesa y barbacoa de la casa.
              <span class="text-roti-amber font-semibold"> Todas nuestras hamburguesas vienen con papas fritas.</span>
            </p>

            <!-- Primary CTAs -->
            <div class="flex flex-col sm:flex-row gap-3.5 pt-1">
              <button
                onClick=${() => scrollTo("#menu")}
                class="inline-flex items-center justify-center gap-2.5 bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-base px-7 py-4 rounded-2xl shadow-xl shadow-roti-amber/20 transition active:scale-95"
              >
                <span>Ver menú completo</span>
                <svg class="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>

              <button
                onClick=${() => scrollTo("#personalizador")}
                class="inline-flex items-center justify-center gap-2.5 bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold text-base px-7 py-4 rounded-2xl shadow-xl shadow-roti-green/25 transition active:scale-95"
              >
                <span>Hacer mi pedido</span>
              </button>
            </div>

            <!-- Real Business Info Strip -->
            <div class="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 max-w-lg">
              <div>
                <p class="text-xs text-roti-stone uppercase tracking-wider">Horario</p>
                <p class="text-sm font-bold text-white">09:30 a 00:00</p>
              </div>
              <div>
                <p class="text-xs text-roti-stone uppercase tracking-wider">Modalidades</p>
                <p class="text-sm font-bold text-white">Delivery & Take Away</p>
              </div>
              <div>
                <p class="text-xs text-roti-stone uppercase tracking-wider">Zona</p>
                <p class="text-sm font-bold text-white">Bombal y San Juan</p>
              </div>
            </div>
          </div>

          <!-- Right Protagonist Burger Visual -->
          <div class="lg:col-span-6 relative animate-fade-up-delay">
            <div class="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/80 bg-roti-espresso">
              <img
                src="/static/images/hero-burger.webp"
                alt="Hamburguesa protagonista Roti Bombal con doble carne, cheddar fundido, panceta y huevo"
                class="w-full h-[320px] sm:h-[430px] lg:h-[500px] object-cover object-center"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-roti-void via-transparent to-transparent"></div>

              <!-- Floating Highlight Card -->
              ${featuredBurger &&
              html`
                <div class="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6 bg-roti-void/85 backdrop-blur-md border border-white/15 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="px-2 py-0.5 rounded-md bg-roti-amber text-roti-void text-[10px] font-black uppercase">
                        La más pedida
                      </span>
                      <span class="text-xs text-roti-stone truncate">Con papas fritas</span>
                    </div>
                    <h2 class="font-display text-2xl sm:text-3xl text-white truncate mt-0.5">
                      ${featuredBurger.title}
                    </h2>
                    <p class="text-xs text-roti-stone line-clamp-1">${featuredBurger.description}</p>
                  </div>
                  <div class="text-right shrink-0">
                    <p class="font-display text-2xl sm:text-3xl text-roti-amber">
                      ${formatARS(featuredBurger.price)}
                    </p>
                    <button
                      onClick=${() => onOrderFeatured(featuredBurger)}
                      class="mt-1 px-3.5 py-1.5 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white text-xs font-bold transition"
                    >
                      + Agregar
                    </button>
                  </div>
                </div>
              `}
            </div>
            <p class="text-[11px] text-roti-stone/70 text-right mt-2">
              Fotografía ilustrativa de presentación · Editable desde el Panel Admin
            </p>
          </div>
        </div>
      </div>
    </section>
  `;
}
