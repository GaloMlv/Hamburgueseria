import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const ACTIVE_SECTION_ENABLED = true;

export function PromosAndWheel({
  promotions,
  onApplyPromoCode,
}) {
  const visiblePromos = (promotions || []).filter(
    (p) => !String(p.promo_code || "").toUpperCase().includes("RULETA")
  );
  if (!ACTIVE_SECTION_ENABLED || visiblePromos.length === 0) return null;

  return html`
    <section id="promociones" class="bg-roti-void border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-roti-amber">
              Códigos Promocionales
            </p>
            <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-white uppercase mt-1">
              Beneficios para usar en el carrito
            </h3>
          </div>
          <p class="text-xs text-roti-stone">
            Aplicá tu código promocional directamente al confirmar tu pedido en el carrito
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
          ${visiblePromos.map(
            (pr) => html`
              <div key=${pr.id} class="py-6 md:py-0 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-widest">
                    <span class="text-roti-amber">${pr.badge || "PROMO"}</span>
                    ${pr.is_demo && html`<span class="text-orange-300">Demo Editable</span>`}
                  </div>
                  <h4 class="font-display font-bold text-xl text-white">${pr.title}</h4>
                  <p class="text-xs text-roti-cream font-medium">${pr.subtitle}</p>
                  <p class="text-xs text-roti-stone">${pr.description}</p>
                </div>
                ${pr.promo_code &&
                html`
                  <button
                    onClick=${() => onApplyPromoCode(pr.promo_code)}
                    class="self-start inline-flex items-center gap-1.5 text-xs font-bold text-roti-amber hover:underline"
                  >
                    <span>Aplicar cupón ${pr.promo_code}</span>
                    <${Icon} name="arrow-right" className="w-3.5 h-3.5" />
                  </button>
                `}
              </div>
            `
          )}
        </div>
      </div>
    </section>
  `;
}
