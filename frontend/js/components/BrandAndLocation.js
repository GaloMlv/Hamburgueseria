import { Icon } from "../icons.js";
import { html } from "../utils.js";

const GALLERY_PHOTOS = [
  { src: "/static/images/cocina-grill.webp", alt: "Cocina de Roti Bombal en acción" },
  { src: "/static/images/lomo-argentino.webp", alt: "Lomo de vacío al disco con papas fritas" },
  { src: "/static/images/milanesa-sandwich.webp", alt: "Sándwich de milanesa y chorilomo" },
  { src: "/static/images/papas-cheddar.webp", alt: "Papas con cheddar y panceta" },
  { src: "/static/images/pizza-empanadas.webp", alt: "Pizzas artesanales y empanadas" },
  { src: "/static/images/burger-verdadera.webp", alt: "Hamburguesa Verdadera triple" },
];

export function BrandAndLocation({ business }) {
  const hours = business?.hours || [];
  const lat = business?.latitude ?? -34.612576;
  const lng = business?.longitude ?? -68.329232;
  const waDigits = String(business?.whatsapp || "+5492604099002").replace(/\D/g, "");
  const osmBbox = `${(lng - 0.008).toFixed(5)}%2C${(lat - 0.005).toFixed(5)}%2C${(lng + 0.008).toFixed(5)}%2C${(lat + 0.005).toFixed(5)}`;

  return html`
    <section id="local" class="py-16 sm:py-24 bg-roti-espresso border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        <!-- Editorial Brand Story & Photo Mosaic -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-5 space-y-5">
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
              07 · Nuestra Cocina
            </p>
            <h2 class="font-display font-black text-3xl sm:text-5xl text-white uppercase leading-[1.04]">
              ${business?.slogan || "¡SE PRENDIERON LAS COCINAS!"}
            </h2>
            <p class="text-sm text-roti-stone leading-relaxed">
              Roti Bombal combina rotisería tradicional con cocina de disco y plancha en San Rafael, Mendoza. Vacío al disco desmenuzado, 400 g de bife en lomos bestia, hamburguesas con papas fritas, sándwiches y platos de milanesa, chorilomo, pizzas y viandas diarias.
            </p>
            <div class="grid grid-cols-2 gap-6 pt-4 border-t border-white/10">
              <div>
                <p class="font-display font-bold text-lg text-roti-amber uppercase">Salsas de la casa</p>
                <p class="text-xs text-roti-stone mt-1">Lactonesa y barbacoa propias en nuestros lomos, burgers y milanesas.</p>
              </div>
              <div>
                <p class="font-display font-bold text-lg text-roti-greenGlow uppercase">Siempre con papas</p>
                <p class="text-xs text-roti-stone mt-1">Todos los lomos, hamburguesas y milanesas al plato incluyen papas fritas.</p>
              </div>
            </div>
          </div>

          <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${GALLERY_PHOTOS.map(
              (item) => html`
                <div key=${item.src} class="overflow-hidden bg-roti-void aspect-[4/3]">
                  <img
                    src=${item.src}
                    alt=${item.alt}
                    loading="lazy"
                    class="w-full h-full object-cover hover:scale-105 transition duration-500"
                  />
                </div>
              `
            )}
          </div>
        </div>

        <!-- Location, Schedule & Map -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-t border-white/10 pt-14">
          <div class="lg:col-span-5 space-y-6 flex flex-col justify-between">
            <div class="space-y-5">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
                  Ubicación y Horarios
                </p>
                <h3 class="font-display font-extrabold text-3xl text-white uppercase mt-1">
                  San Rafael, Mendoza
                </h3>
              </div>

              <div class="space-y-3.5 text-sm">
                <div class="flex items-start gap-3">
                  <span class="text-roti-amber mt-0.5"><${Icon} name="map-pin" className="w-4 h-4" /></span>
                  <div>
                    <p class="font-semibold text-white">${business?.address}</p>
                    <p class="text-xs text-roti-stone">${business?.address_note}</p>
                  </div>
                </div>
                <div class="flex items-start gap-3">
                  <span class="text-roti-greenGlow mt-0.5"><${Icon} name="phone" className="w-4 h-4" /></span>
                  <div>
                    <p class="font-semibold text-white">WhatsApp: ${business?.whatsapp}</p>
                    ${business?.phone
                      ? html`<p class="text-xs text-roti-stone">Tel. alternativo: ${business.phone}</p>`
                      : html`<p class="text-xs text-roti-stone">${business?.phone_note}</p>`}
                  </div>
                </div>
                <div class="flex items-start gap-3">
                  <span class="text-roti-amber mt-0.5"><${Icon} name="truck" className="w-4 h-4" /></span>
                  <div>
                    <p class="font-semibold text-white">
                      ${business?.pickup_enabled ? "Take Away" : ""}${business?.pickup_enabled && business?.delivery_enabled ? " · " : ""}${business?.delivery_enabled ? "Delivery" : ""}
                    </p>
                    <p class="text-xs text-roti-stone">
                      Pagos: ${(business?.payment_methods || []).join(" · ")}
                    </p>
                  </div>
                </div>
              </div>

              <div class="pt-4 border-t border-white/10">
                <p class="text-[11px] font-bold uppercase tracking-widest text-roti-stone mb-2.5">Horarios oficiales</p>
                <div class="divide-y divide-white/5 text-xs">
                  ${hours.map(
                    (h) => html`
                      <div key=${h.day} class="flex items-center justify-between py-1.5">
                        <span class="font-medium text-roti-cream">${h.day}</span>
                        <span class=${h.enabled ? "text-roti-amber font-semibold" : "text-roti-ember font-semibold"}>
                          ${h.enabled ? `${h.open} a ${h.close} hs` : "Cerrado"}
                        </span>
                      </div>
                    `
                  )}
                </div>
              </div>
            </div>

            <div class="flex flex-wrap gap-3 pt-2">
              <a
                href=${`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                class="flex-1 text-center py-3 px-4 rounded-md bg-roti-green hover:bg-roti-greenGlow text-white font-bold text-xs uppercase tracking-wider transition"
              >
                WhatsApp Directo
              </a>
              <a
                href=${business?.instagram_url || "https://www.instagram.com/roti.bombal/"}
                target="_blank"
                rel="noopener noreferrer"
                class="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-md border border-white/20 hover:border-roti-amber text-roti-cream font-bold text-xs uppercase tracking-wider transition"
              >
                <${Icon} name="instagram" className="w-3.5 h-3.5" />
                <span>@${business?.instagram || "roti.bombal"}</span>
              </a>
            </div>
          </div>

          <div class="lg:col-span-7 border border-white/10 bg-roti-void overflow-hidden flex flex-col">
            <div class="p-4 sm:p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 class="font-display font-bold text-lg text-white uppercase">Mapa del local</h4>
                <p class="text-xs text-roti-stone">GPS oficial: ${lat}, ${lng}</p>
              </div>
              <a
                href=${business?.google_maps_url || `https://www.google.com/maps/dir//${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-roti-amber hover:bg-amber-400 text-roti-void text-xs font-extrabold transition"
              >
                <span>Abrir en Google Maps</span>
                <${Icon} name="arrow-up-right" className="w-3.5 h-3.5" />
              </a>
            </div>
            <div class="flex-1 min-h-[320px] bg-roti-void">
              <iframe
                title="Mapa Roti Bombal San Rafael"
                class="w-full h-full min-h-[320px] border-0 opacity-90"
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
          <img src="/static/images/logo-rb.svg" alt="Roti Bombal" class="w-10 h-10 rounded-full" />
          <div>
            <p class="font-display font-extrabold text-lg text-white">ROTI BOMBAL</p>
            <p class="text-xs text-roti-stone">${business?.city || "San Rafael, Mendoza"} · ${business?.slogan}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-6 text-xs text-roti-stone">
          <a href="#menu" class="hover:text-roti-amber transition">La Carta</a>
          <a href="#personalizador" class="hover:text-roti-amber transition">Armar Burger</a>
          <a href="#seguimiento" class="hover:text-roti-amber transition">Seguimiento</a>
          <a href=${business?.instagram_url || "https://www.instagram.com/roti.bombal/"} target="_blank" rel="noopener noreferrer" class="hover:text-roti-amber transition">Instagram</a>
          <button onClick=${() => onNavigate("admin")} class="hover:text-roti-amber transition font-semibold">Admin</button>
        </div>

        <p class="text-xs text-roti-stone/70 text-center md:text-right">
          © ${new Date().getFullYear()} Roti Bombal · San Rafael, Mendoza.
        </p>
      </div>
    </footer>
  `;
}
