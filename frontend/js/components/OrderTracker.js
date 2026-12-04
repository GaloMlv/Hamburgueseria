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

export function OrderStatusPanel({ initialOrderId }) {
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
    const target = initialOrderId || "RB-DEMO1";
    setQueryId(target);
    fetchOrder(target);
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
    <div class="space-y-5">
      <div class="space-y-1">
        <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-roti-greenGlow">
          Seguimiento en vivo
        </p>
        <h3 class="font-display font-extrabold text-2xl text-white uppercase">
          Estado de tu pedido
        </h3>
        <p class="text-xs text-roti-stone">
          Ingresá tu código de pedido o consultá el ejemplo
          ${" "}
          <button
            type="button"
            onClick=${() => {
              setQueryId("RB-DEMO1");
              fetchOrder("RB-DEMO1");
            }}
            class="text-roti-amber font-bold underline"
          >
            RB-DEMO1
          </button>
          .
        </p>
      </div>

      <form
        onSubmit=${(e) => {
          e.preventDefault();
          fetchOrder(queryId);
        }}
        class="flex gap-2"
      >
        <input
          type="text"
          value=${queryId}
          onInput=${(e) => setQueryId(e.target.value.toUpperCase())}
          placeholder="Ej: RB-DEMO1"
          class="flex-1 bg-roti-void border border-white/15 px-3 py-2.5 text-sm font-mono uppercase text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber rounded-md"
        />
        <button
          type="submit"
          disabled=${loading}
          class="px-4 py-2.5 rounded-md bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-xs uppercase tracking-wider transition"
        >
          ${loading ? "..." : "Consultar"}
        </button>
      </form>

      ${error &&
      html`
        <div class="p-3 border border-roti-ember/40 bg-roti-ember/10 text-xs text-orange-200">
          ${error}
        </div>
      `}

      ${order &&
      html`
        <div class="bg-roti-void border border-white/10 p-4 space-y-5 animate-fade-up">
          <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <p class="text-[10px] text-roti-stone uppercase tracking-widest">Código</p>
              <h4 class="font-display font-extrabold text-xl text-white">
                ${order.id} · ${order.customer_name}
              </h4>
              <p class="text-xs text-roti-stone mt-0.5">
                ${order.delivery_mode} · ${order.payment_method}
              </p>
            </div>
            <div class="text-right">
              <p class="font-display font-black text-2xl text-roti-amber">${formatARS(order.total)}</p>
              <button
                type="button"
                onClick=${() => fetchOrder(order.id)}
                class="inline-flex items-center gap-1 text-[11px] text-roti-greenGlow hover:underline mt-0.5"
              >
                <${Icon} name="refresh" className="w-3 h-3" />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          <div class="space-y-3">
            ${STEPS.map((st, idx) => {
              const done = idx <= currentIdx;
              const active = idx === currentIdx;
              return html`
                <div
                  key=${st.key}
                  class=${`pl-3 border-l-2 transition ${
                    active
                      ? "border-roti-amber"
                      : done
                      ? "border-roti-green"
                      : "border-white/10 opacity-45"
                  }`}
                >
                  <div class="flex items-center gap-2">
                    <span class=${`text-[10px] font-bold uppercase tracking-widest ${active ? "text-roti-amber" : done ? "text-emerald-300" : "text-roti-stone"}`}>
                      0${idx + 1}
                    </span>
                    <span class="font-bold text-xs text-white">${st.label}</span>
                  </div>
                  <p class="text-[11px] text-roti-stone">${st.desc}</p>
                </div>
              `;
            })}
          </div>

          <div class="space-y-1.5 pt-3 border-t border-white/10">
            <p class="text-[10px] font-bold uppercase tracking-widest text-roti-stone">Detalle del pedido</p>
            <div class="divide-y divide-white/5">
              ${(order.items || []).map(
                (it, i) => html`
                  <div key=${i} class="flex justify-between py-2 text-xs">
                    <div>
                      <span class="font-semibold text-white">${it.quantity}x ${it.title}</span>
                      ${it.variant_name && html`<span class="text-roti-stone"> (${it.variant_name})</span>`}
                      ${it.customizations?.length > 0 &&
                      html`<p class="text-[11px] text-roti-amber">Con: ${it.customizations.join(", ")}</p>`}
                      ${it.removed_ingredients?.length > 0 &&
                      html`<p class="text-[11px] text-orange-300">Sin: ${it.removed_ingredients.join(", ")}</p>`}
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
  `;
}
