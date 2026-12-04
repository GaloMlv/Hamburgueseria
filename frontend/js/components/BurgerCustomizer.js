import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useMemo, useState } = window.React;

const GROUP_ORDER = [
  { key: "pan", title: "1. Pan", hint: "Base artesanal" },
  { key: "medallon", title: "2. Medallones", hint: "Hasta 4 medallones a la plancha" },
  { key: "queso", title: "3. Quesos", hint: "Cheddar, Tivo gratinado o clásico" },
  { key: "ingrediente", title: "4. Frescos y eliminaciones", hint: "Activá o quitá ingredientes base" },
  { key: "salsa", title: "5. Salsas de la casa", hint: "Lactonesa, barbacoa y variantes" },
  { key: "adicional", title: "6. Adicionales", hint: "Panceta, huevo, jamón y extras" },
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
    const defaultBun =
      ingredients.find((i) => i.group_key === "pan" && i.is_default) ||
      ingredients.find((i) => i.group_key === "pan");
    if (defaultBun) counts[defaultBun.id] = 1;
    for (const ing of ingredients) {
      if (ing.group_key !== "pan" && ing.is_default) {
        counts[ing.id] = 1;
      }
    }
    return counts;
  };

  const [counts, setCounts] = useState(() => buildDefaultState());
  const [removedDefaults, setRemovedDefaults] = useState([]);
  const [notes, setNotes] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!ingredients || ingredients.length === 0) return;
    if (Object.keys(counts).length === 0) {
      setCounts(buildDefaultState());
    }
  }, [ingredients]);

  useEffect(() => {
    if (!presetBurger) return;
    const next = {};
    const defaultBun =
      ingredients.find((i) => i.group_key === "pan" && i.is_default) ||
      ingredients.find((i) => i.group_key === "pan");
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
    setCounts(buildDefaultState());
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

    const selectedBun =
      ingredients.find((i) => i.group_key === "pan" && (counts[i.id] || 0) > 0) ||
      ingredients.find((i) => i.group_key === "pan");
    const patty = ingredients.find((i) => i.group_key === "medallon");
    const pattyCount = patty ? Math.max(1, counts[patty.id] || 1) : 1;

    if (selectedBun) {
      price += Number(selectedBun.price || 0);
      list.push(selectedBun.name);
      layers.push({ id: `top-${selectedBun.id}`, key: selectedBun.layer_key, z: 40, label: selectedBun.name, marginBottom: "-10px" });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "salsa" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `s-${ing.id}`, key: ing.layer_key, z: 35, label: ing.name, marginBottom: "-8px" });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "ingrediente" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `v-${ing.id}`, key: ing.layer_key, z: 30, label: ing.name, marginBottom: "-10px" });
    }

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

    const remainingCheeses = [];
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
    for (let extraIdx = pattyCount; extraIdx < remainingCheeses.length; extraIdx++) {
      const ch = remainingCheeses[extraIdx];
      layers.push({ id: `ch-extra-${extraIdx}`, key: ch.layer_key, z: 22, label: ch.name, marginBottom: "-12px" });
    }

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
    <section id="personalizador" class="py-16 sm:py-24 bg-roti-espresso border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
              03 · Configurador de Hamburguesas
            </p>
            <h2 class="font-display font-extrabold text-3xl sm:text-5xl text-white uppercase mt-1">
              Armá tu Roti por capas
            </h2>
            <p class="text-sm text-roti-stone mt-2 max-w-2xl">
              Elegí pan, medallones, quesos, salsas de la casa o quitá ingredientes base. ${customizerConfig?.includes_fries !== false && "Incluye guarnición de papas fritas."} (Para Lomos y Milanesas podés personalizar exclusiones desde su ficha en La Carta).
            </p>
          </div>
          <button
            onClick=${handleReset}
            class="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2 border border-white/20 hover:border-roti-amber text-xs font-semibold uppercase tracking-wider text-roti-cream transition rounded-md"
          >
            <${Icon} name="refresh" className="w-3.5 h-3.5" />
            <span>Reiniciar hamburguesa</span>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <!-- Left Sticky Architectural Burger Stage -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div class="burger-stage border border-white/10 p-6 sm:p-8 space-y-6 bg-roti-void">
              <div class="flex items-center justify-between text-[11px] uppercase tracking-widest text-roti-stone">
                <span>Vista previa en vivo</span>
                <span class="text-roti-amber font-semibold">${visualLayers.length} capas</span>
              </div>

              <div class="min-h-[250px] sm:min-h-[330px] flex flex-col items-center justify-center py-4 px-4 overflow-hidden">
                <div class="w-full max-w-[270px] sm:max-w-[310px] flex flex-col items-center">
                  ${visualLayers.map(
                    (layer) => html`
                      <img
                        key=${layer.id}
                        src=${`/static/images/layers/${layer.key}.svg`}
                        alt=${layer.label}
                        title=${layer.label}
                        style=${{ zIndex: layer.z, marginBottom: layer.marginBottom }}
                        class="burger-layer-item w-full h-auto select-none"
                      />
                    `
                  )}
                </div>
              </div>

              <div class="pt-5 border-t border-white/10 space-y-4">
                <div class="flex items-baseline justify-between gap-3">
                  <div>
                    <p class="text-[10px] text-roti-stone uppercase tracking-widest">Total armado</p>
                    <h3 class="font-display font-bold text-xl sm:text-2xl text-white uppercase">
                      ${presetBurger ? `${baseName} · ${presetBurger.title}` : baseName}
                    </h3>
                  </div>
                  <p class="font-display font-black text-3xl text-roti-amber">${formatARS(totalPrice)}</p>
                </div>

                <div class="space-y-2">
                  <p class="text-[11px] font-semibold uppercase tracking-wider text-roti-stone">Composición:</p>
                  <p class="text-xs text-roti-cream leading-relaxed">
                    ${selectedList.join(" · ")}
                    ${removedDefaults.length > 0 && html` <span class="text-orange-300">· Sin ${removedDefaults.join(", Sin ")}</span>`}
                  </p>
                </div>

                <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    onClick=${handleAddCustom}
                    class=${`flex-1 py-3.5 px-5 rounded-md font-bold text-sm transition flex items-center justify-center gap-2 ${
                      justAdded
                        ? "bg-roti-green text-white"
                        : "bg-roti-amber hover:bg-amber-400 text-roti-void"
                    }`}
                  >
                    ${justAdded
                      ? html`<${Icon} name="check" className="w-4 h-4" /><span>Agregada al carrito</span>`
                      : html`<span>Agregar al carrito · ${formatARS(totalPrice)}</span>`}
                  </button>
                  <button
                    onClick=${handleReset}
                    class="py-3.5 px-4 rounded-md border border-white/15 hover:border-white/35 text-xs font-semibold text-roti-stone hover:text-white transition"
                  >
                    Reiniciar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Clean Divided Step Controls -->
          <div class="lg:col-span-7 divide-y divide-white/10">
            ${grouped.map(
              (group) => html`
                <div key=${group.key} class="py-6 first:pt-0 space-y-4">
                  <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 class="font-display font-bold text-lg sm:text-xl text-white uppercase">${group.title}</h3>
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
                            class=${`p-3.5 rounded-md border text-left transition flex items-center justify-between gap-2 ${
                              isActive
                                ? "border-roti-amber bg-roti-amber/10 text-white"
                                : "border-white/10 bg-roti-void/70 text-roti-stone hover:border-white/25"
                            }`}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-8 h-5 object-contain shrink-0" />
                              <span class="text-sm font-semibold truncate">${ing.name}</span>
                            </div>
                            <span class="text-xs font-bold text-roti-amber shrink-0">
                              ${ing.price > 0 ? `+${formatARS(ing.price)}` : "Incluido"}
                            </span>
                          </button>
                        `;
                      }

                      if (ing.max_qty > 1) {
                        return html`
                          <div
                            key=${ing.id}
                            class=${`p-3.5 rounded-md border transition flex items-center justify-between gap-2 ${
                              isActive
                                ? "border-roti-amber bg-roti-amber/10 text-white"
                                : "border-white/10 bg-roti-void/70 text-roti-stone"
                            }`}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-8 h-5 object-contain shrink-0" />
                              <div class="min-w-0">
                                <p class="text-sm font-semibold truncate">${ing.name}</p>
                                <p class="text-[11px] text-roti-amber">
                                  ${ing.group_key === "medallon"
                                    ? `1º incluido · Extra +${formatARS(ing.price)}`
                                    : ing.price > 0
                                    ? `+${formatARS(ing.price)} c/u`
                                    : "Sin cargo"}
                                </p>
                              </div>
                            </div>
                            <div class="inline-flex items-center border border-white/15 rounded-md bg-roti-void shrink-0">
                              <button
                                onClick=${() => setQty(ing, -1)}
                                class="px-2.5 py-1 text-sm font-bold text-roti-stone hover:text-white"
                                aria-label="Restar"
                              >
                                -
                              </button>
                              <span class="px-2 text-xs font-extrabold text-white">${qty}</span>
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
                          class=${`p-3.5 rounded-md border text-left transition flex items-center justify-between gap-2 ${
                            isActive
                              ? "border-roti-green bg-roti-green/10 text-white"
                              : ing.is_default
                              ? "border-roti-ember/40 bg-roti-ember/10 text-orange-200"
                              : "border-white/10 bg-roti-void/70 text-roti-stone hover:border-white/25"
                          }`}
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <img src=${`/static/images/layers/${ing.layer_key}.svg`} alt="" class="w-8 h-5 object-contain shrink-0" />
                            <div class="min-w-0">
                              <p class="text-sm font-semibold truncate">${ing.name}</p>
                              ${ing.is_default && !isActive && html`<p class="text-[10px] text-orange-300">Quitado (tocar para incluir)</p>`}
                            </div>
                          </div>
                          <div class="text-right shrink-0">
                            <span class="text-xs font-bold text-roti-amber block">
                              ${ing.price > 0 ? `+${formatARS(ing.price)}` : "Incluido"}
                            </span>
                            <span class=${`text-[10px] font-semibold uppercase ${isActive ? "text-emerald-300" : "text-roti-stone"}`}>
                              ${isActive ? "Incluido" : "+ Sumar"}
                            </span>
                          </div>
                        </button>
                      `;
                    })}
                  </div>
                </div>
              `
            )}

            <div class="pt-6 space-y-2">
              <label class="block text-[11px] font-bold uppercase tracking-widest text-roti-stone">
                Indicaciones especiales para la plancha
              </label>
              <input
                type="text"
                value=${notes}
                onInput=${(e) => setNotes(e.target.value)}
                placeholder="Ej: Pan bien dorado, salsas aparte, papas bien crocantes..."
                class="w-full rounded-md bg-roti-void border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
