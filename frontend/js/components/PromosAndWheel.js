import { api } from "../api.js";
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
    <div class="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto select-none">
      <!-- Top Pointer -->
      <div class="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-roti-amber drop-shadow-lg"></div>

      <svg
        viewBox="0 0 300 300"
        class="w-full h-full rounded-full shadow-2xl border-4 border-roti-amber/60 wheel-rotor"
        style=${{ transform: `rotate(${rotation}deg)` }}
      >
        ${prizes.map((p, idx) => {
          const midAngle = idx * angle + angle / 2;
          return html`
            <g key=${p.id}>
              <path d=${arcPath(idx)} fill=${p.color || (idx % 2 === 0 ? "#0E6B2B" : "#260F07")} stroke="#FAF5EF" strokeOpacity="0.2" strokeWidth="1.5" />
              <text
                x="150"
                y="45"
                fill="#FAF5EF"
                fontSize="10.5"
                fontWeight="700"
                textAnchor="middle"
                transform=${`rotate(${midAngle} 150 150)`}
              >
                ${p.code}
              </text>
            </g>
          `;
        })}
        <circle cx="150" cy="150" r="24" fill="#180A05" stroke="#F5A623" strokeWidth="3" />
        <text x="150" y="155" fill="#F5A623" fontSize="13" fontWeight="900" textAnchor="middle">RB</text>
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

  const spotlightBurger =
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

  return html`
    <section id="promociones" class="py-14 sm:py-20 bg-roti-void border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span class="text-xs font-extrabold uppercase tracking-widest text-roti-amber">
              Destacados & Beneficios
            </span>
            <h2 class="font-display text-4xl sm:text-5xl text-white mt-1">
              PROMOCIONES Y ESPECIAL DE LA CASA
            </h2>
            <p class="text-sm text-roti-stone mt-1 max-w-2xl">
              La carta online oficial aún no publica descuentos ni cupones propios. Estas tarjetas funcionan como espacio promocional listo para editar, activar o desactivar desde el Panel Administrativo.
            </p>
          </div>
        </div>

        <!-- Featured Burger Highlight -->
        ${spotlightBurger &&
        html`
          <div class="rounded-3xl bg-gradient-to-br from-roti-card to-roti-espresso border border-roti-amber/30 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-2xl">
            <div class="lg:col-span-5 rounded-2xl overflow-hidden bg-roti-void h-60 sm:h-72">
              <img
                src=${spotlightBurger.image_url || "/static/images/burger-copada.webp"}
                alt=${spotlightBurger.title}
                loading="lazy"
                class="w-full h-full object-cover"
              />
            </div>
            <div class="lg:col-span-7 space-y-4">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-3 py-1 rounded-full bg-roti-amber text-roti-void text-xs font-black uppercase">
                  Hamburguesa Destacada
                </span>
                <span class="text-xs text-roti-stone">Seleccionada desde Admin</span>
              </div>
              <h3 class="font-display text-4xl sm:text-5xl text-white">${spotlightBurger.title}</h3>
              <p class="text-sm sm:text-base text-roti-stone leading-relaxed">${spotlightBurger.description}</p>
              <div class="flex flex-wrap items-center gap-4 pt-2">
                <span class="font-display text-4xl text-roti-amber">${formatARS(spotlightBurger.price)}</span>
                <button
                  onClick=${() =>
                    onAddToCart({
                      product_id: spotlightBurger.id,
                      title: spotlightBurger.title,
                      variant_name: "",
                      quantity: 1,
                      unit_price: spotlightBurger.price,
                      image_url: spotlightBurger.image_url,
                      customizations: [],
                      removed_ingredients: [],
                      notes: "",
                    })
                  }
                  class="px-6 py-3 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold text-sm transition"
                >
                  + Pedir destacada
                </button>
              </div>
            </div>
          </div>
        `}

        <!-- Promotions Grid -->
        ${promotions.length > 0 &&
        html`
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            ${promotions.map(
              (pr) => html`
                <div key=${pr.id} class="bg-roti-card border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="px-2.5 py-0.5 rounded-full bg-roti-amber/15 border border-roti-amber/30 text-roti-amber text-[11px] font-extrabold uppercase">
                        ${pr.badge || "PROMO"}
                      </span>
                      ${pr.is_demo &&
                      html`<span class="text-[10px] font-bold uppercase text-orange-300 bg-roti-ember/20 px-2 py-0.5 rounded">Demo Editable</span>`}
                    </div>
                    <h3 class="font-display text-2xl text-white">${pr.title}</h3>
                    <p class="text-sm font-semibold text-roti-cream">${pr.subtitle}</p>
                    <p class="text-xs text-roti-stone">${pr.description}</p>
                  </div>
                  ${pr.promo_code &&
                  html`
                    <button
                      onClick=${() => onApplyPromoCode(pr.promo_code)}
                      class="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-roti-amber hover:text-roti-void border border-white/15 text-xs font-extrabold uppercase tracking-wider text-roti-amber transition"
                    >
                      Aplicar cupón ${pr.promo_code}
                    </button>
                  `}
                </div>
              `
            )}
          </div>
        `}

        <!-- Optional Admin-Configurable Promotional Wheel -->
        ${wheelConfig?.enabled &&
        wheelPrizes?.length > 0 &&
        html`
          <div class="rounded-3xl bg-roti-card border border-white/15 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-5">
              <${WheelSVG} prizes=${wheelPrizes} rotation=${rotation} />
            </div>

            <div class="lg:col-span-7 space-y-4">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-3 py-1 rounded-full bg-roti-green/20 border border-roti-green/40 text-emerald-300 text-xs font-extrabold uppercase">
                  Beneficio Promocional · Sin Apuestas
                </span>
                ${wheelConfig.is_demo &&
                html`<span class="text-[11px] text-orange-300 bg-roti-ember/20 px-2.5 py-0.5 rounded-full font-bold">Configurable en Admin</span>`}
              </div>
              <h3 class="font-display text-3xl sm:text-4xl text-white">${wheelConfig.title || "Ruleta de Beneficios Roti"}</h3>
              <p class="text-sm text-roti-stone">${wheelConfig.subtitle}</p>
              <p class="text-xs text-roti-stone/80 border-l-2 border-roti-amber/40 pl-3">
                Condiciones: ${wheelConfig.terms} (Límite: ${wheelConfig.daily_limit_per_client || 1} giro por día por cliente).
              </p>

              <div class="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick=${handleSpin}
                  disabled=${spinning}
                  class="px-6 py-3.5 rounded-xl bg-roti-amber hover:bg-amber-400 disabled:opacity-50 text-roti-void font-extrabold text-sm transition active:scale-95"
                >
                  ${spinning ? "Girando..." : "Girar por mi beneficio"}
                </button>
              </div>

              ${spinError &&
              html`<p class="text-xs text-orange-300 font-semibold">${spinError}</p>`}

              ${spinResult &&
              html`
                <div class="p-4 rounded-2xl bg-roti-espresso border border-roti-green/50 flex flex-wrap items-center justify-between gap-3 animate-fade-up">
                  <div>
                    <p class="text-xs text-emerald-300 font-bold uppercase">Beneficio obtenido</p>
                    <p class="text-base font-bold text-white">${spinResult.label}</p>
                    <p class="text-xs text-roti-amber font-mono">Cupón: ${spinResult.code}</p>
                  </div>
                  <button
                    onClick=${() => onApplyPromoCode(spinResult.code)}
                    class="px-4 py-2 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white text-xs font-extrabold transition"
                  >
                    Usar en mi carrito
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
