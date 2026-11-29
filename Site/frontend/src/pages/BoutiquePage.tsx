import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  SlidersHorizontal,
  BookOpen,
  CalendarCheck,
  ShoppingBag,
  Check,
  Unlock,
  UserCheck,
  Lock,
  Sparkles,
} from "lucide-react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";
import {
  CATALOG_SECTIONS as SECTION_META,
  type FilterKey,
  type CatalogItem,
  type CatalogSection,
  type UniverseType,
} from "../data/catalog";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

type ExtendedFilterKey = FilterKey | "sans-compte";

const FILTER_LABELS: Record<ExtendedFilterKey, string> = {
  all: "Tout le catalogue",
  "sans-compte": "Achat libre (Sans compte)",
  particuliers: "Accompagnements Particuliers",
  entreprises: "Solutions Entreprises",
  ibooks: "iBooks & JOY FOOD®",
  retraites: "Retraites & Séminaires",
  coaching: "Coaching & Formations",
  ateliers: "Ateliers & Conférences",
};

function parsePriceNumber(priceStr: string): number {
  const cleaned = priceStr.replace(/[^\d,.-]/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return Number.isNaN(val) ? 0 : val;
}

function isStandaloneProduct(item: CatalogItem): boolean {
  return item.requiresAccount === false || item.categories.includes("ibooks");
}

function isItemAllowedForRole(
  item: CatalogItem,
  role?: "particulier" | "entreprise" | "admin"
): boolean {
  const isIbook = isStandaloneProduct(item) && item.universe === "particuliers";
  if (isIbook) return true;
  if (role === "entreprise" || role === "admin") return true;
  if (role === "particulier") return item.universe === "particuliers";
  return true;
}

function getAccompagnementDestination(item: CatalogItem, isLoggedIn: boolean): string {
  const target = `/reservation?offer=${encodeURIComponent(item.title)}`;
  return isLoggedIn ? target : `/connexion?redirect=${encodeURIComponent(target)}`;
}

function mapDocToCatalogItem(docId: string, data: Record<string, any>): CatalogItem {
  const categories: FilterKey[] = Array.isArray(data.categories)
    ? (data.categories.filter((c: unknown) =>
        ["particuliers", "entreprises", "ibooks", "retraites", "coaching", "ateliers"].includes(
          String(c)
        )
      ) as FilterKey[])
    : ["particuliers"];

  const universe: UniverseType =
    data.universe === "entreprises" ||
    data.universe === "mixte" ||
    data.universe === "particuliers"
      ? data.universe
      : categories.includes("entreprises")
      ? "entreprises"
      : "particuliers";

  const numericPrice =
    typeof data.price === "number"
      ? data.price
      : parsePriceNumber(String(data.priceDisplay ?? data.price ?? "0"));
  const priceDisplay =
    String(data.priceDisplay ?? "").trim() ||
    (numericPrice > 0 ? `${numericPrice.toLocaleString("fr-FR")} €` : "Sur devis");

  const requiresAccount =
    typeof data.requiresAccount === "boolean"
      ? data.requiresAccount
      : !categories.includes("ibooks");

  const layout: CatalogItem["layout"] =
    data.layout === "spotlight" || data.layout === "feature" || data.layout === "row"
      ? data.layout
      : categories.includes("ibooks")
      ? "spotlight"
      : "row";

  return {
    id: String(data.id ?? docId),
    title: String(data.title ?? docId),
    highlightGold: data.highlightGold ? String(data.highlightGold) : undefined,
    tag: String(data.tag ?? ""),
    duration: String(data.duration ?? ""),
    description: String(data.description ?? ""),
    price: priceDisplay,
    priceNote: String(data.priceNote ?? ""),
    ctaLabel: String(
      data.ctaLabel ?? (universe === "entreprises" ? "Demander un devis" : "Réserver")
    ),
    image: String(data.image ?? ""),
    universe,
    categories,
    layout,
    requiresAccount,
    ribbon: data.ribbon ? String(data.ribbon) : undefined,
    badge:
      data.badge && data.badge.text
        ? {
            text: String(data.badge.text),
            variant:
              data.badge.variant === "plum" ||
              data.badge.variant === "green" ||
              data.badge.variant === "gold"
                ? data.badge.variant
                : "gold",
          }
        : undefined,
  };
}

function buildSectionsFromDbDocs(
  docs: Array<{ id: string; data: Record<string, any> }>
): CatalogSection[] {
  const sectionMap = new Map<string, CatalogSection>();

  for (const meta of SECTION_META) {
    sectionMap.set(meta.number, {
      ...meta,
      items: [],
    });
  }

  for (const { id, data } of docs) {
    const item = mapDocToCatalogItem(id, data);
    const secNum = String(data.sectionNumber ?? (item.categories.includes("ibooks") ? "01" : "02"));

    if (!sectionMap.has(secNum)) {
      sectionMap.set(secNum, {
        number: secNum,
        eyebrow: data.eyebrow ? String(data.eyebrow) : undefined,
        title: String(data.sectionTitle ?? `Section ${secNum}`),
        subtitle: String(data.sectionSubtitle ?? ""),
        universe: item.universe === "entreprises" ? "entreprises" : "particuliers",
        categories: item.categories,
        items: [],
      });
    }

    sectionMap.get(secNum)!.items.push(item);
  }

  return Array.from(sectionMap.values())
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
    .filter((sec) => sec.items.length > 0);
}

export function BoutiquePage() {
  const [activeFilter, setActiveFilter] = useState<ExtendedFilterKey>("all");
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [dbSections, setDbSections] = useState<CatalogSection[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const { user, profile } = useAuth();
  const { addItem } = useCart();

  useEffect(() => {
    setLoadingProducts(true);
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          data: d.data() as Record<string, any>,
        }));
        setDbSections(buildSectionsFromDbDocs(docs));
        setLoadingProducts(false);
      },
      () => {
        setDbSections([]);
        setLoadingProducts(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleAddProductToCart = async (item: CatalogItem) => {
    if (!isStandaloneProduct(item)) return;
    await addItem({
      id: item.id,
      title: item.highlightGold ? `${item.title} ${item.highlightGold}`.trim() : item.title,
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
  };

  const filterItem = (item: CatalogItem) => {
    if (!isItemAllowedForRole(item, profile?.role)) return false;
    if (activeFilter === "all") return true;
    if (activeFilter === "sans-compte") return isStandaloneProduct(item);
    return item.categories.includes(activeFilter);
  };

  const standaloneSections = useMemo(
    () =>
      dbSections
        .filter((sec) => sec.number === "01" || sec.items.some((i) => i.categories.includes("ibooks")))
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
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] pt-12 pb-14 md:pt-16 md:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="w-full">
            <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2.5">
              Boutique Officielle &amp; Réservations
            </span>
            <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-[#0f4a38]">
              Choisissez votre parcours <span className="text-[#9e7d43]">JoYu Science</span>
            </h1>
            <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-4" />
            <p className="w-full text-[#141f1b] text-sm sm:text-base md:text-lg leading-relaxed">
              Que vous souhaitiez télécharger immédiatement un guide numérique en toute autonomie ou réserver un accompagnement personnalisé, sélectionnez la formule adaptée à votre besoin.
            </p>
          </div>

          {!user && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-8">
              <div
                onClick={() => selectFilter("sans-compte")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && selectFilter("sans-compte")}
                className={`text-left rounded-[24px] p-6 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                  activeFilter === "sans-compte"
                    ? "bg-white border-[#9e7d43] shadow-lg ring-4 ring-[#b89961]/15"
                    : "bg-white/90 hover:bg-white border-[#dfd9ca] hover:border-[#b89961] shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#e5cf9e]/50 text-[#141f1b] border border-[#b89961]">
                      <Unlock className="w-3.5 h-3.5 text-[#9e7d43]" />
                      Accès libre • Sans connexion
                    </span>
                    <BookOpen className="w-5 h-5 text-[#9e7d43]" />
                  </div>

                  <h2 className="font-heading text-xl font-bold text-[#0f4a38] mb-1.5">
                    1. Éditions &amp; iBooks <span className="text-[#9e7d43]">Joy Food®</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#2f3b37] leading-relaxed">
                    Ressources numériques en téléchargement immédiat. <strong>Aucune création de compte requise</strong> : ajoutez au panier ou achetez directement.
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#dfd9ca]/70 flex items-center justify-between text-xs font-bold text-[#9e7d43]">
                  <span>Voir uniquement les guides sans compte</span>
                  <span>&rarr;</span>
                </div>
              </div>

              <div
                onClick={() => selectFilter("particuliers")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && selectFilter("particuliers")}
                className={`text-left rounded-[24px] p-6 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                  activeFilter === "particuliers" || activeFilter === "entreprises"
                    ? "bg-white border-[#0f4a38] shadow-lg ring-4 ring-[#0f4a38]/10"
                    : "bg-white/90 hover:bg-white border-[#dfd9ca] hover:border-[#0f4a38] shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] border border-[#0f4a38]/25">
                      <Lock className="w-3.5 h-3.5" />
                      Compte client requis
                    </span>
                    <CalendarCheck className="w-5 h-5 text-[#0f4a38]" />
                  </div>

                  <h2 className="font-heading text-xl font-bold text-[#0f4a38] mb-1.5">
                    2. Accompagnements, Retraites &amp; Entreprises
                  </h2>
                  <p className="text-xs sm:text-sm text-[#2f3b37] leading-relaxed">
                    Séances individuelles, coachings, retraites et formations. <strong>Connexion requise</strong> pour choisir vos créneaux, suivre vos rendez-vous et recevoir vos rappels SMS.
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#dfd9ca]/70 flex items-center justify-between text-xs font-bold text-[#0f4a38]">
                  <span>Explorer (connexion au moment de réserver)</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="pt-6 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          {/* 2. BARRE DE FILTRAGE */}
          <div className="relative md:sticky md:top-[84px] z-30 bg-white/95 backdrop-blur-md border border-[#dfd9ca] rounded-2xl md:rounded-[26px] p-3 md:px-4 md:py-3 mb-10 md:mb-14 shadow-sm">
            {/* Desktop */}
            <div className="hidden md:flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => selectFilter("all")}
                  className={`px-4 py-2 rounded-full text-xs lg:text-sm font-semibold border transition-all cursor-pointer ${
                    activeFilter === "all"
                      ? "bg-[#0f4a38] text-white border-[#0f4a38] shadow-sm"
                      : "bg-[#fbf9f4] text-[#141f1b] border-[#dfd9ca] hover:border-[#b89961]"
                  }`}
                >
                  Tout le catalogue
                </button>
                <button
                  type="button"
                  onClick={() => selectFilter("sans-compte")}
                  className={`px-4 py-2 rounded-full text-xs lg:text-sm font-semibold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeFilter === "sans-compte"
                      ? "bg-[#9e7d43] text-white border-[#9e7d43] shadow-sm"
                      : "bg-[#fbf9f4] text-[#9e7d43] border-[#dfd9ca] hover:border-[#b89961]"
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" />
                  iBooks &amp; Guides
                </button>
                <button
                  type="button"
                  onClick={() => selectFilter("particuliers")}
                  className={`px-4 py-2 rounded-full text-xs lg:text-sm font-semibold border transition-all cursor-pointer ${
                    activeFilter === "particuliers"
                      ? "bg-[#0f4a38] text-white border-[#0f4a38] shadow-sm"
                      : "bg-[#fbf9f4] text-[#0f4a38] border-[#dfd9ca] hover:border-[#b89961]"
                  }`}
                >
                  Particuliers
                </button>
                {!isParticulierConnected && (
                  <button
                    type="button"
                    onClick={() => selectFilter("entreprises")}
                    className={`px-4 py-2 rounded-full text-xs lg:text-sm font-semibold border transition-all cursor-pointer ${
                      activeFilter === "entreprises"
                        ? "bg-[#452e57] text-white border-[#452e57] shadow-sm"
                        : "bg-[#fbf9f4] text-[#452e57] border-[#dfd9ca] hover:border-[#b89961]"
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
                  className={`px-4 py-2 rounded-full text-xs lg:text-sm font-semibold border inline-flex items-center gap-2 transition-all cursor-pointer ${
                    ["ibooks", "retraites", "coaching", "ateliers"].includes(activeFilter)
                      ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                      : "bg-white text-[#141f1b] border-[#b89961]"
                  }`}
                >
                  <span>
                    {["ibooks", "retraites", "coaching", "ateliers"].includes(activeFilter)
                      ? FILTER_LABELS[activeFilter]
                      : "Par thématique"}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${desktopMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {desktopMenuOpen && (
                  <div className="absolute right-0 top-[calc(100%+10px)] min-w-[260px] bg-white border border-[#dfd9ca] border-t-2 border-t-[#b89961] rounded-2xl shadow-xl p-2 flex flex-col gap-1 z-40">
                    {(["ibooks", "retraites", "coaching", "ateliers"] as ExtendedFilterKey[]).map(
                      (key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => selectFilter(key)}
                          className={`text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                            activeFilter === key
                              ? "bg-[#0f4a38] text-white"
                              : "text-[#141f1b] hover:bg-[#f7f4ec] hover:text-[#0f4a38]"
                          }`}
                        >
                          {FILTER_LABELS[key]}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile */}
            <div className="md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#fbf9f4] border border-[#b89961] rounded-xl text-sm"
              >
                <span className="inline-flex items-center gap-2 text-[#0f4a38]">
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="text-[#52605b] font-semibold">Filtrer :</span>
                  <strong
                    className={
                      activeFilter === "entreprises" ? "text-[#452e57]" : "text-[#0f4a38]"
                    }
                  >
                    {FILTER_LABELS[activeFilter]}
                  </strong>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${mobileMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {mobileMenuOpen && (
                <div className="mt-2 p-2 bg-white border border-[#dfd9ca] rounded-xl flex flex-col gap-1">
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
                      className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                        activeFilter === key
                          ? key === "entreprises"
                            ? "bg-[#452e57] text-white"
                            : key === "sans-compte"
                            ? "bg-[#9e7d43] text-white"
                            : "bg-[#0f4a38] text-white"
                          : key === "entreprises"
                          ? "text-[#452e57]"
                          : "text-[#141f1b]"
                      }`}
                    >
                      {FILTER_LABELS[key]}
                    </button>
                  ))}
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#9e7d43] px-3 pt-2 pb-1">
                    Par thématique
                  </div>
                  {(["ibooks", "retraites", "coaching", "ateliers"] as ExtendedFilterKey[]).map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectFilter(key)}
                        className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                          activeFilter === key ? "bg-[#0f4a38] text-white" : "text-[#141f1b]"
                        }`}
                      >
                        {FILTER_LABELS[key]}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {loadingProducts ? (
            <div className="py-16 text-center text-sm text-[#52605b]">
              Chargement des offres depuis la base de données...
            </div>
          ) : dbSections.length === 0 ? (
            <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-[22px] p-10 text-center space-y-3">
              <p className="font-heading text-lg font-bold text-[#0f4a38]">
                Aucun produit enregistré dans la base de données pour le moment.
              </p>
              <p className="text-xs sm:text-sm text-[#52605b]">
                Connectez-vous à l’espace administrateur pour ajouter vos produits ou importer le catalogue initial.
              </p>
            </div>
          ) : (
            <>
              {/* 3. UNIVERS A : RESSOURCES NUMÉRIQUES EN ACCÈS LIBRE (SANS COMPTE) */}
              {standaloneSections.length > 0 && (
                <div className="bg-gradient-to-br from-[#fbf9f4] to-[#f6efe0] border-2 border-[#b89961] rounded-[28px] p-5 sm:p-8 mb-16 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-[#dfd9ca]">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9e7d43] mb-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        Achat direct sans connexion
                      </span>
                      <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#0f4a38]">
                        Éditions Numériques &amp; iBooks <span className="text-[#9e7d43]">Joy Food®</span>
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full bg-white border border-[#b89961] text-[#0f4a38] self-start sm:self-center">
                      <Unlock className="w-3.5 h-3.5 text-[#9e7d43]" />
                      Aucun compte nécessaire
                    </span>
                  </div>

                  {standaloneSections.map((section) => {
                    const spotlights = section.items.filter((i) => i.layout === "spotlight");
                    const rows = section.items.filter((i) => i.layout !== "spotlight");

                    return (
                      <div key={section.number} className="space-y-5">
                        {spotlights.map((item) => (
                          <SpotlightCard
                            key={item.id}
                            item={item}
                            isLoggedIn={Boolean(user)}
                            justAdded={justAddedId === item.id}
                            onAdd={() => handleAddProductToCart(item)}
                          />
                        ))}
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
                                isLoggedIn={Boolean(user)}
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

              {/* 4. UNIVERS B : PRESTATIONS D'ACCOMPAGNEMENT */}
              {activeFilter !== "sans-compte" && accompagnementSections.length > 0 && (
                <div>
                  <div className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[22px] p-5 sm:p-6 mb-12 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#0f4a38] mb-1">
                        {isParticulierConnected
                          ? "Coaching • Retraites • Pratiques neurocorporelles"
                          : "Coaching • Retraites • Pratiques neurocorporelles • Entreprises"}
                      </span>
                      <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#0f4a38]">
                        Prestations d’accompagnement sur rendez-vous
                      </h2>
                      <p className="text-xs sm:text-sm text-[#2f3b37] mt-1">
                        {user
                          ? "Vous êtes connecté : cliquez sur « Réserver » pour choisir votre créneau et renseigner les participants."
                          : "Pour réserver un créneau et recevoir vos confirmations par e-mail et SMS, vous serez invité à vous connecter ou créer votre compte."}
                      </p>
                    </div>

                    {!user && (
                      <Link
                        to="/connexion?redirect=/boutique"
                        className="inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs px-5 py-3 rounded-full border border-[#b89961] shrink-0 transition-all"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#e5cf9e]" />
                        Se connecter / S’inscrire
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-col gap-16 md:gap-20">
                    {accompagnementSections.map((section) => {
                      const isPlumSection = section.universe === "entreprises";
                      const spotlights = section.items.filter((i) => i.layout === "spotlight");
                      const features = section.items.filter((i) => i.layout === "feature");
                      const rows = section.items.filter(
                        (i) => i.layout !== "spotlight" && i.layout !== "feature"
                      );

                      return (
                        <div key={section.number} className="w-full space-y-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#dfd9ca]">
                            <div className="flex items-center gap-4">
                              <span
                                className={`w-11 h-11 rounded-2xl font-heading text-lg font-bold text-white inline-flex items-center justify-center shrink-0 border border-[#b89961] ${
                                  isPlumSection ? "bg-[#452e57]" : "bg-[#0f4a38]"
                                }`}
                              >
                                {section.number}
                              </span>
                              <div>
                                {section.eyebrow && (
                                  <span className="block text-[11px] font-bold tracking-[0.16em] uppercase text-[#452e57]">
                                    {section.eyebrow}
                                  </span>
                                )}
                                <h3
                                  className={`font-heading text-xl sm:text-2xl md:text-3xl font-semibold ${
                                    isPlumSection ? "text-[#452e57]" : "text-[#0f4a38]"
                                  }`}
                                >
                                  {section.highlightGold && !section.title ? (
                                    <>
                                      <span className="text-[#9e7d43]">{section.highlightGold}</span>{" "}
                                      &amp; Détox
                                    </>
                                  ) : (
                                    section.title
                                  )}
                                </h3>
                                <p className="text-xs sm:text-sm text-[#2f3b37] mt-0.5">
                                  {section.subtitle}
                                </p>
                              </div>
                            </div>

                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-[#fbf9f4] border border-[#dfd9ca] text-[#52605b] self-start sm:self-center shrink-0">
                              {user ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5 text-[#0f4a38]" />
                                  Espace connecté
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5 text-[#9e7d43]" />
                                  Connexion requise
                                </>
                              )}
                            </span>
                          </div>

                          {spotlights.map((item) => (
                            <SpotlightCard
                              key={item.id}
                              item={item}
                              isLoggedIn={Boolean(user)}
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
                                  isLoggedIn={Boolean(user)}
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
                                  isLoggedIn={Boolean(user)}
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
                </div>
              )}
            </>
          )}

          <div className="bg-[#fbf9f4] border border-[#dfd9ca] border-l-4 border-l-[#b89961] rounded-[22px] p-6 mt-14 text-sm text-[#141f1b]">
            <strong>* Informations tarifaires :</strong> Les durées et tarifs mentionnés sont indicatifs et peuvent être adaptés selon le format (présentiel à La Réunion, Île Maurice ou visioconférence) et la taille de votre groupe.
          </div>
        </div>
      </section>
    </div>
  );
}

function BadgePill({ badge }: { badge: NonNullable<CatalogItem["badge"]> }) {
  const styles =
    badge.variant === "plum"
      ? "bg-[#452e57] text-white"
      : badge.variant === "green"
      ? "bg-[#0f4a38] text-white"
      : "bg-[#e5cf9e] text-[#141f1b] border border-[#b89961]";

  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full shrink-0 ${styles}`}
    >
      {badge.text}
    </span>
  );
}

function ItemActionButton({
  item,
  isLoggedIn,
  justAdded,
  onAdd,
  compact = false,
}: {
  item: CatalogItem;
  isLoggedIn: boolean;
  justAdded: boolean;
  onAdd: () => void;
  compact?: boolean;
}) {
  const isPlum = item.universe === "entreprises";

  if (isStandaloneProduct(item)) {
    const buyHref = `/paiement?offer=${encodeURIComponent(item.title)}`;
    return (
      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
        <button
          type="button"
          onClick={onAdd}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 font-bold text-xs px-4 py-2.5 rounded-full border transition-all cursor-pointer ${
            justAdded
              ? "bg-[#f7f4ec] text-[#0f4a38] border-[#0f4a38]"
              : "bg-white hover:bg-[#fbf9f4] text-[#0f4a38] border-[#b89961]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Ajouté
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5 text-[#9e7d43]" />
              Panier
            </>
          )}
        </button>

        <Link
          to={buyHref}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs sm:text-sm ${
            compact ? "px-4.5 py-2.5" : "px-5 py-2.5"
          } rounded-full transition-all shrink-0`}
        >
          Acheter &rarr;
        </Link>
      </div>
    );
  }

  return (
    <Link
      to={getAccompagnementDestination(item, isLoggedIn)}
      className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-white font-bold text-xs sm:text-sm ${
        compact ? "px-5 py-2.5" : "px-6 py-2.5"
      } rounded-full transition-all shrink-0 ${
        isPlum ? "bg-[#452e57] hover:bg-[#311f3f]" : "bg-[#0f4a38] hover:bg-[#093124]"
      }`}
    >
      {!isLoggedIn && <Lock className="w-3.5 h-3.5 opacity-85" />}
      <span>{item.ctaLabel} &rarr;</span>
    </Link>
  );
}

/* CARTE SPOTLIGHT : Image pleine hauteur collée à gauche sans aucun espace */
function SpotlightCard({
  item,
  isLoggedIn,
  justAdded,
  onAdd,
}: {
  item: CatalogItem;
  isLoggedIn: boolean;
  justAdded: boolean;
  onAdd: () => void;
}) {
  const isPlum = item.universe === "entreprises";

  return (
    <article
      className={`group rounded-[24px] overflow-hidden border-2 shadow-sm hover:shadow-md transition-all ${
        isPlum
          ? "bg-gradient-to-br from-[#fbf9fc] to-[#f3edf7] border-[#452e57]"
          : "bg-white border-[#b89961]"
      }`}
    >
      {item.ribbon && (
        <div
          className={`text-center text-[11px] font-bold tracking-[0.16em] uppercase py-1.5 px-4 text-[#e5cf9e] ${
            isPlum ? "bg-[#452e57]" : "bg-[#0f4a38]"
          }`}
        >
          {item.ribbon}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] items-stretch">
        <div className="relative w-full h-[220px] md:h-auto md:min-h-[240px] overflow-hidden bg-[#f7f4ec]">
          <img
            src={item.image}
            alt={item.title}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        <div className="p-6 sm:p-7 lg:px-8 lg:py-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  isPlum ? "text-[#452e57]" : "text-[#9e7d43]"
                }`}
              >
                {item.tag}
              </span>
              {item.badge && <BadgePill badge={item.badge} />}
            </div>

            <h3
              className={`font-heading text-xl sm:text-2xl font-bold mb-2 ${
                isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
              }`}
            >
              {item.title}{" "}
              {item.highlightGold && (
                <span className="text-[#9e7d43]">{item.highlightGold}</span>
              )}
            </h3>
            <p className="text-sm text-[#141f1b] leading-relaxed">{item.description}</p>
          </div>

          <div className="mt-5 pt-4 border-t border-[#dfd9ca] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span
                className={`font-heading text-2xl sm:text-3xl font-bold ${
                  isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
                }`}
              >
                {item.price}
              </span>
              <span className="text-xs font-semibold text-[#52605b]">{item.priceNote}</span>
            </div>

            <ItemActionButton
              item={item}
              isLoggedIn={isLoggedIn}
              justAdded={justAdded}
              onAdd={onAdd}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/* CARTE ÉDITORIALE UNIFIÉE : Image pleine hauteur bord à bord à gauche sans espace */
function EditorialCard({
  item,
  compact = false,
  isLoggedIn,
  justAdded,
  onAdd,
}: {
  item: CatalogItem;
  compact?: boolean;
  isLoggedIn: boolean;
  justAdded: boolean;
  onAdd: () => void;
}) {
  const isPlum = item.universe === "entreprises";

  return (
    <article
      className={`group bg-white border border-[#dfd9ca] hover:border-[#b89961] rounded-[24px] overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col sm:grid ${
        compact
          ? "sm:grid-cols-[180px_1fr]"
          : "sm:grid-cols-[240px_1fr] lg:grid-cols-[270px_1fr]"
      } items-stretch`}
    >
      <div className="relative w-full h-[200px] sm:h-auto sm:min-h-[215px] overflow-hidden bg-[#f7f4ec]">
        <img
          src={item.image}
          alt={item.title}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute top-0 left-0 bottom-0 w-1 ${
            isPlum ? "bg-[#452e57]" : "bg-[#b89961]/70"
          }`}
        />
      </div>

      <div className="p-5 sm:p-6 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
            <span
              className={`text-[11px] font-bold tracking-wider uppercase ${
                isPlum ? "text-[#452e57]" : "text-[#9e7d43]"
              }`}
            >
              {item.tag}
            </span>
            {item.badge && <BadgePill badge={item.badge} />}
          </div>

          <h3
            className={`font-heading text-lg sm:text-xl font-bold leading-snug mb-2 ${
              isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
            }`}
          >
            {item.title}{" "}
            {item.highlightGold && !item.title.includes(item.highlightGold) && (
              <span className="text-[#9e7d43]">{item.highlightGold}</span>
            )}
          </h3>

          <p className="text-xs sm:text-sm text-[#2f3b37] leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#dfd9ca] flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className={`block font-heading text-xl sm:text-2xl font-bold leading-tight ${
                isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
              }`}
            >
              {item.price}
            </span>
            {item.priceNote && (
              <span className="block text-[11px] font-semibold text-[#52605b]">
                {item.priceNote}
              </span>
            )}
          </div>

          <ItemActionButton
            item={item}
            isLoggedIn={isLoggedIn}
            justAdded={justAdded}
            onAdd={onAdd}
            compact
          />
        </div>
      </div>
    </article>
  );
}