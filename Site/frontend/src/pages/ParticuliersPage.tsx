import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CompactMethodeSection } from "../components/sections/CompactMethodeSection";
import { BookingWidget } from "../components/sections/BookingWidget";
import { useAuth } from "../context/AuthContext";
import {
  deduplicateCatalogItemsByCategory,
  getProductDetailUrl,
  isParticulierCatalogItem,
  isStandaloneProduct,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";
import { renderTitleWithGold } from "../components/sections/CatalogShowcase";
import { HorizontalProductScroller } from "../components/sections/HorizontalProductScroller";

type ParticulierCategoryFilter =
  | "essentiels"
  | "all"
  | "coaching"
  | "retraites"
  | "ateliers"
  | "ibooks";

const PARTICULIER_FILTER_PILLS: Array<{
  key: ParticulierCategoryFilter;
  label: string;
}> = [
  { key: "essentiels", label: "Les essentiels" },
  { key: "coaching", label: "Coaching & Parcours" },
  { key: "retraites", label: "Retraites 7 jours" },
  { key: "ateliers", label: "Breathwork & Joy Food®" },
  { key: "ibooks", label: "Guides numériques" },
  { key: "all", label: "Tout voir" },
];

const ESSENTIAL_PARTICULIER_IDS = [
  "seance-decouverte",
  "formation-decouverte",
  "breathwork-individuel",
  "retraite-joyu-reset",
  "accompagnement-nutritionnel",
  "ibook-joy-food",
];

export function ParticuliersPage() {
  const { user, profile } = useAuth();
  const { allItems, loading: loadingProducts } = useCatalogProducts();
  const [partFilter, setPartFilter] =
    useState<ParticulierCategoryFilter>("essentiels");

  const particulierProducts = useMemo<EnrichedCatalogItem[]>(() => {
    const base = allItems.filter((item) =>
      isParticulierCatalogItem(item, profile?.role)
    );

    const ordered = [...base].sort((a, b) => {
      const aIsIbook = a.sectionNumber === "01" ? 1 : 0;
      const bIsIbook = b.sectionNumber === "01" ? 1 : 0;
      if (aIsIbook !== bIsIbook) return aIsIbook - bIsIbook;
      return a.sectionNumber.localeCompare(b.sectionNumber, undefined, {
        numeric: true,
      });
    });

    if (partFilter === "all") {
      return deduplicateCatalogItemsByCategory(ordered);
    }

    if (partFilter === "essentiels") {
      const candidates: EnrichedCatalogItem[] = [];
      for (const id of ESSENTIAL_PARTICULIER_IDS) {
        const match = ordered.find((i) => i.id === id);
        if (match) candidates.push(match);
      }
      for (const item of ordered) {
        if (!candidates.some((p) => p.id === item.id)) candidates.push(item);
      }
      return deduplicateCatalogItemsByCategory(candidates).slice(0, 6);
    }

    if (partFilter === "ibooks") {
      return deduplicateCatalogItemsByCategory(
        ordered.filter(
          (i) => isStandaloneProduct(i) || i.categories.includes("ibooks")
        )
      );
    }

    if (partFilter === "ateliers") {
      return deduplicateCatalogItemsByCategory(
        ordered.filter(
          (i) =>
            i.categories.includes("ateliers") ||
            i.sectionNumber === "05" ||
            i.sectionNumber === "06"
        )
      );
    }

    return deduplicateCatalogItemsByCategory(
      ordered.filter((i) => i.categories.includes(partFilter))
    );
  }, [allItems, profile?.role, partFilter]);

  const isEntrepriseConnected =
    Boolean(user) &&
    (profile?.role === "entreprise" || profile?.role === "admin");
  const reservationTarget = user
    ? "/reservation"
    : "/connexion?redirect=%2Freservation";

  return (
    <div>
      {isEntrepriseConnected && (
        <div className="bg-[#f7f4fa] border-b border-[#e2d9ea] py-3 px-5">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <span className="text-[#463256] font-medium">
              Compte Entreprise ({profile?.companyName || user?.email}) : vous avez accès aux accompagnements Particuliers comme aux programmes Entreprises.
            </span>
            <Link
              to="/entreprises"
              className="font-semibold text-[#463256] hover:underline shrink-0"
            >
              Aller vers l’espace Entreprises &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* 1. HERO PARTICULIERS ÉPURÉ */}
      <section className="relative w-full min-h-[430px] sm:min-h-[500px] lg:min-h-[540px] flex items-center justify-center text-center overflow-hidden py-14 md:py-20">
        <img
          src="/assets/particulier/Hero_particulier.jpg"
          alt="Alignement corps esprit et sérénité"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b291f]/45 via-[#124837]/55 to-[#0b291f]/75" />

        <div className="relative z-10 max-w-[820px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-[11px] sm:text-[13px] font-semibold tracking-[0.2em] uppercase text-[#ead9b5] mb-3.5">
            JoYu Science &nbsp;&bull;&nbsp; Vitalité, Clarté &amp; Relations
          </p>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[4rem] font-medium leading-[1.08] tracking-tight text-white mb-4 drop-shadow-[0_2px_18px_rgba(0,0,0,0.25)]">
            Services <span className="text-[#ead9b5]">Particuliers</span>
          </h1>

          <p className="text-base sm:text-xl font-medium text-white/95 max-w-[600px] mx-auto mb-8 leading-snug">
            Apaiser le mental, renforcer votre vitalité et construire la vie qui vous ressemble.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3.5 max-w-[300px] sm:max-w-none mx-auto">
            <a
              href="#section-offres-particuliers"
              className="min-w-[220px] px-7 py-3.5 rounded-full bg-white hover:bg-[#f5f1e8] text-[#124837] font-semibold text-base shadow-lg transition-colors"
            >
              Voir les prestations &darr;
            </a>
            <a
              href="#reservation-particuliers"
              className="min-w-[220px] px-7 py-3.5 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base border border-[#bfa36f] shadow-lg transition-colors"
            >
              Réserver une séance &rarr;
            </a>
          </div>
        </div>
      </section>

      {/* ARGUMENTAIRE & REPÈRES SOUS LE VISUEL */}
      <section className="py-8 sm:py-10 border-b border-[#d6e4dc] bg-[#f2f7f4]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <p className="text-center text-sm sm:text-base text-[#18221e] font-medium max-w-[780px] mx-auto mb-6 leading-relaxed">
            Coaching individuel, respiration Breathwork, retraites régénérantes de 7 jours et alimentation vivante Joy Food® — en présentiel à La Réunion, à l’Île Maurice ou en visioconférence.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="flex items-start gap-3.5 bg-white/85 border border-[#124837]/12 rounded-2xl p-4">
              <span className="font-heading text-xl text-[#124837] bg-[#e8f2ec] w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0">
                01
              </span>
              <div>
                <h3 className="font-semibold text-sm sm:text-base text-[#18221e] mb-0.5">
                  Explorez en toute clarté
                </h3>
                <p className="text-xs sm:text-sm text-[#4a5953] leading-relaxed">
                  Contenu, durée et tarif détaillés sur chaque prestation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 bg-white/85 border border-[#124837]/12 rounded-2xl p-4">
              <span className="font-heading text-xl text-[#124837] bg-[#e8f2ec] w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0">
                02
              </span>
              <div>
                <h3 className="font-semibold text-sm sm:text-base text-[#18221e] mb-0.5">
                  Choisissez votre créneau
                </h3>
                <p className="text-xs sm:text-sm text-[#4a5953] leading-relaxed">
                  Débutez par une <strong>Séance découverte (89 €)</strong> pour faire le point.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 bg-white/85 border border-[#124837]/12 rounded-2xl p-4">
              <span className="font-heading text-xl text-[#124837] bg-[#e8f2ec] w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0">
                03
              </span>
              <div>
                <h3 className="font-semibold text-sm sm:text-base text-[#18221e] mb-0.5">
                  Présentiel ou à distance
                </h3>
                <p className="text-xs sm:text-sm text-[#4a5953] leading-relaxed">
                  Guides numériques accessibles immédiatement sans création de compte.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ACCOMPAGNEMENTS PARTICULIERS (GRILLE ÉDITORIALE CLAIRE) */}
      <section id="section-offres-particuliers" className="py-16 md:py-22">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Accompagnements &amp; Éditions Joy Food®
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.15rem] font-medium text-[#124837]">
                Choisissez l’accompagnement adapté à votre besoin
              </h2>
            </div>

            <Link
              to="/boutique?filter=particuliers"
              className="text-[15px] font-semibold text-[#124837] hover:text-[#96763f] transition-colors shrink-0"
            >
              Voir tout dans la boutique &rarr;
            </Link>
          </div>

          {/* Onglets de filtrage lisibles */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
            {PARTICULIER_FILTER_PILLS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setPartFilter(pill.key)}
                className={`px-4.5 py-2.5 rounded-full text-sm font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  partFilter === pill.key
                    ? "bg-[#124837] text-white border-[#124837]"
                    : "bg-white text-[#24302c] border-[#dcd5c5] hover:border-[#bfa36f]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {loadingProducts && particulierProducts.length === 0 ? (
            <div className="py-14 text-center text-[15px] text-[#5b6963]">
              Chargement des offres...
            </div>
          ) : (
            <HorizontalProductScroller variant="green">
              {particulierProducts.map((item) => {
                const standalone = isStandaloneProduct(item);
                return (
                  <Link
                    key={item.id}
                    to={getProductDetailUrl(item)}
                    className="group w-[300px] sm:w-[340px] lg:w-[368px] shrink-0 snap-start bg-white border border-[#e4ded0] hover:border-[#bfa36f] rounded-[24px] overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_rgba(24,34,30,0.04)] hover:shadow-[0_12px_32px_rgba(24,34,30,0.08)] transition-all"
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
                            standalone
                              ? "bg-[#fcfbf8]/95 text-[#18221e] border border-[#dcd5c5]"
                              : "bg-[#124837]/95 text-white"
                          }`}
                        >
                          {standalone
                            ? "Accès immédiat • Sans compte"
                            : item.duration
                            ? item.duration.replace("*", "")
                            : "Sur rendez-vous"}
                        </span>
                      </div>

                      <div className="p-6 pb-4">
                        {item.sectionTitle && (
                          <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f] mb-1.5">
                            {item.sectionTitle}
                          </span>
                        )}
                        <h3 className="font-heading text-xl font-medium text-[#124837] mb-2.5 leading-snug">
                          {renderTitleWithGold(item.title, item.highlightGold)}
                        </h3>
                        <p className="text-[15px] text-[#33403b] leading-relaxed line-clamp-3">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-[#efeae0] flex items-center justify-between gap-3 bg-[#faf8f3]/60">
                      <div>
                        <span className="font-heading text-lg font-semibold text-[#124837]">
                          {item.price}
                        </span>
                        {item.priceNote && (
                          <span className="text-xs text-[#5b6963] ml-1.5">
                            {item.priceNote}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-semibold text-[#124837] group-hover:translate-x-0.5 transition-transform">
                        Voir le détail &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </HorizontalProductScroller>
          )}

          {partFilter === "essentiels" && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setPartFilter("all")}
                className="px-6 py-3 rounded-full border border-[#124837]/30 bg-white hover:border-[#124837] text-sm sm:text-[15px] font-semibold text-[#124837] transition-colors cursor-pointer"
              >
                Afficher l’ensemble des Services Particuliers
              </button>
            </div>
          )}

          {/* BARRE DE RÉSERVATION DIRECTEMENT SOUS LES PRESTATIONS */}
          <div id="reservation-particuliers" className="mt-10 sm:mt-12 scroll-mt-24">
            <BookingWidget
              variant="green"
              eyebrow="Disponibilités en direct"
              title="Réserver votre créneau"
              subtitle="Séance découverte, coaching ou pratique respiratoire"
              ctaLabel="Réserver ce créneau →"
            />
          </div>
        </div>
      </section>

      {/* 3. MÉTHODE JOYU SCIENCE (COMPACTE SUR MOBILE) */}
      <CompactMethodeSection
        eyebrow="Démarche globale"
        title="La méthode JoYu Science"
        intro="Trois étapes progressives pour retrouver alignement intérieur et impact relationnel."
        ctaLabel="Découvrir la méthode en détail →"
        steps={[
          {
            num: "01",
            title: "Discerner",
            desc: "Affiner ses perceptions, comprendre ses fonctionnements et clarifier ses besoins.",
          },
          {
            num: "02",
            title: "Aligner & Ancrer",
            desc: "Réguler le système nerveux par le souffle et renforcer sa présence corporelle.",
          },
          {
            num: "03",
            title: "Transformer",
            desc: "Déployer son leadership personnel et nourrir des relations apaisées.",
          },
        ]}
      />

      {/* 4. L'ACCOMPAGNEMENT CHRISTIE */}
      <section className="pt-10 pb-20 md:pt-14 md:pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.78fr_1.22fr] gap-8 lg:gap-12 items-center">
            <div className="w-full h-[270px] sm:h-[380px] rounded-[24px] overflow-hidden">
              <img
                src="/assets/Section_Accompagnement_Christie/particu-entrepr.jpg"
                alt="Christie — Accompagnement individuel et retraites"
                className="w-full h-full object-cover object-[center_20%]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Votre praticienne
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-5">
                L’accompagnement Christie
              </h2>
              <ul className="flex flex-col gap-3.5 text-sm sm:text-base text-[#33403b] leading-relaxed">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                  <span>
                    Plus de <strong className="text-[#18221e]">20 ans d’expérience</strong> dans l’accompagnement humain : coaching, neurosciences appliquées, nutrition et pratiques neurocorporelles.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                  <span>
                    Une <strong className="text-[#18221e]">approche intégrative et bienveillante</strong>, adaptée à votre rythme et à votre situation personnelle.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2" />
                  <span>
                    Une <strong className="text-[#18221e]">présence attentive</strong> permettant des transformations fluides, concrètes et durables.
                  </span>
                </li>
              </ul>

              <div className="bg-[#f2f7f4] border border-[#d6e4dc] border-l-3 border-l-[#124837] rounded-2xl p-5 mt-6 text-sm sm:text-[15px] text-[#33403b] leading-relaxed">
                <strong className="text-[#18221e]">Repères pratiques :</strong> vous pouvez débuter par une séance découverte (89 €), puis poursuivre à la séance ou via un forfait de 5 séances (548 €) ou 10 séances (998 €). Les retraites de 7 jours font l’objet d’un questionnaire préalable de bien-être, sans promesse médicale.
              </div>

              <div className="mt-6">
                <Link
                  to={reservationTarget}
                  className="inline-flex items-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm sm:text-[15px] px-7 py-3.5 rounded-full transition-colors"
                >
                  Réserver une séance &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
