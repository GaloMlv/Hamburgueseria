import { formatARS, html } from "../utils.js";

const { useEffect, useMemo, useState } = window.React;

const GROUP_ORDER = [
  { key: "pan", title: "1. Elegí el Pan", hint: "Base artesanal de tu burger" },
  { key: "medallon", title: "2. Cantidad de Medallones", hint: "Sumá hasta 4 medallones a la plancha" },
  { key: "queso", title: "3. Quesos", hint: "Podés sumar cheddar, Tivo o quitar queso" },
  { key: "ingrediente", title: "4. Ingredientes y Eliminaciones", hint: "Activá o quitá ingredientes base" },
  { key: "salsa", title: "5. Salsas de la Casa", hint: "Lactonesa, barbacoa o variantes" },
  { key: "adicional", title: "6. Adicionales Premium", hint: "Panceta, huevo, jamón y extras" },
];

export function BurgerCustomizer({
  ingredients,
  customizerConfig,
  presetBurger,
  onClearPreset,
  onAddToCart,
}) {
  const basePrice = Number(customizerConfig?.base_price ?? 7500);
  const baseName = customizerConfig?.base_name || "Roti Custom";

  const buildDefaultState = () => {
    const counts = {};
    const removedDefaults = [];
    const defaultBun = ingredients.find((i) => i.group_key === "pan" && i.is_default) || ingredients.find((i) => i.group_key === "pan");
    if (defaultBun) counts[defaultBun.id] = 1;
    for (const ing of ingredients) {
      if (ing.group_key !== "pan" && ing.is_default) {
        counts[ing.id] = 1;
      }
    }
    return { counts, removedDefaults };
  };

  const [counts, setCounts] = useState(() => buildDefaultState().counts);
  const [removedDefaults, setRemovedDefaults] = useState([]);
  const [notes, setNotes] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  // Sync if ingredients load asynchronously or presetBurger changes
  useEffect(() => {
    if (!ingredients || ingredients.length === 0) return;
    if (Object.keys(counts).length === 0) {
      setCounts(buildDefaultState().counts);
    }
  }, [ingredients]);

  useEffect(() => {
    if (!presetBurger) return;
    const next = {};
    const defaultBun = ingredients.find((i) => i.group_key === "pan" && i.is_default) || ingredients.find((i) => i.group_key === "pan");
    if (defaultBun) next[defaultBun.id] = 1;

    const desc = (presetBurger.description || "").toLowerCase();
    const pattyIng = ingredients.find((i) => i.group_key === "medallon");
    if (pattyIng) {
      if (desc.includes("tres medallones")) next[pattyIng.id] = 3;
      else if (desc.includes("dos medallones")) next[pattyIng.id] = 2;
      else next[pattyIng.id] = 1;
    }
    const mapMatches = [
      ["cheese-cheddar", desc.includes("triple cheddar") ? 3 : desc.includes("doble cheddar") ? 2 : desc.includes("cheddar") ? 1 : 0],
      ["cheese-clasico", desc.includes("queso") && !desc.includes("cheddar") ? 1 : 0],
      ["add-panceta", desc.includes("panceta") && !desc.includes("sin panceta") ? 1 : 0],
      ["add-huevo", desc.includes("doble huevo") ? 2 : desc.includes("huevo") ? 1 : 0],
      ["add-jamon", desc.includes("jamón") ? 1 : 0],
      ["ing-lechuga", desc.includes("lechuga") ? 1 : 0],
      ["ing-tomate", desc.includes("tomate") ? 1 : 0],
      ["ing-cebolla-caram", desc.includes("cebolla caramelizada") ? 1 : 0],
      ["ing-cebolla-cruda", desc.includes("cebolla cruda") ? 1 : 0],
      ["sauce-lactonesa", desc.includes("lactonesa") ? 1 : 0],
      ["sauce-bbq", desc.includes("barbacoa") ? 1 : 0],
    ];
    for (const [id, qty] of mapMatches) {
      if (qty > 0 && ingredients.some((i) => i.id === id)) {
        next[id] = qty;
      }
    }
    setCounts(next);
    setRemovedDefaults([]);
    setNotes(`Inspirada en ${presetBurger.title}`);
  }, [presetBurger, ingredients]);

  const handleReset = () => {
    setCounts(buildDefaultState().counts);
    setRemovedDefaults([]);
    setNotes("");
    if (onClearPreset) onClearPreset();
  };

  const selectBun = (bunId) => {
    setCounts((prev) => {
      const next = { ...prev };
      for (const ing of ingredients) {
        if (ing.group_key === "pan") delete next[ing.id];
      }
      next[bunId] = 1;
      return next;
    });
  };

  const setQty = (ing, deltaOrExact, isExact = false) => {
    setCounts((prev) => {
      const current = prev[ing.id] || 0;
      const target = isExact ? deltaOrExact : current + deltaOrExact;
      const minVal = ing.group_key === "medallon" ? 1 : 0;
      const clamped = Math.max(minVal, Math.min(ing.max_qty || 1, target));
      const next = { ...prev };
      if (clamped === 0) {
        delete next[ing.id];
        if (ing.is_default && ing.removable) {
          setRemovedDefaults((r) => (r.includes(ing.name) ? r : [...r, ing.name]));
        }
      } else {
        next[ing.id] = clamped;
        if (ing.is_default) {
          setRemovedDefaults((r) => r.filter((x) => x !== ing.name));
        }
      }
      return next;
    });
  };

  const toggleIngredient = (ing) => {
    const active = (counts[ing.id] || 0) > 0;
    setQty(ing, active ? 0 : 1, true);
  };

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((g) => ({
      ...g,
      items: ingredients.filter((i) => i.group_key === g.key),
    })).filter((g) => g.items.length > 0);
  }, [ingredients]);

  const { totalPrice, selectedList, visualLayers } = useMemo(() => {
    let price = basePrice;
    const list = [];
    const layers = [];

    const selectedBun = ingredients.find((i) => i.group_key === "pan" && (counts[i.id] || 0) > 0) || ingredients.find((i) => i.group_key === "pan");
    const patty = ingredients.find((i) => i.group_key === "medallon");
    const pattyCount = patty ? Math.max(1, counts[patty.id] || 1) : 1;

    if (selectedBun) {
      price += Number(selectedBun.price || 0);
      list.push(selectedBun.name);
      layers.push({ id: `top-${selectedBun.id}`, key: selectedBun.layer_key, z: 40, label: selectedBun.name, marginBottom: "-10px" });
    }

    // Sauces directly under top bun
    for (const ing of ingredients.filter((i) => i.group_key === "salsa" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `s-${ing.id}`, key: ing.layer_key, z: 35, label: ing.name, marginBottom: "-8px" });
    }

    // Fresh veggies
    for (const ing of ingredients.filter((i) => i.group_key === "ingrediente" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `v-${ing.id}`, key: ing.layer_key, z: 30, label: ing.name, marginBottom: "-10px" });
    }

    // Premium additions (bacon, egg, ham) except fries cheddar overlay
    for (const ing of ingredients.filter((i) => i.group_key === "adicional" && (counts[i.id] || 0) > 0)) {
      const q = counts[ing.id];
      price += q * Number(ing.price || 0);
      list.push(q > 1 ? `${q}x ${ing.name}` : ing.name);
      if (ing.layer_key !== "extra-fries-cheddar") {
        for (let k = 0; k < q; k++) {
          layers.push({ id: `a-${ing.id}-${k}`, key: ing.layer_key, z: 25, label: ing.name, marginBottom: "-10px" });
        }
      }
    }

    // Cheeses & Patties interleaved cleanly!
    const activeCheeses = ingredients.filter((i) => i.group_key === "queso" && (counts[i.id] || 0) > 0);
    for (const ch of activeCheeses) {
      const q = counts[ch.id];
      price += q * Number(ch.price || 0);
      list.push(q > 1 ? `${q}x ${ch.name}` : ch.name);
    }

    if (patty) {
      price += Math.max(0, pattyCount - 1) * Number(patty.price || 0);
      list.push(`${pattyCount}x ${patty.name}`);
    }

    // Interleave melted cheese over each patty for mouth-watering visual layering
    let remainingCheeses = [];
    for (const ch of activeCheeses) {
      for (let q = 0; q < counts[ch.id]; q++) remainingCheeses.push(ch);
    }

    for (let pIdx = 0; pIdx < pattyCount; pIdx++) {
      if (remainingCheeses[pIdx]) {
        const ch = remainingCheeses[pIdx];
        layers.push({ id: `ch-${ch.id}-${pIdx}`, key: ch.layer_key, z: 20 - pIdx * 2, label: ch.name, marginBottom: "-14px" });
      }
      layers.push({ id: `patty-${pIdx}`, key: "patty", z: 19 - pIdx * 2, label: "Medallón a la plancha", marginBottom: "-12px" });
    }
    // Any extra cheese layers beyond patty count
    for (let extraIdx = pattyCount; extraIdx < remainingCheeses.length; extraIdx++) {
      const ch = remainingCheeses[extraIdx];
      layers.push({ id: `ch-extra-${extraIdx}`, key: ch.layer_key, z: 22, label: ch.name, marginBottom: "-12px" });
    }

    // Bottom bun
    layers.push({ id: "bun-bottom", key: "bun-bottom", z: 1, label: "Base de pan tostado", marginBottom: "0px" });

    return { totalPrice: price, selectedList: list, visualLayers: layers };
  }, [ingredients, counts, basePrice]);

  const handleAddCustom = () => {
    const selectedIds = Object.keys(counts).filter((id) => counts[id] > 0);
    onAddToCart({
      product_id: "custom-roti",
      is_custom_burger: true,
      title: presetBurger ? `${baseName} (${presetBurger.title})` : baseName,
      variant_name: `${counts["patty-carne"] || 1} medallón(es) · Con papas fritas`,
      quantity: 1,
      unit_price: totalPrice,
      image_url: "/static/images/hero-burger.webp",
      ingredient_ids: selectedIds,
      ingredient_counts: counts,
      customizations: selectedList,
      removed_ingredients: removedDefaults,
      notes: notes.trim(),
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return html`
    <section id="personalizador" class="py-14 sm:py-20 bg-roti-void border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-roti-amber bg-roti-amber/10 border border-roti-amber/25 px-3 py-1 rounded-full">
              Configurador Interactivo por Capas
            </span>
            <h2 class="font-display text-4xl sm:text-6xl text-white mt-2">
              ARMÁ TU <span class="text-roti-amber">ROTI</span> A MEDIDA
            </h2>
            <p class="text-sm sm:text-base text-roti-stone mt-1 max-w-2xl">
              Elegí el pan, sumá medallones, combiná quesos, salsas de la casa o quitá lo que no quieras. Mirá cómo se arma tu burger capa por capa en tiempo real. ${customizerConfig?.includes_fries !== false && "Incluye papas fritas."}
            </p>
          </div>
          <button
            onClick=${handleReset}
            class="self-start md:self-auto px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider text-roti-cream transition"
          >
            ↺ Reiniciar hamburguesa
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left Sticky Visual Burger Stage & Summary -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div class="burger-stage bg-roti-card border border-white/15 rounded-3xl p-5 sm:p-7 shadow-2xl">
              <div class="flex items-center justify-between text-xs text-roti-stone mb-3">
                <span class="font-bold uppercase tracking-wider text-roti-amber">Vista previa en vivo</span>
                <span>${visualLayers.length} capas activas</span>
              </div>

              <!-- Visual Stacked Layers -->
              <div class="min-h-[260px] sm:min-h-[340px] flex flex-col items-center justify-center py-4 px-4 overflow-hidden">
                <div class="w-full max-w-[280px] sm:max-w-[320px] flex flex-col items-center">
                  ${visualLayers.map(
                    (layer) => html`
                      <img
                        key=${layer.id}
                        src=${`/static/images/layers/${layer.key}.svg`}
                        alt=${layer.label}
                        title=${layer.label}
                        style=${{ zIndex: layer.z, marginBottom: layer.marginBottom }}
                        class="burger-layer-item w-full h-auto select-none pointer-events-auto"
                      />
                    `
                  )}
                </div>
              </div>

              <!-- Price + Summary -->
              <div class="pt-4 border-t border-white/10 space-y-4">
                <div class="flex items-end justify-between">
                  <div>
                    <p class="text-xs text-roti-stone uppercase tracking-wider">Tu creación</p>
                    <h3 class="font-display text-2xl sm:text-3xl text-white">
                      ${presetBurger ? `${baseName} · ${presetBurger.title}` : baseName}
                    </h3>
                  </div>
                  <div class="text-right">
                    <p class="text-[11px] text-roti-stone uppercase">Precio final</p>
                    <p class="font-display text-4xl text-roti-amber">${formatARS(totalPrice)}</p>
                  </div>
                </div>

                <!-- Selected Ingredients Pills -->
                <div class="space-y-2">
                  <p class="text-xs font-bold uppercase tracking-wider text-roti-stone">Ingredientes seleccionados:</p>
                  <div class="flex flex-wrap gap-1.5">
                    ${selectedList.map(
                      (item) => html`
                        <span key=${item} class="px-2.5 py-1 rounded-lg bg-roti-void border border-white/10 text-xs font-medium text-roti-cream">
                          ${item}
                        </span>
                      `
                    )}
                    ${removedDefaults.map(
                      (rem) => html`
                        <span key=${rem} class="px-2.5 py-1 rounded-lg bg-roti-ember/20 border border-roti-ember/40 text-xs font-medium text-orange-200">
                          Sin ${rem}
                        </span>
                      `
                    )}
                  </div>
                </div>

                <!-- Actions -->
                <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    onClick=${handleAddCustom}
                    class=${`flex-1 py-3.5 px-5 rounded-2xl font-extrabold text-sm sm:text-base transition flex items-center justify-center gap-2 shadow-lg ${
                      justAdded
                        ? "bg-emerald-500 text-roti-void"
                        : "bg-roti-green hover:bg-roti-greenGlow text-white shadow-roti-green/25 active:scale-95"
                    }`}
                  >
                    <span>${justAdded ? "✓ ¡Agregada al carrito!" : `Agregar al carrito · ${formatARS(totalPrice)}`}</span>
                  </button>
                  <button
                    onClick=${handleReset}
                    class="py-3.5 px-4 rounded-2xl bg-roti-void hover:bg-white/10 border border-white/15 text-xs font-bold text-roti-stone hover:text-white transition"
                  >
                    Reiniciar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Builder Controls -->
          <div class="lg:col-span-7 space-y-5">
            ${grouped.map(
              (group) => html`
                <div key=${group.key} class="bg-roti-card border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 class="font-display text-2xl text-white tracking-wide">${group.title}</h3>
                    <span class="text-xs text-roti-stone">${group.hint}</span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${group.items.map((ing) => {
                      const qty = counts[ing.id] || 0;
                      const isActive = qty > 0;

                      if (group.key === "pan") {
                        return html`
                          <button
                            key=${ing.id}
                            onClick=${() => selectBun(ing.id)}
                            class=${`p-3.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                              isActive
                                ? "border-roti-amber bg-roti-amber/15 text-white"
                                : "border-white/10 bg-roti-espresso text-roti-stone hover:border-white/25"
                            }`}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-9 h-6 object-contain shrink-0" />
                              <span class="text-sm font-bold truncate">${ing.name}</span>
                            </div>
                            <span class="text-xs font-extrabold text-roti-amber shrink-0">
                              ${ing.price > 0 ? `+${formatARS(ing.price)}` : "Incluido"}
                            </span>
                          </button>
                        `;
                      }

                      if (ing.max_qty > 1) {
                        return html`
                          <div
                            key=${ing.id}
                            class=${`p-3.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                              isActive
                                ? "border-roti-amber bg-roti-amber/10 text-white"
                                : "border-white/10 bg-roti-espresso text-roti-stone"
                            }`}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-8 h-6 object-contain shrink-0" />
                              <div class="min-w-0">
                                <p class="text-sm font-bold truncate">${ing.name}</p>
                                <p class="text-[11px] text-roti-amber">
                                  ${ing.group_key === "medallon"
                                    ? `1º incluido · Extra +${formatARS(ing.price)}`
                                    : ing.price > 0
                                    ? `+${formatARS(ing.price)} c/u`
                                    : "Sin cargo"}
                                </p>
                              </div>
                            </div>
                            <div class="inline-flex items-center rounded-lg bg-roti-void border border-white/15 shrink-0">
                              <button
                                onClick=${() => setQty(ing, -1)}
                                class="px-2.5 py-1 text-sm font-bold text-roti-stone hover:text-white"
                                aria-label="Restar"
                              >
                                -
                              </button>
                              <span class="px-2 text-sm font-extrabold text-white">${qty}</span>
                              <button
                                onClick=${() => setQty(ing, 1)}
                                class="px-2.5 py-1 text-sm font-bold text-roti-amber hover:text-amber-300"
                                aria-label="Sumar"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        `;
                      }

                      return html`
                        <button
                          key=${ing.id}
                          onClick=${() => toggleIngredient(ing)}
                          class=${`p-3.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                            isActive
                              ? "border-roti-green bg-roti-green/15 text-white"
                              : ing.is_default
                              ? "border-roti-ember/40 bg-roti-ember/10 text-orange-200"
                              : "border-white/10 bg-roti-espresso text-roti-stone hover:border-white/25"
                          }`}
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-8 h-5 object-contain shrink-0" />
                            <div class="min-w-0">
                              <p class="text-sm font-bold truncate">${ing.name}</p>
                              ${ing.is_default && !isActive && html`<p class="text-[10px] text-orange-300">Eliminado (tocá para volver a incluir)</p>`}
                            </div>
                          </div>
                          <div class="text-right shrink-0">
                            <span class="text-xs font-extrabold text-roti-amber block">
                              ${ing.price > 0 ? `+${formatARS(ing.price)}` : "Incluido"}
                            </span>
                            <span class="text-[10px] font-bold uppercase ${isActive ? "text-emerald-300" : "text-roti-stone"}">
                              ${isActive ? "✓ Incluido" : "+ Sumar"}
                            </span>
                          </div>
                        </button>
                      `;
                    })}
                  </div>
                </div>
              `
            )}

            <!-- Customizer Notes -->
            <div class="bg-roti-card border border-white/10 rounded-2xl p-4 sm:p-5">
              <label class="block text-xs font-bold uppercase tracking-wider text-roti-stone mb-2">
                Indicaciones especiales para tu Roti personalizada
              </label>
              <input
                type="text"
                value=${notes}
                onInput=${(e) => setNotes(e.target.value)}
                placeholder="Ej: Pan bien dorado, salsas aparte, papas bien crocantes..."
                class="w-full rounded-xl bg-roti-espresso border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
