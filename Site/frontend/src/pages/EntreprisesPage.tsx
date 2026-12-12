import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { useAuth } from "../context/AuthContext";
import {
  deduplicateCatalogItemsByCategory,
  getProductDetailUrl,
  isEntrepriseCatalogItem,
  useCatalogProducts,
} from "../lib/useCatalogProducts";
import { HorizontalProductScroller } from "../components/sections/HorizontalProductScroller";

type B2BCategoryFilter = "all" | "coaching" | "retraites" | "ateliers";

const B2B_FILTER_PILLS: Array<{ key: B2BCategoryFilter; label: string }> = [
  { key: "all", label: "Tous les programmes" },
  { key: "coaching", label: "Formations & Coaching dirigeant" },
  { key: "retraites", label: "Team Building & Séminaires" },
  { key: "ateliers", label: "Ateliers & Conférences" },
];

const RESULTS_PILLARS = [
  {
    num: "01",
    kpi: "Motivation & Sens",
    title: "Engagement renforcé",
    desc: "Mobilisation durable des collaborateurs autour d’une vision partagée et réduction sensible du désengagement.",
  },
  {
    num: "02",
    kpi: "Communication 3.0",
    title: "Cohésion d’équipe",
    desc: "Apaisement des tensions relationnelles, écoute active et coopération fluide entre les services.",
  },
  {
    num: "03",
    kpi: "Prévention RPS & QVT",
    title: "Équilibre & sérénité",
    desc: "Régulation de la surcharge mentale, prévention de l’épuisement et amélioration durable du climat interne.",
  },
  {
    num: "04",
    kpi: "Fidélisation & Impact",
    title: "Performance durable",
    desc: "Prise de décision lucide sous pression, fidélisation des talents et efficacité collective pérenne.",
  },
  {
    num: "05",
    kpi: "Management 3.0",
    title: "Agilité managériale",
    desc: "Autonomie responsabilisante des managers et accompagnement serein des transformations.",
    wideDesktop: true,
  },
];

export function EntreprisesPage() {
  const { user, profile, loading } = useAuth();
  const { allItems, loading: loadingProducts } = useCatalogProducts();
  const [b2bFilter, setB2bFilter] = useState<B2BCategoryFilter>("all");

  const entrepriseProducts = useMemo(() => {
    const filtered = allItems.filter((item) => {
      if (!isEntrepriseCatalogItem(item, profile?.role)) return false;
      if (b2bFilter === "all") return true;
      return item.categories.includes(b2bFilter);
    });
    return deduplicateCatalogItemsByCategory(filtered);
  }, [allItems, profile?.role, b2bFilter]);

  const isParticulierConnected =
    !loading && Boolean(user) && profile?.role === "particulier";

  if (isParticulierConnected) {
    return (
      <div className="min-h-[calc(100svh-86px)] bg-[#faf8f3] py-20 px-5 flex items-center justify-center">
        <div className="max-w-[560px] w-full bg-white border border-[#e4ded0] rounded-[26px] p-8 sm:p-11 text-center shadow-sm space-y-5">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#463256]">
            Espace Entreprises (B2B)
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
            Accès dédié aux organisations et entreprises
          </h1>
          <p className="text-[15px] text-[#33403b] leading-relaxed">
            Vous êtes actuellement connecté avec votre compte Particulier ({profile?.email}). Retrouvez l’ensemble de vos accompagnements individuels dans votre espace dédié.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-3">
            <Link
              to="/particuliers"
              className="inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-7 py-3.5 rounded-full transition-colors"
            >
              Retourner à l’espace Particuliers &rarr;
            </Link>
            <Link
              to="/boutique"
              className="inline-flex items-center justify-center bg-[#faf8f3] hover:bg-[#f0ece1] text-[#18221e] font-semibold text-sm px-6 py-3.5 rounded-full border border-[#dcd5c5] transition-colors"
            >
              Voir mon catalogue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* 1. HERO ENTREPRISES */}
      <section className="relative w-full min-h-[540px] lg:min-h-[620px] flex items-center justify-center text-center overflow-hidden py-16 md:py-24">
        <img
          src="/assets/entreprises/Hero_entreprise.jpg"
          alt="Dirigeants, managers et équipes en atelier collaboratif"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#25182f]/55 via-[#463256]/65 to-[#25182f]/80" />

        <div className="relative z-10 max-w-[860px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-[13px] font-semibold tracking-[0.16em] uppercase text-[#ead9b5] mb-5">
            Entreprises &nbsp;&bull;&nbsp; Dirigeants &bull; Managers &bull; RH &bull; Équipes
          </p>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.75rem] font-medium leading-[1.18] text-white mb-6">
            Leadership, management 3.0 et{" "}
            <span className="text-[#ead9b5]">performance durable</span>
          </h1>

          <p className="text-base sm:text-lg text-white/90 max-w-[740px] mx-auto mb-10 leading-relaxed">
            Face à la pression opérationnelle, à la surcharge mentale ou aux tensions internes, JoYu Science accompagne vos équipes pour renforcer la cohésion, l’engagement et la qualité de vie au travail.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[320px] sm:max-w-none mx-auto">
            <Link
              to="/demande-devis"
              className="min-w-[230px] px-8 py-4 rounded-full bg-[#ead9b5] hover:bg-white text-[#18221e] font-semibold text-base shadow-lg transition-colors"
            >
              Demander un devis &rarr;
            </Link>
            <a
              href="#section-solutions-b2b"
              className="min-w-[230px] px-8 py-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white font-semibold text-base border border-white/35 transition-colors"
            >
              Découvrir nos programmes &darr;
            </a>
          </div>
        </div>
      </section>

      {/* REPÈRE SIMPLE : DÉROULÉ SUR MESURE */}
      <section className="py-10 border-b border-[#e4ded0] bg-[#faf8f3]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#463256] shrink-0">
                01
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Échange &amp; diagnostic
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Analyse de votre contexte, de vos objectifs et de la taille de votre collectif avec la direction ou les RH.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#463256] shrink-0">
                02
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Devis &amp; format sur mesure
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Demi-journée, journée complète ou plusieurs jours consécutifs, sur site ou dans un lieu dédié.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="font-heading text-2xl text-[#463256] shrink-0">
                03
              </span>
              <div>
                <h3 className="font-semibold text-base text-[#18221e] mb-1">
                  Intervention &amp; suivi
                </h3>
                <p className="text-sm text-[#5b6963] leading-relaxed">
                  Outils directement transposables au quotidien et bilan des évolutions à chaud et à froid.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. NOS PROGRAMMES POUR LES ENTREPRISES (GRILLE ÉDITORIALE LISIBLE) */}
      <section id="section-solutions-b2b" className="py-16 md:py-22">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#463256] mb-2">
                Interventions intra-entreprise &bull; Sur devis
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.15rem] font-medium text-[#18221e]">
                Nos solutions pour votre organisation
              </h2>
              <p className="text-[15px] text-[#5b6963] mt-1.5 max-w-[640px]">
                Consultez le détail de chaque intervention ou demandez directement une proposition adaptée à vos équipes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/demande-devis"
                className="px-5 py-2.5 rounded-full bg-[#463256] hover:bg-[#332340] text-white font-semibold text-sm transition-colors"
              >
                Demander un devis &rarr;
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
            {B2B_FILTER_PILLS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setB2bFilter(pill.key)}
                className={`px-4.5 py-2.5 rounded-full text-sm font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  b2bFilter === pill.key
                    ? "bg-[#463256] text-white border-[#463256]"
                    : "bg-white text-[#24302c] border-[#dcd5c5] hover:border-[#463256]/50"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {loadingProducts && entrepriseProducts.length === 0 ? (
            <div className="py-14 text-center text-[15px] text-[#5b6963]">
              Chargement des solutions entreprises...
            </div>
          ) : (
            <HorizontalProductScroller variant="plum">
              {entrepriseProducts.map((item) => (
                <article
                  key={item.id}
                  className="group w-[300px] sm:w-[340px] lg:w-[368px] shrink-0 snap-start bg-white border border-[#e4ded0] hover:border-[#463256]/45 rounded-[24px] overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_rgba(24,34,30,0.04)] hover:shadow-[0_12px_32px_rgba(70,50,86,0.08)] transition-all"
                >
                  <Link to={getProductDetailUrl(item)} className="block flex-1">
                    <div className="relative w-full h-48 overflow-hidden bg-[#f5f1e8]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover object-[center_25%] transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3.5 left-3.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#463256]/95 text-white">
                        {item.duration
                          ? `${item.duration.replace("*", "")} • Modulable`
                          : "Sur mesure"}
                      </span>
                    </div>

                    <div className="p-6 pb-4">
                      {item.sectionTitle && (
                        <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f] mb-1.5">
                          {item.sectionTitle}
                        </span>
                      )}
                      <h3 className="font-heading text-xl font-medium text-[#463256] mb-2.5 leading-snug group-hover:underline">
                        {item.title}
                      </h3>
                      <p className="text-[15px] text-[#33403b] leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    </div>
                  </Link>

                  <div className="px-6 py-4 border-t border-[#efeae0] flex items-center justify-between gap-2 bg-[#faf8f3]/60">
                    <div>
                      <span className="font-heading text-lg font-semibold text-[#463256]">
                        {item.price}
                      </span>
                      {item.priceNote && (
                        <span className="text-xs text-[#5b6963] ml-1.5">
                          {item.priceNote}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={getProductDetailUrl(item)}
                        className="text-sm font-semibold text-[#33403b] hover:text-[#463256] px-2 py-1"
                      >
                        Détail
                      </Link>
                      <Link
                        to={`/demande-devis?offer=${encodeURIComponent(item.id)}`}
                        className="text-sm font-semibold px-3.5 py-1.5 rounded-full bg-[#463256] hover:bg-[#332340] text-white transition-colors"
                      >
                        Devis &rarr;
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </HorizontalProductScroller>
          )}
        </div>
      </section>

      {/* 3. LA MÉTHODE JOYU SCIENCE */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f5f1e8] border border-[#e4ded0] rounded-[28px] p-7 sm:p-11">
            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.95fr_1.1fr] gap-9 items-center">
              <div>
                <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                  Fondements scientifiques &amp; humains
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-3.5">
                  La méthode JoYu Science
                </h2>
                <p className="text-[15px] text-[#33403b] leading-relaxed mb-6">
                  Une approche intégrative reliant neurosciences appliquées, ressources neurocorporelles, management 3.0 et leadership personnel, pour des collectifs plus sereins et performants.
                </p>
                <Link
                  to="/methode"
                  className="inline-flex items-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                >
                  Découvrir la méthode &rarr;
                </Link>
              </div>

              <VennDiagramSvg />

              <div className="flex flex-col gap-5 lg:border-l lg:border-[#dcd5c5] lg:pl-7">
                <div>
                  <span className="font-heading text-lg text-[#96763f] mr-2">
                    01.
                  </span>
                  <strong className="text-base text-[#18221e]">Discerner</strong>
                  <p className="text-sm text-[#33403b] mt-0.5 leading-relaxed">
                    Clarifier les priorités et décider avec lucidité sous pression.
                  </p>
                </div>

                <div>
                  <span className="font-heading text-lg text-[#96763f] mr-2">
                    02.
                  </span>
                  <strong className="text-base text-[#18221e]">
                    Aligner &amp; Réguler
                  </strong>
                  <p className="text-sm text-[#33403b] mt-0.5 leading-relaxed">
                    Prévenir la surcharge mentale et préserver l’énergie des équipes.
                  </p>
                </div>

                <div>
                  <span className="font-heading text-lg text-[#96763f] mr-2">
                    03.
                  </span>
                  <strong className="text-base text-[#18221e]">
                    Coopérer durablement
                  </strong>
                  <p className="text-sm text-[#33403b] mt-0.5 leading-relaxed">
                    Renforcer la confiance, l’engagement et réduire le turnover.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DES RÉSULTATS CONCRETS ET MESURABLES */}
      <section className="py-12 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-gradient-to-br from-[#2d1e39] via-[#463256] to-[#1a3a2f] text-white rounded-[28px] px-6 py-10 sm:px-11 sm:py-14">
            <div className="text-center max-w-[740px] mx-auto mb-11">
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#ead9b5] mb-2.5">
                Impact &amp; Suivi d’intervention
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.15rem] font-medium text-white mb-3.5">
                Des résultats concrets et mesurables
              </h2>
              <p className="text-[15px] sm:text-base text-white/85 leading-relaxed">
                Chaque intervention s’appuie sur un cadrage initial avec la direction ou les ressources humaines, suivi d’une évaluation à chaud et à froid.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
              {RESULTS_PILLARS.map((pillar) => (
                <article
                  key={pillar.title}
                  className={`bg-white/8 backdrop-blur-sm border border-white/15 rounded-[22px] p-6 sm:p-7 flex flex-col gap-2.5 ${
                    pillar.wideDesktop ? "lg:col-span-2" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-heading text-2xl text-[#ead9b5]">
                      {pillar.num}
                    </span>
                    <span className="text-xs font-medium tracking-wide text-[#ead9b5] bg-black/20 px-3 py-1 rounded-full">
                      {pillar.kpi}
                    </span>
                  </div>
                  <h3 className="font-heading text-xl font-medium text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-[15px] text-white/85 leading-relaxed">
                    {pillar.desc}
                  </p>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/15 text-center">
              <div>
                <strong className="block font-heading text-3xl font-medium text-[#ead9b5] mb-1">
                  120+
                </strong>
                <span className="text-sm text-white/85">
                  Organisations, CODIR et équipes accompagnés
                </span>
              </div>
              <div>
                <strong className="block font-heading text-3xl font-medium text-[#ead9b5] mb-1">
                  3 temps
                </strong>
                <span className="text-sm text-white/85">
                  Diagnostic initial &bull; Intervention &bull; Bilan à froid
                </span>
              </div>
              <div>
                <strong className="block font-heading text-3xl font-medium text-[#ead9b5] mb-1">
                  Sur mesure
                </strong>
                <span className="text-sm text-white/85">
                  Formats modulables selon vos contraintes opérationnelles
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. APPEL À DEVIS ENTREPRISES */}
      <section className="pt-6 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#faf8f3] border border-[#dcd5c5] rounded-[26px] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-[680px]">
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#463256] mb-2">
                Proposition personnalisée
              </span>
              <h3 className="font-heading text-2xl sm:text-3xl font-medium text-[#18221e] mb-2">
                Construisons votre intervention sur mesure
              </h3>
              <p className="text-[15px] text-[#33403b] leading-relaxed">
                Indiquez la prestation envisagée, le nombre de participants et vos dates souhaitées en consultant les disponibilités de notre calendrier.
              </p>
            </div>

            <Link
              to="/demande-devis"
              className="inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-base px-8 py-4 rounded-full shadow-sm transition-colors shrink-0"
            >
              Demander un devis &rarr;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
