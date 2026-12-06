import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ChevronDown, Check } from "lucide-react";
import { type FilterKey, type CatalogItem } from "../data/catalog";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  getProductDetailUrl,
  isEntrepriseCatalogItem,
  isItemAllowedForRole,
  isParticulierCatalogItem,
  isStandaloneProduct,
  parsePriceNumber,
  useCatalogProducts,
} from "../lib/useCatalogProducts";

type ExtendedFilterKey = FilterKey | "sans-compte";

const VALID_FILTERS: ExtendedFilterKey[] = [
  "all",
  "sans-compte",
  "particuliers",
  "entreprises",
  "ibooks",
  "retraites",
  "coaching",
  "ateliers",
];

function parseFilterParam(raw: string | null): ExtendedFilterKey {
  if (raw && (VALID_FILTERS as string[]).includes(raw)) {
    return raw as ExtendedFilterKey;
  }
  return "all";
}

const FILTER_LABELS: Record<ExtendedFilterKey, string> = {
  all: "Tout le catalogue",
  "sans-compte": "Guides numériques (Sans compte)",
  particuliers: "Particuliers",
  entreprises: "Entreprises",
  ibooks: "iBooks & Joy Food®",
  retraites: "Retraites & Séminaires",
  coaching: "Coaching & Formations",
  ateliers: "Ateliers & Conférences",
};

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

export function BoutiquePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const filterParam = searchParams.get("filter");
  const productParam = searchParams.get("product");
  const hashProductId = location.hash.startsWith("#product-")
    ? decodeURIComponent(location.hash.replace("#product-", ""))
    : null;
  const selectedProductId = productParam || hashProductId;

  const [activeFilter, setActiveFilter] = useState<ExtendedFilterKey>(() =>
    parseFilterParam(filterParam)
  );
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const lastScrolledKeyRef = useRef<string | null>(null);

  const { user, profile } = useAuth();
  const { addItem } = useCart();
  const {
    sections: dbSections,
    allItems,
    loading: loadingProducts,
  } = useCatalogProducts();

  useEffect(() => {
    const nextFilter = parseFilterParam(filterParam);
    if (profile?.role === "particulier" && nextFilter === "entreprises") {
      setActiveFilter("particuliers");
      return;
    }
    if (filterParam) {
      setActiveFilter(nextFilter);
    }
  }, [filterParam, profile?.role]);

  const handleAddProductToCart = async (item: CatalogItem) => {
    if (!isStandaloneProduct(item)) return;
    await addItem({
      id: item.id,
      title:
        item.highlightGold && !item.title.includes(item.highlightGold)
          ? `${item.title} ${item.highlightGold}`.trim()
          : item.title,
      price: parsePriceNumber(item.price),
      priceNote: item.priceNote,
      image: item.image,
      requiresAccount: false,
    });
    setJustAddedId(item.id);
    setTimeout(() => setJustAddedId(null), 1800);
  };

  const selectFilter = (key: ExtendedFilterKey) => {
    setActiveFilter(key);
    setDesktopMenuOpen(false);
    setMobileMenuOpen(false);
    const next = new URLSearchParams(searchParams);
    if (key === "all") {
      next.delete("filter");
    } else {
      next.set("filter", key);
    }
    next.delete("product");
    setSearchParams(next, { replace: true });
  };

  const matchesFilterKey = (item: CatalogItem, filterKey: ExtendedFilterKey) => {
    if (!isItemAllowedForRole(item, profile?.role)) return false;
    if (filterKey === "all") return true;
    if (filterKey === "sans-compte") return isStandaloneProduct(item);
    if (filterKey === "particuliers") {
      return isParticulierCatalogItem(item, profile?.role);
    }
    if (filterKey === "entreprises") {
      return isEntrepriseCatalogItem(item, profile?.role);
    }
    return item.categories.includes(filterKey);
  };

  const filterItem = (item: CatalogItem) => matchesFilterKey(item, activeFilter);

  useEffect(() => {
    if (loadingProducts || !selectedProductId || allItems.length === 0) return;

    const targetItem = allItems.find((i) => i.id === selectedProductId);
    if (!targetItem || !isItemAllowedForRole(targetItem, profile?.role)) return;

    if (!matchesFilterKey(targetItem, activeFilter)) {
      setActiveFilter("all");
      return;
    }

    const scrollKey = `${selectedProductId}:${activeFilter}`;
    if (lastScrolledKeyRef.current === scrollKey) return;

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`product-${selectedProductId}`);
      if (el) {
        lastScrolledKeyRef.current = scrollKey;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [
    loadingProducts,
    selectedProductId,
    allItems,
    activeFilter,
    profile?.role,
  ]);

  const standaloneSections = useMemo(
    () =>
      dbSections
        .filter(
          (sec) =>
            sec.number === "01" ||
            sec.items.some((i) => i.categories.includes("ibooks"))
        )
        .map((sec) => ({ ...sec, items: sec.items.filter(filterItem) }))
        .filter((sec) => sec.items.length > 0),
    [dbSections, profile?.role, activeFilter]
  );

  const accompagnementSections = useMemo(
    () =>
      activeFilter === "sans-compte"
        ? []
        : dbSections
            .filter((sec) => sec.number !== "01")
            .map((sec) => ({ ...sec, items: sec.items.filter(filterItem) }))
            .filter((sec) => sec.items.length > 0),
    [dbSections, profile?.role, activeFilter]
  );

  const isParticulierConnected = profile?.role === "particulier";

  return (
    <div>
      {/* 1. EN-TÊTE ÉDITORIAL */}
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-14 md:py-18">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="max-w-[780px]">
            <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2.5">
              Catalogue Officiel &amp; Réservations
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.6rem] font-medium text-[#124837] leading-tight">
              Toutes les offres <span className="text-[#96763f]">JoYu Science</span>
            </h1>
            <div className="w-12 h-px bg-[#bfa36f] my-5" />
            <p className="text-[15px] sm:text-lg text-[#33403b] leading-relaxed">
              Cliquez sur n’importe quelle offre pour consulter sa présentation détaillée. Téléchargez librement nos guides numériques sans compte, réservez une séance individuelle ou demandez un devis pour votre entreprise.
            </p>
          </div>

          {!user && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-9">
              <div
                onClick={() => selectFilter("sans-compte")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && selectFilter("sans-compte")}
                className={`text-left rounded-[22px] p-6 border transition-all cursor-pointer flex flex-col justify-between ${
                  activeFilter === "sans-compte"
                    ? "bg-white border-[#96763f] shadow-sm"
                    : "bg-white/90 hover:bg-white border-[#e4ded0] hover:border-[#bfa36f]"
                }`}
              >
                <div>
                  <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#96763f] mb-2">
                    Accès libre • Sans création de compte
                  </span>
                  <h2 className="font-heading text-xl font-medium text-[#124837] mb-2">
                    Guides numériques &amp; iBooks Joy Food®
                  </h2>
                  <p className="text-[15px] text-[#33403b] leading-relaxed">
                    Commandez et téléchargez immédiatement vos ouvrages numériques en toute autonomie.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#efeae0] flex items-center justify-between text-sm font-semibold text-[#96763f]">
                  <span>Afficher les guides numériques</span>
                  <span>&rarr;</span>
                </div>
              </div>

              <div
                onClick={() => selectFilter("particuliers")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  e.key === "Enter" && selectFilter("particuliers")
                }
                className={`text-left rounded-[22px] p-6 border transition-all cursor-pointer flex flex-col justify-between ${
                  activeFilter === "particuliers" ||
                  activeFilter === "entreprises"
                    ? "bg-white border-[#124837] shadow-sm"
                    : "bg-white/90 hover:bg-white border-[#e4ded0] hover:border-[#124837]/50"
                }`}
              >
                <div>
                  <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#124837] mb-2">
                    Sur rendez-vous ou sur devis
                  </span>
                  <h2 className="font-heading text-xl font-medium text-[#124837] mb-2">
                    Séances, Retraites &amp; Interventions Entreprises
                  </h2>
                  <p className="text-[15px] text-[#33403b] leading-relaxed">
                    Coaching, breathwork, retraites de 7 jours pour les particuliers, ou programmes sur devis pour les entreprises.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#efeae0] flex items-center justify-between text-sm font-semibold text-[#124837]">
                  <span>Parcourir les accompagnements</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="pt-8 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          {/* 2. BARRE DE FILTRAGE SIMPLE ET LISIBLE */}
          <div className="relative md:sticky md:top-[94px] z-30 bg-[#fcfbf8]/95 backdrop-blur-md border border-[#e4ded0] rounded-2xl md:rounded-full p-3 md:px-4 md:py-2.5 mb-12 shadow-[0_6px_24px_rgba(24,34,30,0.04)]">
            {/* Desktop */}
            <div className="hidden md:flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => selectFilter("all")}
                  className={`px-4.5 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                    activeFilter === "all"
                      ? "bg-[#124837] text-white border-[#124837]"
                      : "bg-white text-[#24302c] border-[#dcd5c5] hover:border-[#bfa36f]"
                  }`}
                >
                  Tout voir
                </button>
                <button
                  type="button"
                  onClick={() => selectFilter("sans-compte")}
                  className={`px-4.5 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                    activeFilter === "sans-compte"
                      ? "bg-[#96763f] text-white border-[#96763f]"
                      : "bg-white text-[#96763f] border-[#dcd5c5] hover:border-[#bfa36f]"
                  }`}
                >
                  Guides numériques
                </button>
                <button
                  type="button"
                  onClick={() => selectFilter("particuliers")}
                  className={`px-4.5 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                    activeFilter === "particuliers"
                      ? "bg-[#124837] text-white border-[#124837]"
                      : "bg-white text-[#124837] border-[#dcd5c5] hover:border-[#bfa36f]"
                  }`}
                >
                  Particuliers
                </button>
                {!isParticulierConnected && (
                  <button
                    type="button"
                    onClick={() => selectFilter("entreprises")}
                    className={`px-4.5 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                      activeFilter === "entreprises"
                        ? "bg-[#463256] text-white border-[#463256]"
                        : "bg-white text-[#463256] border-[#dcd5c5] hover:border-[#463256]/50"
                    }`}
                  >
                    Entreprises
                  </button>
                )}
              </div>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setDesktopMenuOpen((o) => !o)}
                  className={`px-4.5 py-2 rounded-full text-sm font-semibold border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    ["ibooks", "retraites", "coaching", "ateliers"].includes(
                      activeFilter
                    )
                      ? "bg-[#124837] text-white border-[#124837]"
                      : "bg-white text-[#24302c] border-[#dcd5c5] hover:border-[#bfa36f]"
                  }`}
                >
                  <span>
                    {["ibooks", "retraites", "coaching", "ateliers"].includes(
                      activeFilter
                    )
                      ? FILTER_LABELS[activeFilter]
                      : "Filtrer par thème"}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      desktopMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {desktopMenuOpen && (
                  <div className="absolute right-0 top-[calc(100%+10px)] min-w-[250px] bg-white border border-[#e4ded0] rounded-2xl shadow-[0_12px_36px_rgba(24,34,30,0.1)] p-2 flex flex-col gap-1 z-40">
                    {(
                      [
                        "ibooks",
                        "retraites",
                        "coaching",
                        "ateliers",
                      ] as ExtendedFilterKey[]
                    ).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectFilter(key)}
                        className={`text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          activeFilter === key
                            ? "bg-[#124837] text-white"
                            : "text-[#18221e] hover:bg-[#f5f1e8]"
                        }`}
                      >
                        {FILTER_LABELS[key]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile */}
            <div className="md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-white border border-[#dcd5c5] rounded-xl text-[15px]"
              >
                <span>
                  <span className="text-[#5b6963]">Afficher : </span>
                  <strong
                    className={
                      activeFilter === "entreprises"
                        ? "text-[#463256]"
                        : "text-[#124837]"
                    }
                  >
                    {FILTER_LABELS[activeFilter]}
                  </strong>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    mobileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {mobileMenuOpen && (
                <div className="mt-2 p-2 bg-white border border-[#e4ded0] rounded-xl flex flex-col gap-1">
                  {(
                    [
                      "all",
                      "sans-compte",
                      "particuliers",
                      ...(isParticulierConnected ? [] : ["entreprises"]),
                    ] as ExtendedFilterKey[]
                  ).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => selectFilter(key)}
                      className={`text-left px-3.5 py-2.5 rounded-lg text-[15px] font-medium cursor-pointer ${
                        activeFilter === key
                          ? key === "entreprises"
                            ? "bg-[#463256] text-white"
                            : key === "sans-compte"
                            ? "bg-[#96763f] text-white"
                            : "bg-[#124837] text-white"
                          : "text-[#18221e]"
                      }`}
                    >
                      {FILTER_LABELS[key]}
                    </button>
                  ))}
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#96763f] px-3.5 pt-2 pb-1">
                    Par thématique
                  </div>
                  {(
                    [
                      "ibooks",
                      "retraites",
                      "coaching",
                      "ateliers",
                    ] as ExtendedFilterKey[]
                  ).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => selectFilter(key)}
                      className={`text-left px-3.5 py-2.5 rounded-lg text-[15px] font-medium cursor-pointer ${
                        activeFilter === key
                          ? "bg-[#124837] text-white"
                          : "text-[#18221e]"
                      }`}
                    >
                      {FILTER_LABELS[key]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {loadingProducts ? (
            <div className="py-16 text-center text-[15px] text-[#5b6963]">
              Chargement du catalogue...
            </div>
          ) : dbSections.length === 0 ? (
            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-[24px] p-10 text-center space-y-3">
              <p className="font-heading text-xl font-medium text-[#124837]">
                Aucune offre disponible pour le moment.
              </p>
            </div>
          ) : (
            <>
              {/* 3. GUIDES NUMÉRIQUES EN ACCÈS LIBRE — GRILLE HOMOGÈNE ET ESPACÉE */}
              {standaloneSections.length > 0 && (
                <div className="bg-[#faf8f3] border border-[#dcd5c5] rounded-[28px] p-6 sm:p-9 mb-16">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 mb-8 border-b border-[#e4ded0]">
                    <div>
                      <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#96763f] mb-1.5">
                        Achat immédiat • Sans compte client
                      </span>
                      <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
                        Éditions Numériques &amp; iBooks{" "}
                        <span className="text-[#96763f]">Joy Food®</span>
                      </h2>
                    </div>
                    <span className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-white border border-[#dcd5c5] text-[#33403b] self-start sm:self-auto">
                      Téléchargement immédiat
                    </span>
                  </div>

                  {(() => {
                    const allIbooks = standaloneSections.flatMap((s) => s.items);
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
                        {allIbooks.map((item) => {
                          const isHighlighted = selectedProductId === item.id;
                          const justAdded = justAddedId === item.id;
                          return (
                            <article
                              key={item.id}
                              id={`product-${item.id}`}
                              className={`h-full flex flex-col bg-white rounded-[22px] overflow-hidden border transition-all shadow-xs ${
                                isHighlighted
                                  ? "border-2 border-[#96763f] ring-4 ring-[#96763f]/15"
                                  : "border-[#e4ded0] hover:border-[#bfa36f] hover:shadow-md"
                              }`}
                            >
                              <Link
                                to={getProductDetailUrl(item)}
                                className="relative block h-52 w-full bg-[#f5f1e8] overflow-hidden shrink-0 group"
                              >
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                                />
                                <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#124837]/90 text-[#ead9b5] backdrop-blur-xs">
                                  iBook • PDF
                                </span>
                              </Link>

                              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                                <div className="space-y-2.5">
                                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#96763f]">
                                    {item.tag || "Guide numérique"}
                                  </span>
                                  <Link
                                    to={getProductDetailUrl(item)}
                                    className="block group"
                                  >
                                    <h3 className="font-heading text-xl font-medium text-[#124837] group-hover:text-[#96763f] transition-colors leading-snug line-clamp-2">
                                      {renderTitleWithGold(
                                        item.title,
                                        item.highlightGold
                                      )}
                                    </h3>
                                  </Link>
                                  <p className="text-sm text-[#33403b] leading-relaxed line-clamp-3">
                                    {item.description}
                                  </p>
                                </div>

                                <div className="pt-4 border-t border-[#efeae0] space-y-3.5 mt-auto">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-heading text-2xl font-semibold text-[#124837]">
                                      {item.price}
                                    </span>
                                    <Link
                                      to={getProductDetailUrl(item)}
                                      className="text-xs font-semibold text-[#96763f] hover:underline"
                                    >
                                      Voir la fiche &rarr;
                                    </Link>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                      type="button"
                                      onClick={() => handleAddProductToCart(item)}
                                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                                        justAdded
                                          ? "bg-[#f5f1e8] text-[#124837] border-[#124837]"
                                          : "bg-white hover:bg-[#faf8f3] text-[#124837] border-[#dcd5c5]"
                                      }`}
                                    >
                                      {justAdded ? "Ajouté ✓" : "+ Panier"}
                                    </button>
                                    <Link
                                      to={`/paiement?offer=${encodeURIComponent(
                                        item.title
                                      )}`}
                                      className="inline-flex items-center justify-center px-3 py-2.5 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white text-xs font-semibold transition-colors"
                                    >
                                      Acheter &rarr;
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* 4. ACCOMPAGNEMENTS & SOLUTIONS ENTREPRISES */}
              {activeFilter !== "sans-compte" &&
                accompagnementSections.length > 0 && (
                  <div className="flex flex-col gap-16 md:gap-20">
                    {accompagnementSections.map((section) => {
                      const isPlumSection = section.universe === "entreprises";
                      const spotlights = section.items.filter(
                        (i) => i.layout === "spotlight"
                      );
                      const features = section.items.filter(
                        (i) => i.layout === "feature"
                      );
                      const rows = section.items.filter(
                        (i) => i.layout !== "spotlight" && i.layout !== "feature"
                      );

                      return (
                        <div key={section.number} className="w-full space-y-7">
                          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e4ded0]">
                            <div className="flex items-baseline gap-4">
                              <span
                                className={`font-heading text-3xl sm:text-4xl font-medium shrink-0 ${
                                  isPlumSection
                                    ? "text-[#463256]/75"
                                    : "text-[#96763f]"
                                }`}
                              >
                                {section.number}
                              </span>
                              <div>
                                {section.eyebrow && (
                                  <span className="block text-xs font-semibold tracking-[0.16em] uppercase text-[#463256] mb-1">
                                    {section.eyebrow}
                                  </span>
                                )}
                                <h3
                                  className={`font-heading text-2xl sm:text-3xl font-medium ${
                                    isPlumSection
                                      ? "text-[#463256]"
                                      : "text-[#124837]"
                                  }`}
                                >
                                  {section.highlightGold && !section.title ? (
                                    <>
                                      <span className="text-[#96763f]">
                                        {section.highlightGold}
                                      </span>{" "}
                                      &amp; Détox
                                    </>
                                  ) : (
                                    section.title
                                  )}
                                </h3>
                                <p className="text-[15px] text-[#5b6963] mt-1">
                                  {section.subtitle}
                                </p>
                              </div>
                            </div>

                            {isPlumSection && (
                              <Link
                                to="/demande-devis"
                                className="inline-flex items-center px-4.5 py-2 rounded-full bg-[#f7f4fa] border border-[#463256]/25 text-sm font-semibold text-[#463256] hover:bg-[#463256] hover:text-white transition-colors self-start sm:self-auto shrink-0"
                              >
                                Demander un devis sur mesure &rarr;
                              </Link>
                            )}
                          </div>

                          {spotlights.map((item) => (
                            <SpotlightCard
                              key={item.id}
                              item={item}
                              isHighlighted={selectedProductId === item.id}
                              justAdded={justAddedId === item.id}
                              onAdd={() => handleAddProductToCart(item)}
                            />
                          ))}

                          {features.length > 0 && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {features.map((item) => (
                                <EditorialCard
                                  key={item.id}
                                  item={item}
                                  compact
                                  isHighlighted={selectedProductId === item.id}
                                  justAdded={justAddedId === item.id}
                                  onAdd={() => handleAddProductToCart(item)}
                                />
                              ))}
                            </div>
                          )}

                          {rows.length > 0 && (
                            <div
                              className={`grid grid-cols-1 ${
                                rows.length === 1 ? "" : "lg:grid-cols-2"
                              } gap-6`}
                            >
                              {rows.map((item) => (
                                <EditorialCard
                                  key={item.id}
                                  item={item}
                                  compact={rows.length > 1}
                                  isHighlighted={selectedProductId === item.id}
                                  justAdded={justAddedId === item.id}
                                  onAdd={() => handleAddProductToCart(item)}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
            </>
          )}

          <div className="bg-[#faf8f3] border border-[#e4ded0] border-l-3 border-l-[#bfa36f] rounded-2xl p-6 mt-16 text-[15px] text-[#33403b] leading-relaxed">
            <strong className="text-[#18221e]">* Informations pratiques :</strong>{" "}
            les durées et tarifs mentionnés sont indicatifs et peuvent être adaptés selon le format choisi (présentiel à La Réunion, à l’Île Maurice ou en visioconférence) et la taille de votre groupe.
          </div>
        </div>
      </section>
    </div>
  );
}

function BadgePill({ badge }: { badge: NonNullable<CatalogItem["badge"]> }) {
  const styles =
    badge.variant === "plum"
      ? "bg-[#463256] text-white"
      : badge.variant === "green"
      ? "bg-[#124837] text-white"
      : "bg-[#f5ebd6] text-[#18221e] border border-[#dcd5c5]";

  return (
    <span
      className={`inline-flex items-center text-xs font-semibold px-3 py-0.5 rounded-full shrink-0 ${styles}`}
    >
      {badge.text}
    </span>
  );
}

function ItemActionButton({
  item,
  justAdded,
  onAdd,
}: {
  item: CatalogItem;
  justAdded: boolean;
  onAdd: () => void;
}) {
  const isPlum =
    item.universe === "entreprises" ||
    (item.categories.includes("entreprises") && item.universe !== "particuliers");
  const detailHref = getProductDetailUrl(item);

  if (isStandaloneProduct(item)) {
    return (
      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
        <button
          type="button"
          onClick={onAdd}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4.5 py-2.5 rounded-full border transition-colors cursor-pointer ${
            justAdded
              ? "bg-[#f5f1e8] text-[#124837] border-[#124837]"
              : "bg-white hover:bg-[#faf8f3] text-[#124837] border-[#dcd5c5]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4" />
              Ajouté
            </>
          ) : (
            "+ Panier"
          )}
        </button>

        <Link
          to={detailHref}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors shrink-0"
        >
          Voir le détail &rarr;
        </Link>
      </div>
    );
  }

  if (isPlum) {
    return (
      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
        <Link
          to={detailHref}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center bg-white hover:bg-[#f7f4fa] text-[#463256] font-semibold text-sm px-4 py-2.5 rounded-full border border-[#dcd5c5] transition-colors"
        >
          Détail
        </Link>
        <Link
          to={`/demande-devis?offer=${encodeURIComponent(item.id)}`}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-colors shrink-0"
        >
          Demander un devis &rarr;
        </Link>
      </div>
    );
  }

  return (
    <Link
      to={detailHref}
      className="w-full sm:w-auto inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5.5 py-2.5 rounded-full transition-colors shrink-0"
    >
      Voir le détail &rarr;
    </Link>
  );
}

function SpotlightCard({
  item,
  isHighlighted = false,
  justAdded,
  onAdd,
}: {
  item: CatalogItem;
  isHighlighted?: boolean;
  justAdded: boolean;
  onAdd: () => void;
}) {
  const isPlum = item.universe === "entreprises";

  return (
    <article
      id={`product-${item.id}`}
      className={`group scroll-mt-[168px] rounded-[24px] overflow-hidden border transition-all ${
        isPlum
          ? "bg-white border-[#463256]/35 shadow-[0_6px_24px_rgba(70,50,86,0.05)]"
          : "bg-white border-[#dcd5c5] shadow-[0_6px_24px_rgba(24,34,30,0.04)]"
      } ${
        isHighlighted
          ? isPlum
            ? "ring-3 ring-[#463256]/25"
            : "ring-3 ring-[#bfa36f]/45"
          : "hover:border-[#bfa36f]"
      }`}
    >
      {item.ribbon && (
        <div
          className={`text-center text-xs font-semibold tracking-[0.14em] uppercase py-1.5 px-4 text-[#ead9b5] ${
            isPlum ? "bg-[#463256]" : "bg-[#124837]"
          }`}
        >
          {item.ribbon}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] lg:grid-cols-[330px_1fr] items-stretch">
        <Link
          to={getProductDetailUrl(item)}
          className="relative w-full h-[220px] md:h-auto md:min-h-[240px] overflow-hidden bg-[#f5f1e8] block"
        >
          <img
            src={item.image}
            alt={item.title}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
              <span
                className={`text-xs font-semibold tracking-wider uppercase ${
                  isPlum ? "text-[#463256]" : "text-[#96763f]"
                }`}
              >
                {item.tag}
              </span>
              {item.badge && <BadgePill badge={item.badge} />}
            </div>

            <h3
              className={`font-heading text-2xl font-medium mb-2.5 ${
                isPlum ? "text-[#463256]" : "text-[#124837]"
              }`}
            >
              <Link to={getProductDetailUrl(item)} className="hover:underline">
                {renderTitleWithGold(item.title, item.highlightGold)}
              </Link>
            </h3>
            <p className="text-[15px] text-[#33403b] leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#efeae0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span
                className={`font-heading text-2xl sm:text-3xl font-semibold ${
                  isPlum ? "text-[#463256]" : "text-[#124837]"
                }`}
              >
                {item.price}
              </span>
              <span className="text-sm text-[#5b6963]">{item.priceNote}</span>
            </div>

            <ItemActionButton
              item={item}
              justAdded={justAdded}
              onAdd={onAdd}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function EditorialCard({
  item,
  compact = false,
  isHighlighted = false,
  justAdded,
  onAdd,
}: {
  item: CatalogItem;
  compact?: boolean;
  isHighlighted?: boolean;
  justAdded: boolean;
  onAdd: () => void;
}) {
  const isPlum = item.universe === "entreprises";

  return (
    <article
      id={`product-${item.id}`}
      className={`group scroll-mt-[168px] bg-white border rounded-[24px] overflow-hidden shadow-[0_6px_24px_rgba(24,34,30,0.04)] transition-all flex flex-col sm:grid ${
        isHighlighted
          ? isPlum
            ? "border-[#463256] ring-3 ring-[#463256]/20"
            : "border-[#96763f] ring-3 ring-[#bfa36f]/35"
          : "border-[#e4ded0] hover:border-[#bfa36f]"
      } ${
        compact
          ? "sm:grid-cols-[190px_1fr]"
          : "sm:grid-cols-[240px_1fr] lg:grid-cols-[270px_1fr]"
      } items-stretch`}
    >
      <Link
        to={getProductDetailUrl(item)}
        className="relative w-full h-[200px] sm:h-auto sm:min-h-[220px] overflow-hidden bg-[#f5f1e8] block"
      >
        <img
          src={item.image}
          alt={item.title}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
      </Link>

      <div className="p-6 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                isPlum ? "text-[#463256]" : "text-[#96763f]"
              }`}
            >
              {item.tag}
            </span>
            {item.badge && <BadgePill badge={item.badge} />}
          </div>

          <h3
            className={`font-heading text-xl font-medium leading-snug mb-2 ${
              isPlum ? "text-[#463256]" : "text-[#124837]"
            }`}
          >
            <Link to={getProductDetailUrl(item)} className="hover:underline">
              {renderTitleWithGold(item.title, item.highlightGold)}
            </Link>
          </h3>

          <p className="text-[15px] text-[#33403b] leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-[#efeae0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className={`block font-heading text-xl sm:text-2xl font-semibold leading-tight ${
                isPlum ? "text-[#463256]" : "text-[#124837]"
              }`}
            >
              {item.price}
            </span>
            {item.priceNote && (
              <span className="block text-xs text-[#5b6963] mt-0.5">
                {item.priceNote}
              </span>
            )}
          </div>

          <ItemActionButton item={item} justAdded={justAdded} onAdd={onAdd} />
        </div>
      </div>
    </article>
  );
}
