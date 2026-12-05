import { useMemo } from "react";
import { Link } from "react-router-dom";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { BookingWidget } from "../components/sections/BookingWidget";
import { AnimatedCounter } from "../components/sections/AnimatedCounter";
import { useAuth } from "../context/AuthContext";
import {
  getProductDetailUrl,
  isItemAllowedForRole,
  isStandaloneProduct,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";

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
  "package-coaching-5",
  "retraite-joyu-reset",
  "breathwork-individuel",
  "accompagnement-nutritionnel",
  "ibook-joy-food",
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

function renderTitleWithGold(title: string, highlightGold?: string) {
  if (highlightGold && !title.includes(highlightGold)) {
    return (
      <>
        {title} <span className="text-[#96763f]">{highlightGold}</span>
      </>
    );
  }
  const token =
    highlightGold && title.includes(highlightGold)
      ? highlightGold
      : title.includes("Joy Food®")
      ? "Joy Food®"
      : title.includes("JOY FOOD®")
      ? "JOY FOOD®"
      : null;

  if (!token) return title;
  const idx = title.indexOf(token);
  return (
    <>
      {title.slice(0, idx)}
      <span className="text-[#96763f]">{token}</span>
      {title.slice(idx + token.length)}
    </>
  );
}

export function HomePage() {
  const { profile } = useAuth();
  const { allItems, loading: loadingProducts } = useCatalogProducts();

  const isParticulierRole = profile?.role === "particulier";

  // Sélection éditoriale de 6 offres phares claires et représentatives
  const featuredOffers = useMemo<EnrichedCatalogItem[]>(() => {
    const allowed = allItems.filter((item) =>
      isItemAllowedForRole(item, profile?.role)
    );
    if (allowed.length === 0) return [];

    const preferredIds = isParticulierRole
      ? FLAGSHIP_IDS_PARTICULIER_ONLY
      : FLAGSHIP_IDS_DEFAULT;

    const picked: EnrichedCatalogItem[] = [];
    for (const id of preferredIds) {
      const found = allowed.find((item) => item.id === id);
      if (found) picked.push(found);
    }

    for (const item of allowed) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
      }
    }

    return picked.slice(0, 6);
  }, [allItems, profile?.role, isParticulierRole]);

  return (
    <div>
      {/* 1. HERO ÉDITORIAL */}
      <section className="relative w-full min-h-[560px] lg:min-h-[640px] flex items-center justify-center text-center overflow-hidden py-16 md:py-24">
        <img
          src="/assets/accueil/Hero_accueil.jpg"
          alt="Échange serein en terrasse ouverte sur la nature"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b291f]/55 via-[#124837]/60 to-[#0b291f]/75" />

        <div className="relative z-10 max-w-[860px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-[13px] font-semibold tracking-[0.16em] uppercase text-[#ead9b5] mb-5">
            Neurosciences &nbsp;&bull;&nbsp; Leadership &nbsp;&bull;&nbsp; Corps &nbsp;&bull;&nbsp; Esprit
          </p>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.75rem] font-medium leading-[1.18] text-white mb-6">
            Développer ses capacités et son leadership personnel pour plus de sérénité, de cohésion et de performance durable.
          </h1>

          <p className="text-base sm:text-lg text-white/90 max-w-[700px] mx-auto mb-10 leading-relaxed">
            Face à l’accélération du monde, à la pression et à la perte de repères, renforcez vos ressources intérieures pour mieux vivre, décider et coopérer.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[320px] sm:max-w-none mx-auto">
            <Link
              to="/particuliers"
              className="min-w-[230px] px-8 py-4 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base border border-[#bfa36f] shadow-lg transition-colors"
            >
              Espace Particuliers &rarr;
            </Link>
            {!isParticulierRole && (
              <Link
                to="/entreprises"
                className="min-w-[230px] px-8 py-4 rounded-full bg-white/95 hover:bg-white text-[#463256] font-semibold text-base shadow-lg transition-colors"
              >
                Solutions Entreprises &rarr;
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 2. ORIENTATION RAPIDE : DEUX UNIVERS CLAIRS */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 sm:p-9 flex flex-col justify-between shadow-[0_6px_26px_rgba(24,34,30,0.04)]">
              <div>
                <span className="block text-xs font-semibold tracking-[0.16em] uppercase text-[#96763f] mb-2">
                  Pour vous-même
                </span>
                <h2 className="font-heading text-2xl sm:text-[1.75rem] font-medium text-[#124837] mb-3">
                  Accompagnements Particuliers
                </h2>
                <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed mb-6">
                  Séances individuelles de coaching, breathwork, retraites régénérantes de 7 jours et guides pratiques d’alimentation vivante Joy Food®.
                </p>
              </div>
              <div>
                <Link
                  to="/particuliers"
                  className="inline-flex items-center text-[15px] font-semibold text-[#124837] hover:text-[#96763f] transition-colors"
                >
                  Découvrir le parcours Particuliers &rarr;
                </Link>
              </div>
            </div>

            <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-[24px] p-7 sm:p-9 flex flex-col justify-between shadow-[0_6px_26px_rgba(70,50,86,0.04)]">
              <div>
                <span className="block text-xs font-semibold tracking-[0.16em] uppercase text-[#463256] mb-2">
                  Pour votre organisation
                </span>
                <h2 className="font-heading text-2xl sm:text-[1.75rem] font-medium text-[#463256] mb-3">
                  Solutions Entreprises &amp; Équipes
                </h2>
                <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed mb-6">
                  Formations au management 3.0, prévention du stress, journées de cohésion, conférences et séminaires sur mesure pour dirigeants, RH et équipes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to="/entreprises"
                  className="inline-flex items-center text-[15px] font-semibold text-[#463256] hover:text-[#96763f] transition-colors"
                >
                  Explorer nos programmes B2B &rarr;
                </Link>
                <Link
                  to="/demande-devis"
                  className="inline-flex items-center text-sm font-semibold px-4 py-2 rounded-full bg-[#463256] hover:bg-[#332340] text-white transition-colors"
                >
                  Demander un devis
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. LA MÉTHODE JOYU SCIENCE */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f5f1e8] border border-[#e4ded0] rounded-[28px] p-7 sm:p-11">
            <div className="max-w-[760px] mx-auto text-center mb-10">
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2.5">
                Approche intégrative
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.15rem] font-medium text-[#124837] mb-3.5">
                La méthode JoYu Science
              </h2>
              <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                Et si le changement commençait de l’intérieur ? Face à la surcharge mentale, aux tensions relationnelles ou au désengagement, notre méthode relie clarté cognitive, régulation corporelle et qualité des interactions.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.45fr] gap-10 items-center">
              <VennDiagramSvg />

              <div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#e4ded0] rounded-[20px] p-6">
                    <span className="block font-heading text-2xl text-[#96763f] mb-2">
                      01
                    </span>
                    <h3 className="font-heading text-lg font-semibold text-[#18221e] mb-2">
                      Discerner
                    </h3>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Affiner ses perceptions, prendre du recul et retrouver sa lucidité face à la pression.
                    </p>
                  </div>

                  <div className="bg-white border border-[#e4ded0] rounded-[20px] p-6">
                    <span className="block font-heading text-2xl text-[#96763f] mb-2">
                      02
                    </span>
                    <h3 className="font-heading text-lg font-semibold text-[#18221e] mb-2">
                      Aligner &amp; Ancrer
                    </h3>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Mobiliser ses ressources neurocorporelles pour apaiser durablement la surcharge mentale.
                    </p>
                  </div>

                  <div className="bg-white border border-[#e4ded0] rounded-[20px] p-6">
                    <span className="block font-heading text-2xl text-[#96763f] mb-2">
                      03
                    </span>
                    <h3 className="font-heading text-lg font-semibold text-[#18221e] mb-2">
                      Transformer
                    </h3>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Développer son leadership personnel et instaurer des relations fluides et constructives.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex justify-center md:justify-start">
                  <Link
                    to="/methode"
                    className="inline-flex items-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                  >
                    Comprendre la méthode en détail &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SÉLECTION D'ACCOMPAGNEMENTS PHARES (GRILLE LISIBLE) */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Sélection essentielle
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.15rem] font-medium text-[#124837]">
                Nos accompagnements &amp; éditions phares
              </h2>
              <p className="text-[15px] text-[#5b6963] mt-1.5 max-w-[620px]">
                Cliquez sur une prestation pour consulter sa présentation complète, son déroulé et ses modalités avant de réserver.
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
            <div className="py-14 text-center text-[15px] text-[#5b6963]">
              Chargement des accompagnements...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {featuredOffers.map((item) => {
                const isB2B = item.universe === "entreprises";
                const standalone = isStandaloneProduct(item);

                return (
                  <Link
                    key={item.id}
                    to={getProductDetailUrl(item)}
                    className="group bg-white border border-[#e4ded0] hover:border-[#bfa36f] rounded-[24px] overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_rgba(24,34,30,0.04)] hover:shadow-[0_12px_32px_rgba(24,34,30,0.08)] transition-all"
                  >
                    <div>
                      <div className="relative w-full h-48 overflow-hidden bg-[#f5f1e8]">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover object-[center_25%] transition-transform duration-500 group-hover:scale-105"
                        />
                        <span
                          className={`absolute top-3.5 left-3.5 text-xs font-semibold px-3 py-1 rounded-full ${
                            isB2B
                              ? "bg-[#463256]/95 text-white"
                              : standalone
                              ? "bg-[#fcfbf8]/95 text-[#18221e] border border-[#dcd5c5]"
                              : "bg-[#124837]/95 text-white"
                          }`}
                        >
                          {isB2B
                            ? "Entreprise • Sur devis"
                            : standalone
                            ? "Guide numérique • Sans compte"
                            : item.duration
                            ? item.duration.replace("*", "")
                            : "Particuliers"}
                        </span>
                      </div>

                      <div className="p-6 pb-4">
                        {item.sectionTitle && (
                          <span
                            className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                              isB2B ? "text-[#463256]" : "text-[#96763f]"
                            }`}
                          >
                            {item.sectionTitle}
                          </span>
                        )}
                        <h3
                          className={`font-heading text-xl font-medium mb-2.5 leading-snug ${
                            isB2B ? "text-[#463256]" : "text-[#124837]"
                          }`}
                        >
                          {renderTitleWithGold(item.title, item.highlightGold)}
                        </h3>
                        <p className="text-[15px] text-[#33403b] leading-relaxed line-clamp-3">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-[#efeae0] flex items-center justify-between gap-3 bg-[#faf8f3]/60">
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
                        Découvrir &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. L'ACCOMPAGNEMENT CHRISTIE */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-[28px] p-7 sm:p-11">
            <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-9 lg:gap-12 items-center">
              <div className="w-full h-[290px] sm:h-[370px] rounded-[22px] overflow-hidden">
                <img
                  src="/assets/Section_Accompagnement_Christie/accueil-apropos.jpg"
                  alt="Christie — Accompagnement JoYu Science"
                  className="w-full h-full object-cover object-[center_20%]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                  Expertise &amp; Présence
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-6">
                  Un accompagnement humain, rigoureux et sur mesure
                </h2>

                <ul className="flex flex-col gap-4 text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                  <li className="flex items-start gap-3.5">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                    <span>
                      Plus de <strong className="text-[#18221e]">20 ans d’expérience</strong> dans l’accompagnement humain, nourris par le coaching, les neurosciences appliquées, la nutrition vivante et les pratiques neurocorporelles.
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                    <span>
                      Une <strong className="text-[#18221e]">approche intégrative et perspicace</strong>, alliant rigueur méthodologique, intuition et compréhension fine des mécanismes humains.
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                    <span>
                      Une <strong className="text-[#18221e]">écoute authentique</strong>, à La Réunion, à l’Île Maurice ou en visioconférence, pour des évolutions profondes et durables.
                    </span>
                  </li>
                </ul>

                <div className="mt-7">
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

      {/* 6. REPÈRES & TÉMOIGNAGES */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                target: 20,
                label: "Années d’expérience",
                sub: "Accompagnement individuel & leadership",
              },
              {
                target: 1500,
                label: "Personnes accompagnées",
                sub: "Séances, retraites & ateliers collectifs",
              },
              {
                target: 120,
                label: "Organisations conseillées",
                sub: "Dirigeants, CODIR, managers & équipes",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-[#e4ded0] rounded-[22px] p-8 text-center shadow-[0_4px_20px_rgba(24,34,30,0.03)]"
              >
                <span className="block font-heading text-4xl md:text-5xl font-medium text-[#124837] mb-2">
                  <AnimatedCounter target={stat.target} />
                </span>
                <span className="block text-base font-semibold text-[#18221e] mb-1">
                  {stat.label}
                </span>
                <span className="block text-sm text-[#5b6963]">{stat.sub}</span>
              </div>
            ))}
          </div>

          <div>
            <div className="text-center mb-10">
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Retours d’expérience
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
                Ce qu’en disent les personnes accompagnées
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((t) => (
                <article
                  key={t.name}
                  className="bg-white border border-[#e4ded0] rounded-[22px] p-7 flex flex-col justify-between shadow-[0_4px_20px_rgba(24,34,30,0.03)]"
                >
                  <p className="text-[15px] text-[#33403b] leading-relaxed mb-6">
                    {t.text}
                  </p>
                  <div className="border-t border-[#efeae0] pt-4">
                    <span className="block text-[15px] font-semibold text-[#124837]">
                      {t.name}
                    </span>
                    <span className="block text-sm text-[#5b6963]">
                      {t.role}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. BARRE DE RÉSERVATION EN DIRECT */}
      <section className="pt-8 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <BookingWidget
            variant="green"
            eyebrow="Agenda en ligne"
            title="Réserver une séance individuelle"
            subtitle="Choisissez un jour ouvert pour consulter les horaires disponibles."
            ctaLabel="Continuer →"
          />
        </div>
      </section>
    </div>
  );
}
