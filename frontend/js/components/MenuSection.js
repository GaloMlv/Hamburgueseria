import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useMemo, useState } = window.React;

function ProductModal({ product, onClose, onAdd, onOpenCustomizer }) {
  const variants = product.variants || [];
  const [selectedVariant, setSelectedVariant] = useState(variants[0] || null);
  const [qty, setQty] = useState(1);
  const [removed, setRemoved] = useState([]);
  const [notes, setNotes] = useState("");

  const unitPrice = selectedVariant ? selectedVariant.price : product.price;
  const removableItems = (product.ingredients || []).filter(
    (ing) =>
      !ing.toLowerCase().includes("medallón") &&
      !ing.toLowerCase().includes("papas fritas") &&
      !ing.toLowerCase().includes("milanesa") &&
      !ing.toLowerCase().includes("vacío") &&
      !ing.toLowerCase().includes("bife") &&
      !ing.toLowerCase().includes("chorizo") &&
      !ing.toLowerCase().includes("bebida") &&
      !ing.toLowerCase().includes("cerveza") &&
      !ing.toLowerCase().includes("empanada") &&
      !ing.toLowerCase().includes("menú")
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
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4" onClick=${onClose}>
      <div
        class="w-full sm:max-w-lg bg-roti-espresso border border-white/15 rounded-t-2xl sm:rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick=${(e) => e.stopPropagation()}
      >
        <div class="relative h-48 bg-roti-void shrink-0">
          <img
            src=${product.image_url || "/static/images/lomo-argentino.webp"}
            alt=${product.title}
            class="w-full h-full object-cover"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-roti-espresso via-black/30 to-transparent"></div>
          <button
            onClick=${onClose}
            class="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black"
            aria-label="Cerrar"
          >
            <${Icon} name="x" className="w-4 h-4" />
          </button>
          <div class="absolute bottom-3 left-5 right-5">
            <h3 class="font-display font-extrabold text-2xl sm:text-3xl text-white uppercase">${product.title}</h3>
          </div>
        </div>

        <div class="p-5 space-y-5 overflow-y-auto">
          ${product.description && html`<p class="text-sm text-roti-stone leading-relaxed">${product.description}</p>`}

          ${variants.length > 0 &&
          html`
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-widest text-roti-amber mb-2.5">
                Presentación
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${variants.map(
                  (v) => html`
                    <button
                      key=${v.id || v.name}
                      onClick=${() => setSelectedVariant(v)}
                      class=${`p-3 rounded-md border text-left transition flex items-center justify-between ${
                        selectedVariant?.name === v.name
                          ? "border-roti-amber bg-roti-amber/10 text-white"
                          : "border-white/10 bg-roti-void text-roti-stone hover:border-white/25"
                      }`}
                    >
                      <span class="text-sm font-semibold">${v.name}</span>
                      <span class="font-display font-bold text-base text-roti-amber">${formatARS(v.price)}</span>
                    </button>
                  `
                )}
              </div>
            </div>
          `}

          ${removableItems.length > 0 &&
          html`
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-widest text-roti-stone mb-2">
                ¿Quitar algún ingrediente?
              </label>
              <div class="flex flex-wrap gap-2">
                ${removableItems.map((ing) => {
                  const isRemoved = removed.includes(ing);
                  return html`
                    <button
                      key=${ing}
                      onClick=${() => toggleRemove(ing)}
                      class=${`px-3 py-1 rounded-full text-xs font-medium border transition ${
                        isRemoved
                          ? "bg-roti-ember/20 border-roti-ember text-orange-200 line-through"
                          : "bg-transparent border-white/15 text-roti-cream hover:border-white/35"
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
            <label class="block text-[11px] font-bold uppercase tracking-widest text-roti-stone mb-1.5">
              Indicaciones para cocina
            </label>
            <textarea
              rows="2"
              value=${notes}
              onInput=${(e) => setNotes(e.target.value)}
              placeholder="Ej: Salsa aparte, punto de carne, sin sal en las papas..."
              class="w-full rounded-md bg-roti-void border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-roti-stone/50 focus:outline-none focus:border-roti-amber"
            ></textarea>
          </div>

          ${product.customizable &&
          onOpenCustomizer &&
          html`
            <div class="pt-1">
              <button
                type="button"
                onClick=${() => {
                  onClose();
                  onOpenCustomizer(product);
                }}
                class="text-xs font-semibold text-roti-amber hover:underline inline-flex items-center gap-1.5"
              >
                <${Icon} name="layers" className="w-3.5 h-3.5" />
                <span>¿Preferís armar tu propia versión por capas? Ir al personalizador</span>
              </button>
            </div>
          `}
        </div>

        <div class="p-4 border-t border-white/10 bg-roti-void flex items-center justify-between gap-4 shrink-0">
          <div class="inline-flex items-center border border-white/15 rounded-md">
            <button onClick=${() => setQty((q) => Math.max(1, q - 1))} class="px-3.5 py-2 text-base font-bold text-roti-stone hover:text-white">-</button>
            <span class="px-3 font-bold text-white text-sm">${qty}</span>
            <button onClick=${() => setQty((q) => Math.min(20, q + 1))} class="px-3.5 py-2 text-base font-bold text-roti-stone hover:text-white">+</button>
          </div>
          <button
            onClick=${handleConfirm}
            class="flex-1 bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold py-3 px-5 rounded-md transition text-sm"
          >
            Agregar · ${unitPrice > 0 ? formatARS(unitPrice * qty) : "Precio a confirmar"}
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

  return html`
    <section id="menu" class="py-8 sm:py-24 bg-roti-void border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-14">
        <!-- Editorial Highlight Strip -->
        ${featuredProducts.length > 0 &&
        html`
          <div class="space-y-4 sm:space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 border-b border-white/10 pb-3 sm:pb-4">
              <div>
                <p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-amber">
                  01 · Protagonistas de la carta
                </p>
                <h2 class="font-display font-extrabold text-2xl sm:text-4xl text-white uppercase mt-0.5 sm:mt-1">
                  Los más pedidos de Roti Bombal
                </h2>
              </div>
              <a href="#personalizador" class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-roti-stone hover:text-roti-amber transition">
                <span>Armar burger o lomo a medida</span>
                <${Icon} name="arrow-right" className="w-3.5 h-3.5" />
              </a>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
              ${[
                featuredProducts.find((p) => p.id === "772492bf") || featuredProducts[0],
                featuredProducts.find((p) => p.id === "ae1debc6") || featuredProducts[1],
                featuredProducts.find((p) => p.id === "papas-cheddar") || featuredProducts[2],
              ]
                .filter(Boolean)
                .map((p) => {
                  const displayPrice = p.variants?.length ? p.variants[0].price : p.price;
                  return html`
                    <article key=${p.id} class="py-3.5 md:py-0 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-row md:flex-col items-center md:items-stretch justify-between gap-3.5 md:gap-4 group">
                      <div class="relative w-20 h-20 sm:w-24 sm:h-24 md:w-full md:h-52 shrink-0 overflow-hidden bg-roti-espresso rounded md:rounded-none">
                        <img
                          src=${p.image_url || "/static/images/lomo-argentino.webp"}
                          alt=${p.title}
                          class="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                        />
                      </div>

                      <div class="flex-1 min-w-0 flex flex-col justify-between gap-2 md:gap-3">
                        <div class="space-y-1">
                          <div class="flex items-baseline justify-between gap-2">
                            <h3 class="font-display font-bold text-base sm:text-xl text-white uppercase truncate">${p.title}</h3>
                            <span class="font-display font-bold text-sm sm:text-lg text-roti-amber shrink-0">
                              ${p.variants?.length ? `Desde ${formatARS(displayPrice)}` : formatARS(displayPrice)}
                            </span>
                          </div>
                          <p class="text-[11px] sm:text-xs text-roti-stone leading-snug sm:leading-relaxed line-clamp-1 sm:line-clamp-2">${p.description}</p>
                        </div>

                        <div>
                          <button
                            onClick=${() => setModalProduct(p)}
                            class="px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-[11px] sm:text-xs transition"
                          >
                            ${p.variants?.length ? `Elegir · Desde ${formatARS(displayPrice)}` : `Elegir · ${formatARS(displayPrice)}`}
                          </button>
                        </div>
                      </div>
                    </article>
                  `;
                })}
            </div>
          </div>
        `}

        <!-- Cardless Editorial Full Menu -->
        <div class="space-y-5 sm:space-y-8">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-greenGlow">
                02 · Carta Oficial Completa
              </p>
              <h2 class="font-display font-extrabold text-3xl sm:text-5xl text-white uppercase mt-1">
                Menú Roti Bombal
              </h2>
            </div>

            <div class="relative w-full md:w-72">
              <input
                type="search"
                value=${search}
                onInput=${(e) => setSearch(e.target.value)}
                placeholder="Buscar lomo, burger, pizza..."
                class="w-full bg-transparent border-b border-white/25 focus:border-roti-amber pl-7 pr-3 py-2 text-sm text-white placeholder-roti-stone/60 focus:outline-none transition"
              />
              <span class="text-roti-stone absolute left-0 top-2.5">
                <${Icon} name="search" className="w-4 h-4" />
              </span>
            </div>
          </div>

          <!-- Horizontal Typography Category Bar -->
          <div class="flex items-center md:flex-wrap gap-x-6 gap-y-2.5 overflow-x-auto md:overflow-visible no-scrollbar border-b border-white/15 pb-3">
            <button
              onClick=${() => setSelectedCat("all")}
              class=${`shrink-0 text-sm sm:text-base pb-1 border-b-2 transition ${
                selectedCat === "all"
                  ? "font-display font-extrabold text-white border-roti-amber"
                  : "font-medium text-roti-stone border-transparent hover:text-white"
              }`}
            >
              Todas
            </button>
            ${categories.map(
              (cat) => html`
                <button
                  key=${cat.id}
                  onClick=${() => setSelectedCat(cat.id)}
                  class=${`shrink-0 text-sm sm:text-base pb-1 border-b-2 transition ${
                    selectedCat === cat.id
                      ? "font-display font-extrabold text-white border-roti-amber"
                      : "font-medium text-roti-stone border-transparent hover:text-white"
                  }`}
                >
                  ${cat.title}
                </button>
              `
            )}
          </div>

          <!-- Dish Lists by Category -->
          <div class="space-y-7 sm:space-y-12">
            ${filteredCategories.length === 0 &&
            html`
              <div class="py-12 text-center border border-white/10">
                <p class="text-roti-stone text-sm">No hay resultados para "${search}".</p>
                <button
                  onClick=${() => {
                    setSearch("");
                    setSelectedCat("all");
                  }}
                  class="mt-3 text-xs font-bold uppercase tracking-wider text-roti-amber hover:underline"
                >
                  Restablecer filtros
                </button>
              </div>
            `}

            ${filteredCategories.map(
              (cat) => html`
                <div key=${cat.id} class="space-y-3.5 sm:space-y-6">
                  <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 class="font-display font-extrabold text-xl sm:text-3xl text-roti-cream uppercase">
                      ${cat.title}
                    </h3>
                    ${cat.description &&
                    html`<span class="text-[11px] sm:text-xs font-medium text-roti-amber">${cat.description}</span>`}
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4 sm:gap-y-8">
                    ${cat.items.map((p) => {
                      const hasVariants = p.variants && p.variants.length > 0;
                      const baseOrFirstPrice = hasVariants ? p.variants[0].price : p.price;
                      return html`
                        <div key=${p.id} class="flex items-start gap-3 sm:gap-5 group pb-4 sm:pb-6 border-b border-white/10">
                          <div class="relative w-16 h-16 sm:w-28 sm:h-28 shrink-0 overflow-hidden bg-roti-espresso rounded sm:rounded-none">
                            <img
                              src=${p.image_url || "/static/images/lomo-argentino.webp"}
                              alt=${p.title}
                              class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                            ${p.is_demo &&
                            html`
                              <span class="absolute top-0.5 left-0.5 sm:top-1 sm:left-1 px-1 py-0.5 bg-roti-ember text-[8px] sm:text-[9px] font-bold text-white uppercase">
                                Demo
                              </span>
                            `}
                          </div>

                          <div class="flex-1 min-w-0 space-y-1 sm:space-y-2">
                            <div class="flex items-baseline justify-between gap-2">
                              <h4 class="font-display font-bold text-sm sm:text-lg text-white uppercase tracking-tight">
                                ${p.title}
                              </h4>
                            </div>

                            ${p.description &&
                            html`<p class="text-[11px] sm:text-xs text-roti-stone leading-snug sm:leading-relaxed line-clamp-1 sm:line-clamp-2">${p.description}</p>`}

                            ${hasVariants &&
                            html`
                              <p class="text-[10px] sm:text-[11px] text-roti-cream/85 font-medium truncate sm:whitespace-normal">
                                ${p.variants.map((v) => `${v.name}: ${formatARS(v.price)}`).join("  ·  ")}
                              </p>
                            `}

                            <div class="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5 sm:pt-1">
                              ${!p.available
                                ? html`<span class="text-xs font-semibold text-roti-ember">Sin stock temporal</span>`
                                : html`
                                    <button
                                      onClick=${() => setModalProduct(p)}
                                      class="px-4 sm:px-5 py-1 sm:py-1.5 rounded-full bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-[11px] sm:text-xs transition"
                                    >
                                      ${hasVariants
                                        ? `Elegir · Desde ${formatARS(baseOrFirstPrice)}`
                                        : p.price > 0
                                        ? `Elegir · ${formatARS(p.price)}`
                                        : "Elegir · Consultar"}
                                    </button>
                                    ${p.customizable &&
                                    html`
                                      <button
                                        onClick=${() => onOpenCustomizerWithBurger(p)}
                                        class="text-[11px] sm:text-xs font-medium text-roti-stone hover:text-roti-amber transition"
                                      >
                                        Armar por capas
                                      </button>
                                    `}
                                  `}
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
          onOpenCustomizer=${onOpenCustomizerWithBurger}
        />
      `}
    </section>
  `;
}
