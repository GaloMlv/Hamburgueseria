import { formatARS, html } from "../utils.js";

const { useMemo, useState } = window.React;

function ProductModal({ product, onClose, onAdd }) {
  const variants = product.variants || [];
  const [selectedVariant, setSelectedVariant] = useState(variants[0] || null);
  const [qty, setQty] = useState(1);
  const [removed, setRemoved] = useState([]);
  const [notes, setNotes] = useState("");

  const unitPrice = selectedVariant ? selectedVariant.price : product.price;
  const removableItems = (product.ingredients || []).filter(
    (ing) => !ing.toLowerCase().includes("medallón") && !ing.toLowerCase().includes("papas fritas") && !ing.toLowerCase().includes("milanesa") && !ing.toLowerCase().includes("vacío")
  );

  const toggleRemove = (ing) => {
    setRemoved((prev) => (prev.includes(ing) ? prev.filter((x) => x !== ing) : [...prev, ing]));
  };

  const handleConfirm = () => {
    onAdd({
      product_id: product.id,
      title: product.title,
      variant_name: selectedVariant ? selectedVariant.name : "",
      quantity: qty,
      unit_price: unitPrice,
      image_url: product.image_url,
      customizations: [],
      removed_ingredients: removed,
      notes: notes.trim(),
    });
    onClose();
  };

  return html`
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4" onClick=${onClose}>
      <div
        class="w-full sm:max-w-lg bg-roti-card border border-white/15 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick=${(e) => e.stopPropagation()}
      >
        <div class="relative h-48 bg-roti-espresso shrink-0">
          <img
            src=${product.image_url || "/static/images/burger-clasica.webp"}
            alt=${product.title}
            class="w-full h-full object-cover"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-roti-card via-black/20 to-transparent"></div>
          <button
            onClick=${onClose}
            class="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
            aria-label="Cerrar"
          >
            ✕
          </button>
          <div class="absolute bottom-3 left-5 right-5">
            <h3 class="font-display text-3xl text-white">${product.title}</h3>
          </div>
        </div>

        <div class="p-5 space-y-5 overflow-y-auto">
          ${product.description && html`<p class="text-sm text-roti-stone">${product.description}</p>`}

          ${variants.length > 0 &&
          html`
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-roti-amber mb-2">
                Elegí la presentación
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${variants.map(
                  (v) => html`
                    <button
                      key=${v.id || v.name}
                      onClick=${() => setSelectedVariant(v)}
                      class=${`p-3 rounded-xl border text-left transition flex items-center justify-between ${
                        selectedVariant?.name === v.name
                          ? "border-roti-amber bg-roti-amber/15 text-white"
                          : "border-white/10 bg-roti-espresso text-roti-stone hover:border-white/25"
                      }`}
                    >
                      <span class="text-sm font-semibold">${v.name}</span>
                      <span class="font-display text-xl text-roti-amber">${formatARS(v.price)}</span>
                    </button>
                  `
                )}
              </div>
            </div>
          `}

          ${removableItems.length > 0 &&
          html`
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-roti-stone mb-2">
                ¿Querés quitar algún ingrediente? (Opcional)
              </label>
              <div class="flex flex-wrap gap-2">
                ${removableItems.map((ing) => {
                  const isRemoved = removed.includes(ing);
                  return html`
                    <button
                      key=${ing}
                      onClick=${() => toggleRemove(ing)}
                      class=${`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        isRemoved
                          ? "bg-roti-ember/20 border-roti-ember text-orange-200 line-through"
                          : "bg-white/5 border-white/15 text-roti-cream hover:border-white/30"
                      }`}
                    >
                      ${isRemoved ? `Sin ${ing}` : ing}
                    </button>
                  `;
                })}
              </div>
            </div>
          `}

          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-roti-stone mb-1.5">
              Notas para la cocina
            </label>
            <textarea
              rows="2"
              value=${notes}
              onInput=${(e) => setNotes(e.target.value)}
              placeholder="Ej: Punto de cocción, sin sal en las papas, salsa aparte..."
              class="w-full rounded-xl bg-roti-espresso border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
            ></textarea>
          </div>
        </div>

        <div class="p-4 border-t border-white/10 bg-roti-espresso flex items-center justify-between gap-4 shrink-0">
          <div class="inline-flex items-center rounded-xl bg-roti-void border border-white/15">
            <button onClick=${() => setQty((q) => Math.max(1, q - 1))} class="px-3.5 py-2 text-lg font-bold text-roti-stone hover:text-white">-</button>
            <span class="px-3 font-bold text-white">${qty}</span>
            <button onClick=${() => setQty((q) => Math.min(20, q + 1))} class="px-3.5 py-2 text-lg font-bold text-roti-stone hover:text-white">+</button>
          </div>
          <button
            onClick=${handleConfirm}
            class="flex-1 bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold py-3 px-5 rounded-xl transition flex items-center justify-center gap-2"
          >
            <span>Agregar</span>
            <span>${unitPrice > 0 ? formatARS(unitPrice * qty) : "(Precio a confirmar)"}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function MenuSection({ categories, products, onAddToCart, onOpenCustomizerWithBurger }) {
  const [selectedCat, setSelectedCat] = useState("all");
  const [search, setSearch] = useState("");
  const [modalProduct, setModalProduct] = useState(null);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured && p.available),
    [products]
  );

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((c) => selectedCat === "all" || c.id === selectedCat)
      .map((cat) => {
        const items = products.filter((p) => {
          if (p.category_id !== cat.id) return false;
          if (!q) return true;
          return (
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            (p.ingredients || []).some((i) => i.toLowerCase().includes(q))
          );
        });
        return { ...cat, items };
      })
      .filter((c) => c.items.length > 0);
  }, [categories, products, selectedCat, search]);

  const handleQuickAdd = (product) => {
    if ((product.variants && product.variants.length > 0) || !product.available) {
      setModalProduct(product);
      return;
    }
    onAddToCart({
      product_id: product.id,
      title: product.title,
      variant_name: "",
      quantity: 1,
      unit_price: product.price,
      image_url: product.image_url,
      customizations: [],
      removed_ingredients: [],
      notes: "",
    });
  };

  return html`
    <section id="menu" class="py-14 sm:py-20 bg-roti-espresso/60 border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <!-- Featured Strip: Hamburguesas más elegidas -->
        ${featuredProducts.length > 0 &&
        html`
          <div class="space-y-5">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span class="text-xs font-extrabold uppercase tracking-widest text-roti-amber">
                  Favoritos de San Rafael
                </span>
                <h2 class="font-display text-4xl sm:text-5xl text-white mt-1">
                  LAS MÁS ELEGIDAS DE LA PLANCHA
                </h2>
              </div>
              <a href="#personalizador" class="text-sm font-bold text-roti-amber hover:underline">
                ¿Querés armarla a tu gusto? Ir al personalizador →
              </a>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              ${featuredProducts.slice(0, 6).map((p) => {
                const displayPrice = p.variants?.length ? p.variants[0].price : p.price;
                return html`
                  <article
                    key=${p.id}
                    class="group bg-roti-card rounded-2xl border border-white/10 hover:border-roti-amber/40 overflow-hidden flex flex-col transition duration-300 shadow-lg"
                  >
                    <div class="relative h-48 overflow-hidden bg-roti-void">
                      <img
                        src=${p.image_url || "/static/images/burger-clasica.webp"}
                        alt=${p.title}
                        loading="lazy"
                        class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div class="absolute inset-0 bg-gradient-to-t from-roti-card via-transparent to-transparent"></div>
                      <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        ${(p.tags || []).slice(0, 2).map(
                          (tag) => html`
                            <span key=${tag} class="px-2.5 py-0.5 rounded-full bg-roti-void/85 backdrop-blur-sm text-[11px] font-bold text-roti-amber border border-roti-amber/30">
                              ${tag}
                            </span>
                          `
                        )}
                      </div>
                      ${p.is_illustrative_image &&
                      html`
                        <span class="absolute bottom-2 right-2 text-[10px] bg-black/65 text-roti-stone px-2 py-0.5 rounded">
                          Foto ilustrativa
                        </span>
                      `}
                    </div>
                    <div class="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div class="flex items-start justify-between gap-2">
                          <h3 class="font-display text-2xl text-white tracking-wide">${p.title}</h3>
                          <span class="font-display text-2xl text-roti-amber shrink-0">
                            ${p.variants?.length ? `Desde ${formatARS(displayPrice)}` : formatARS(displayPrice)}
                          </span>
                        </div>
                        <p class="text-sm text-roti-stone mt-1.5 line-clamp-2">${p.description}</p>
                      </div>
                      <div class="flex items-center gap-2">
                        <button
                          onClick=${() => handleQuickAdd(p)}
                          class="flex-1 py-2.5 px-4 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-bold text-sm transition active:scale-95"
                        >
                          + Agregar al pedido
                        </button>
                        <button
                          onClick=${() => setModalProduct(p)}
                          class="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-roti-cream transition"
                          title="Personalizar o quitar ingredientes"
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  </article>
                `;
              })}
            </div>
          </div>
        `}

        <!-- Full Interactive Menu Header + Search + Category Pills -->
        <div class="space-y-6 pt-4 border-t border-white/10">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span class="text-xs font-extrabold uppercase tracking-widest text-roti-greenGlow">
                Carta Oficial Roti Bombal
              </span>
              <h2 class="font-display text-4xl sm:text-5xl text-white mt-1">
                MENÚ DIGITAL INTERACTIVO
              </h2>
            </div>

            <div class="relative w-full md:w-80">
              <input
                type="search"
                value=${search}
                onInput=${(e) => setSearch(e.target.value)}
                placeholder="Buscar hamburguesa, lomo, cheddar..."
                class="w-full rounded-2xl bg-roti-card border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder-roti-stone/60 focus:outline-none focus:border-roti-amber"
              />
              <svg class="w-4 h-4 text-roti-stone absolute left-3.5 top-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
            </div>
          </div>

          <!-- Category Filter Bar -->
          <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            <button
              onClick=${() => setSelectedCat("all")}
              class=${`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition border ${
                selectedCat === "all"
                  ? "bg-roti-amber text-roti-void border-roti-amber"
                  : "bg-roti-card text-roti-stone border-white/10 hover:text-white"
              }`}
            >
              Todas las categorías
            </button>
            ${categories.map(
              (cat) => html`
                <button
                  key=${cat.id}
                  onClick=${() => setSelectedCat(cat.id)}
                  class=${`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition border ${
                    selectedCat === cat.id
                      ? "bg-roti-amber text-roti-void border-roti-amber"
                      : "bg-roti-card text-roti-stone border-white/10 hover:text-white"
                  }`}
                >
                  ${cat.title}
                </button>
              `
            )}
          </div>

          <!-- Categories & Product Cards -->
          <div class="space-y-10">
            ${filteredCategories.length === 0 &&
            html`
              <div class="text-center py-12 bg-roti-card rounded-2xl border border-white/10">
                <p class="text-roti-stone">No encontramos productos con "${search}".</p>
                <button
                  onClick=${() => {
                    setSearch("");
                    setSelectedCat("all");
                  }}
                  class="mt-3 text-sm font-bold text-roti-amber hover:underline"
                >
                  Ver toda la carta
                </button>
              </div>
            `}

            ${filteredCategories.map(
              (cat) => html`
                <div key=${cat.id} class="space-y-4">
                  <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2">
                    <h3 class="font-display text-3xl text-white tracking-wide">${cat.title}</h3>
                    ${cat.description &&
                    html`<span class="text-xs font-semibold text-roti-amber bg-roti-amber/10 px-3 py-1 rounded-full">${cat.description}</span>`}
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${cat.items.map((p) => {
                      const hasVariants = p.variants && p.variants.length > 0;
                      return html`
                        <div
                          key=${p.id}
                          class="bg-roti-card hover:bg-roti-elevated/80 border border-white/10 rounded-2xl p-4 flex gap-4 transition group"
                        >
                          <div class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden shrink-0 bg-roti-void">
                            <img
                              src=${p.image_url || "/static/images/burger-clasica.webp"}
                              alt=${p.title}
                              loading="lazy"
                              class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                            ${p.is_demo &&
                            html`
                              <span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-roti-ember text-[9px] font-extrabold text-white uppercase">
                                Demo
                              </span>
                            `}
                          </div>

                          <div class="flex-1 min-w-0 flex flex-col justify-between gap-2">
                            <div>
                              <div class="flex items-start justify-between gap-2">
                                <h4 class="font-bold text-base sm:text-lg text-white leading-snug">
                                  ${p.title}
                                </h4>
                                ${!hasVariants &&
                                html`
                                  <span class="font-display text-xl text-roti-amber shrink-0">
                                    ${p.price > 0 ? formatARS(p.price) : "A consultar"}
                                  </span>
                                `}
                              </div>
                              ${p.description &&
                              html`<p class="text-xs sm:text-sm text-roti-stone mt-1 line-clamp-2">${p.description}</p>`}

                              ${(p.ingredients || []).length > 0 &&
                              html`
                                <div class="flex flex-wrap gap-1 mt-2">
                                  ${(p.ingredients || []).slice(0, 5).map(
                                    (ing) => html`
                                      <span key=${ing} class="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-roti-stone border border-white/5">
                                        ${ing}
                                      </span>
                                    `
                                  )}
                                </div>
                              `}

                              ${hasVariants &&
                              html`
                                <div class="flex flex-wrap gap-2 mt-2">
                                  ${p.variants.map(
                                    (v) => html`
                                      <span key=${v.name} class="text-xs font-semibold text-roti-cream bg-roti-void px-2.5 py-1 rounded-lg border border-white/10">
                                        ${v.name}: <strong class="text-roti-amber">${formatARS(v.price)}</strong>
                                      </span>
                                    `
                                  )}
                                </div>
                              `}
                            </div>

                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div class="flex items-center gap-2">
                                ${!p.available
                                  ? html`<span class="text-xs font-bold text-roti-ember">Sin stock temporal</span>`
                                  : html`
                                      <button
                                        onClick=${() => handleQuickAdd(p)}
                                        class="px-3.5 py-1.5 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white text-xs font-bold transition"
                                      >
                                        ${hasVariants ? "Elegir opción" : "+ Agregar"}
                                      </button>
                                      <button
                                        onClick=${() => setModalProduct(p)}
                                        class="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-roti-stone hover:text-white text-xs font-semibold transition"
                                      >
                                        Notas / Quitar
                                      </button>
                                      ${p.customizable &&
                                      html`
                                        <button
                                          onClick=${() => onOpenCustomizerWithBurger(p)}
                                          class="px-3 py-1.5 rounded-xl bg-roti-amber/15 hover:bg-roti-amber/25 text-roti-amber text-xs font-semibold transition"
                                        >
                                          Armar similar
                                        </button>
                                      `}
                                    `}
                              </div>
                            </div>
                          </div>
                        </div>
                      `;
                    })}
                  </div>
                </div>
              `
            )}
          </div>
        </div>
      </div>

      ${modalProduct &&
      html`
        <${ProductModal}
          product=${modalProduct}
          onClose=${() => setModalProduct(null)}
          onAdd=${onAddToCart}
        />
      `}
    </section>
  `;
}
