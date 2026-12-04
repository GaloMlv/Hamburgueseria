import { Icon } from "../icons.js";
import { api } from "../api.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useState } = window.React;

const STEPS = [
  { key: "Pendiente", label: "Pedido recibido", desc: "Registrado y pendiente de confirmación" },
  { key: "En preparación", label: "En preparación", desc: "¡Se prendieron las cocinas!" },
  { key: "Listo", label: "Listo", desc: "Preparado para retirar o salir" },
  { key: "Entregado", label: "Entregado", desc: "Pedido completado" },
];

export function OrderTracker({ initialOrderId }) {
  const [queryId, setQueryId] = useState(initialOrderId || "RB-DEMO1");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchOrder = async (idToFetch) => {
    const clean = (idToFetch || queryId).trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.trackOrder(clean);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || "Pedido no encontrado.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId) {
      setQueryId(initialOrderId);
      fetchOrder(initialOrderId);
    }
  }, [initialOrderId]);

  useEffect(() => {
    if (!order || order.status === "Entregado") return;
    const timer = setInterval(() => {
      api.trackOrder(order.id).then((r) => setOrder(r.order)).catch(() => {});
    }, 12000);
    return () => clearInterval(timer);
  }, [order?.id, order?.status]);

  const currentIdx = order ? Math.max(0, STEPS.findIndex((s) => s.key === order.status)) : -1;

  return html`
    <section id="seguimiento" class="py-16 sm:py-24 bg-roti-void border-b border-white/10">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-greenGlow">
              06 · Seguimiento en Vivo
            </p>
            <h2 class="font-display font-extrabold text-3xl sm:text-5xl text-white uppercase mt-1">
              Estado de tu pedido
            </h2>
          </div>
          <p class="text-xs text-roti-stone">
            Ingresá tu código (ejemplo: <button onClick=${() => { setQueryId("RB-DEMO1"); fetchOrder("RB-DEMO1"); }} class="text-roti-amber font-bold underline">RB-DEMO1</button>)
          </p>
        </div>

        <form
          onSubmit=${(e) => {
            e.preventDefault();
            fetchOrder(queryId);
          }}
          class="flex flex-col sm:flex-row gap-3 max-w-xl"
        >
          <input
            type="text"
            value=${queryId}
            onInput=${(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="Ej: RB-DEMO1"
            class="flex-1 bg-roti-espresso border border-white/15 px-4 py-3 text-sm font-mono uppercase text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber rounded-md"
          />
          <button
            type="submit"
            disabled=${loading}
            class="px-6 py-3 rounded-md bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-xs uppercase tracking-wider transition"
          >
            ${loading ? "Buscando..." : "Consultar estado"}
          </button>
        </form>

        ${error &&
        html`
          <div class="p-4 border border-roti-ember/40 bg-roti-ember/10 text-xs text-orange-200">
            ${error}
          </div>
        `}

        ${order &&
        html`
          <div class="bg-roti-espresso border border-white/10 p-6 sm:p-8 space-y-8 animate-fade-up">
            <div class="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p class="text-[10px] text-roti-stone uppercase tracking-widest">Código de seguimiento</p>
                <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  ${order.id} · ${order.customer_name}
                </h3>
                <p class="text-xs text-roti-stone mt-1">
                  Modalidad: <span class="text-white font-semibold">${order.delivery_mode}</span> · Pago: <span class="text-white font-semibold">${order.payment_method}</span>
                </p>
              </div>
              <div class="text-right">
                <p class="font-display font-black text-3xl text-roti-amber">${formatARS(order.total)}</p>
                <button
                  onClick=${() => fetchOrder(order.id)}
                  class="inline-flex items-center gap-1 text-xs text-roti-greenGlow hover:underline mt-1"
                >
                  <${Icon} name="refresh" className="w-3 h-3" />
                  <span>Actualizar</span>
                </button>
              </div>
            </div>

            <!-- Horizontal Architectural Progress Line -->
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-6">
              ${STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return html`
                  <div
                    key=${st.key}
                    class=${`pt-3 border-t-2 transition ${
                      active
                        ? "border-roti-amber"
                        : done
                        ? "border-roti-green"
                        : "border-white/10 opacity-45"
                    }`}
                  >
                    <div class="flex items-center gap-2 mb-1">
                      <span class=${`text-[11px] font-bold uppercase tracking-widest ${active ? "text-roti-amber" : done ? "text-emerald-300" : "text-roti-stone"}`}>
                        0${idx + 1}
                      </span>
                      <span class="font-bold text-sm text-white">${st.label}</span>
                    </div>
                    <p class="text-xs text-roti-stone">${st.desc}</p>
                  </div>
                `;
              })}
            </div>

            <div class="space-y-2 pt-4 border-t border-white/10">
              <p class="text-[11px] font-bold uppercase tracking-widest text-roti-stone">Detalle del pedido</p>
              <div class="divide-y divide-white/5">
                ${(order.items || []).map(
                  (it, i) => html`
                    <div key=${i} class="flex justify-between py-2.5 text-sm">
                      <div>
                        <span class="font-semibold text-white">${it.quantity}x ${it.title}</span>
                        ${it.variant_name && html`<span class="text-roti-stone"> (${it.variant_name})</span>`}
                        ${it.customizations?.length > 0 &&
                        html`<p class="text-xs text-roti-amber">Con: ${it.customizations.join(", ")}</p>`}
                        ${it.removed_ingredients?.length > 0 &&
                        html`<p class="text-xs text-orange-300">Sin: ${it.removed_ingredients.join(", ")}</p>`}
                      </div>
                      <span class="font-semibold text-roti-cream">${formatARS(it.unit_price * it.quantity)}</span>
                    </div>
                  `
                )}
              </div>
            </div>
          </div>
        `}
      </div>
    </section>
  `;
}
