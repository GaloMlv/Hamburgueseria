import { formatARS, html } from "../utils.js";

const { useState } = window.React;

const QUESTIONS = [
  {
    key: "style",
    question: "¿Preferís sabores clásicos o intensos?",
    options: [
      { value: "clasico", label: "Clásicos bien completos", desc: "Jamón, queso, lechuga, tomate, huevo y salsas de la casa" },
      { value: "intenso", label: "Intensos y potentes", desc: "Doble o triple cheddar, cebolla caramelizada, panceta" },
    ],
  },
  {
    key: "cheddar",
    question: "¿Te gusta el cheddar?",
    options: [
      { value: "si", label: "¡Sí, cuanto más mejor!", desc: "Quiero queso cheddar bien fundido" },
      { value: "no", label: "Prefiero queso clásico", desc: "Me va más el estilo tradicional sin cheddar" },
    ],
  },
  {
    key: "bacon",
    question: "¿Preferís panceta?",
    options: [
      { value: "si", label: "Sí, panceta crocante", desc: "Ese toque ahumado que no puede faltar" },
      { value: "no", label: "Sin panceta", desc: "Prefiero disfrutar la carne y el queso sin panceta" },
    ],
  },
  {
    key: "spicy",
    question: "¿Te gustan las combinaciones picantes?",
    options: [
      { value: "si", label: "Sí, me gusta el picante", desc: "Quiero un toque picante ahumado" },
      { value: "no", label: "No, prefiero suave", desc: "Barbacoa y lactonesa de la casa" },
    ],
  },
  {
    key: "size",
    question: "¿Qué cantidad de comida buscás?",
    options: [
      { value: "simple", label: "Tranqui / Justa", desc: "1 medallón, ideal para comer liviano (con papas)" },
      { value: "doble", label: "Doble contundente", desc: "2 medallones + papas fritas" },
      { value: "bestia", label: "Hambre feroz (Triple / XL)", desc: "3 medallones o porción gigante" },
    ],
  },
];

export function BurgerRecommender({ products, onAddToCart, onCustomizeBurger }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});

  const choose = (qKey, value) => {
    const next = { ...answers, [qKey]: value };
    setAnswers(next);
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  const getRecommendation = () => {
    const byId = (id) => products.find((p) => p.id === id);
    const simple = byId("ce7de649");
    const tranqui = byId("fb157ce9");
    const copada = byId("ae1debc6");
    const verdadera = byId("cba6b0f0");
    const lomoCopado = byId("772492bf");

    let primary = copada || tranqui || simple || products[0];
    let reason = "Equilibrio perfecto de la plancha de Roti Bombal.";
    let spicyTip = false;

    if (answers.size === "simple" && answers.cheddar === "no" && answers.bacon === "no") {
      primary = simple || primary;
      reason = "Buscás algo clásico y en su medida justa: la Simple trae medallón de carne, jamón, queso, lechuga, tomate, huevo, lactonesa, barbacoa de la casa y papas fritas.";
    } else if (answers.size === "bestia" && answers.bacon === "no") {
      primary = verdadera || primary;
      reason = "Para hambre feroz y sin panceta, la Verdadera es imbatible: tres medallones de carne, triple cheddar, cebolla caramelizada, cebolla cruda, doble huevo y papas fritas.";
    } else if (answers.bacon === "si" && (answers.cheddar === "si" || answers.style === "intenso")) {
      primary = answers.size === "bestia" ? (verdadera || copada) : (copada || primary);
      reason =
        primary?.id === "ae1debc6"
          ? "Sos fan del sabor intenso con cheddar y panceta: la Copada combina dos medallones, panceta, doble cheddar, huevo y barbacoa de la casa con papas fritas."
          : "Por el tamaño que buscás te recomendamos la Verdadera (o podés sumar panceta en nuestro personalizador por capas).";
    } else if (answers.style === "clasico" || answers.cheddar === "no") {
      primary = answers.size === "simple" ? simple : tranqui || simple;
      reason =
        primary?.id === "fb157ce9"
          ? "Te van los sabores clásicos pero contundentes: la Tranqui suma dos medallones, jamón, queso, lechuga, tomate, huevo, barbacoa de la casa y papas fritas."
          : "Una clásica completa con jamón, queso, huevo, vegetales frescos, lactonesa y barbacoa de la casa.";
    } else if (answers.size === "bestia") {
      primary = verdadera || copada;
      reason = "Triple medallón, triple cheddar, cebolla caramelizada, cebolla cruda y doble huevo con papas fritas.";
    }

    if (answers.spicy === "si") {
      spicyTip = true;
    }

    const secondary = primary?.id === "ae1debc6" ? lomoCopado || verdadera : copada || tranqui;
    return { primary, secondary, reason, spicyTip };
  };

  const finished = step >= QUESTIONS.length;
  const currentQ = QUESTIONS[step];
  const rec = finished ? getRecommendation() : null;

  return html`
    <section id="recomendador" class="py-14 sm:py-20 bg-roti-espresso/75 border-b border-white/10">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-2xl mx-auto mb-10">
          <span class="text-xs font-extrabold uppercase tracking-widest text-roti-greenGlow">
            Asistente de Menú Roti Bombal
          </span>
          <h2 class="font-display text-4xl sm:text-5xl text-white mt-1">
            ENCONTRÁ TU HAMBURGUESA IDEAL
          </h2>
          <p class="text-sm sm:text-base text-roti-stone mt-2">
            Respondé 5 preguntas rápidas y te recomendamos el producto real de nuestra carta que mejor va con vos.
          </p>
        </div>

        <div class="bg-roti-card border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl">
          ${!finished
            ? html`
                <div class="space-y-6">
                  <!-- Progress Bar -->
                  <div class="space-y-2">
                    <div class="flex items-center justify-between text-xs font-bold text-roti-stone">
                      <span>Pregunta ${step + 1} de ${QUESTIONS.length}</span>
                      <span>${Math.round(((step + 1) / QUESTIONS.length) * 100)}%</span>
                    </div>
                    <div class="h-2 rounded-full bg-roti-void overflow-hidden">
                      <div
                        class="h-full bg-gradient-to-r from-roti-green to-roti-amber transition-all duration-300"
                        style=${{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <h3 class="font-display text-3xl sm:text-4xl text-white">${currentQ.question}</h3>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    ${currentQ.options.map(
                      (opt) => html`
                        <button
                          key=${opt.value}
                          onClick=${() => choose(currentQ.key, opt.value)}
                          class="p-5 rounded-2xl bg-roti-espresso hover:bg-roti-elevated border border-white/10 hover:border-roti-amber text-left transition group"
                        >
                          <div class="flex items-center justify-between">
                            <span class="font-bold text-base text-white group-hover:text-roti-amber transition">
                              ${opt.label}
                            </span>
                            <span class="text-roti-amber opacity-60 group-hover:opacity-100">→</span>
                          </div>
                          <p class="text-xs text-roti-stone mt-1.5">${opt.desc}</p>
                        </button>
                      `
                    )}
                  </div>

                  ${step > 0 &&
                  html`
                    <button
                      onClick=${() => setStep((s) => Math.max(0, s - 1))}
                      class="text-xs font-bold text-roti-stone hover:text-white"
                    >
                      ← Volver a la pregunta anterior
                    </button>
                  `}
                </div>
              `
            : html`
                <div class="space-y-6 animate-fade-up">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="px-3 py-1 rounded-full bg-roti-green/20 border border-roti-green/40 text-emerald-300 text-xs font-extrabold uppercase">
                      Tu match ideal en Roti Bombal
                    </span>
                    <button onClick=${reset} class="text-xs font-bold text-roti-amber hover:underline">
                      ↺ Volver a hacer el test
                    </button>
                  </div>

                  ${rec.primary &&
                  html`
                    <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-roti-espresso rounded-2xl p-5 border border-roti-amber/30">
                      <div class="md:col-span-5 rounded-xl overflow-hidden bg-roti-void h-52 sm:h-60">
                        <img
                          src=${rec.primary.image_url || "/static/images/burger-copada.webp"}
                          alt=${rec.primary.title}
                          class="w-full h-full object-cover"
                        />
                      </div>
                      <div class="md:col-span-7 space-y-4">
                        <div class="flex items-baseline justify-between gap-2">
                          <h3 class="font-display text-4xl text-white">${rec.primary.title}</h3>
                          <span class="font-display text-3xl text-roti-amber">${formatARS(rec.primary.price)}</span>
                        </div>
                        <p class="text-sm text-roti-cream leading-relaxed">${rec.reason}</p>
                        <p class="text-xs text-roti-stone">${rec.primary.description}</p>

                        ${rec.spicyTip &&
                        html`
                          <div class="p-3 rounded-xl bg-roti-ember/15 border border-roti-ember/40 text-xs text-orange-200">
                            🌶️ Como te gusta el picante: pedila con nota <strong>"con salsa picante aparte"</strong> o cargala en <strong>Armá tu Roti</strong> con nuestra salsa picante ahumada.
                          </div>
                        `}

                        <div class="flex flex-wrap gap-3 pt-1">
                          <button
                            onClick=${() =>
                              onAddToCart({
                                product_id: rec.primary.id,
                                title: rec.primary.title,
                                variant_name: "",
                                quantity: 1,
                                unit_price: rec.primary.price,
                                image_url: rec.primary.image_url,
                                customizations: rec.spicyTip ? ["Con toque picante"] : [],
                                removed_ingredients: [],
                                notes: rec.spicyTip ? "Agregar salsa picante si hay disponible" : "",
                              })
                            }
                            class="px-6 py-3 rounded-xl bg-roti-green hover:bg-roti-greenGlow text-white font-extrabold text-sm transition"
                          >
                            Pedir ahora · ${formatARS(rec.primary.price)}
                          </button>
                          <button
                            onClick=${() => onCustomizeBurger(rec.primary)}
                            class="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-roti-amber font-bold text-sm transition"
                          >
                            Personalizar por capas
                          </button>
                        </div>
                      </div>
                    </div>
                  `}

                  ${rec.secondary &&
                  html`
                    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-roti-void/60 border border-white/10 text-xs">
                      <span class="text-roti-stone">
                        También te puede tentar: <strong class="text-white">${rec.secondary.title}</strong> (${rec.secondary.variants?.length ? `Desde ${formatARS(rec.secondary.variants[0].price)}` : formatARS(rec.secondary.price)})
                      </span>
                      <a href="#menu" class="text-roti-amber font-bold hover:underline">Ver en el menú →</a>
                    </div>
                  `}
                </div>
              `}
        </div>
      </div>
    </section>
  `;
}
