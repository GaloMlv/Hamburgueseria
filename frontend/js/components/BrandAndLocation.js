import { Icon } from "../icons.js";
import { html } from "../utils.js";

export function BrandAndLocation({ business }) {
  const hours = business?.hours || [];
  const lat = business?.latitude ?? -34.612576;
  const lng = business?.longitude ?? -68.329232;
  const waDigits = String(business?.whatsapp || "+5492604099002").replace(/\D/g, "");
  const osmBbox = `${(lng - 0.008).toFixed(5)}%2C${(lat - 0.005).toFixed(5)}%2C${(lng + 0.008).toFixed(5)}%2C${(lat + 0.005).toFixed(5)}`;

  return html`
    <section id="local" class="py-16 sm:py-24 bg-roti-espresso border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Location, Schedule & Map -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div class="lg:col-span-5 space-y-6 flex flex-col justify-between">
            <div class="space-y-5">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
                  05 · Ubicación y Horarios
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

export function Footer({ business, onNavigate, onOpenOrderTracking }) {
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
          <a href="#personalizador" class="hover:text-roti-amber transition">Armar Burger / Lomo</a>
          <a href="#recomendador" class="hover:text-roti-amber transition">¿No sabes qué pedir?</a>
          <button onClick=${onOpenOrderTracking} class="hover:text-roti-amber transition">Estado de pedido</button>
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
