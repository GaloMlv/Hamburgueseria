import { api } from "../api.js";
import { Icon } from "../icons.js";
import { formatARS, getClientId, html } from "../utils.js";

const { useState } = window.React;

function WheelSVG({ prizes, rotation }) {
  const count = Math.max(1, prizes.length);
  const angle = 360 / count;

  const polar = (cx, cy, r, deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const arcPath = (idx) => {
    const start = idx * angle;
    const end = start + angle;
    const p1 = polar(150, 150, 142, end);
    const p2 = polar(150, 150, 142, start);
    const largeArc = angle > 180 ? 1 : 0;
    return `M 150 150 L ${p1.x} ${p1.y} A 142 142 0 ${largeArc} 0 ${p2.x} ${p2.y} Z`;
  };

  return html`
    <div class="relative w-56 h-56 sm:w-64 sm:h-64 mx-auto select-none">
      <div class="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-roti-amber"></div>
      <svg
        viewBox="0 0 300 300"
        class="w-full h-full rounded-full border-2 border-roti-amber/60 wheel-rotor"
        style=${{ transform: `rotate(${rotation}deg)` }}
      >
        ${prizes.map((p, idx) => {
          const midAngle = idx * angle + angle / 2;
          return html`
            <g key=${p.id}>
              <path d=${arcPath(idx)} fill=${p.color || (idx % 2 === 0 ? "#0E6B2B" : "#221814")} stroke="#FAF5EF" strokeOpacity="0.18" strokeWidth="1.2" />
              <text
                x="150"
                y="45"
                fill="#FAF5EF"
                fontSize="10"
                fontWeight="700"
                textAnchor="middle"
                transform=${`rotate(${midAngle} 150 150)`}
              >
                ${p.code}
              </text>
            </g>
          `;
        })}
        <circle cx="150" cy="150" r="22" fill="#111111" stroke="#F5A623" strokeWidth="2.5" />
        <text x="150" y="154" fill="#F5A623" fontSize="12" fontWeight="900" textAnchor="middle">RB</text>
      </svg>
    </div>
  `;
}

export function PromosAndWheel({
  promotions,
  products,
  featuredBurgerId,
  wheelConfig,
  wheelPrizes,
  onApplyPromoCode,
  onAddToCart,
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinResult, setSpinResult] = useState(null);
  const [spinError, setSpinError] = useState("");

  const spotlightProduct =
    products.find((p) => p.id === featuredBurgerId) ||
    products.find((p) => p.id === "ae1debc6") ||
    products[0];

  const handleSpin = async () => {
    if (spinning || !wheelPrizes?.length) return;
    setSpinError("");
    setSpinning(true);
    try {
      const res = await api.spinWheel(getClientId());
      const count = wheelPrizes.length;
      const sliceDeg = 360 / count;
      const targetSliceCenter = res.prize_index * sliceDeg + sliceDeg / 2;
      const extraSpins = 360 * 5;
      const finalDeg = rotation - (rotation % 360) + extraSpins + (360 - targetSliceCenter);
      setRotation(finalDeg);
      setTimeout(() => {
        setSpinning(false);
        setSpinResult(res.prize);
      }, 4300);
    } catch (err) {
      setSpinning(false);
      setSpinError(err.message);
      if (err.data?.last_prize) {
        setSpinResult({
          label: err.data.last_prize.prize_label,
          code: err.data.last_prize.promo_code,
        });
      }
    }
  };

  const spotlightPrice = spotlightProduct?.variants?.length
    ? spotlightProduct.variants[0].price
    : spotlightProduct?.price || 0;

  return html`
    <section id="promociones" class="bg-roti-espresso border-b border-white/10">
      <!-- Asymmetric Split Block (Inspired by Black Star contrast block) -->
      ${spotlightProduct &&
      html`
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <!-- Warm Amber Brand Accent Panel -->
          <div class="lg:col-span-5 bg-roti-amber text-roti-void p-8 sm:p-12 flex flex-col justify-between gap-6">
            <div class="space-y-3">
              <p class="text-[11px] font-extrabold uppercase tracking-[0.22em]">
                05 · Recomendado de la cocina
              </p>
              <h2 class="font-display font-black text-4xl sm:text-5xl leading-[1.02] uppercase">
                ${spotlightProduct.title}
              </h2>
              <p class="text-sm font-medium text-roti-void/80 leading-relaxed">
                ${spotlightProduct.description}
              </p>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-roti-void/20">
              <span class="font-display font-black text-3xl">${formatARS(spotlightPrice)}</span>
              <button
                onClick=${() =>
                  onAddToCart({
                    product_id: spotlightProduct.id,
                    title: spotlightProduct.title,
                    variant_name: spotlightProduct.variants?.[0]?.name || "",
                    quantity: 1,
                    unit_price: spotlightPrice,
                    image_url: spotlightProduct.image_url,
                    customizations: [],
                    removed_ingredients: [],
                    notes: "",
                  })
                }
                class="px-5 py-3 rounded-md bg-roti-void hover:bg-black text-white font-bold text-xs uppercase tracking-wider transition"
              >
                + Agregar al pedido
              </button>
            </div>
          </div>

          <!-- Large Dish Photograph -->
          <div class="lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] bg-roti-void overflow-hidden">
            <img
              src=${spotlightProduct.image_url || "/static/images/burger-copada.webp"}
              alt=${spotlightProduct.title}
              loading="lazy"
              class="w-full h-full object-cover"
            />
          </div>
        </div>
      `}

      <!-- Promotions List + Configurable Wheel -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-14">
        <div class="space-y-6">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-white/10 pb-4">
            <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-white uppercase">
              Espacio de Promociones
            </h3>
            <p class="text-xs text-roti-stone">
              La carta online oficial aún no publica cupones propios · Editables o desactivables desde /admin
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
            ${promotions.map(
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

        ${wheelConfig?.enabled &&
        wheelPrizes?.length > 0 &&
        html`
          <div class="border-t border-white/10 pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-5">
              <${WheelSVG} prizes=${wheelPrizes} rotation=${rotation} />
            </div>
            <div class="lg:col-span-7 space-y-4">
              <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-roti-amber">
                Beneficio promocional configurable · Límite ${wheelConfig.daily_limit_per_client || 1} por día
              </p>
              <h3 class="font-display font-extrabold text-3xl text-white uppercase">
                ${wheelConfig.title || "Ruleta de Beneficios Roti"}
              </h3>
              <p class="text-sm text-roti-stone">${wheelConfig.subtitle}</p>
              <p class="text-xs text-roti-stone/80 border-l-2 border-roti-amber pl-3">
                ${wheelConfig.terms}
              </p>
              <div class="pt-1">
                <button
                  onClick=${handleSpin}
                  disabled=${spinning}
                  class="px-6 py-3 rounded-md bg-roti-amber hover:bg-amber-400 disabled:opacity-50 text-roti-void font-extrabold text-xs uppercase tracking-wider transition"
                >
                  ${spinning ? "Girando..." : "Obtener código promocional"}
                </button>
              </div>
              ${spinError && html`<p class="text-xs text-orange-300 font-semibold">${spinError}</p>`}
              ${spinResult &&
              html`
                <div class="p-4 border border-roti-green/50 bg-roti-void flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="text-[11px] text-emerald-300 font-bold uppercase">Beneficio asignado</p>
                    <p class="text-sm font-bold text-white">${spinResult.label}</p>
                    <p class="text-xs text-roti-amber font-mono">Código: ${spinResult.code}</p>
                  </div>
                  <button
                    onClick=${() => onApplyPromoCode(spinResult.code)}
                    class="px-4 py-2 rounded-md bg-roti-green hover:bg-roti-greenGlow text-white text-xs font-bold transition"
                  >
                    Aplicar al pedido
                  </button>
                </div>
              `}
            </div>
          </div>
        `}
      </div>
    </section>
  `;
}
