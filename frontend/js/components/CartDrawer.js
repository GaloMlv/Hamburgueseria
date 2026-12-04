import { api } from "../api.js";
import { Icon } from "../icons.js";
import { buildWhatsAppOrderUrl, formatARS, html } from "../utils.js";
import { OrderStatusPanel } from "./OrderTracker.js";

const { useEffect, useState } = window.React;

export function CartDrawer({
  open,
  onClose,
  activeTab = "cart",
  onChangeTab,
  trackOrderId,
  items,
  business,
  appliedPromoCode,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMode, setDeliveryMode] = useState("Delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [scheduleType, setScheduleType] = useState("Lo Antes Posible");
  const [scheduleTime, setScheduleTime] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Efectivo");
  const [observations, setObservations] = useState("");
  const [promoInput, setPromoInput] = useState(appliedPromoCode || "");
  const [promoState, setPromoState] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const subtotal = items.reduce((acc, it) => acc + Number(it.unit_price || 0) * Number(it.quantity || 1), 0);
  const deliveryFee = deliveryMode === "Delivery" ? Number(business?.delivery_fee || 0) : 0;
  const discount = promoState?.valid ? Number(promoState.discount_amount || 0) : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  useEffect(() => {
    if (appliedPromoCode) {
      setPromoInput(appliedPromoCode);
      validateCode(appliedPromoCode);
    }
  }, [appliedPromoCode, subtotal]);

  const validateCode = async (codeToCheck) => {
    const clean = (codeToCheck || promoInput).trim().toUpperCase();
    if (!clean) {
      setPromoState(null);
      return;
    }
    try {
      const res = await api.validatePromo(clean, subtotal);
      setPromoState(res);
    } catch (err) {
      setPromoState({ valid: false, discount_amount: 0, message: err.message });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_mode: deliveryMode,
        delivery_address: deliveryAddress,
        schedule_type: scheduleType,
        schedule_time: scheduleTime,
        payment_method: paymentMethod,
        observations,
        promo_code: promoState?.valid ? promoState.code : "",
        items,
      });
      setConfirmedOrder(res.order);
      onClearCart();
      if (onOrderCreated) onOrderCreated(res.order.id);
    } catch (err) {
      setError(err.message || "No pudimos registrar el pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return html`
    <div class="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm" onClick=${onClose}>
      <aside
        class="w-full max-w-lg bg-roti-espresso border-l border-white/15 h-full flex flex-col shadow-2xl"
        onClick=${(e) => e.stopPropagation()}
      >
        <div class="p-4 sm:p-5 border-b border-white/10 bg-roti-void space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <img src="/static/images/logo-rb.svg" alt="RB" class="w-8 h-8 rounded-full" />
              <div>
                <h2 class="font-display font-extrabold text-xl text-white uppercase">Tu Pedido</h2>
                <p class="text-[11px] text-roti-stone">${items.length} ítem(s) en carrito</p>
              </div>
            </div>
            <button
              onClick=${() => {
                setConfirmedOrder(null);
                onClose();
              }}
              class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              aria-label="Cerrar carrito"
            >
              <${Icon} name="x" className="w-4 h-4" />
            </button>
          </div>

          <div class="grid grid-cols-2 gap-1.5 bg-roti-espresso p-1 rounded-md border border-white/10">
            <button
              type="button"
              onClick=${() => onChangeTab && onChangeTab("cart")}
              class=${`py-2 px-3 rounded text-xs font-bold uppercase tracking-wider transition ${
                activeTab === "cart"
                  ? "bg-roti-amber text-roti-void"
                  : "text-roti-stone hover:text-white"
              }`}
            >
              Carrito (${items.length})
            </button>
            <button
              type="button"
              onClick=${() => onChangeTab && onChangeTab("tracking")}
              class=${`py-2 px-3 rounded text-xs font-bold uppercase tracking-wider transition ${
                activeTab === "tracking"
                  ? "bg-roti-green text-white"
                  : "text-roti-stone hover:text-white"
              }`}
            >
              Estado del pedido
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          ${activeTab === "tracking"
            ? html`<${OrderStatusPanel} initialOrderId=${trackOrderId || confirmedOrder?.id || "RB-DEMO1"} />`
            : confirmedOrder
            ? html`
                <div class="bg-roti-void border border-roti-green/50 p-6 space-y-5 text-center animate-fade-up">
                  <div class="w-12 h-12 rounded-full bg-roti-green/20 border border-roti-green text-emerald-300 flex items-center justify-center mx-auto">
                    <${Icon} name="check" className="w-6 h-6" />
                  </div>
                  <div class="space-y-1">
                    <span class="text-[11px] font-bold uppercase tracking-widest text-roti-amber">
                      Registrado · Pendiente de confirmación del local
                    </span>
                    <h3 class="font-display font-black text-3xl text-white">${confirmedOrder.id}</h3>
                    <p class="text-xs text-roti-stone leading-relaxed">
                      Tu pedido quedó guardado en nuestro sistema. Envialo por WhatsApp para que la cocina confirme disponibilidad y tiempo de entrega:
                    </p>
                  </div>

                  <div class="bg-roti-espresso p-4 text-left text-xs space-y-1.5 border border-white/10">
                    <p><strong class="text-roti-stone">Cliente:</strong> ${confirmedOrder.customer_name}</p>
                    <p><strong class="text-roti-stone">Modalidad:</strong> ${confirmedOrder.delivery_mode}</p>
                    ${confirmedOrder.delivery_address &&
                    html`<p><strong class="text-roti-stone">Dirección:</strong> ${confirmedOrder.delivery_address}</p>`}
                    <p><strong class="text-roti-stone">Total estimado:</strong> <span class="text-roti-amber font-bold">${formatARS(confirmedOrder.total)}</span></p>
                  </div>

                  <div class="space-y-2.5">
                    <a
                      href=${buildWhatsAppOrderUrl(confirmedOrder, business)}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="w-full py-3.5 px-5 rounded-md bg-roti-green hover:bg-roti-greenGlow text-white font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <${Icon} name="phone" className="w-4 h-4" />
                      <span>Enviar pedido por WhatsApp</span>
                    </a>
                    <button
                      onClick=${() => {
                        const trackId = confirmedOrder.id;
                        if (onOrderCreated) onOrderCreated(trackId);
                        if (onChangeTab) onChangeTab("tracking");
                      }}
                      class="w-full py-3 px-4 rounded-md border border-white/15 hover:border-roti-amber text-xs font-bold text-roti-amber transition"
                    >
                      Ver estado del pedido (${confirmedOrder.id})
                    </button>
                  </div>

                  <p class="text-[11px] text-roti-stone/80">
                    El pedido se considera confirmado recién cuando el local responde tu mensaje de WhatsApp.
                  </p>
                </div>
              `
            : items.length === 0
            ? html`
                <div class="text-center py-16 space-y-4">
                  <div class="w-12 h-12 rounded-full border border-white/15 text-roti-stone flex items-center justify-center mx-auto">
                    <${Icon} name="bag" className="w-5 h-5" />
                  </div>
                  <h3 class="font-display font-bold text-2xl text-white uppercase">Tu carrito está vacío</h3>
                  <p class="text-xs text-roti-stone max-w-xs mx-auto">
                    Elegí lomos, hamburguesas, milanesas, pizzas o empanadas de la carta oficial.
                  </p>
                  <button
                    onClick=${onClose}
                    class="px-5 py-2.5 rounded-md bg-roti-amber text-roti-void font-extrabold text-xs uppercase"
                  >
                    Ver la carta
                  </button>
                </div>
              `
            : html`
                <div class="divide-y divide-white/10">
                  ${items.map(
                    (it, idx) => html`
                      <div key=${idx} class="py-3.5 flex gap-3">
                        <img
                          src=${it.image_url || "/static/images/lomo-argentino.webp"}
                          alt=${it.title}
                          class="w-16 h-16 object-cover shrink-0 bg-roti-void"
                        />
                        <div class="flex-1 min-w-0 space-y-1">
                          <div class="flex items-start justify-between gap-2">
                            <h4 class="font-bold text-sm text-white leading-tight">
                              ${it.title} ${it.variant_name ? `(${it.variant_name})` : ""}
                            </h4>
                            <button
                              onClick=${() => onRemoveItem(idx)}
                              class="text-roti-stone hover:text-roti-ember"
                              title="Eliminar"
                            >
                              <${Icon} name="x" className="w-4 h-4" />
                            </button>
                          </div>

                          ${it.customizations?.length > 0 &&
                          html`<p class="text-[11px] text-roti-amber line-clamp-2">Con: ${it.customizations.join(", ")}</p>`}
                          ${it.removed_ingredients?.length > 0 &&
                          html`<p class="text-[11px] text-orange-300">Sin: ${it.removed_ingredients.join(", ")}</p>`}
                          ${it.notes &&
                          html`<p class="text-[11px] text-roti-stone italic">“${it.notes}”</p>`}

                          <div class="flex items-center justify-between pt-1.5">
                            <div class="inline-flex items-center border border-white/15 bg-roti-void rounded-md">
                              <button onClick=${() => onUpdateQty(idx, -1)} class="px-2.5 py-0.5 text-sm font-bold text-roti-stone hover:text-white">-</button>
                              <span class="px-2 text-xs font-extrabold text-white">${it.quantity}</span>
                              <button onClick=${() => onUpdateQty(idx, 1)} class="px-2.5 py-0.5 text-sm font-bold text-white">+</button>
                            </div>
                            <span class="font-display font-bold text-base text-roti-amber">
                              ${it.unit_price > 0 ? formatARS(it.unit_price * it.quantity) : "A confirmar"}
                            </span>
                          </div>
                        </div>
                      </div>
                    `
                  )}
                </div>

                <!-- Promo Code -->
                <div class="border border-white/10 bg-roti-void p-3.5 space-y-2">
                  <label class="block text-[10px] font-bold uppercase tracking-widest text-roti-stone">
                    Código promocional
                  </label>
                  <div class="flex gap-2">
                    <input
                      type="text"
                      value=${promoInput}
                      onInput=${(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Ej: ROTI12"
                      class="flex-1 rounded-md bg-roti-espresso border border-white/15 px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none focus:border-roti-amber"
                    />
                    <button
                      type="button"
                      onClick=${() => validateCode(promoInput)}
                      class="px-4 py-2 rounded-md bg-white/10 hover:bg-roti-amber hover:text-roti-void text-xs font-bold text-white transition"
                    >
                      Aplicar
                    </button>
                  </div>
                  ${promoState &&
                  html`
                    <p class=${`text-xs font-semibold ${promoState.valid ? "text-emerald-300" : "text-orange-300"}`}>
                      ${promoState.valid ? `${promoState.label}: -${formatARS(promoState.discount_amount)}` : promoState.message}
                    </p>
                  `}
                </div>

                <!-- Checkout Form -->
                <form id="checkout-form" onSubmit=${handleSubmit} class="space-y-4">
                  <h3 class="font-display font-bold text-lg text-white uppercase border-b border-white/10 pb-1.5">
                    Datos de entrega
                  </h3>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-semibold text-roti-stone mb-1">Nombre completo *</label>
                      <input
                        type="text"
                        required
                        value=${customerName}
                        onInput=${(e) => setCustomerName(e.target.value)}
                        placeholder="Tu nombre"
                        class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-roti-stone mb-1">Teléfono / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value=${customerPhone}
                        onInput=${(e) => setCustomerPhone(e.target.value)}
                        placeholder="Ej: 2604..."
                        class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                      />
                    </div>
                  </div>

                  <div>
                    <label class="block text-xs font-semibold text-roti-stone mb-1.5">Modalidad *</label>
                    <div class="grid grid-cols-2 gap-2.5">
                      ${["Delivery", "Take Away"].map(
                        (mode) => html`
                          <button
                            type="button"
                            key=${mode}
                            onClick=${() => setDeliveryMode(mode)}
                            class=${`p-3 rounded-md border text-left transition flex items-start gap-2.5 ${
                              deliveryMode === mode
                                ? "border-roti-amber bg-roti-amber/10 text-white"
                                : "border-white/10 bg-roti-void text-roti-stone"
                            }`}
                          >
                            <span class="mt-0.5 text-roti-amber">
                              <${Icon} name=${mode === "Delivery" ? "truck" : "store"} className="w-4 h-4" />
                            </span>
                            <div>
                              <p class="text-sm font-bold">${mode}</p>
                              <p class="text-[11px] opacity-80">
                                ${mode === "Delivery"
                                  ? business?.delivery_fee > 0
                                    ? `Envío ${formatARS(business.delivery_fee)}`
                                    : "Envío $0 / a confirmar"
                                  : "Retiro en local"}
                              </p>
                            </div>
                          </button>
                        `
                      )}
                    </div>
                  </div>

                  ${deliveryMode === "Delivery"
                    ? html`
                        <div>
                          <label class="block text-xs font-semibold text-roti-stone mb-1">Dirección completa en San Rafael *</label>
                          <input
                            type="text"
                            required
                            value=${deliveryAddress}
                            onInput=${(e) => setDeliveryAddress(e.target.value)}
                            placeholder="Calle, altura, piso/depto, referencias"
                            class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                          />
                        </div>
                      `
                    : html`
                        <div class="p-3 border border-roti-green/40 bg-roti-void text-xs space-y-1">
                          <p class="font-bold text-emerald-300">Retiro en Roti Bombal</p>
                          <p class="text-roti-cream">${business?.address}</p>
                          <p class="text-roti-stone">Horario: Lunes a Domingo de 09:30 a 00:00 hs</p>
                        </div>
                      `}

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-semibold text-roti-stone mb-1">¿Cuándo lo querés?</label>
                      <select
                        value=${scheduleType}
                        onChange=${(e) => setScheduleType(e.target.value)}
                        class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                      >
                        <option value="Lo Antes Posible">Lo Antes Posible</option>
                        <option value="En una fecha y hora">Programar horario</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-roti-stone mb-1">Forma de pago</label>
                      <select
                        value=${paymentMethod}
                        onChange=${(e) => setPaymentMethod(e.target.value)}
                        class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                      >
                        ${(business?.payment_methods || ["Efectivo", "Tarjeta de Débito", "Tarjeta de Crédito"]).map(
                          (pm) => html`<option key=${pm} value=${pm}>${pm}</option>`
                        )}
                      </select>
                    </div>
                  </div>

                  ${scheduleType === "En una fecha y hora" &&
                  html`
                    <div>
                      <label class="block text-xs font-semibold text-roti-stone mb-1">Horario deseado</label>
                      <input
                        type="text"
                        value=${scheduleTime}
                        onInput=${(e) => setScheduleTime(e.target.value)}
                        placeholder="Ej: Hoy 21:30 hs"
                        class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-roti-amber"
                      />
                    </div>
                  `}

                  <div>
                    <label class="block text-xs font-semibold text-roti-stone mb-1">Observaciones generales</label>
                    <textarea
                      rows="2"
                      value=${observations}
                      onInput=${(e) => setObservations(e.target.value)}
                      placeholder="Aclaraciones de entrega, timbre o aderezos..."
                      class="w-full rounded-md bg-roti-void border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-roti-amber"
                    ></textarea>
                  </div>

                  ${error &&
                  html`<p class="text-xs font-bold text-orange-300 bg-roti-ember/20 border border-roti-ember/40 p-2.5">${error}</p>`}
                </form>
              `}
        </div>

        ${activeTab === "cart" &&
        !confirmedOrder &&
        items.length > 0 &&
        html`
          <div class="p-4 sm:p-5 border-t border-white/10 bg-roti-void space-y-3">
            <div class="space-y-1 text-xs text-roti-stone">
              <div class="flex justify-between">
                <span>Subtotal</span>
                <span class="text-white font-semibold">${formatARS(subtotal)}</span>
              </div>
              ${discount > 0 &&
              html`
                <div class="flex justify-between text-emerald-300">
                  <span>Descuento (${promoState.code})</span>
                  <span>-${formatARS(discount)}</span>
                </div>
              `}
              ${deliveryMode === "Delivery" &&
              html`
                <div class="flex justify-between">
                  <span>Costo de envío</span>
                  <span>${deliveryFee > 0 ? formatARS(deliveryFee) : "$0 (según zona)"}</span>
                </div>
              `}
              <div class="flex justify-between items-baseline pt-2 border-t border-white/10">
                <span class="font-display font-bold text-lg text-white uppercase">Total</span>
                <span class="font-display font-black text-2xl text-roti-amber">${formatARS(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled=${submitting}
              class="w-full py-3.5 px-5 rounded-md bg-roti-amber hover:bg-amber-400 disabled:opacity-50 text-roti-void font-extrabold text-sm transition"
            >
              ${submitting ? "Registrando pedido..." : "Confirmar y abrir WhatsApp"}
            </button>
          </div>
        `}
      </aside>
    </div>
  `;
}
