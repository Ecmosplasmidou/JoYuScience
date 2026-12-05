import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { BookingWidget } from "../components/sections/BookingWidget";
import { useAuth } from "../context/AuthContext";
import {
  getProductDetailUrl,
  isParticulierCatalogItem,
  isStandaloneProduct,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";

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
  "package-coaching-5",
  "breathwork-individuel",
  "retraite-joyu-reset",
  "accompagnement-nutritionnel",
  "ibook-joy-food",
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

    if (partFilter === "all") return ordered;

    if (partFilter === "essentiels") {
      const picked: EnrichedCatalogItem[] = [];
      for (const id of ESSENTIAL_PARTICULIER_IDS) {
        const match = ordered.find((i) => i.id === id);
        if (match) picked.push(match);
      }
      for (const item of ordered) {
        if (picked.length >= 6) break;
        if (!picked.some((p) => p.id === item.id)) picked.push(item);
      }
      return picked;
    }

    if (partFilter === "ibooks") {
      return ordered.filter(
        (i) => isStandaloneProduct(i) || i.categories.includes("ibooks")
      );
    }

    if (partFilter === "ateliers") {
      return ordered.filter(
        (i) =>
          i.categories.includes("ateliers") ||
          i.sectionNumber === "05" ||
          i.sectionNumber === "06"
      );
    }

    return ordered.filter((i) => i.categories.includes(partFilter));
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

      {/* 1. HERO PARTICULIERS */}
      <section className="relative w-full min-h-[520px] lg:min-h-[600px] flex items-center justify-center text-center overflow-hidden py-16 md:py-24">
        <img
          src="/assets/particulier/Hero_particulier.jpg"
          alt="Alignement corps esprit et sérénité"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b291f]/50 via-[#124837]/55 to-[#0b291f]/75" />

        <div className="relative z-10 max-w-[840px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-[13px] font-semibold tracking-[0.16em] uppercase text-[#ead9b5] mb-5">
            Univers Particuliers &nbsp;&bull;&nbsp; Vitalité, Clarté &amp; Relations
          </p>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.75rem] font-medium leading-[1.18] text-white mb-6">
            Apaiser le mental, renforcer votre vitalité et construire la vie qui vous ressemble.
          </h1>

          <p className="text-base sm:text-lg text-white/90 max-w-[680px] mx-auto mb-10 leading-relaxed">
            Coaching individuel, respiration Breathwork, retraites régénérantes de 7 jours et alimentation vivante Joy Food®.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[320px] sm:max-w-none mx-auto">
            <a
              href="#section-offres-particuliers"
              className="min-w-[225px] px-8 py-4 rounded-full bg-white hover:bg-[#f5f1e8] text-[#124837] font-semibold text-base shadow-lg transition-colors"
            >
              Découvrir les offres &darr;
            </a>
            <Link
              to={reservationTarget}
              className="min-w-[225px] px-8 py-4 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base border border-[#bfa36f] shadow-lg transition-colors"
            >
              Réserver une séance &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* REPÈRE INTUITIF : COMMENT COMMENCER */}
      <section className="py-10 border-b border-[#e4ded0] bg-[#faf8f3]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#96763f] shrink-0">
                01
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Explorez en toute clarté
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Chaque offre dispose d’une fiche explicative simple détaillant le contenu, la durée et le tarif.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#96763f] shrink-0">
                02
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Choisissez votre créneau
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Pour un premier pas, la <strong>Séance découverte (89 €)</strong> permet de faire le point ensemble.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#96763f] shrink-0">
                03
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Présentiel ou à distance
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Séances à La Réunion, à l’Île Maurice ou en visioconférence. Guides numériques accessibles sans compte.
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {particulierProducts.map((item) => {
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
            </div>
          )}

          {partFilter === "essentiels" && (
            <div className="mt-9 text-center">
              <button
                type="button"
                onClick={() => setPartFilter("all")}
                className="px-6 py-3 rounded-full border border-[#dcd5c5] bg-white hover:border-[#124837] text-[15px] font-semibold text-[#124837] transition-colors cursor-pointer"
              >
                Afficher l’ensemble des accompagnements Particuliers
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. MÉTHODE JOYU SCIENCE */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f5f1e8] border border-[#e4ded0] rounded-[28px] p-7 sm:p-11">
            <div className="text-center max-w-[680px] mx-auto mb-9">
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Démarche globale
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-2">
                La méthode JoYu Science
              </h2>
              <p className="text-[15px] sm:text-base text-[#33403b]">
                Trois étapes progressives pour retrouver alignement intérieur et impact relationnel.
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
                    <h4 className="font-heading text-lg font-semibold text-[#18221e] mb-1.5">
                      Discerner
                    </h4>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Affiner ses perceptions, comprendre ses fonctionnements et clarifier ses besoins.
                    </p>
                  </div>

                  <div className="bg-white border border-[#e4ded0] rounded-[20px] p-6">
                    <span className="block font-heading text-2xl text-[#96763f] mb-2">
                      02
                    </span>
                    <h4 className="font-heading text-lg font-semibold text-[#18221e] mb-1.5">
                      Aligner &amp; Ancrer
                    </h4>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Réguler le système nerveux par le souffle et renforcer sa présence corporelle.
                    </p>
                  </div>

                  <div className="bg-white border border-[#e4ded0] rounded-[20px] p-6">
                    <span className="block font-heading text-2xl text-[#96763f] mb-2">
                      03
                    </span>
                    <h4 className="font-heading text-lg font-semibold text-[#18221e] mb-1.5">
                      Transformer
                    </h4>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      Déployer son leadership personnel et nourrir des relations apaisées.
                    </p>
                  </div>
                </div>

                <div className="mt-8">
                  <Link
                    to="/methode"
                    className="inline-flex items-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                  >
                    Découvrir la méthode &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. L'ACCOMPAGNEMENT CHRISTIE */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.78fr_1.22fr] gap-9 lg:gap-12 items-center">
            <div className="w-full h-[290px] sm:h-[380px] rounded-[24px] overflow-hidden">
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
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-6">
                L’accompagnement Christie
              </h2>
              <ul className="flex flex-col gap-4 text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                <li className="flex items-start gap-3.5">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>
                    Plus de <strong className="text-[#18221e]">20 ans d’expérience</strong> dans l’accompagnement humain : coaching, neurosciences appliquées, nutrition et pratiques neurocorporelles.
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>
                    Une <strong className="text-[#18221e]">approche intégrative et bienveillante</strong>, adaptée à votre rythme et à votre situation personnelle.
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>
                    Une <strong className="text-[#18221e]">présence attentive</strong> permettant des transformations fluides, concrètes et durables.
                  </span>
                </li>
              </ul>

              <div className="bg-[#faf8f3] border border-[#e4ded0] border-l-3 border-l-[#bfa36f] rounded-2xl p-5 mt-7 text-[15px] text-[#33403b] leading-relaxed">
                <strong className="text-[#18221e]">Repères pratiques :</strong> vous pouvez débuter par une séance découverte (89 €), puis poursuivre à la séance ou via un forfait de 5 séances (548 €) ou 10 séances (998 €). Les retraites de 7 jours font l’objet d’un questionnaire préalable de bien-être, sans promesse médicale.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BARRE DE RÉSERVATION */}
      <section className="pt-8 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <BookingWidget
            variant="green"
            eyebrow="Disponibilités en direct"
            title="Réserver votre créneau"
            subtitle="Séance découverte, coaching ou pratique respiratoire"
          />
        </div>
      </section>
    </div>
  );
}
