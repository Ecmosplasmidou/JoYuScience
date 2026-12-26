import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Building2, CalendarCheck, Check, Sparkles } from "lucide-react";
import { BookingWidget } from "../components/sections/BookingWidget";
import { CompactMethodeSection } from "../components/sections/CompactMethodeSection";
import { AnimatedCounter } from "../components/sections/AnimatedCounter";
import { useAuth } from "../context/AuthContext";
import {
  deduplicateCatalogItemsByCategory,
  getProductDetailUrl,
  isItemAllowedForRole,
  isStandaloneProduct,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";
import { renderTitleWithGold } from "../components/sections/CatalogShowcase";
import { HorizontalProductScroller } from "../components/sections/HorizontalProductScroller";

const FLAGSHIP_IDS_DEFAULT = [
  "seance-decouverte",
  "retraite-joyu-reset",
  "breathwork-individuel",
  "ibook-joy-food",
  "formation-leadership-30",
  "team-building-collective",
];

const FLAGSHIP_IDS_PARTICULIER_ONLY = [
  "seance-decouverte",
  "formation-decouverte",
  "retraite-joyu-reset",
  "breathwork-individuel",
  "accompagnement-nutritionnel",
  "ibook-joy-food",
];

const PARTICULIERS_HIGHLIGHTS = [
  "Coaching individuel & séance découverte",
  "Breathwork & régulation nerveuse",
  "Retraites immersives de 7 jours",
  "Nutrition vivante & guides Joy Food®",
];

const ENTREPRISES_HIGHLIGHTS = [
  "Formations Management 3.0 & Leadership",
  "Coaching dirigeants & CODIR",
  "Team Building & séminaires sur mesure",
  "Prévention du stress, QVT & conférences",
];

const TESTIMONIALS = [
  {
    text: "« Un accompagnement d’une rare justesse. Dès les premières séances, j’ai retrouvé une clarté intérieure et une sérénité durable dans mes décisions. »",
    name: "Claire Fontenay",
    role: "Directrice des Opérations • Océan Indien",
  },
  {
    text: "« Le parcours de 5 séances suivi de la retraite a transformé ma posture managériale et apaisé durablement la communication avec mes équipes. »",
    name: "Marc-Antoine Hoarau",
    role: "Dirigeant d’entreprise • La Réunion",
  },
  {
    text: "« L’alliance des neurosciences et des pratiques respiratoires offre des outils concrets, immédiatement applicables face à la pression quotidienne. »",
    name: "Sonia Kervadec",
    role: "Directrice des Ressources Humaines",
  },
];

export function HomePage() {
  const { profile } = useAuth();
  const { allItems, loading: loadingProducts } = useCatalogProducts();

  const isParticulierRole = profile?.role === "particulier";

  // Sélection éditoriale : 1 seule offre par catégorie (aucune image répétée)
  const featuredOffers = useMemo<EnrichedCatalogItem[]>(() => {
    const allowed = allItems.filter((item) =>
      isItemAllowedForRole(item, profile?.role)
    );
    if (allowed.length === 0) return [];

    const preferredIds = isParticulierRole
      ? FLAGSHIP_IDS_PARTICULIER_ONLY
      : FLAGSHIP_IDS_DEFAULT;

    const orderedCandidates: EnrichedCatalogItem[] = [];
    for (const id of preferredIds) {
      const found = allowed.find((item) => item.id === id);
      if (found) orderedCandidates.push(found);
    }
    for (const item of allowed) {
      if (!orderedCandidates.some((p) => p.id === item.id)) {
        orderedCandidates.push(item);
      }
    }

    return deduplicateCatalogItemsByCategory(orderedCandidates).slice(0, 6);
  }, [allItems, profile?.role, isParticulierRole]);

  return (
    <div>
      {/* 1. HERO VISUEL ÉPURÉ : MARQUE FORTE + PHRASE COURTE */}
      <section className="relative w-full min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] flex items-center justify-center text-center overflow-hidden py-16 md:py-24">
        <img
          src="/assets/accueil/Hero_accueil.jpg"
          alt="Échange serein en terrasse ouverte sur la nature"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b291f]/45 via-[#124837]/55 to-[#0b291f]/75" />

        <div className="relative z-10 max-w-[820px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-[11px] sm:text-[13px] font-semibold tracking-[0.2em] uppercase text-[#ead9b5] mb-4">
            Neurosciences &nbsp;&bull;&nbsp; Leadership &nbsp;&bull;&nbsp; Corps &nbsp;&bull;&nbsp; Esprit
          </p>

          <h1 className="font-heading text-5xl sm:text-6xl lg:text-[5rem] font-medium leading-[1.05] tracking-tight text-white mb-4 sm:mb-5 drop-shadow-[0_2px_18px_rgba(0,0,0,0.28)]">
            JoYu <span className="text-[#ead9b5]">Science</span>
          </h1>

          <p className="text-lg sm:text-xl lg:text-[1.4rem] font-medium text-white/95 max-w-[600px] mx-auto mb-8 sm:mb-10 leading-snug">
            Développez votre potentiel.<br></br> 
            Transformez votre quotidien.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3.5 max-w-[300px] sm:max-w-none mx-auto">
            <Link
              to="/particuliers"
              className="min-w-[230px] px-7 py-3.5 sm:py-4 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base border border-[#bfa36f] shadow-lg transition-colors"
            >
              Services Particuliers &rarr;
            </Link>
            {!isParticulierRole && (
              <Link
                to="/entreprises"
                className="min-w-[230px] px-7 py-3.5 sm:py-4 rounded-full bg-[#463256] hover:bg-[#332340] text-white font-semibold text-base border border-white/30 shadow-lg transition-colors"
              >
                Services Entreprises &rarr;
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 1B. ARGUMENTAIRE ÉDITORIAL SOUS LE VISUEL */}
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-9 sm:py-12">
        <div className="max-w-[880px] mx-auto px-5 md:px-8 text-center">
          <h2 className="font-heading text-xl sm:text-2xl lg:text-[1.85rem] font-medium leading-snug text-[#124837] mb-3">
            Développer ses capacités et son leadership personnel pour plus de sérénité, de cohésion et de performance durable.
          </h2>
          <p className="text-[15px] sm:text-base text-[#33403b] max-w-[720px] mx-auto leading-relaxed">
            Face à l’accélération du monde, à la pression et à la perte de repères, renforcez vos ressources intérieures pour mieux vivre, décider et coopérer.
          </p>
        </div>
      </section>

      {/* 2. SERVICES PARTICULIERS (VERT) & SERVICES ENTREPRISES (VIOLET) */}
      <section className="py-10 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center max-w-[680px] mx-auto mb-7 sm:mb-10">
            <span className="block text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-1.5">
              Deux univers dédiés
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#18221e]">
              Choisissez votre espace d’accompagnement
            </h2>
          </div>

          <div
            className={`grid grid-cols-1 ${
              isParticulierRole ? "max-w-[680px] mx-auto" : "md:grid-cols-2"
            } gap-5 sm:gap-7`}
          >
            {/* CARTE VERT AFFIRMÉ — SERVICES PARTICULIERS */}
            <article className="rounded-[24px] overflow-hidden border-2 border-[#124837]/25 bg-[#f2f7f4] shadow-[0_10px_30px_rgba(18,72,55,0.08)] flex flex-col justify-between">
              <div>
                <div className="bg-gradient-to-r from-[#124837] to-[#0d3a2c] px-6 py-5 sm:px-8 sm:py-6 text-white">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#ead9b5]">
                      <Sparkles className="w-3.5 h-3.5" />
                      Pour vous-même
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-white">
                      Présentiel &amp; Visio
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl sm:text-[1.8rem] font-medium text-white leading-tight">
                    Services Particuliers
                  </h3>
                </div>

                <div className="p-5 sm:p-7">
                  <ul className="grid grid-cols-1 gap-2.5 mb-5">
                    {PARTICULIERS_HIGHLIGHTS.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 bg-white/90 border border-[#124837]/12 rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-medium text-[#18221e]"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#124837] text-white inline-flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-5 pb-6 sm:px-7 sm:pb-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <a
                  href="#reservation-accueil"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm transition-colors text-center"
                >
                  <CalendarCheck className="w-4 h-4" />
                  Réserver une séance
                </a>
                <Link
                  to="/particuliers"
                  className="inline-flex items-center justify-center px-5 py-3 rounded-full bg-white hover:bg-[#e8f1ec] text-[#124837] border border-[#124837]/30 font-semibold text-sm transition-colors text-center"
                >
                  Voir les prestations &rarr;
                </Link>
              </div>
            </article>

            {/* CARTE VIOLET AFFIRMÉ — SERVICES ENTREPRISES */}
            {!isParticulierRole && (
              <article className="rounded-[24px] overflow-hidden border-2 border-[#463256]/25 bg-[#f6f2fa] shadow-[0_10px_30px_rgba(70,50,86,0.09)] flex flex-col justify-between">
                <div>
                  <div className="bg-gradient-to-r from-[#463256] to-[#312040] px-6 py-5 sm:px-8 sm:py-6 text-white">
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#ead9b5]">
                        <Building2 className="w-3.5 h-3.5" />
                        Pour votre organisation
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-white">
                        Sur mesure &bull; B2B
                      </span>
                    </div>
                    <h3 className="font-heading text-2xl sm:text-[1.8rem] font-medium text-white leading-tight">
                      Services Entreprises
                    </h3>
                  </div>

                  <div className="p-5 sm:p-7">
                    <ul className="grid grid-cols-1 gap-2.5 mb-5">
                      {ENTREPRISES_HIGHLIGHTS.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2.5 bg-white/90 border border-[#463256]/12 rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-medium text-[#18221e]"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#463256] text-white inline-flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-5 pb-6 sm:px-7 sm:pb-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <Link
                    to="/demande-devis"
                    className="inline-flex items-center justify-center px-5 py-3 rounded-full bg-[#463256] hover:bg-[#332340] text-white font-semibold text-sm transition-colors text-center"
                  >
                    Demander un devis &rarr;
                  </Link>
                  <Link
                    to="/entreprises"
                    className="inline-flex items-center justify-center px-5 py-3 rounded-full bg-white hover:bg-[#ede6f4] text-[#463256] border border-[#463256]/30 font-semibold text-sm transition-colors text-center"
                  >
                    Voir les programmes &rarr;
                  </Link>
                </div>
              </article>
            )}
          </div>
        </div>
      </section>

      {/* 3. SÉLECTION DE PRESTATIONS PHARES */}
      <section className="py-10 sm:py-14 bg-[#faf8f3]/70 border-y border-[#e4ded0]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-9">
            <div>
              <span className="block text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-1.5">
                Prestations phares
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.1rem] font-medium text-[#124837]">
                Nos accompagnements &amp; éditions essentiels
              </h2>
              <p className="text-sm sm:text-[15px] text-[#5b6963] mt-1 max-w-[620px]">
                Sélectionnez une prestation pour découvrir son déroulé, son tarif et réserver votre créneau.
              </p>
            </div>

            <Link
              to="/boutique"
              className="inline-flex items-center self-start md:self-auto px-5 py-2.5 rounded-full border border-[#dcd5c5] bg-white hover:border-[#124837] text-sm font-semibold text-[#124837] transition-colors"
            >
              Voir tout le catalogue &rarr;
            </Link>
          </div>

          {loadingProducts && featuredOffers.length === 0 ? (
            <div className="py-12 text-center text-[15px] text-[#5b6963]">
              Chargement des accompagnements...
            </div>
          ) : (
            <HorizontalProductScroller variant="green">
              {featuredOffers.map((item) => {
                const isB2B = item.universe === "entreprises";
                const standalone = isStandaloneProduct(item);

                return (
                  <Link
                    key={item.id}
                    to={getProductDetailUrl(item)}
                    className={`group w-[285px] sm:w-[340px] lg:w-[368px] shrink-0 snap-start bg-white rounded-[22px] overflow-hidden flex flex-col justify-between transition-all shadow-[0_6px_22px_rgba(24,34,30,0.04)] hover:shadow-[0_12px_30px_rgba(24,34,30,0.09)] border-2 ${
                      isB2B
                        ? "border-[#463256]/20 hover:border-[#463256]/60"
                        : "border-[#124837]/15 hover:border-[#124837]/55"
                    }`}
                  >
                    <div>
                      <div className="relative w-full h-44 sm:h-48 overflow-hidden bg-[#f5f1e8]">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover object-[center_25%] transition-transform duration-500 group-hover:scale-105"
                        />
                        <span
                          className={`absolute top-3 left-3 text-xs font-semibold px-3 py-1 rounded-full ${
                            isB2B
                              ? "bg-[#463256] text-white"
                              : standalone
                              ? "bg-[#fcfbf8]/95 text-[#18221e] border border-[#dcd5c5]"
                              : "bg-[#124837] text-white"
                          }`}
                        >
                          {isB2B
                            ? "Services Entreprises"
                            : standalone
                            ? "Guide numérique"
                            : item.duration
                            ? `Particuliers • ${item.duration.replace("*", "")}`
                            : "Services Particuliers"}
                        </span>
                      </div>

                      <div className="p-5 pb-3.5">
                        {item.sectionTitle && (
                          <span
                            className={`block text-[11px] font-semibold uppercase tracking-wider mb-1 ${
                              isB2B ? "text-[#463256]" : "text-[#96763f]"
                            }`}
                          >
                            {item.sectionTitle}
                          </span>
                        )}
                        <h3
                          className={`font-heading text-lg sm:text-xl font-medium mb-2 leading-snug ${
                            isB2B ? "text-[#463256]" : "text-[#124837]"
                          }`}
                        >
                          {renderTitleWithGold(item.title, item.highlightGold)}
                        </h3>
                        <p className="text-sm text-[#33403b] leading-relaxed line-clamp-2 sm:line-clamp-3">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`px-5 py-3.5 border-t flex items-center justify-between gap-3 ${
                        isB2B
                          ? "border-[#e6ddf0] bg-[#f8f5fc]"
                          : "border-[#e4eee9] bg-[#f4f9f6]"
                      }`}
                    >
                      <div>
                        <span
                          className={`font-heading text-lg font-semibold ${
                            isB2B ? "text-[#463256]" : "text-[#124837]"
                          }`}
                        >
                          {item.price}
                        </span>
                        {item.priceNote && (
                          <span className="text-xs text-[#5b6963] ml-1.5">
                            {item.priceNote}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-sm font-semibold ${
                          isB2B ? "text-[#463256]" : "text-[#124837]"
                        } group-hover:translate-x-0.5 transition-transform`}
                      >
                        {isB2B ? "Voir & Devis →" : "Découvrir →"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </HorizontalProductScroller>
          )}

          {/* 4. RÉSERVATION EN DIRECT & DEVIS DIRECTEMENT SOUS LES PRESTATIONS */}
          <div id="reservation-accueil" className="mt-8 sm:mt-10 scroll-mt-24 space-y-4">
            <BookingWidget
              variant="green"
              eyebrow="Réservation rapide • Particuliers"
              title="Réserver votre séance en ligne"
              subtitle="Sélectionnez un jour ouvert pour consulter les créneaux disponibles."
              ctaLabel="Réserver ce créneau →"
            />

            {!isParticulierRole && (
              <div className="bg-gradient-to-r from-[#463256] to-[#312040] border border-[#bfa36f]/40 rounded-[22px] px-6 py-5 sm:px-8 sm:py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_10px_28px_rgba(70,50,86,0.16)]">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ead9b5] mb-1">
                    Services Entreprises &bull; Sur mesure
                  </span>
                  <p className="font-heading text-lg sm:text-xl font-medium text-white leading-snug">
                    Un projet pour vos dirigeants, managers ou équipes ?
                  </p>
                </div>
                <Link
                  to="/demande-devis"
                  className="inline-flex items-center justify-center bg-[#ead9b5] hover:bg-white text-[#18221e] font-semibold text-sm sm:text-[15px] px-6 py-3 rounded-full transition-colors shrink-0"
                >
                  Demander un devis &rarr;
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. LA MÉTHODE JOYU SCIENCE (COMPACTE SUR MOBILE + DIAGRAMME AVEC NEUROPLASTICITÉ) */}
      <CompactMethodeSection />

      {/* 6. L'ACCOMPAGNEMENT CHRISTIE */}
      <section className="py-10 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-[24px] sm:rounded-[28px] p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-[0.78fr_1.22fr] gap-7 lg:gap-12 items-center">
              <div className="w-full h-[250px] sm:h-[360px] rounded-[20px] overflow-hidden">
                <img
                  src="/assets/Section_Accompagnement_Christie/accueil-apropos.jpg"
                  alt="Christie — Accompagnement JoYu Science"
                  className="w-full h-full object-cover object-[center_20%]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-1.5">
                  Expertise &amp; Présence
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-5">
                  Un accompagnement humain, rigoureux et sur mesure
                </h2>

                <ul className="flex flex-col gap-3.5 text-sm sm:text-base text-[#33403b] leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                    <span>
                      Plus de <strong className="text-[#18221e]">20 ans d’expérience</strong> dans l’accompagnement humain, nourris par le coaching, les neurosciences appliquées, la nutrition vivante et les pratiques neurocorporelles.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                    <span>
                      Une <strong className="text-[#18221e]">approche intégrative et perspicace</strong>, alliant rigueur méthodologique, intuition et compréhension fine des mécanismes humains.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                    <span>
                      Une <strong className="text-[#18221e]">écoute authentique</strong>, à La Réunion, à l’Île Maurice ou en visioconférence, pour des évolutions profondes et durables.
                    </span>
                  </li>
                </ul>

                <div className="mt-6">
                  <Link
                    to="/a-propos"
                    className="inline-flex items-center font-semibold text-[15px] text-[#124837] hover:text-[#96763f] transition-colors"
                  >
                    En savoir plus sur mon parcours &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. REPÈRES & TÉMOIGNAGES */}
      <section className="pt-8 pb-20 md:pt-12 md:pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 space-y-12 sm:space-y-16">
          <div className="grid grid-cols-3 gap-3 sm:gap-6">
            {[
              {
                target: 20,
                label: "Années d’expérience",
                sub: "Coaching & leadership",
              },
              {
                target: 1500,
                label: "Personnes accompagnées",
                sub: "Séances & retraites",
              },
              {
                target: 120,
                label: "Organisations conseillées",
                sub: "Dirigeants & équipes",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-[#e4ded0] rounded-[18px] sm:rounded-[22px] p-4 sm:p-7 text-center shadow-[0_4px_18px_rgba(24,34,30,0.03)]"
              >
                <span className="block font-heading text-2xl sm:text-4xl md:text-5xl font-medium text-[#124837] mb-1">
                  <AnimatedCounter target={stat.target} />
                </span>
                <span className="block text-xs sm:text-base font-semibold text-[#18221e] leading-snug mb-0.5">
                  {stat.label}
                </span>
                <span className="hidden sm:block text-sm text-[#5b6963]">
                  {stat.sub}
                </span>
              </div>
            ))}
          </div>

          <div>
            <div className="text-center mb-7 sm:mb-10">
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-1.5">
                Retours d’expérience
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
                Ce qu’en disent les personnes accompagnées
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {TESTIMONIALS.map((t) => (
                <article
                  key={t.name}
                  className="bg-white border border-[#e4ded0] rounded-[20px] sm:rounded-[22px] p-6 sm:p-7 flex flex-col justify-between shadow-[0_4px_18px_rgba(24,34,30,0.03)]"
                >
                  <p className="text-sm sm:text-[15px] text-[#33403b] leading-relaxed mb-5">
                    {t.text}
                  </p>
                  <div className="border-t border-[#efeae0] pt-3.5">
                    <span className="block text-[15px] font-semibold text-[#124837]">
                      {t.name}
                    </span>
                    <span className="block text-xs sm:text-sm text-[#5b6963]">
                      {t.role}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
