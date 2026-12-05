import { Icon } from "../icons.js";
import { formatARS, html } from "../utils.js";

const { useState } = window.React;

const QUESTIONS = [
  {
    key: "group",
    question: "¿Comés solo o es para compartir?",
    options: [
      { value: "solo", label: "Para mí (Individual)", desc: "Porción individual completa" },
      { value: "compartir", label: "Para compartir (2 o más)", desc: "Lomos o milanesas para compartir, pizzas o docena" },
    ],
  },
  {
    key: "format",
    question: "¿Qué formato te tienta hoy?",
    options: [
      { value: "panes", label: "Entre panes", desc: "Lomo al disco, hamburguesa, sándwich de milanesa o chorilomo" },
      { value: "plato", label: "Al plato, pizza o empanadas", desc: "Milanesas al plato, pizzas, docena de empanadas o vianda" },
    ],
  },
  {
    key: "flavor",
    question: "¿Qué perfil de sabor preferís?",
    options: [
      { value: "clasico", label: "Clásico completo", desc: "Jamón, queso, lechuga, tomate, huevo y salsas de la casa" },
      { value: "intenso", label: "Intenso / Cheddar & Panceta", desc: "Doble o triple cheddar, panceta, cebolla caramelizada o gratinados" },
    ],
  },
  {
    key: "appetite",
    question: "¿Qué nivel de hambre tenés?",
    options: [
      { value: "liviano", label: "Algo práctico o justo", desc: "Simple, Chorilomo, Vianda o porción clásica" },
      { value: "fuerte", label: "Contundente / XL", desc: "400 g de bife, doble o triple carne, milanesa especial" },
    ],
  },
  {
    key: "side",
    question: "¿Sumamos papas extra para picar?",
    options: [
      { value: "cheddar", label: "Sí, papas con cheddar y panceta", desc: "Porción de ½ kg ideal para acompañar" },
      { value: "incluido", label: "Con las papas incluidas alcanza", desc: "Muchos platos ya vienen con papas fritas" },
    ],
  },
];

export function BurgerRecommender({ products, onAddToCart, onCustomizeBurger }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});

  const choose = (qKey, value) => {
    setAnswers((prev) => ({ ...prev, [qKey]: value }));
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  const getRecommendation = () => {
    const byId = (id) => products.find((p) => p.id === id);
    let primary = byId("772492bf") || products[0];
    let variantName = "";
    let reason = "";

    if (answers.format === "plato") {
      if (answers.group === "compartir") {
        if (answers.flavor === "intenso") {
          primary = byId("b3a3a6e1") || byId("73ca2f84"); // Pizza Cuatro quesos
          reason = "Para compartir con sabor intenso de quesos: nuestra Pizza Cuatro Quesos recién horneada.";
        } else {
          primary = byId("emp-doc") || byId("e4ff621a"); // Docena de empanadas
          reason = "Ideal para mesa compartida: Docena de empanadas artesanales ($18.000).";
        }
      } else {
        if (answers.appetite === "liviano") {
          primary = byId("5eb3e62e") || byId("7ab4d355"); // Vianda o Mila sola
          reason = "Práctico y al paso: nuestra Vianda del Día, lista para retirar o pedir por delivery.";
        } else {
          primary = answers.flavor === "intenso" ? byId("6a278313") : byId("a192a2d8"); // Napolitana o a caballo
          variantName = "Individual";
          reason = "Plato bien abundante con papas fritas incluidas: Milanesa al plato hecha en el momento.";
        }
      }
    } else {
      // Entre panes: Lomos, Hamburguesas, Sándwich de Milanesa, Chorilomo
      if (answers.group === "compartir") {
        primary =
          answers.flavor === "intenso"
            ? byId("772492bf") // Lomo Copado
            : answers.appetite === "fuerte"
            ? byId("0eecfbfd") // Lomo Bestia Tradicional
            : byId("03fd01fb"); // Sándwich de Milanesa
        variantName = primary?.variants?.[1]?.name || "";
        reason =
          "Pensado para compartir (2/3 personas) con papas fritas incluidas y todo el sello de la cocina de Roti Bombal.";
      } else if (answers.appetite === "liviano") {
        primary = answers.flavor === "clasico" ? byId("ce7de649") : byId("chorilomo-item");
        variantName = primary?.variants?.[0]?.name || "";
        reason =
          primary?.id === "ce7de649"
            ? "Equilibrada y completa: Simple con medallón, jamón, queso, huevo, lechuga, tomate, lactonesa, barbacoa y papas fritas."
            : "Opción ágil y sabrosa: Chorilomo con queso gratinado, barbacoa, lactonesa, lechuga y tomate.";
      } else if (answers.flavor === "intenso") {
        primary = answers.appetite === "fuerte" ? byId("cba6b0f0") : byId("ae1debc6");
        reason =
          primary?.id === "cba6b0f0"
            ? "Máxima intensidad sin panceta: Verdadera con tres medallones, triple cheddar, cebolla caramelizada, cebolla cruda, doble huevo y papas fritas."
            : "La combinación favorita con panceta: Copada con dos medallones, panceta, doble cheddar, huevo y barbacoa de la casa con papas fritas.";
      } else {
        primary = answers.appetite === "fuerte" ? byId("0eecfbfd") : byId("fb157ce9");
        variantName = primary?.variants?.[0]?.name || "";
        reason =
          primary?.id === "0eecfbfd"
            ? "400 g de bife con jamón, queso, lechuga, tomate, huevo, lactonesa y barbacoa de la casa + papas fritas."
            : "Doble carne clásica: Tranqui con dos medallones, jamón, queso, lechuga, tomate, huevo y barbacoa + papas fritas.";
      }
    }

    const chosenPrice =
      variantName && primary?.variants?.length
        ? (primary.variants.find((v) => v.name === variantName) || primary.variants[0]).price
        : primary?.variants?.length
        ? primary.variants[0].price
        : primary?.price || 0;

    const sideProduct = answers.side === "cheddar" ? byId("papas-cheddar") : null;
    return { primary, variantName: variantName || primary?.variants?.[0]?.name || "", chosenPrice, reason, sideProduct };
  };

  const finished = step >= QUESTIONS.length;
  const currentQ = QUESTIONS[step];
  const rec = finished ? getRecommendation() : null;

  return html`
    <section id="recomendador" class="py-8 sm:py-24 bg-roti-void border-b border-white/10">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-10">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 border-b border-white/10 pb-3 sm:pb-5">
          <div>
            <p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-roti-greenGlow">
              04 · Asistente de Carta Completa
            </p>
            <h2 class="font-display font-extrabold text-2xl sm:text-5xl text-white uppercase mt-0.5 sm:mt-1">
              ¿Qué pedimos hoy?
            </h2>
          </div>
          <p class="text-xs sm:text-sm text-roti-stone max-w-sm">
            Te orientamos entre lomos al disco, hamburguesas, milanesas, pizzas, empanadas y viandas reales de nuestra carta.
          </p>
        </div>

        <div class="bg-roti-espresso border border-white/10 p-4 sm:p-10">
          ${!finished
            ? html`
                <div class="space-y-5 sm:space-y-8">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-roti-stone">
                      <span>Paso ${step + 1} de ${QUESTIONS.length}</span>
                      <span class="text-roti-amber">${Math.round(((step + 1) / QUESTIONS.length) * 100)}%</span>
                    </div>
                    <div class="h-1 bg-white/10 overflow-hidden">
                      <div
                        class="h-full bg-roti-amber transition-all duration-300"
                        style=${{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <h3 class="font-display font-extrabold text-xl sm:text-3xl text-white">${currentQ.question}</h3>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
                    ${currentQ.options.map(
                      (opt) => html`
                        <button
                          key=${opt.value}
                          onClick=${() => choose(currentQ.key, opt.value)}
                          class="p-3.5 sm:p-5 border border-white/15 hover:border-roti-amber bg-roti-void/60 text-left transition group"
                        >
                          <div class="flex items-center justify-between">
                            <span class="font-bold text-sm sm:text-base text-white group-hover:text-roti-amber transition">
                              ${opt.label}
                            </span>
                            <span class="text-roti-stone group-hover:text-roti-amber transition">
                              <${Icon} name="arrow-right" className="w-4 h-4" />
                            </span>
                          </div>
                          <p class="text-[11px] sm:text-xs text-roti-stone mt-1">${opt.desc}</p>
                        </button>
                      `
                    )}
                  </div>

                  ${step > 0 &&
                  html`
                    <button
                      onClick=${() => setStep((s) => Math.max(0, s - 1))}
                      class="text-xs font-semibold text-roti-stone hover:text-white"
                    >
                      ← Pregunta anterior
                    </button>
                  `}
                </div>
              `
            : html`
                <div class="space-y-6 animate-fade-up">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <span class="text-xs font-bold uppercase tracking-widest text-roti-greenGlow">
                      Sugerencia recomendada del menú
                    </span>
                    <button onClick=${reset} class="inline-flex items-center gap-1.5 text-xs font-semibold text-roti-amber hover:underline">
                      <${Icon} name="refresh" className="w-3.5 h-3.5" />
                      <span>Volver a consultar</span>
                    </button>
                  </div>

                  ${rec.primary &&
                  html`
                    <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      <div class="md:col-span-5 overflow-hidden bg-roti-void h-56 sm:h-64">
                        <img
                          src=${rec.primary.image_url || "/static/images/lomo-argentino.webp"}
                          alt=${rec.primary.title}
                          class="w-full h-full object-cover"
                        />
                      </div>
                      <div class="md:col-span-7 space-y-4">
                        <div class="flex items-baseline justify-between gap-2">
                          <div>
                            <h3 class="font-display font-extrabold text-3xl text-white uppercase">${rec.primary.title}</h3>
                            ${rec.variantName &&
                            html`<span class="text-xs font-semibold text-roti-amber">${rec.variantName}</span>`}
                          </div>
                          <span class="font-display font-black text-3xl text-roti-amber">${formatARS(rec.chosenPrice)}</span>
                        </div>
                        <p class="text-sm text-roti-cream leading-relaxed">${rec.reason}</p>
                        ${rec.primary.description &&
                        html`<p class="text-xs text-roti-stone">${rec.primary.description}</p>`}

                        <div class="flex flex-wrap gap-3 pt-2">
                          <button
                            onClick=${() =>
                              onAddToCart({
                                product_id: rec.primary.id,
                                title: rec.primary.title,
                                variant_name: rec.variantName,
                                quantity: 1,
                                unit_price: rec.chosenPrice,
                                image_url: rec.primary.image_url,
                                customizations: [],
                                removed_ingredients: [],
                                notes: "",
                              })
                            }
                            class="px-6 py-3 rounded-md bg-roti-amber hover:bg-amber-400 text-roti-void font-extrabold text-sm transition"
                          >
                            Pedir · ${formatARS(rec.chosenPrice)}
                          </button>

                          ${rec.primary.customizable &&
                          html`
                            <button
                              onClick=${() => onCustomizeBurger(rec.primary)}
                              class="px-5 py-3 rounded-md border border-white/20 hover:border-roti-amber text-roti-cream font-semibold text-sm transition"
                            >
                              Armar variante por capas
                            </button>
                          `}
                        </div>
                      </div>
                    </div>
                  `}

                  ${rec.sideProduct &&
                  html`
                    <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs">
                      <span class="text-roti-stone">
                        Acompañamiento sugerido: <strong class="text-white">${rec.sideProduct.title} (½ kg)</strong> — ${formatARS(rec.sideProduct.variants?.[0]?.price || 14000)}
                      </span>
                      <button
                        onClick=${() =>
                          onAddToCart({
                            product_id: rec.sideProduct.id,
                            title: rec.sideProduct.title,
                            variant_name: "½ kg",
                            quantity: 1,
                            unit_price: rec.sideProduct.variants?.[0]?.price || 14000,
                            image_url: rec.sideProduct.image_url,
                            customizations: [],
                            removed_ingredients: [],
                            notes: "",
                          })
                        }
                        class="text-roti-amber font-bold hover:underline"
                      >
                        + Sumar papas con cheddar
                      </button>
                    </div>
                  `}
                </div>
              `}
        </div>
      </div>
    </section>
  `;
}
