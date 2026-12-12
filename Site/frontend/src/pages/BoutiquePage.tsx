import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronDown, Sparkles } from "lucide-react";
import { type CatalogItem, type FilterKey } from "../data/catalog";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  isEntrepriseCatalogItem,
  isItemAllowedForRole,
  isParticulierCatalogItem,
  isStandaloneProduct,
  parsePriceNumber,
  useCatalogProducts,
} from "../lib/useCatalogProducts";
import {
  CategoryShowcaseSection,
  DigitalGuidesShowcase,
} from "../components/sections/CatalogShowcase";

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
  const desktopMenuRef = useRef<HTMLDivElement>(null);

  const { user, profile } = useAuth();
  const { addItem } = useCart();
  const {
    sections: dbSections,
    allItems,
    loading: loadingProducts,
  } = useCatalogProducts();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        desktopMenuRef.current &&
        !desktopMenuRef.current.contains(event.target as Node)
      ) {
        setDesktopMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
        el.scrollIntoView({ behavior: "smooth", block: "center" });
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

  const allStandaloneItems = useMemo(
    () => standaloneSections.flatMap((s) => s.items),
    [standaloneSections]
  );

  const totalVisibleOffers = useMemo(() => {
    const standaloneCount = allStandaloneItems.length;
    const accCount = accompagnementSections.reduce(
      (sum, s) => sum + s.items.length,
      0
    );
    return standaloneCount + accCount;
  }, [allStandaloneItems, accompagnementSections]);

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
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.7rem] font-medium text-[#124837] leading-tight">
              Toutes les offres{" "}
              <span className="text-[#96763f]">JoYu Science</span>
            </h1>
            <div className="w-12 h-px bg-[#bfa36f] my-5" />
            <p className="text-[15px] sm:text-lg text-[#33403b] leading-relaxed">
              Explorez nos univers d’accompagnement classés par thématique.
              Téléchargez librement nos guides numériques sans compte, réservez
              une séance individuelle ou demandez un devis pour votre entreprise.
            </p>
          </div>

          {!user && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-9">
              <div
                onClick={() => selectFilter("sans-compte")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  e.key === "Enter" && selectFilter("sans-compte")
                }
                className={`text-left rounded-[22px] p-6 border transition-all cursor-pointer flex flex-col justify-between ${
                  activeFilter === "sans-compte"
                    ? "bg-white border-[#96763f] shadow-sm"
                    : "bg-white/90 hover:bg-white border-[#e4ded0] hover:border-[#bfa36f]"
                }`}
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#96763f] mb-2">
                    <BookOpen className="w-3.5 h-3.5" />
                    Accès libre • Sans création de compte
                  </span>
                  <h2 className="font-heading text-xl font-medium text-[#124837] mb-2">
                    Guides numériques &amp; iBooks Joy Food®
                  </h2>
                  <p className="text-[15px] text-[#33403b] leading-relaxed">
                    Commandez et téléchargez immédiatement vos ouvrages
                    numériques en toute autonomie.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#efeae0] flex items-center justify-between text-sm font-semibold text-[#96763f]">
                  <span>Afficher les guides numériques</span>
                  <ArrowRight className="w-4 h-4" />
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
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#124837] mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Sur rendez-vous ou sur devis
                  </span>
                  <h2 className="font-heading text-xl font-medium text-[#124837] mb-2">
                    Séances, Retraites &amp; Interventions Entreprises
                  </h2>
                  <p className="text-[15px] text-[#33403b] leading-relaxed">
                    Coaching, breathwork, retraites de 7 jours pour les
                    particuliers, ou programmes sur devis pour les entreprises.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#efeae0] flex items-center justify-between text-sm font-semibold text-[#124837]">
                  <span>Parcourir les accompagnements</span>
                  <ArrowRight className="w-4 h-4" />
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

              <div className="flex items-center gap-3 shrink-0">
                {!loadingProducts && totalVisibleOffers > 0 && (
                  <span className="hidden lg:inline-block text-xs font-medium text-[#5b6963] px-2.5">
                    {totalVisibleOffers}{" "}
                    {totalVisibleOffers > 1 ? "offres" : "offre"}
                  </span>
                )}

                <div className="relative" ref={desktopMenuRef}>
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
            <div className="flex flex-col gap-12 md:gap-16">
              {/* 3. GUIDES NUMÉRIQUES EN ACCÈS LIBRE — VITRINE CATÉGORIE */}
              {allStandaloneItems.length > 0 && (
                <DigitalGuidesShowcase
                  items={allStandaloneItems}
                  selectedProductId={selectedProductId}
                  justAddedId={justAddedId}
                  onAdd={handleAddProductToCart}
                />
              )}

              {/* 4. ACCOMPAGNEMENTS & SOLUTIONS ENTREPRISES — 1 VISUEL SIGNATURE PAR CATÉGORIE */}
              {activeFilter !== "sans-compte" &&
                accompagnementSections.length > 0 && (
                  <div className="flex flex-col gap-12 md:gap-16">
                    {accompagnementSections.map((section, idx) => (
                      <CategoryShowcaseSection
                        key={section.number}
                        section={section}
                        visualRight={idx % 2 === 1}
                        selectedProductId={selectedProductId}
                        justAddedId={justAddedId}
                        onAdd={handleAddProductToCart}
                      />
                    ))}
                  </div>
                )}
            </div>
          )}

          <div className="bg-[#faf8f3] border border-[#e4ded0] border-l-3 border-l-[#bfa36f] rounded-2xl p-6 mt-16 text-[15px] text-[#33403b] leading-relaxed">
            <strong className="text-[#18221e]">
              * Informations pratiques :
            </strong>{" "}
            les durées et tarifs mentionnés sont indicatifs et peuvent être
            adaptés selon le format choisi (présentiel à La Réunion, à l’Île
            Maurice ou en visioconférence) et la taille de votre groupe.
          </div>
        </div>
      </section>
    </div>
  );
}
