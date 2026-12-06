import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useEffect, useMemo, useRef, useState } = window.React;

const IMAGE_CACHE = new Map();

function loadLayerImage(key) {
  const src = `/static/images/layers/${key}.png`;
  if (IMAGE_CACHE.has(src)) return IMAGE_CACHE.get(src);
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  IMAGE_CACHE.set(src, promise);
  return promise;
}

function getLayerGeometry(key) {
  if (key === "bun-bottom") return { wRatio: 0.96, stepRatio: 0.70 };
  if (key === "lomo-bun-bottom") return { wRatio: 0.98, stepRatio: 0.68 };
  if (key === "patty" || key === "lomo-vacio") return { wRatio: 0.98, stepRatio: 0.62 };
  if (key === "lomo-bife") return { wRatio: 0.98, stepRatio: 0.60 };
  if (key.includes("cheddar") || key.includes("cheese")) return { wRatio: 1.00, stepRatio: 0.34 };
  if (key === "ham") return { wRatio: 0.92, stepRatio: 0.56 };
  if (key === "bacon" || key === "adicional-generic") return { wRatio: 0.95, stepRatio: 0.52 };
  if (key === "egg") return { wRatio: 0.86, stepRatio: 0.56 };
  if (key === "lettuce") return { wRatio: 1.01, stepRatio: 0.46 };
  if (key === "pickles") return { wRatio: 0.80, stepRatio: 0.50 };
  if (key === "tomato") return { wRatio: 0.92, stepRatio: 0.46 };
  if (key.includes("onion")) return { wRatio: 0.86, stepRatio: 0.44 };
  if (key.includes("sauce")) return { wRatio: 0.66, stepRatio: 0.50 };
  if (key === "lomo-bun-top" || key.includes("bun")) return { wRatio: 1.00, stepRatio: 0.92 };
  return { wRatio: 0.92, stepRatio: 0.52 };
}

function StudioStackCanvas({ layers, mode, lomoSize }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const drawAll = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ordered = [...layers].reverse();
      const imgs = await Promise.all(ordered.map((l) => loadLayerImage(l.key)));
      if (cancelled || !canvasRef.current) return;

      const W = 400;
      const baseW = mode === "lomo" ? (lomoSize === "compartir" ? 320 : 295) : 230;

      const items = [];
      let totalStackH = 0;
      ordered.forEach((layer, idx) => {
        const img = imgs[idx];
        if (!img || !img.naturalWidth) return;
        const geo = getLayerGeometry(layer.key);
        const tw = Math.round(baseW * geo.wRatio);
        const th = Math.max(8, Math.round(img.naturalHeight * (tw / img.naturalWidth)));
        const step = Math.round(th * geo.stepRatio);
        items.push({ img, tw, th, step });
        totalStackH += idx === ordered.length - 1 ? th : step;
      });

      const padY = 18;
      const maxCanvasH = 290;
      const fitScale = totalStackH > maxCanvasH - padY * 2 ? (maxCanvasH - padY * 2) / totalStackH : 1.0;
      const H = Math.max(195, Math.min(300, Math.round(totalStackH * fitScale + padY * 2)));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.aspectRatio = `${W} / ${H}`;

      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const groundY = H - padY;
      ctx.save();
      const groundGrad = ctx.createRadialGradient(W / 2, groundY, 8, W / 2, groundY, baseW * 0.58 * fitScale);
      groundGrad.addColorStop(0, "rgba(0,0,0,0.85)");
      groundGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, groundY - 2, baseW * 0.54 * fitScale, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      let curBottomY = groundY - 4;
      for (const it of items) {
        const dw = Math.round(it.tw * fitScale);
        const dh = Math.round(it.th * fitScale);
        const dx = Math.round((W - dw) / 2);
        const dy = Math.round(curBottomY - dh);

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(it.img, dx, dy, dw, dh);
        ctx.restore();

        curBottomY -= Math.round(it.step * fitScale);
      }
    };
    drawAll();
    return () => {
      cancelled = true;
    };
  }, [layers, mode, lomoSize]);

  return html`
    <canvas
      ref=${canvasRef}
      aria-label=${mode === "lomo" ? "Vista previa dinámica de Tu Lomo" : "Vista previa dinámica de Tu Hamburguesa"}
      class="w-full h-auto max-h-[120px] sm:max-h-[150px] object-contain block mx-auto"
    ></canvas>
  `;
}

export function BurgerCustomizer({
  ingredients,
  customizerConfig,
  presetBurger,
  onClearPreset,
  onAddToCart,
}) {
  const burgerBasePrice = Number(customizerConfig?.base_price ?? 7500);
  const burgerBaseName = customizerConfig?.base_name || "Roti Custom";
  const lomoBasePrice = Number(customizerConfig?.lomo_base_price ?? 15500);
  const lomoBaseName = customizerConfig?.lomo_base_name || "Lomo Roti Custom";
  const lomoShareExtra = Number(customizerConfig?.lomo_share_extra ?? 10000);

  const [mode, setMode] = useState("burger"); // "burger" | "lomo"
  const [lomoSize, setLomoSize] = useState("individual"); // "individual" | "compartir"
  const [activeCategoryKey, setActiveCategoryKey] = useState("pan");

  const buildDefaultState = (targetMode = mode) => {
    const counts = {};
    if (targetMode === "lomo") {
      const lomoPan = ingredients.find((i) => i.group_key === "lomo_pan" && i.enabled !== false);
      const lomoMeat =
        ingredients.find((i) => i.group_key === "lomo_carne" && i.is_default && i.enabled !== false) ||
        ingredients.find((i) => i.group_key === "lomo_carne" && i.enabled !== false);
      if (lomoPan) counts[lomoPan.id] = 1;
      if (lomoMeat) counts[lomoMeat.id] = 1;
    } else {
      const defaultBun =
        ingredients.find((i) => i.group_key === "pan" && i.is_default && i.enabled !== false) ||
        ingredients.find((i) => i.group_key === "pan" && i.enabled !== false);
      if (defaultBun) counts[defaultBun.id] = 1;
    }
    for (const ing of ingredients) {
      if (ing.enabled === false) continue;
      if (!["pan", "lomo_pan", "lomo_carne"].includes(ing.group_key) && ing.is_default) {
        counts[ing.id] = 1;
      }
    }
    return counts;
  };

  const [counts, setCounts] = useState(() => buildDefaultState("burger"));
  const [removedDefaults, setRemovedDefaults] = useState([]);
  const [notes, setNotes] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!ingredients || ingredients.length === 0) return;
    if (Object.keys(counts).length === 0) {
      setCounts(buildDefaultState(mode));
    }
  }, [ingredients]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setActiveCategoryKey(nextMode === "lomo" ? "lomo_pan" : "pan");
    setLomoSize("individual");
    setCounts(buildDefaultState(nextMode));
    setRemovedDefaults([]);
    setNotes("");
    if (onClearPreset) onClearPreset();
  };

  useEffect(() => {
    if (!presetBurger) return;
    const isLomo = (presetBurger.title || "").toLowerCase().includes("lomo");
    const targetMode = isLomo ? "lomo" : "burger";
    setMode(targetMode);
    setActiveCategoryKey(isLomo ? "lomo_carne" : "pan");
    const next = {};

    const desc = (presetBurger.description || "").toLowerCase();
    if (isLomo) {
      const lomoPan = ingredients.find((i) => i.group_key === "lomo_pan");
      if (lomoPan) next[lomoPan.id] = 1;
      const bife = ingredients.find((i) => i.id === "lomo-carne-bife");
      const vacio = ingredients.find((i) => i.id === "lomo-carne-vacio");
      if (desc.includes("bife") && bife) next[bife.id] = 1;
      else if (vacio) next[vacio.id] = 1;
    } else {
      const defaultBun =
        ingredients.find((i) => i.group_key === "pan" && i.is_default) ||
        ingredients.find((i) => i.group_key === "pan");
      if (defaultBun) next[defaultBun.id] = 1;
      const pattyIng = ingredients.find((i) => i.group_key === "medallon");
      if (pattyIng) {
        if (desc.includes("tres medallones")) next[pattyIng.id] = 3;
        else if (desc.includes("dos medallones")) next[pattyIng.id] = 2;
        else next[pattyIng.id] = 1;
      }
    }

    const mapMatches = [
      ["cheese-cheddar", desc.includes("triple cheddar") ? 3 : desc.includes("doble cheddar") ? 2 : desc.includes("cheddar") ? 1 : 0],
      ["cheese-tivo", desc.includes("tivo") ? 1 : 0],
      ["cheese-clasico", desc.includes("queso") && !desc.includes("cheddar") && !desc.includes("tivo") ? 1 : 0],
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
    setNotes(`Inspirado en ${presetBurger.title}`);
  }, [presetBurger, ingredients]);

  const handleReset = () => {
    setLomoSize("individual");
    setCounts(buildDefaultState(mode));
    setRemovedDefaults([]);
    setNotes("");
    if (onClearPreset) onClearPreset();
  };

  const selectSingleInGroup = (groupKey, itemId) => {
    setCounts((prev) => {
      const next = { ...prev };
      for (const ing of ingredients) {
        if (ing.group_key === groupKey) delete next[ing.id];
      }
      next[itemId] = 1;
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

  const sidebarCategories = useMemo(() => {
    const spec =
      mode === "lomo"
        ? [
            { key: "lomo_pan", label: "Pan", prompt: "Seleccioná el pan", icon: "lomo-bun-top" },
            { key: "lomo_carne", label: "Carne", prompt: "¿Qué carne y tamaño preferís?", icon: "lomo-bife" },
            { key: "queso", label: "Quesos", prompt: "Elegí los quesos", icon: "cheddar" },
            { key: "ingrediente", label: "Ingredientes", prompt: "Frescos y eliminaciones", icon: "lettuce" },
            { key: "salsa", label: "Salsas", prompt: "Salsas de la casa", icon: "sauce-lactonesa" },
            { key: "adicional", label: "Extras", prompt: "Sumá adicionales", icon: "bacon" },
          ]
        : [
            { key: "pan", label: "Pan", prompt: "Seleccioná el pan", icon: "bun-brioche" },
            { key: "medallon", label: "Medallones", prompt: "¿Cuántos medallones querés?", icon: "patty" },
            { key: "queso", label: "Quesos", prompt: "Elegí los quesos", icon: "cheddar" },
            { key: "ingrediente", label: "Ingredientes", prompt: "Frescos y eliminaciones", icon: "lettuce" },
            { key: "salsa", label: "Salsas", prompt: "Salsas de la casa", icon: "sauce-lactonesa" },
            { key: "adicional", label: "Extras", prompt: "Sumá adicionales", icon: "bacon" },
          ];
    return spec
      .map((s) => ({
        ...s,
        items: ingredients.filter((i) => i.group_key === s.key && i.enabled !== false),
      }))
      .filter((s) => s.items.length > 0);
  }, [ingredients, mode]);

  useEffect(() => {
    if (sidebarCategories.length > 0 && !sidebarCategories.some((c) => c.key === activeCategoryKey)) {
      setActiveCategoryKey(sidebarCategories[0].key);
    }
  }, [sidebarCategories, activeCategoryKey]);

  const activeCategory = sidebarCategories.find((c) => c.key === activeCategoryKey) || sidebarCategories[0];

  const { totalPrice, selectedList, visualLayers } = useMemo(() => {
    let price =
      mode === "lomo"
        ? lomoBasePrice + (lomoSize === "compartir" ? lomoShareExtra : 0)
        : burgerBasePrice;
    const list = [];
    const layers = [];

    if (mode === "lomo") {
      list.push(lomoSize === "compartir" ? "Para compartir (2/3 personas)" : "Individual");
      const lomoPan =
        ingredients.find((i) => i.group_key === "lomo_pan" && (counts[i.id] || 0) > 0) ||
        ingredients.find((i) => i.group_key === "lomo_pan");
      if (lomoPan) {
        price += Number(lomoPan.price || 0);
        list.push(lomoPan.name);
      } else {
        list.push("Pan artesanal de Lomo");
      }
      layers.push({ id: "lomo-top", key: "lomo-bun-top", z: 40, label: lomoPan?.name || "Pan artesanal de Lomo" });
    } else {
      const selectedBun =
        ingredients.find((i) => i.group_key === "pan" && (counts[i.id] || 0) > 0) ||
        ingredients.find((i) => i.group_key === "pan");
      if (selectedBun) {
        price += Number(selectedBun.price || 0);
        list.push(selectedBun.name);
        layers.push({ id: `top-${selectedBun.id}`, key: selectedBun.layer_key, z: 40, label: selectedBun.name });
      }
    }

    for (const ing of ingredients.filter((i) => i.group_key === "salsa" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `s-${ing.id}`, key: ing.layer_key, z: 35, label: ing.name });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "ingrediente" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `v-${ing.id}`, key: ing.layer_key, z: 30, label: ing.name });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "adicional" && (counts[i.id] || 0) > 0)) {
      const q = counts[ing.id];
      price += q * Number(ing.price || 0);
      list.push(q > 1 ? `${q}x ${ing.name}` : ing.name);
      if (ing.layer_key !== "extra-fries-cheddar") {
        for (let k = 0; k < q; k++) {
          layers.push({ id: `a-${ing.id}-${k}`, key: ing.layer_key, z: 25, label: ing.name });
        }
      }
    }

    const activeCheeses = ingredients.filter((i) => i.group_key === "queso" && (counts[i.id] || 0) > 0);
    for (const ch of activeCheeses) {
      const q = counts[ch.id];
      price += q * Number(ch.price || 0);
      list.push(q > 1 ? `${q}x ${ch.name}` : ch.name);
    }

    if (mode === "lomo") {
      const lomoMeat =
        ingredients.find((i) => i.group_key === "lomo_carne" && (counts[i.id] || 0) > 0) ||
        ingredients.find((i) => i.group_key === "lomo_carne");
      if (activeCheeses[0]) {
        layers.push({ id: "lomo-ch-0", key: activeCheeses[0].layer_key, z: 21, label: activeCheeses[0].name });
      }
      if (lomoMeat) {
        price += Number(lomoMeat.price || 0);
        list.push(lomoMeat.name);
        layers.push({ id: `lm-${lomoMeat.id}`, key: lomoMeat.layer_key, z: 18, label: lomoMeat.name });
      }
      layers.push({ id: "lomo-bottom", key: "lomo-bun-bottom", z: 1, label: "Base de pan de Lomo" });
    } else {
      const patty = ingredients.find((i) => i.group_key === "medallon");
      const pattyCount = patty ? Math.max(1, counts[patty.id] || 1) : 1;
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
          layers.push({ id: `ch-${ch.id}-${pIdx}`, key: ch.layer_key, z: 20 - pIdx * 2, label: ch.name });
        }
        layers.push({ id: `patty-${pIdx}`, key: "patty", z: 19 - pIdx * 2, label: "Medallón a la plancha" });
      }
      for (let extraIdx = pattyCount; extraIdx < remainingCheeses.length; extraIdx++) {
        const ch = remainingCheeses[extraIdx];
        layers.push({ id: `ch-extra-${extraIdx}`, key: ch.layer_key, z: 22, label: ch.name });
      }
      layers.push({ id: "bun-bottom", key: "bun-bottom", z: 1, label: "Base de pan tostado" });
    }

    return { totalPrice: price, selectedList: list, visualLayers: layers };
  }, [ingredients, counts, mode, lomoSize, burgerBasePrice, lomoBasePrice, lomoShareExtra]);

  const heroImage =
    mode === "lomo"
      ? (counts["lomo-carne-bife"] || 0) > 0
        ? "/static/images/lomo-bife-studio.webp"
        : "/static/images/lomo-argentino.webp"
      : (counts["patty-carne"] || 1) >= 2 || (counts["add-panceta"] || 0) > 0
      ? "/static/images/burger-copada.webp"
      : "/static/images/hero-burger.webp";

  const handleAddCustom = () => {
    const selectedIds = Object.keys(counts).filter((id) => counts[id] > 0);
    const title =
      mode === "lomo"
        ? presetBurger && (presetBurger.title || "").toLowerCase().includes("lomo")
          ? `${lomoBaseName} (${presetBurger.title})`
          : lomoBaseName
        : presetBurger && !(presetBurger.title || "").toLowerCase().includes("lomo")
        ? `${burgerBaseName} (${presetBurger.title})`
        : burgerBaseName;

    onAddToCart({
      product_id: mode === "lomo" ? "custom-lomo" : "custom-roti",
      is_custom_burger: true,
      custom_mode: mode,
      lomo_size: mode === "lomo" ? lomoSize : undefined,
      title,
      variant_name:
        mode === "lomo"
          ? `${lomoSize === "compartir" ? "Para compartir (2/3 personas)" : "Individual"} · Con papas fritas`
          : `${counts["patty-carne"] || 1} medallón(es) · Con papas fritas`,
      quantity: 1,
      unit_price: totalPrice,
      image_url: heroImage,
      ingredient_ids: selectedIds,
      ingredient_counts: counts,
      customizations: selectedList,
      removed_ingredients: removedDefaults,
      notes: notes.trim(),
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  // Secondary companion stepper for Hamburguesa (when Pan is focused, mirror "¿Cuántos medallones querés?" right below like the visual reference)
  const pattyIngredient = ingredients.find((i) => i.group_key === "medallon");
  const secondaryPattyQty = pattyIngredient ? Math.max(1, counts[pattyIngredient.id] || 1) : 1;

  const renderCategoryItems = (cat) => {
    if (!cat) return null;

    if (cat.key === "medallon" && pattyIngredient) {
      return html`
        <div class="bg-roti-void border border-white/10 rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="space-y-2 text-center sm:text-left">
            <p class="font-display font-bold text-lg sm:text-xl text-white">¿Cuántos medallones querés?</p>
            <p class="text-xs text-roti-stone">
              1º medallón incluido en la base · Extra ${formatARS(pattyIngredient.price)} c/u (máx. ${pattyIngredient.max_qty || 4})
            </p>
            <div class="inline-flex items-center gap-4 pt-2">
              <button
                type="button"
                onClick=${() => setQty(pattyIngredient, -1)}
                class="w-10 h-10 rounded-full border border-white/25 hover:border-roti-amber text-lg font-bold text-white flex items-center justify-center transition"
                aria-label="Restar medallón"
              >
                -
              </button>
              <span class="font-display font-black text-2xl text-white min-w-[24px] text-center">
                ${secondaryPattyQty}
              </span>
              <button
                type="button"
                onClick=${() => setQty(pattyIngredient, 1)}
                class="w-10 h-10 rounded-full border border-white/25 hover:border-roti-amber text-lg font-bold text-roti-amber flex items-center justify-center transition"
                aria-label="Sumar medallón"
              >
                +
              </button>
            </div>
          </div>
          <img
            src="/static/images/layers/patty.png"
            alt=${pattyIngredient.name}
            class="w-36 sm:w-44 h-20 object-contain shrink-0"
          />
        </div>
      `;
    }

    return html`
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
          ${cat.items.map((ing) => {
            const qty = counts[ing.id] || 0;
            const isActive = qty > 0;
            const isSingle = cat.key === "pan" || cat.key === "lomo_pan" || cat.key === "lomo_carne";
            const isMulti = !isSingle && ing.max_qty > 1;

            if (isSingle) {
              return html`
                <button
                  key=${ing.id}
                  type="button"
                  onClick=${() => selectSingleInGroup(cat.key, ing.id)}
                  class=${`relative rounded-xl border p-3 sm:p-4 text-center transition flex flex-col items-center justify-between gap-2 ${
                    isActive
                      ? "border-roti-amber bg-roti-amber/10"
                      : "border-white/10 bg-roti-void hover:border-white/25"
                  }`}
                >
                  ${isActive &&
                  html`
                    <span class="absolute top-2 right-2 w-5 h-5 rounded-full bg-roti-amber text-roti-void flex items-center justify-center">
                      <${Icon} name="check" className="w-3 h-3" />
                    </span>
                  `}
                  <img
                    src=${`/static/images/layers/${ing.layer_key}.png`}
                    alt=${ing.name}
                    class="w-16 sm:w-28 h-10 sm:h-16 object-contain"
                  />
                  <div class="space-y-0.5">
                    <p class="text-xs sm:text-sm font-bold text-white leading-tight">${ing.name}</p>
                    <p class="text-[11px] font-semibold text-roti-amber">
                      ${ing.price > 0 ? `+${formatARS(ing.price)}` : "Incluido"}
                    </p>
                  </div>
                </button>
              `;
            }

            if (isMulti) {
              return html`
                <div
                  key=${ing.id}
                  class=${`relative rounded-xl border p-3 sm:p-3.5 text-center transition flex flex-col items-center justify-between gap-2 ${
                    isActive
                      ? "border-roti-amber bg-roti-amber/10"
                      : "border-white/10 bg-roti-void"
                  }`}
                >
                  ${isActive &&
                  html`
                    <span class="absolute top-2 right-2 min-w-[20px] h-5 px-1 rounded-full bg-roti-amber text-roti-void text-[11px] font-extrabold flex items-center justify-center">
                      ${qty}
                    </span>
                  `}
                  <img
                    src=${`/static/images/layers/${ing.layer_key}.png`}
                    alt=${ing.name}
                    class="w-16 sm:w-24 h-10 sm:h-14 object-contain"
                  />
                  <div class="space-y-0.5">
                    <p class="text-xs font-bold text-white leading-tight">${ing.name}</p>
                    <p class="text-[11px] font-semibold text-roti-amber">
                      ${ing.price > 0 ? `+${formatARS(ing.price)} c/u` : "Sin cargo"}
                    </p>
                  </div>
                  <div class="inline-flex items-center border border-white/15 rounded-full bg-roti-espresso">
                    <button
                      type="button"
                      onClick=${() => setQty(ing, -1)}
                      class="px-2.5 py-0.5 text-xs font-bold text-roti-stone hover:text-white"
                      aria-label=${`Quitar ${ing.name}`}
                    >
                      -
                    </button>
                    <span class="px-2 text-xs font-extrabold text-white">${qty}</span>
                    <button
                      type="button"
                      onClick=${() => setQty(ing, 1)}
                      class="px-2.5 py-0.5 text-xs font-bold text-roti-amber hover:text-amber-300"
                      aria-label=${`Agregar ${ing.name}`}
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
                type="button"
                onClick=${() => toggleIngredient(ing)}
                class=${`relative rounded-xl border p-3 sm:p-4 text-center transition flex flex-col items-center justify-between gap-2 ${
                  isActive
                    ? "border-roti-amber bg-roti-amber/10"
                    : ing.is_default
                    ? "border-red-500/40 bg-red-950/20"
                    : "border-white/10 bg-roti-void hover:border-white/25"
                }`}
              >
                ${isActive &&
                html`
                  <span class="absolute top-2 right-2 w-5 h-5 rounded-full bg-roti-amber text-roti-void flex items-center justify-center">
                    <${Icon} name="check" className="w-3 h-3" />
                  </span>
                `}
                <img
                  src=${`/static/images/layers/${ing.layer_key}.png`}
                  alt=${ing.name}
                  class="w-20 sm:w-24 h-12 sm:h-14 object-contain"
                />
                <div class="space-y-0.5">
                  <p class="text-xs font-bold text-white leading-tight">${ing.name}</p>
                  <p class=${`text-[11px] font-semibold ${!isActive && ing.is_default ? "text-red-300" : "text-roti-amber"}`}>
                    ${!isActive && ing.is_default
                      ? "Quitado (tocar para sumar)"
                      : ing.price > 0
                      ? `+${formatARS(ing.price)}`
                      : "Incluido"}
                  </p>
                </div>
              </button>
            `;
          })}
        </div>

        ${cat.key === "lomo_carne" &&
        html`
          <div class="pt-2 space-y-2.5">
            <h4 class="font-display font-bold text-base sm:text-lg text-white">Tamaño del Lomo</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick=${() => setLomoSize("individual")}
                class=${`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                  lomoSize === "individual"
                    ? "border-roti-amber bg-roti-amber/10 text-white"
                    : "border-white/10 bg-roti-void text-roti-stone"
                }`}
              >
                <span class="text-xs sm:text-sm font-bold text-white">Individual</span>
                <span class="text-xs font-bold text-roti-amber">Base ${formatARS(lomoBasePrice)}</span>
              </button>
              <button
                type="button"
                onClick=${() => setLomoSize("compartir")}
                class=${`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                  lomoSize === "compartir"
                    ? "border-roti-amber bg-roti-amber/10 text-white"
                    : "border-white/10 bg-roti-void text-roti-stone"
                }`}
              >
                <span class="text-xs sm:text-sm font-bold text-white">Para compartir (2/3 personas)</span>
                <span class="text-xs font-bold text-roti-amber">+${formatARS(lomoShareExtra)}</span>
              </button>
            </div>
          </div>
        `}
      </div>
    `;
  };

  return html`
    <section id="personalizador" class="py-5 sm:py-16 bg-roti-void border-b border-white/10">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-8">
        <!-- Top Bar: Back to Menu + Independent Configurator Switcher -->
        <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <a
            href="#menu"
            class="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-roti-stone hover:text-white transition"
          >
            <span>← Volver al menú</span>
          </a>

          <div class="w-full sm:w-auto grid grid-cols-2 sm:inline-flex rounded-full bg-roti-espresso border border-white/15 p-1 gap-1">
            <button
              type="button"
              onClick=${() => switchMode("burger")}
              class=${`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition ${
                mode === "burger"
                  ? "bg-roti-amber text-roti-void"
                  : "text-roti-stone hover:text-white"
              }`}
            >
              Armá tu Hamburguesa
            </button>
            <button
              type="button"
              onClick=${() => switchMode("lomo")}
              class=${`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition ${
                mode === "lomo"
                  ? "bg-roti-amber text-roti-void"
                  : "text-roti-stone hover:text-white"
              }`}
            >
              Armá tu Lomo
            </button>
          </div>
        </div>

        <!-- Reference-Style Split Header Hero (Compact on mobile so options appear immediately) -->
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-6 items-center border-b border-white/10 pb-3 sm:pb-6">
          <div class="md:col-span-6 space-y-1 sm:space-y-2">
            <p class="font-display font-black text-lg sm:text-3xl text-white uppercase tracking-tight leading-none">
              ${mode === "lomo" ? "ARMÁ TU PROPIO" : "ARMÁ TU PROPIA"}
            </p>
            <h2 class="font-display font-black text-3xl sm:text-6xl text-roti-amber uppercase leading-[0.95] tracking-tight">
              ${mode === "lomo" ? "LOMO" : "HAMBURGUESA"}
            </h2>
            <p class="text-[11px] sm:text-sm text-roti-stone max-w-md pt-0.5 sm:pt-1">
              ${mode === "lomo"
                ? "Elegí tus ingredientes y disfrutá un lomo a tu gusto. Incluye papas fritas."
                : "Elegí tus ingredientes y creá la combinación perfecta. Incluye papas fritas."}
            </p>
          </div>

          <div class="hidden md:block md:col-span-6 relative h-56 overflow-hidden rounded-xl bg-roti-void">
            <img
              key=${heroImage}
              src=${heroImage}
              alt=${mode === "lomo" ? "Lomo artesanal Roti Bombal" : "Hamburguesa artesanal Roti Bombal"}
              class="w-full h-full object-cover object-center transition duration-500"
            />
            <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-roti-void via-transparent to-roti-void/40"></div>
            <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-roti-void via-transparent to-transparent"></div>
          </div>
        </div>

        <!-- Main Interactive Workspace: Left Category Rail + Right Options Stage -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-6 items-start">
          <!-- Left Sidebar (Visible horizontal slider strip on mobile, Vertical rail on desktop) -->
          <div class="lg:col-span-4 space-y-1">
            <div class="flex items-center justify-between lg:hidden text-[10px] font-semibold uppercase tracking-wider text-roti-amber/90">
              <span>Pasos</span>
              <span>Deslizá →</span>
            </div>
            <div class="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible roti-hscroll pb-2 lg:pb-0">
            ${sidebarCategories.map((cat) => {
              const active = cat.key === activeCategory?.key;
              return html`
                <button
                  key=${cat.key}
                  type="button"
                  onClick=${() => setActiveCategoryKey(cat.key)}
                  class=${`shrink-0 lg:w-full flex items-center justify-between gap-3 px-3.5 py-2.5 sm:py-3 rounded-xl border text-left transition ${
                    active
                      ? "bg-roti-amber/15 border-roti-amber text-white"
                      : "bg-roti-espresso border-white/10 text-roti-stone hover:border-white/25 hover:text-white"
                  }`}
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <img
                      src=${`/static/images/layers/${cat.icon}.png`}
                      alt=""
                      class="w-8 h-7 sm:w-10 sm:h-8 object-contain shrink-0"
                    />
                    <span class="font-bold text-xs sm:text-sm whitespace-nowrap">${cat.label}</span>
                  </div>
                  <span class=${`hidden lg:inline text-xs font-bold ${active ? "text-roti-amber" : "text-roti-stone/50"}`}>
                    ›
                  </span>
                </button>
              `;
            })}
            </div>
          </div>

          <!-- Right Active Option Panel -->
          <div class="lg:col-span-8 space-y-3 sm:space-y-4">
            <div class="bg-roti-espresso border border-white/10 rounded-xl p-3 sm:p-6 space-y-3 sm:space-y-4">
              <div class="flex items-baseline justify-between gap-2">
                <h3 class="font-display font-extrabold text-xl sm:text-2xl text-white">
                  ${activeCategory?.prompt || ""}
                </h3>
                <span class="text-[11px] font-semibold uppercase tracking-wider text-roti-amber">
                  ${activeCategory?.label}
                </span>
              </div>

              ${renderCategoryItems(activeCategory)}
            </div>

            <!-- Kitchen Notes -->
            <div class="bg-roti-espresso border border-white/10 rounded-xl p-3.5 sm:p-4">
              <input
                type="text"
                value=${notes}
                onInput=${(e) => setNotes(e.target.value)}
                placeholder="Indicaciones especiales para la cocina (ej: pan bien dorado, salsas aparte)..."
                class="w-full bg-roti-void border border-white/15 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
              />
            </div>
          </div>
        </div>

        <!-- Bottom Summary Bar (Matches Reference Mockup, non-overlapping on mobile) -->
        <div class="bg-roti-espresso border border-white/15 rounded-2xl p-4 sm:p-6 shadow-xl">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
            <!-- Visual Preview -->
            <div class="hidden sm:block lg:col-span-3">
              <${StudioStackCanvas} layers=${visualLayers} mode=${mode} lomoSize=${lomoSize} />
            </div>

            <!-- Preparation Summary -->
            <div class="lg:col-span-5 space-y-2">
              <div class="flex items-center justify-between lg:justify-start gap-3">
                <h3 class="font-display font-extrabold text-xl sm:text-2xl text-white">
                  ${mode === "lomo" ? "Tu lomo" : "Tu hamburguesa"}
                </h3>
                <span class="sm:hidden font-display font-black text-2xl text-roti-amber">
                  ${formatARS(totalPrice)}
                </span>
              </div>

              <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] sm:text-xs text-roti-cream max-h-20 sm:max-h-none overflow-y-auto">
                ${selectedList.slice(0, 8).map(
                  (item, idx) => html`
                    <div key=${idx} class="flex items-center gap-1.5 truncate">
                      <span class="text-roti-amber font-bold shrink-0">✓</span>
                      <span class="truncate">${item}</span>
                    </div>
                  `
                )}
              </div>
              ${removedDefaults.length > 0 &&
              html`
                <p class="text-[11px] text-red-300">
                  Sin: ${removedDefaults.join(", ")}
                </p>
              `}
            </div>

            <!-- Total + Reset + Add to Cart -->
            <div class="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3">
              <div class="hidden sm:block text-right">
                <p class="text-xs text-roti-stone uppercase tracking-wider">Total:</p>
                <p class="font-display font-black text-3xl sm:text-4xl text-white leading-none">
                  ${formatARS(totalPrice)}
                </p>
              </div>

              <div class="flex items-center gap-2.5 w-full lg:w-auto">
                <button
                  type="button"
                  onClick=${handleReset}
                  class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-3 rounded-full border border-white/20 hover:border-white/40 text-xs font-bold text-roti-cream transition"
                >
                  <${Icon} name="refresh" className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
                <button
                  type="button"
                  onClick=${handleAddCustom}
                  class=${`flex-1 lg:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-full font-extrabold text-xs sm:text-sm transition ${
                    justAdded
                      ? "bg-roti-green text-white"
                      : "bg-roti-amber hover:bg-amber-400 text-roti-void"
                  }`}
                >
                  <${Icon} name=${justAdded ? "check" : "bag"} className="w-4 h-4" />
                  <span>${justAdded ? "Agregado" : "Agregar al carrito"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
