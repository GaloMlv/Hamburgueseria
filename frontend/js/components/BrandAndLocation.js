import { html } from "../utils.js";

const GALLERY_PHOTOS = [
  { src: "/static/images/hero-burger.webp", caption: "Burgers a la plancha con doble cheddar" },
  { src: "/static/images/lomo-argentino.webp", caption: "Lomos de vacío al disco con papas fritas" },
  { src: "/static/images/papas-cheddar.webp", caption: "Papas con cheddar y panceta (½ kg y 1 kg)" },
  { src: "/static/images/milanesa-sandwich.webp", caption: "Sándwich de milanesa y chorilomo" },
  { src: "/static/images/pizza-empanadas.webp", caption: "Pizzas y docena de empanadas" },
  { src: "/static/images/cocina-grill.webp", caption: "¡Se prendieron las cocinas!" },
];

export function BrandAndLocation({ business }) {
  const hours = business?.hours || [];
  const lat = business?.latitude ?? -34.612576;
  const lng = business?.longitude ?? -68.329232;
  const waDigits = String(business?.whatsapp || "+5492604099002").replace(/\D/g, "");
  const osmBbox = `${(lng - 0.008).toFixed(5)}%2C${(lat - 0.005).toFixed(5)}%2C${(lng + 0.008).toFixed(5)}%2C${(lat + 0.005).toFixed(5)}`;

  return html`
    <section id="local" class="py-14 sm:py-20 bg-roti-espresso/65 border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <!-- Brand Story -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-6 space-y-5">
            <span class="text-xs font-extrabold uppercase tracking-widest text-roti-amber">
              Identidad Roti Bombal
            </span>
            <h2 class="font-display text-4xl sm:text-5xl text-white">
              “${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}”
            </h2>
            <p class="text-sm sm:text-base text-roti-stone leading-relaxed">
              Nacimos en la esquina de <strong class="text-white">Domingo Bombal y San Juan, San Rafael</strong>, con una idea directa:
              comida de plancha abundante, sin vueltas y hecha al momento. Desde nuestras hamburguesas con papas fritas hasta los lomos de vacío al disco desmenuzado, sándwiches de milanesa y papas con cheddar y panceta.
            </p>
            <div class="grid grid-cols-2 gap-4 pt-2">
              <div class="bg-roti-card border border-white/10 rounded-2xl p-4">
                <p class="font-display text-2xl text-roti-amber">100% CASERO</p>
                <p class="text-xs text-roti-stone mt-1">Lactonesa y barbacoa de la casa en cada preparación.</p>
              </div>
              <div class="bg-roti-card border border-white/10 rounded-2xl p-4">
                <p class="font-display text-2xl text-roti-greenGlow">CON PAPAS</p>
                <p class="text-xs text-roti-stone mt-1">Todas nuestras hamburguesas, lomos y milanesas al plato incluyen papas fritas.</p>
              </div>
            </div>
          </div>

          <!-- Gallery Grid -->
          <div class="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            ${GALLERY_PHOTOS.map(
              (item) => html`
                <figure key=${item.src} class="group relative rounded-2xl overflow-hidden bg-roti-void border border-white/10 aspect-square">
                  <img
                    src=${item.src}
                    alt=${item.caption}
                    loading="lazy"
                    class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2.5 text-[11px] font-medium text-roti-cream">
                    ${item.caption}
                  </figcaption>
                </figure>
              `
            )}
          </div>
        </div>

        <!-- Location, Map, Hours & Contact -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <!-- Hours & Contact Card -->
          <div class="lg:col-span-5 bg-roti-card border border-white/10 rounded-3xl p-6 space-y-6 flex flex-col justify-between">
            <div class="space-y-4">
              <span class="text-xs font-extrabold uppercase tracking-widest text-roti-amber">
                Horarios y Contacto Oficial
              </span>
              <h3 class="font-display text-3xl text-white">DÓNDE Y CUÁNDO PEDIR</h3>

              <div class="space-y-2 text-sm">
                <div class="flex items-start gap-2.5">
                  <span class="text-roti-amber mt-0.5">📍</span>
                  <div>
                    <p class="font-bold text-white">${business?.address}</p>
                    <p class="text-xs text-roti-stone">${business?.address_note}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  <span class="text-roti-greenGlow mt-0.5">💬</span>
                  <div>
                    <p class="font-bold text-white">WhatsApp: ${business?.whatsapp}</p>
                    ${business?.phone
                      ? html`<p class="text-xs text-roti-stone">Tel. alternativo: ${business.phone}</p>`
                      : html`<p class="text-xs text-roti-stone">${business?.phone_note}</p>`}
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  <span class="text-roti-amber mt-0.5">🛵</span>
                  <div>
                    <p class="font-bold text-white">
                      Modalidades: ${business?.pickup_enabled ? "Take Away" : ""}${business?.pickup_enabled && business?.delivery_enabled ? " · " : ""}${business?.delivery_enabled ? "Delivery" : ""}
                    </p>
                    <p class="text-xs text-roti-stone">
                      Pagos: ${(business?.payment_methods || []).join(" · ")}
                    </p>
                  </div>
                </div>
              </div>

              <!-- Schedule Table -->
              <div class="pt-3 border-t border-white/10">
                <p class="text-xs font-bold uppercase tracking-wider text-roti-stone mb-2">Horarios de atención</p>
                <div class="grid grid-cols-1 gap-1.5 text-xs">
                  ${hours.map(
                    (h) => html`
                      <div key=${h.day} class="flex items-center justify-between py-1 px-2.5 rounded-lg bg-roti-espresso/70">
                        <span class="font-semibold text-roti-cream">${h.day}</span>
                        <span class=${h.enabled ? "text-roti-amber font-bold" : "text-roti-ember font-bold"}>
                          ${h.enabled ? `${h.open} a ${h.close} hs` : "Cerrado"}
                        </span>
                      </div>
                    `
                  )}
                </div>
              </div>
            </div>

            <div class="flex flex-wrap gap-2.5 pt-2">
              <a
                href=${`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                class="flex-1 text-center py-3 px-4 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-bold text-xs transition"
              >
                Escribir por WhatsApp
              </a>
              <a
                href=${business?.instagram_url || "https://www.instagram.com/roti.bombal/"}
                target="_blank"
                rel="noopener noreferrer"
                class="flex-1 text-center py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-roti-cream font-bold text-xs transition"
              >
                @${business?.instagram || "roti.bombal"}
              </a>
            </div>
          </div>

          <!-- Interactive Map Card -->
          <div class="lg:col-span-7 bg-roti-card border border-white/10 rounded-3xl overflow-hidden flex flex-col">
            <div class="p-4 sm:p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 class="font-display text-2xl text-white">UBICACIÓN EN SAN RAFAEL, MENDOZA</h4>
                <p class="text-xs text-roti-stone">Coordenadas oficiales: ${lat}, ${lng}</p>
              </div>
              <a
                href=${business?.google_maps_url || `https://www.google.com/maps/dir//${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                class="px-4 py-2 rounded-xl bg-roti-amber hover:bg-amber-400 text-roti-void text-xs font-extrabold transition"
              >
                Cómo llegar en Google Maps ↗
              </a>
            </div>
            <div class="flex-1 min-h-[300px] bg-roti-void relative">
              <iframe
                title="Mapa Roti Bombal San Rafael"
                class="w-full h-full min-h-[300px] border-0 opacity-90"
                loading="lazy"
                src=${`https://www.openstreetmap.org/export/embed.html?bbox=${osmBbox}&layer=mapnik&marker=${lat}%2C${lng}`}
              ></iframe>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function Footer({ business, onNavigate }) {
  return html`
    <footer class="bg-roti-void pt-12 pb-24 md:pb-12 border-t border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div class="flex items-center gap-3">
          <img src="/static/images/logo-rb.svg" alt="Roti Bombal" class="w-11 h-11 rounded-full" />
          <div>
            <p class="font-display text-2xl text-white">ROTI BOMBAL</p>
            <p class="text-xs text-roti-stone">${business?.city || "San Rafael, Mendoza"} · ${business?.slogan}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-5 text-xs text-roti-stone">
          <a href="#menu" class="hover:text-roti-amber transition">Menú</a>
          <a href="#personalizador" class="hover:text-roti-amber transition">Personalizador</a>
          <a href="#seguimiento" class="hover:text-roti-amber transition">Seguimiento</a>
          <a href=${business?.instagram_url || "https://www.instagram.com/roti.bombal/"} target="_blank" rel="noopener noreferrer" class="hover:text-roti-amber transition">Instagram</a>
          <button onClick=${() => onNavigate("admin")} class="hover:text-roti-amber transition font-semibold">Panel Admin</button>
        </div>

        <p class="text-xs text-roti-stone/70 text-center md:text-right">
          © ${new Date().getFullYear()} Roti Bombal · Todos los derechos reservados.
        </p>
      </div>
    </footer>
  `;
}
