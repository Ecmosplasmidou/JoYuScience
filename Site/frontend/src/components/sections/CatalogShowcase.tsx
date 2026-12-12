import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Clock,
} from "lucide-react";
import { type CatalogItem, type CatalogSection } from "../../data/catalog";
import {
  getProductDetailUrl,
  isStandaloneProduct,
} from "../../lib/useCatalogProducts";

export function renderTitleWithGold(
  title: string,
  highlightGold?: string,
  goldClass = "text-[#96763f]"
) {
  if (highlightGold && !title.includes(highlightGold)) {
    return (
      <>
        {title} <span className={goldClass}>{highlightGold}</span>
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
      <span className={goldClass}>{token}</span>
      {title.slice(idx + token.length)}
    </>
  );
}

export function isDedicatedCoverItem(item: CatalogItem): boolean {
  const normalized = `${item.title} ${item.highlightGold ?? ""}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalized.includes("50 cles sante");
}

export function getCategoryImage(items: CatalogItem[]): string {
  const counts = new Map<string, number>();
  for (const item of items) {
    const img = item.image?.trim();
    if (!img) continue;
    counts.set(img, (counts.get(img) ?? 0) + 1);
  }
  if (counts.size === 0) return "";

  // 1. S'il existe une image partagée par plusieurs offres de la catégorie, c'est l'image de catégorie
  let bestSharedImage = "";
  let bestSharedCount = 1;
  for (const [img, count] of counts.entries()) {
    if (count > bestSharedCount) {
      bestSharedCount = count;
      bestSharedImage = img;
    }
  }
  if (bestSharedImage) return bestSharedImage;

  // 2. Sinon (toutes les images sont uniques), privilégier une image autre que celle d'un produit à couverture dédiée (ex: 50 Clés santé)
  const genericItem = items.find(
    (i) => i.image?.trim() && !isDedicatedCoverItem(i)
  );
  if (genericItem?.image?.trim()) return genericItem.image.trim();

  // 3. Repli sur la première image disponible
  const first = items.find((i) => i.image?.trim());
  return first?.image?.trim() ?? "";
}

export function getUniverseLabel(section: CatalogSection): string {
  if (section.universe === "entreprises") return "Entreprises";
  if (section.universe === "mixte") return "Particuliers & Entreprises";
  return "Particuliers";
}

/* ============================================================================
 * VITRINE GUIDES NUMÉRIQUES & iBOOKS (1 visuel signature + couvertures dédiées)
 * ========================================================================== */

export function DigitalGuidesShowcase({
  items,
  selectedProductId = null,
  justAddedId = null,
  onAdd,
  compact = false,
}: {
  items: CatalogItem[];
  selectedProductId?: string | null;
  justAddedId?: string | null;
  onAdd?: (item: CatalogItem) => void;
  compact?: boolean;
}) {
  const categoryImage = getCategoryImage(items);

  return (
    <section
      aria-label="Éditions Numériques et iBooks Joy Food"
      className="group/cat bg-[#faf8f3] border border-[#dcd5c5] rounded-[28px] overflow-hidden shadow-[0_10px_36px_rgba(24,34,30,0.05)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Colonne Visuel Unique de la catégorie iBooks */}
        <div
          className={`lg:col-span-5 relative min-h-[250px] sm:min-h-[290px] ${
            compact ? "lg:min-h-[300px]" : "lg:min-h-[420px]"
          } overflow-hidden bg-[#124837]`}
        >
          {categoryImage ? (
            <img
              src={categoryImage}
              alt="Éditions Numériques & iBooks Joy Food®"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover/cat:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#124837] via-[#0f3d2f] to-[#08241b]" />
          )}

          {/* Scrim éditorial */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b2920]/95 via-[#0b2920]/45 to-[#0b2920]/15" />

          {/* Contenu superposé sur l'image de catégorie */}
          <div className="relative h-full flex flex-col justify-between p-6 sm:p-8 text-white">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-white/15 backdrop-blur-md border border-white/20 text-[#ead9b5]">
                <span className="font-heading text-sm">01</span>
                <span>•</span>
                <span>iBook • PDF</span>
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-[#96763f]/90 text-white backdrop-blur-xs">
                Sans compte client
              </span>
            </div>

            <div className={`${compact ? "pt-12 lg:pt-14" : "pt-16 lg:pt-20"} space-y-2.5`}>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead9b5]">
                Achat immédiat • Téléchargement libre
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium leading-tight text-white">
                Éditions Numériques &amp; iBooks{" "}
                <span className="text-[#ead9b5]">Joy Food®</span>
              </h2>
              <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
                Des guides pratiques numériques accessibles immédiatement sur
                tous vos écrans pour nourrir votre vitalité au quotidien.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-medium text-[#ead9b5]/95">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {items.length}{" "}
                  {items.length > 1
                    ? "ouvrages disponibles"
                    : "ouvrage disponible"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne Offres Épurées */}
        <div className="lg:col-span-7 p-5 sm:p-7 lg:p-8 flex flex-col justify-center gap-4">
          {items.map((item, idx) => {
            const isHighlighted = selectedProductId === item.id;
            const justAdded = justAddedId === item.id;
            const itemImg = item.image?.trim() ?? "";
            const hasDistinctImage = Boolean(
              itemImg && itemImg !== categoryImage
            );

            return (
              <article
                key={item.id}
                id={`product-${item.id}`}
                className={`group/guide scroll-mt-[168px] relative bg-white rounded-[20px] p-5 sm:p-6 border transition-all ${
                  isHighlighted
                    ? "border-2 border-[#96763f] ring-4 ring-[#96763f]/15 shadow-md"
                    : "border-[#e4ded0] hover:border-[#bfa36f] hover:shadow-[0_8px_24px_rgba(24,34,30,0.06)]"
                }`}
              >
                <div
                  className={
                    hasDistinctImage
                      ? "flex flex-col sm:flex-row gap-5 items-stretch"
                      : "flex flex-col gap-3.5"
                  }
                >
                  {hasDistinctImage && (
                    <Link
                      to={getProductDetailUrl(item)}
                      className="relative sm:w-[145px] md:w-[160px] shrink-0 h-[200px] sm:h-auto sm:min-h-[185px] rounded-[14px] overflow-hidden bg-[#f5f1e8] border border-[#e4ded0] block"
                    >
                      <img
                        src={itemImg}
                        alt={item.title}
                        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover/guide:scale-105"
                      />
                    </Link>
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#f5ebd6] text-[#96763f] text-xs font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                          {item.tag || "Guide numérique"}
                        </span>
                      </div>
                      {item.ribbon && (
                        <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold bg-[#124837] text-[#ead9b5]">
                          {item.ribbon}
                        </span>
                      )}
                      {!item.ribbon && item.badge && (
                        <BadgePill badge={item.badge} />
                      )}
                    </div>

                    <div>
                      <Link
                        to={getProductDetailUrl(item)}
                        className="group inline-block"
                      >
                        <h3 className="font-heading text-xl sm:text-[22px] font-medium text-[#124837] group-hover:text-[#96763f] transition-colors leading-snug">
                          {renderTitleWithGold(item.title, item.highlightGold)}
                        </h3>
                      </Link>
                      <p className="text-sm sm:text-[15px] text-[#33403b] leading-relaxed mt-1.5">
                        {item.description}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-[#efeae0] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <span className="font-heading text-2xl font-semibold text-[#124837]">
                          {item.price}
                        </span>
                        {item.priceNote && (
                          <span className="text-xs text-[#5b6963]">
                            {item.priceNote}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={getProductDetailUrl(item)}
                          className="text-xs font-semibold text-[#96763f] hover:underline px-2 py-1.5"
                        >
                          Fiche détaillée
                        </Link>
                        {onAdd && (
                          <button
                            type="button"
                            onClick={() => onAdd(item)}
                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                              justAdded
                                ? "bg-[#f5f1e8] text-[#124837] border-[#124837]"
                                : "bg-white hover:bg-[#faf8f3] text-[#124837] border-[#dcd5c5]"
                            }`}
                          >
                            {justAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Ajouté
                              </>
                            ) : (
                              "+ Panier"
                            )}
                          </button>
                        )}
                        <Link
                          to={`/paiement?offer=${encodeURIComponent(item.title)}`}
                          className="inline-flex items-center justify-center gap-1 px-4.5 py-2 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white text-xs sm:text-sm font-semibold transition-colors"
                        >
                          Acheter
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * VITRINE CATÉGORIE ACCOMPAGNEMENTS & ENTREPRISES (1 image par catégorie)
 * ========================================================================== */

export function CategoryShowcaseSection({
  section,
  visualRight = false,
  selectedProductId = null,
  justAddedId = null,
  onAdd,
  compact = false,
}: {
  section: CatalogSection;
  visualRight?: boolean;
  selectedProductId?: string | null;
  justAddedId?: string | null;
  onAdd?: (item: CatalogItem) => void;
  compact?: boolean;
}) {
  const isPlumSection = section.universe === "entreprises";
  const categoryImage = getCategoryImage(section.items);
  const universeLabel = getUniverseLabel(section);
  const isSingleOffer = section.items.length === 1;

  return (
    <section
      className={`group/cat rounded-[28px] overflow-hidden border shadow-[0_10px_36px_rgba(24,34,30,0.04)] transition-shadow hover:shadow-[0_14px_42px_rgba(24,34,30,0.07)] ${
        isPlumSection
          ? "bg-[#fcfafd] border-[#463256]/20"
          : "bg-white border-[#e4ded0]"
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Colonne Visuel Unique de la Catégorie */}
        <div
          className={`lg:col-span-5 relative min-h-[240px] sm:min-h-[280px] ${
            compact
              ? "lg:min-h-[280px]"
              : isSingleOffer
              ? "lg:min-h-[340px]"
              : "lg:min-h-[420px]"
          } overflow-hidden ${
            isPlumSection ? "bg-[#332340]" : "bg-[#124837]"
          } ${visualRight ? "lg:order-2" : "lg:order-1"}`}
        >
          {categoryImage ? (
            <img
              src={categoryImage}
              alt={
                section.highlightGold && !section.title
                  ? `${section.highlightGold} & Détox`
                  : section.title
              }
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover/cat:scale-[1.03]"
            />
          ) : (
            <div
              className={`absolute inset-0 ${
                isPlumSection
                  ? "bg-gradient-to-br from-[#463256] via-[#352442] to-[#22162b]"
                  : "bg-gradient-to-br from-[#124837] via-[#0e3a2c] to-[#08241b]"
              }`}
            />
          )}

          {/* Scrim éditorial lisible et chaleureux */}
          <div
            className={`absolute inset-0 ${
              isPlumSection
                ? "bg-gradient-to-t from-[#241630]/95 via-[#241630]/50 to-[#241630]/15"
                : "bg-gradient-to-t from-[#0b2920]/95 via-[#0b2920]/45 to-[#0b2920]/15"
            }`}
          />

          <div className="relative h-full flex flex-col justify-between p-6 sm:p-8 text-white">
            {/* Badges haut */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-white/15 backdrop-blur-md border border-white/20 text-[#ead9b5]">
                <span className="font-heading text-sm">{section.number}</span>
                <span>•</span>
                <span>
                  {section.items.length}{" "}
                  {section.items.length > 1 ? "formules" : "formule"}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border border-white/20 ${
                  isPlumSection
                    ? "bg-[#463256]/80 text-white"
                    : "bg-[#124837]/75 text-white"
                }`}
              >
                {isPlumSection && <Building2 className="w-3 h-3" />}
                {universeLabel}
              </span>
            </div>

            {/* Titre et présentation de la catégorie */}
            <div className={`${compact ? "pt-12 lg:pt-14" : "pt-16 lg:pt-20"} space-y-2.5`}>
              {section.eyebrow && (
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead9b5]">
                  {section.eyebrow}
                </span>
              )}

              <h2 className="font-heading text-2xl sm:text-3xl font-medium leading-tight text-white">
                {section.highlightGold && !section.title ? (
                  <>
                    <span className="text-[#ead9b5]">
                      {section.highlightGold}
                    </span>{" "}
                    &amp; Détox
                  </>
                ) : (
                  renderTitleWithGold(
                    section.title,
                    section.highlightGold,
                    "text-[#ead9b5]"
                  )
                )}
              </h2>

              {section.subtitle && (
                <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
                  {section.subtitle}
                </p>
              )}

              {isPlumSection && (
                <div className="pt-3">
                  <Link
                    to="/demande-devis"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white text-white hover:text-[#463256] border border-white/30 text-xs sm:text-sm font-semibold backdrop-blur-md transition-colors"
                  >
                    Demander un devis sur mesure
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Colonne Liste des Offres de la Catégorie */}
        <div
          className={`lg:col-span-7 p-5 sm:p-7 lg:p-8 flex flex-col justify-center ${
            isSingleOffer ? "gap-0" : "gap-3.5"
          } ${visualRight ? "lg:order-1" : "lg:order-2"}`}
        >
          {section.items.map((item) => {
            const itemImg = item.image?.trim() ?? "";
            const hasDistinctImage = Boolean(
              itemImg && itemImg !== categoryImage
            );
            return (
              <OfferRowCard
                key={item.id}
                item={item}
                isSingleOffer={isSingleOffer}
                hasDistinctImage={hasDistinctImage}
                isHighlighted={selectedProductId === item.id}
                justAdded={justAddedId === item.id}
                onAdd={onAdd ? () => onAdd(item) : undefined}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * CARTE D'OFFRE TYPOGRAPHIQUE (sans répétition d'image, lisible et comparable)
 * ========================================================================== */

export function OfferRowCard({
  item,
  isSingleOffer = false,
  hasDistinctImage = false,
  isHighlighted = false,
  justAdded = false,
  onAdd,
}: {
  item: CatalogItem;
  isSingleOffer?: boolean;
  hasDistinctImage?: boolean;
  isHighlighted?: boolean;
  justAdded?: boolean;
  onAdd?: () => void;
}) {
  const isPlum =
    item.universe === "entreprises" ||
    (item.categories.includes("entreprises") && item.universe !== "particuliers");
  const itemImg = item.image?.trim() ?? "";

  return (
    <article
      id={`product-${item.id}`}
      className={`group/offer scroll-mt-[168px] relative rounded-[20px] border transition-all ${
        isSingleOffer ? "p-6 sm:p-7" : "p-5 sm:p-5.5"
      } ${
        isHighlighted
          ? isPlum
            ? "bg-white border-2 border-[#463256] ring-4 ring-[#463256]/15 shadow-md"
            : "bg-white border-2 border-[#96763f] ring-4 ring-[#bfa36f]/25 shadow-md"
          : isPlum
          ? "bg-white border-[#e6dfec] hover:border-[#463256]/55 hover:bg-[#fdfbfe] hover:shadow-[0_6px_22px_rgba(70,50,86,0.06)]"
          : "bg-[#fcfbf8] border-[#e8e2d5] hover:border-[#bfa36f] hover:bg-white hover:shadow-[0_6px_22px_rgba(24,34,30,0.05)]"
      }`}
    >
      {/* Barre d'accent latérale subtile au survol */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-5 bottom-5 w-1 rounded-r-full transition-opacity ${
          isHighlighted
            ? "opacity-100"
            : "opacity-0 group-hover/offer:opacity-100"
        } ${isPlum ? "bg-[#463256]" : "bg-[#bfa36f]"}`}
      />

      <div
        className={
          hasDistinctImage
            ? "flex flex-col sm:flex-row gap-5 items-stretch"
            : "flex flex-col gap-3"
        }
      >
        {hasDistinctImage && itemImg && (
          <Link
            to={getProductDetailUrl(item)}
            className="relative sm:w-[140px] shrink-0 h-[180px] sm:h-auto sm:min-h-[160px] rounded-[14px] overflow-hidden bg-[#f5f1e8] border border-[#e4ded0] block"
          >
            <img
              src={itemImg}
              alt={item.title}
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover/offer:scale-105"
            />
          </Link>
        )}

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          {/* Ligne supérieure : tag / durée / badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {item.ribbon && (
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ${
                    isPlum
                      ? "bg-[#463256] text-[#ead9b5]"
                      : "bg-[#124837] text-[#ead9b5]"
                  }`}
                >
                  {item.ribbon}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${
                  isPlum ? "text-[#463256]" : "text-[#96763f]"
                }`}
              >
                <Clock className="w-3.5 h-3.5 opacity-80" />
                {item.tag || item.duration}
              </span>
            </div>

            {item.badge && <BadgePill badge={item.badge} />}
          </div>

          {/* Titre + Description */}
          <div>
            <h3
              className={`font-heading font-medium leading-snug ${
                isSingleOffer
                  ? "text-2xl sm:text-[26px]"
                  : "text-xl sm:text-[22px]"
              } ${isPlum ? "text-[#463256]" : "text-[#124837]"}`}
            >
              <Link
                to={getProductDetailUrl(item)}
                className="hover:underline decoration-[#bfa36f] underline-offset-4"
              >
                {renderTitleWithGold(item.title, item.highlightGold)}
              </Link>
            </h3>

            <p className="text-sm sm:text-[15px] text-[#33403b] leading-relaxed mt-1.5">
              {item.description}
            </p>
          </div>

          {/* Pied de carte : Prix + CTA */}
          <div className="pt-3.5 mt-1 border-t border-[#efeae0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span
                className={`font-heading font-semibold leading-tight ${
                  isSingleOffer ? "text-2xl sm:text-3xl" : "text-2xl"
                } ${isPlum ? "text-[#463256]" : "text-[#124837]"}`}
              >
                {item.price}
              </span>
              {item.priceNote && (
                <span className="text-xs sm:text-[13px] text-[#5b6963]">
                  {item.priceNote}
                </span>
              )}
            </div>

            <ItemActionButton item={item} justAdded={justAdded} onAdd={onAdd} />
          </div>
        </div>
      </div>
    </article>
  );
}

export function BadgePill({
  badge,
}: {
  badge: NonNullable<CatalogItem["badge"]>;
}) {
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

export function ItemActionButton({
  item,
  justAdded = false,
  onAdd,
}: {
  item: CatalogItem;
  justAdded?: boolean;
  onAdd?: () => void;
}) {
  const isPlum =
    item.universe === "entreprises" ||
    (item.categories.includes("entreprises") && item.universe !== "particuliers");
  const detailHref = getProductDetailUrl(item);

  if (isStandaloneProduct(item)) {
    return (
      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4 py-2 rounded-full border transition-colors cursor-pointer ${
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
        )}

        <Link
          to={detailHref}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-4.5 py-2 rounded-full transition-colors shrink-0"
        >
          Voir le détail
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  if (isPlum) {
    return (
      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
        <Link
          to={detailHref}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center bg-white hover:bg-[#f7f4fa] text-[#463256] font-semibold text-sm px-4 py-2 rounded-full border border-[#dcd5c5] transition-colors"
        >
          Détail
        </Link>
        <Link
          to={`/demande-devis?offer=${encodeURIComponent(item.id)}`}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-[#463256] hover:bg-[#332340] text-white font-semibold text-sm px-4.5 py-2 rounded-full transition-colors shrink-0"
        >
          Demander un devis
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <Link
      to={detailHref}
      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-2 rounded-full transition-colors shrink-0"
    >
      Voir le détail
      <ArrowRight className="w-3.5 h-3.5" />
    </Link>
  );
}
