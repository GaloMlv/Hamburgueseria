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
      const ordered = [...layers].reverse(); // bottom bun first -> top bun last
      const imgs = await Promise.all(ordered.map((l) => loadLayerImage(l.key)));
      if (cancelled || !canvasRef.current) return;

      const W = 520;
      const baseW = mode === "lomo" ? (lomoSize === "compartir" ? 415 : 375) : 290;

      // Measure full stacked height first so we center & auto-fit cleanly even for 4 patties!
      const items = [];
      let totalStackH = 0;
      ordered.forEach((layer, idx) => {
        const img = imgs[idx];
        if (!img || !img.naturalWidth) return;
        const geo = getLayerGeometry(layer.key);
        const tw = Math.round(baseW * geo.wRatio);
        const th = Math.max(10, Math.round(img.naturalHeight * (tw / img.naturalWidth)));
        const step = Math.round(th * geo.stepRatio);
        items.push({ img, tw, th, step, key: layer.key });
        totalStackH += idx === ordered.length - 1 ? th : step;
      });

      const padY = 26;
      const maxCanvasH = 380;
      const fitScale = totalStackH > maxCanvasH - padY * 2 ? (maxCanvasH - padY * 2) / totalStackH : 1.0;
      const H = Math.max(255, Math.min(395, Math.round(totalStackH * fitScale + padY * 2)));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.aspectRatio = `${W} / ${H}`;

      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Subtle warm grill spotlight backdrop
      const glow = ctx.createRadialGradient(W / 2, H * 0.55, 20, W / 2, H * 0.55, W * 0.48);
      glow.addColorStop(0, "rgba(245, 166, 35, 0.14)");
      glow.addColorStop(1, "rgba(17, 17, 17, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Soft contact shadow directly under base bun
      const groundY = H - padY;
      ctx.save();
      const groundGrad = ctx.createRadialGradient(W / 2, groundY, 10, W / 2, groundY, baseW * 0.58 * fitScale);
      groundGrad.addColorStop(0, "rgba(0,0,0,0.82)");
      groundGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, groundY - 2, baseW * 0.56 * fitScale, 16, 0, 0, Math.PI * 2);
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
        ctx.shadowBlur = 13;
        ctx.shadowOffsetY = 5;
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
      aria-label=${mode === "lomo" ? "Vista previa dinámica de Lomo Roti Custom" : "Vista previa dinámica de Roti Custom"}
      class="w-full h-auto max-h-[215px] sm:max-h-[360px] object-contain block mx-auto"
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

  const buildDefaultState = (targetMode = mode) => {
    const counts = {};
    if (targetMode === "lomo") {
      const lomoPan = ingredients.find((i) => i.group_key === "lomo_pan");
      const lomoMeat = ingredients.find((i) => i.group_key === "lomo_carne" && i.is_default) || ingredients.find((i) => i.group_key === "lomo_carne");
      if (lomoPan) counts[lomoPan.id] = 1;
      if (lomoMeat) counts[lomoMeat.id] = 1;
    } else {
      const defaultBun =
        ingredients.find((i) => i.group_key === "pan" && i.is_default) ||
        ingredients.find((i) => i.group_key === "pan");
      if (defaultBun) counts[defaultBun.id] = 1;
    }
    for (const ing of ingredients) {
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

  const grouped = useMemo(() => {
    const order =
      mode === "lomo"
        ? [
            { key: "lomo_carne", title: "1. Corte de carne del Lomo", hint: "Vacío al disco desmenuzado o 400 g de Bife" },
            { key: "queso", title: "2. Quesos", hint: "Cheddar, Tivo gratinado o Barra clásico" },
            { key: "ingrediente", title: "3. Frescos y eliminaciones", hint: "Activá o quitá ingredientes base" },
            { key: "salsa", title: "4. Salsas de la casa", hint: "Lactonesa, barbacoa y variantes" },
            { key: "adicional", title: "5. Adicionales", hint: "Panceta, huevo, jamón y extras" },
          ]
        : [
            { key: "pan", title: "1. Pan", hint: "Base artesanal de tu burger" },
            { key: "medallon", title: "2. Cantidad de Medallones", hint: "Hasta 4 medallones a la plancha" },
            { key: "queso", title: "3. Quesos", hint: "Cheddar, Tivo gratinado o Barra clásico" },
            { key: "ingrediente", title: "4. Frescos y eliminaciones", hint: "Activá o quitá ingredientes base" },
            { key: "salsa", title: "5. Salsas de la casa", hint: "Lactonesa, barbacoa y variantes" },
            { key: "adicional", title: "6. Adicionales", hint: "Panceta, huevo, jamón y extras" },
          ];
    return order
      .map((g) => ({
        ...g,
        items: ingredients.filter((i) => i.group_key === g.key),
      }))
      .filter((g) => g.items.length > 0);
  }, [ingredients, mode]);

  const { totalPrice, selectedList, visualLayers } = useMemo(() => {
    let price =
      mode === "lomo"
        ? lomoBasePrice + (lomoSize === "compartir" ? lomoShareExtra : 0)
        : burgerBasePrice;
    const list = [];
    const layers = [];

    if (mode === "lomo") {
      list.push(lomoSize === "compartir" ? "Para compartir (2/3 personas)" : "Individual");
      list.push("Pan artesanal de Lomo");
      layers.push({ id: "lomo-top", key: "lomo-bun-top", z: 40, label: "Pan artesanal de Lomo", marginBottom: "-12px", widthCls: "w-full" });
    } else {
      const selectedBun =
        ingredients.find((i) => i.group_key === "pan" && (counts[i.id] || 0) > 0) ||
        ingredients.find((i) => i.group_key === "pan");
      if (selectedBun) {
        price += Number(selectedBun.price || 0);
        list.push(selectedBun.name);
        layers.push({ id: `top-${selectedBun.id}`, key: selectedBun.layer_key, z: 40, label: selectedBun.name, marginBottom: "-10px", widthCls: "w-full" });
      }
    }

    for (const ing of ingredients.filter((i) => i.group_key === "salsa" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      layers.push({ id: `s-${ing.id}`, key: ing.layer_key, z: 35, label: ing.name, marginBottom: "-10px", widthCls: "w-[74%]" });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "ingrediente" && (counts[i.id] || 0) > 0)) {
      price += Number(ing.price || 0);
      list.push(ing.name);
      const isOnion = (ing.layer_key || "").includes("onion");
      layers.push({
        id: `v-${ing.id}`,
        key: ing.layer_key,
        z: 30,
        label: ing.name,
        marginBottom: "-12px",
        widthCls: isOnion ? "w-[86%]" : "w-[96%]",
      });
    }

    for (const ing of ingredients.filter((i) => i.group_key === "adicional" && (counts[i.id] || 0) > 0)) {
      const q = counts[ing.id];
      price += q * Number(ing.price || 0);
      list.push(q > 1 ? `${q}x ${ing.name}` : ing.name);
      if (ing.layer_key !== "extra-fries-cheddar") {
        const isEgg = ing.layer_key === "egg";
        for (let k = 0; k < q; k++) {
          layers.push({
            id: `a-${ing.id}-${k}`,
            key: ing.layer_key,
            z: 25,
            label: ing.name,
            marginBottom: isEgg ? "-14px" : "-12px",
            widthCls: isEgg ? "w-[82%]" : "w-[94%]",
          });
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
        layers.push({ id: "lomo-ch-0", key: activeCheeses[0].layer_key, z: 21, label: activeCheeses[0].name, marginBottom: "-20px", widthCls: "w-[96%]" });
      }
      if (lomoMeat) {
        price += Number(lomoMeat.price || 0);
        list.push(lomoMeat.name);
        layers.push({ id: `lm-${lomoMeat.id}`, key: lomoMeat.layer_key, z: 18, label: lomoMeat.name, marginBottom: "-10px", widthCls: "w-[96%]" });
      }
      layers.push({ id: "lomo-bottom", key: "lomo-bun-bottom", z: 1, label: "Base de pan de Lomo", marginBottom: "0px", widthCls: "w-full" });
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
          layers.push({ id: `ch-${ch.id}-${pIdx}`, key: ch.layer_key, z: 20 - pIdx * 2, label: ch.name, marginBottom: "-22px", widthCls: "w-[96%]" });
        }
        layers.push({ id: `patty-${pIdx}`, key: "patty", z: 19 - pIdx * 2, label: "Medallón a la plancha", marginBottom: "-10px", widthCls: "w-[94%]" });
      }
      for (let extraIdx = pattyCount; extraIdx < remainingCheeses.length; extraIdx++) {
        const ch = remainingCheeses[extraIdx];
        layers.push({ id: `ch-extra-${extraIdx}`, key: ch.layer_key, z: 22, label: ch.name, marginBottom: "-20px", widthCls: "w-[96%]" });
      }
      layers.push({ id: "bun-bottom", key: "bun-bottom", z: 1, label: "Base de pan tostado", marginBottom: "0px", widthCls: "w-[96%]" });
    }

    return { totalPrice: price, selectedList: list, visualLayers: layers };
  }, [ingredients, counts, mode, lomoSize, burgerBasePrice, lomoBasePrice, lomoShareExtra]);

  const previewPhoto = useMemo(() => {
    if (mode === "lomo") {
      if ((counts["lomo-carne-bife"] || 0) > 0) {
        return {
          src: "/static/images/lomo-bife-studio.webp",
          alt: "Lomo Roti Custom · 400 g de Bife a la plancha",
          tag: lomoSize === "compartir" ? "400 g de Bife · XL Para compartir" : "400 g de Bife a la plancha",
        };
      }
      return {
        src: "/static/images/lomo-argentino.webp",
        alt: "Lomo Roti Custom · Vacío al disco desmenuzado",
        tag: lomoSize === "compartir" ? "Vacío al disco · XL Para compartir" : "Vacío al disco desmenuzado",
      };
    }

    const patties = counts["patty-carne"] || 1;
    const hasBacon = (counts["add-panceta"] || 0) > 0;
    const hasEgg = (counts["add-huevo"] || 0) > 0;
    const cheddarCount = counts["cheese-cheddar"] || 0;

    if (patties >= 3 || cheddarCount >= 3) {
      return {
        src: "/static/images/burger-verdadera.webp",
        alt: "Roti Custom triple / cheddar",
        tag: `${patties}x Medallón · Triple Cheddar & Grill`,
      };
    }
    if (patties >= 2 || hasBacon) {
      return {
        src: "/static/images/burger-copada.webp",
        alt: "Roti Custom doble con panceta y cheddar",
        tag: `${patties}x Medallón · Doble Plancha`,
      };
    }
    if (hasEgg || (counts["add-jamon"] || 0) > 0) {
      return {
        src: "/static/images/burger-clasica.webp",
        alt: "Roti Custom clásica completa con huevo y jamón",
        tag: "Clásica Completa · A la plancha",
      };
    }
    return {
      src: "/static/images/hero-burger.webp",
      alt: "Roti Custom artesanal",
      tag: "Edición Simple · A la plancha",
    };
  }, [mode, lomoSize, counts]);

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
      image_url: previewPhoto.src,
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
    <section id="personalizador" class="py-8 sm:py-24 bg-roti-espresso border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-white/10 pb-4 sm:pb-6">
          <div>
            <p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
              03 · Configurador por Capas
            </p>
            <h2 class="font-display font-extrabold text-2xl sm:text-5xl text-white uppercase mt-0.5 sm:mt-1">
              Armá tu ${mode === "lomo" ? "Lomo" : "Hamburguesa"}
            </h2>
            <p class="text-xs sm:text-sm text-roti-stone mt-1 sm:mt-2 max-w-2xl">
              Elegí entre Hamburguesa o Lomo artesanal (vacío al disco o 400 g de bife), combiná quesos, salsas de la casa o quitá ingredientes base. Incluye papas fritas.
            </p>
          </div>
          <button
            onClick=${handleReset}
            class="self-start md:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 border border-white/20 hover:border-roti-amber text-xs font-semibold uppercase tracking-wider text-roti-cream transition rounded-md"
          >
            <${Icon} name="refresh" className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>

        <!-- Mode Selector: Hamburguesa vs Lomo (Compact 2-column even on mobile) -->
        <div class="grid grid-cols-2 gap-2.5 sm:gap-3 max-w-2xl">
          <button
            type="button"
            onClick=${() => switchMode("burger")}
            class=${`p-3 sm:p-4 border text-left transition flex flex-col sm:flex-row sm:items-center justify-between gap-1 ${
              mode === "burger"
                ? "border-roti-amber bg-roti-amber/10 text-white"
                : "border-white/15 bg-roti-void/60 text-roti-stone hover:border-white/30"
            }`}
          >
            <div>
              <p class="font-display font-bold text-base sm:text-lg uppercase text-white">Hamburguesa</p>
              <p class="hidden sm:block text-xs text-roti-stone">Pan brioche, papa o sésamo · 1 a 4 medallones</p>
            </div>
            <span class="font-display font-bold text-sm sm:text-lg text-roti-amber">${formatARS(burgerBasePrice)}</span>
          </button>

          <button
            type="button"
            onClick=${() => switchMode("lomo")}
            class=${`p-3 sm:p-4 border text-left transition flex flex-col sm:flex-row sm:items-center justify-between gap-1 ${
              mode === "lomo"
                ? "border-roti-amber bg-roti-amber/10 text-white"
                : "border-white/15 bg-roti-void/60 text-roti-stone hover:border-white/30"
            }`}
          >
            <div>
              <p class="font-display font-bold text-base sm:text-lg uppercase text-white">Lomo (Grande)</p>
              <p class="hidden sm:block text-xs text-roti-stone">Vacío al disco o bife · Individual o para compartir</p>
            </div>
            <span class="font-display font-bold text-sm sm:text-lg text-roti-amber">${formatARS(lomoBasePrice)}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
          <!-- Left Sticky Visual Stage (Live Dynamic Photographic Studio Canvas) -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div class="burger-stage border border-white/10 p-3.5 sm:p-6 space-y-3.5 sm:space-y-5 bg-roti-void">
              <div class="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] uppercase tracking-widest text-roti-stone">
                <span>
                  ${mode === "lomo"
                    ? lomoSize === "compartir"
                      ? "Formato Lomo XL · Para compartir"
                      : "Formato Lomo · Tamaño Grande"
                    : "Formato Hamburguesa"}
                </span>
                <span class="text-roti-amber font-semibold">${visualLayers.length} capas activas</span>
              </div>

              <div class="py-1 overflow-hidden">
                <${StudioStackCanvas} layers=${visualLayers} mode=${mode} lomoSize=${lomoSize} />
              </div>

              <div class="hidden sm:flex flex-wrap gap-1.5">
                ${visualLayers.map(
                  (layer) => html`
                    <span
                      key=${layer.id}
                      class="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded bg-roti-espresso border border-white/10 text-roti-cream"
                    >
                      <span class="w-1.5 h-1.5 rounded-full bg-roti-amber"></span>
                      <span>${layer.label}</span>
                    </span>
                  `
                )}
              </div>

              <div class="pt-3 sm:pt-5 border-t border-white/10 space-y-3 sm:space-y-4">
                <div class="flex items-baseline justify-between gap-3">
                  <div>
                    <p class="text-[10px] text-roti-stone uppercase tracking-widest">Total armado</p>
                    <h3 class="font-display font-bold text-lg sm:text-2xl text-white uppercase">
                      ${mode === "lomo" ? lomoBaseName : burgerBaseName}
                    </h3>
                  </div>
                  <p class="font-display font-black text-2xl sm:text-3xl text-roti-amber">${formatARS(totalPrice)}</p>
                </div>

                <div class="space-y-1">
                  <p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-roti-stone">Composición:</p>
                  <p class="text-[11px] sm:text-xs text-roti-cream leading-relaxed">
                    ${selectedList.join(" · ")}
                    ${removedDefaults.length > 0 && html` <span class="text-orange-300">· Sin ${removedDefaults.join(", Sin ")}</span>`}
                  </p>
                </div>

                <div class="flex gap-2 pt-1">
                  <button
                    onClick=${handleAddCustom}
                    class=${`flex-1 py-2.5 sm:py-3.5 px-4 sm:px-5 rounded-md font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 ${
                      justAdded
                        ? "bg-roti-green text-white"
                        : "bg-roti-amber hover:bg-amber-400 text-roti-void"
                    }`}
                  >
                    ${justAdded
                      ? html`<${Icon} name="check" className="w-4 h-4" /><span>Agregado al carrito</span>`
                      : html`<span>Agregar al carrito · ${formatARS(totalPrice)}</span>`}
                  </button>
                  <button
                    onClick=${handleReset}
                    class="py-2.5 sm:py-3.5 px-3 sm:px-4 rounded-md border border-white/15 hover:border-white/35 text-xs font-semibold text-roti-stone hover:text-white transition"
                  >
                    Reiniciar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Controls -->
          <div class="lg:col-span-7 divide-y divide-white/10">
            ${mode === "lomo" &&
            html`
              <div class="pb-6 space-y-4">
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 class="font-display font-bold text-lg sm:text-xl text-white uppercase">Tamaño del Lomo</h3>
                  <span class="text-xs text-roti-stone">Todos incluyen papas fritas</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick=${() => setLomoSize("individual")}
                    class=${`p-3.5 rounded-md border text-left transition flex items-center justify-between ${
                      lomoSize === "individual"
                        ? "border-roti-amber bg-roti-amber/10 text-white"
                        : "border-white/10 bg-roti-void/70 text-roti-stone"
                    }`}
                  >
                    <span class="text-sm font-semibold">Individual</span>
                    <span class="text-xs font-bold text-roti-amber">Base ${formatARS(lomoBasePrice)}</span>
                  </button>
                  <button
                    type="button"
                    onClick=${() => setLomoSize("compartir")}
                    class=${`p-3.5 rounded-md border text-left transition flex items-center justify-between ${
                      lomoSize === "compartir"
                        ? "border-roti-amber bg-roti-amber/10 text-white"
                        : "border-white/10 bg-roti-void/70 text-roti-stone"
                    }`}
                  >
                    <span class="text-sm font-semibold">Para compartir (2/3 personas)</span>
                    <span class="text-xs font-bold text-roti-amber">+${formatARS(lomoShareExtra)}</span>
                  </button>
                </div>
              </div>
            `}

            ${grouped.map(
              (group) => html`
                <div key=${group.key} class="py-4 sm:py-6 first:pt-0 space-y-2.5 sm:space-y-4">
                  <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 class="font-display font-bold text-base sm:text-xl text-white uppercase">${group.title}</h3>
                    <span class="text-[11px] sm:text-xs text-roti-stone">${group.hint}</span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                    ${group.items.map((ing) => {
                      const qty = counts[ing.id] || 0;
                      const isActive = qty > 0;

                      if (group.key === "pan" || group.key === "lomo_carne") {
                        return html`
                          <button
                            key=${ing.id}
                            onClick=${() => selectSingleInGroup(group.key, ing.id)}
                            class=${`p-3.5 rounded-md border text-left transition flex items-center justify-between gap-2 ${
                              isActive
                                ? "border-roti-amber bg-roti-amber/10 text-white"
                                : "border-white/10 bg-roti-void/70 text-roti-stone hover:border-white/25"
                            }`}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <span class=${`w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? "bg-roti-amber" : "bg-white/20"}`}></span>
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
                              <span class=${`w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? "bg-roti-amber" : "bg-white/20"}`}></span>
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
                            <span class=${`w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? "bg-emerald-400" : ing.is_default ? "bg-roti-ember" : "bg-white/20"}`}></span>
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
                Indicaciones especiales para la cocina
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
