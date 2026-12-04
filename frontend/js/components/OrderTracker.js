import { api } from "../api.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useState } = window.React;

const STEPS = [
  { key: "Pendiente", label: "Pedido recibido", desc: "Registrado y pendiente de confirmación" },
  { key: "En preparación", label: "En preparación", desc: "¡Se prendieron las cocinas!" },
  { key: "Listo", label: "Listo", desc: "Listo para retirar o salir en reparto" },
  { key: "Entregado", label: "Entregado", desc: "¡A disfrutar tu Roti!" },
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

  // Live refresh every 12 seconds when tracking an active order
  useEffect(() => {
    if (!order || order.status === "Entregado") return;
    const timer = setInterval(() => {
      api.trackOrder(order.id).then((r) => setOrder(r.order)).catch(() => {});
    }, 12000);
    return () => clearInterval(timer);
  }, [order?.id, order?.status]);

  const currentIdx = order ? Math.max(0, STEPS.findIndex((s) => s.key === order.status)) : -1;

  return html`
    <section id="seguimiento" class="py-14 sm:py-20 bg-roti-void border-b border-white/10">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div class="text-center space-y-2">
          <span class="text-xs font-extrabold uppercase tracking-widest text-roti-greenGlow">
            Estado en Tiempo Real
          </span>
          <h2 class="font-display text-4xl sm:text-5xl text-white">SEGUIMIENTO DE PEDIDO</h2>
          <p class="text-sm text-roti-stone">
            Ingresá tu identificador (ej: <button onClick=${() => { setQueryId("RB-DEMO1"); fetchOrder("RB-DEMO1"); }} class="text-roti-amber font-bold underline">RB-DEMO1</button>) para ver el estado actualizado desde nuestra cocina.
          </p>
        </div>

        <form
          onSubmit=${(e) => {
            e.preventDefault();
            fetchOrder(queryId);
          }}
          class="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
        >
          <input
            type="text"
            value=${queryId}
            onInput=${(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="Ej: RB-DEMO1"
            class="flex-1 rounded-2xl bg-roti-card border border-white/15 px-4 py-3.5 text-base font-mono uppercase text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
          />
          <button
            type="submit"
            disabled=${loading}
            class="px-7 py-3.5 rounded-2xl bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-sm transition"
          >
            ${loading ? "Buscando..." : "Consultar estado"}
          </button>
        </form>

        ${error &&
        html`
          <div class="max-w-xl mx-auto p-4 rounded-2xl bg-roti-ember/15 border border-roti-ember/40 text-center text-sm text-orange-200">
            ${error}
          </div>
        `}

        ${order &&
        html`
          <div class="bg-roti-card border border-white/15 rounded-3xl p-6 sm:p-8 space-y-8 animate-fade-up">
            <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p class="text-xs text-roti-stone uppercase tracking-wider">Pedido</p>
                <h3 class="font-display text-3xl text-white">${order.id} · ${order.customer_name}</h3>
                <p class="text-xs text-roti-stone mt-0.5">
                  Modalidad: <strong class="text-white">${order.delivery_mode}</strong> · Pago: <strong class="text-white">${order.payment_method}</strong>
                </p>
              </div>
              <div class="text-right">
                <p class="text-xs text-roti-stone">Total</p>
                <p class="font-display text-3xl text-roti-amber">${formatARS(order.total)}</p>
                <button onClick=${() => fetchOrder(order.id)} class="text-xs text-roti-greenGlow hover:underline mt-1">
                  ↻ Actualizar ahora
                </button>
              </div>
            </div>

            <!-- 4-Step Visual Progress Line -->
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 relative">
              ${STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return html`
                  <div
                    key=${st.key}
                    class=${`p-4 rounded-2xl border transition ${
                      active
                        ? "bg-roti-green/20 border-roti-greenGlow shadow-lg shadow-roti-green/15"
                        : done
                        ? "bg-roti-espresso border-roti-green/40"
                        : "bg-roti-void/50 border-white/10 opacity-55"
                    }`}
                  >
                    <div class="flex items-center gap-2.5 mb-2">
                      <span
                        class=${`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                          done ? "bg-roti-greenGlow text-white" : "bg-white/10 text-roti-stone"
                        }`}
                      >
                        ${done ? "✓" : idx + 1}
                      </span>
                      <span class="font-bold text-sm text-white">${st.label}</span>
                    </div>
                    <p class="text-xs text-roti-stone">${st.desc}</p>
                  </div>
                `;
              })}
            </div>

            <!-- Items Summary -->
            <div class="space-y-2 pt-2 border-t border-white/10">
              <p class="text-xs font-bold uppercase tracking-wider text-roti-stone">Detalle del pedido</p>
              <div class="space-y-2">
                ${(order.items || []).map(
                  (it, i) => html`
                    <div key=${i} class="flex justify-between text-sm bg-roti-espresso/60 px-3.5 py-2.5 rounded-xl">
                      <div>
                        <span class="font-bold text-white">${it.quantity}x ${it.title}</span>
                        ${it.variant_name && html`<span class="text-roti-stone"> (${it.variant_name})</span>`}
                        ${it.customizations?.length > 0 &&
                        html`<p class="text-xs text-roti-amber">Con: ${it.customizations.join(", ")}</p>`}
                        ${it.removed_ingredients?.length > 0 &&
                        html`<p class="text-xs text-orange-300">Sin: ${it.removed_ingredients.join(", ")}</p>`}
                      </div>
                      <span class="font-bold text-roti-cream">${formatARS(it.unit_price * it.quantity)}</span>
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
