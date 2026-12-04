// Shared formatting, HTML template tag, and WhatsApp message builder

export const html = window.htm.bind(window.React.createElement);

export function formatARS(amount) {
  const num = Number(amount || 0);
  return "$" + num.toLocaleString("es-AR");
}

export function getClientId() {
  const key = "roti_bombal_client_id";
  let cid = localStorage.getItem(key);
  if (!cid) {
    cid = "rb-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(key, cid);
  }
  return cid;
}

export function buildWhatsAppOrderUrl(order, business) {
  const rawPhone = String(business?.whatsapp || "+5492604099002").replace(/\D/g, "");
  const lines = [
    `🍔 *NUEVO PEDIDO — ${business?.name || "ROTI BOMBAL"}*`,
    `🆔 *Código de seguimiento:* ${order.id}`,
    `👤 *Cliente:* ${order.customer_name}`,
    `📞 *Teléfono:* ${order.customer_phone}`,
    `🛵 *Modalidad:* ${order.delivery_mode}${order.delivery_mode === "Delivery" ? `\n📍 *Dirección:* ${order.delivery_address}` : "\n🏪 *Retiro en:* " + (business?.address || "Zona Av. Bombal y San Juan, San Rafael")}`,
    `⏰ *Entrega:* ${order.schedule_type}${order.schedule_time ? ` (${order.schedule_time})` : ""}`,
    `💳 *Pago:* ${order.payment_method}`,
    "",
    "*DETALLE DEL PEDIDO:*",
  ];

  for (const item of order.items || []) {
    const variantTxt = item.variant_name ? ` (${item.variant_name})` : "";
    lines.push(`• *${item.quantity}x ${item.title}${variantTxt}* — ${formatARS(item.unit_price * item.quantity)}`);
    if (item.customizations?.length) {
      lines.push(`   ↳ Con: ${item.customizations.join(", ")}`);
    }
    if (item.removed_ingredients?.length) {
      lines.push(`   ↳ Sin: ${item.removed_ingredients.join(", ")}`);
    }
    if (item.notes) {
      lines.push(`   ↳ Nota: ${item.notes}`);
    }
  }

  lines.push("");
  lines.push(`Subtotal: ${formatARS(order.subtotal)}`);
  if (order.discount_amount > 0) {
    lines.push(`Descuento (${order.promo_code}): -${formatARS(order.discount_amount)}`);
  }
  if (order.delivery_mode === "Delivery") {
    lines.push(`Envío: ${order.delivery_fee > 0 ? formatARS(order.delivery_fee) : "A confirmar / $0"}`);
  }
  lines.push(`*TOTAL ESTIMADO: ${formatARS(order.total)}*`);
  if (order.observations) {
    lines.push(`📝 *Observaciones generales:* ${order.observations}`);
  }
  lines.push("");
  lines.push(`🔎 Seguimiento en vivo: ${window.location.origin}/?track=${order.id}#seguimiento`);
  lines.push("_Pedido pendiente de confirmación por el local._");

  return `https://wa.me/${rawPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
