import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import {
  CATALOG_SECTIONS as SECTION_META,
  type CatalogItem,
  type CatalogSection,
  type FilterKey,
  type UniverseType,
} from "../data/catalog";

export interface EnrichedCatalogItem extends CatalogItem {
  sectionNumber: string;
  sectionTitle: string;
}

const STATIC_ITEMS_BY_ID = new Map<
  string,
  { item: CatalogItem; sectionNumber: string; sectionTitle: string }
>();

for (const sec of SECTION_META) {
  const secTitle =
    sec.highlightGold && !sec.title
      ? `${sec.highlightGold} & Détox`
      : [sec.title, sec.highlightGold].filter(Boolean).join(" ").trim();
  for (const item of sec.items) {
    STATIC_ITEMS_BY_ID.set(item.id, {
      item,
      sectionNumber: sec.number,
      sectionTitle: secTitle,
    });
  }
}

export function parsePriceNumber(priceStr: string): number {
  const cleaned = priceStr.replace(/[^\d,.-]/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return Number.isNaN(val) ? 0 : val;
}

export function isStandaloneProduct(item: CatalogItem): boolean {
  return item.requiresAccount === false || item.categories.includes("ibooks");
}

export function isItemAllowedForRole(
  item: CatalogItem,
  role?: "particulier" | "entreprise" | "admin" | "superadmin"
): boolean {
  const isIbook = isStandaloneProduct(item) && item.universe === "particuliers";
  if (isIbook) return true;
  if (role === "entreprise" || role === "admin" || role === "superadmin") return true;
  if (role === "particulier") {
    return (
      item.universe === "particuliers" && !item.categories.includes("entreprises")
    );
  }
  return true;
}

export function isParticulierCatalogItem(
  item: CatalogItem,
  role?: "particulier" | "entreprise" | "admin" | "superadmin"
): boolean {
  if (!isItemAllowedForRole(item, role)) return false;
  return (
    item.categories.includes("particuliers") ||
    (item.universe === "particuliers" && !item.categories.includes("entreprises"))
  );
}

export function isEntrepriseCatalogItem(
  item: CatalogItem,
  role?: "particulier" | "entreprise" | "admin" | "superadmin"
): boolean {
  if (!isItemAllowedForRole(item, role)) return false;
  return (
    item.categories.includes("entreprises") || item.universe === "entreprises"
  );
}

export function isDedicatedCoverItem(
  item: Pick<CatalogItem, "title" | "highlightGold">
): boolean {
  const normalized = `${item.title} ${item.highlightGold ?? ""}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalized.includes("50 cles sante");
}

export function deduplicateCatalogItemsByCategory(
  items: EnrichedCatalogItem[]
): EnrichedCatalogItem[] {
  const seenSections = new Set<string>();
  const seenImages = new Set<string>();
  const result: EnrichedCatalogItem[] = [];

  for (const item of items) {
    const img = item.image?.trim() ?? "";
    const hasSameImage = Boolean(img) && seenImages.has(img);
    const hasSameSection = seenSections.has(item.sectionNumber);

    if (hasSameImage) continue;
    if (hasSameSection && !isDedicatedCoverItem(item)) continue;

    seenSections.add(item.sectionNumber);
    if (img) seenImages.add(img);
    result.push(item);
  }

  return result;
}

export function getProductDetailUrl(
  item: Pick<CatalogItem, "id"> | string
): string {
  const id = typeof item === "string" ? item : item.id;
  return `/boutique/${encodeURIComponent(id)}`;
}

export function getProductBoutiqueUrl(
  item: Pick<CatalogItem, "id" | "universe" | "categories">,
  preferredFilter?: "particuliers" | "entreprises" | "sans-compte"
): string {
  const filter =
    preferredFilter ??
    (item.universe === "entreprises" || item.categories.includes("entreprises")
      ? "entreprises"
      : "particuliers");
  const encodedId = encodeURIComponent(item.id);
  return `/boutique?filter=${encodeURIComponent(filter)}&product=${encodedId}#product-${encodedId}`;
}

export function mapDocToCatalogItem(
  docId: string,
  data: Record<string, any>
): CatalogItem {
  const resolvedId = String(data.id ?? docId);
  const staticMatch = STATIC_ITEMS_BY_ID.get(resolvedId);
  const staticItem = staticMatch?.item;

  const categories: FilterKey[] = Array.isArray(data.categories)
    ? (data.categories.filter((c: unknown) =>
        [
          "particuliers",
          "entreprises",
          "ibooks",
          "retraites",
          "coaching",
          "ateliers",
        ].includes(String(c))
      ) as FilterKey[])
    : staticItem?.categories ?? ["particuliers"];

  const universe: UniverseType =
    data.universe === "entreprises" ||
    data.universe === "mixte" ||
    data.universe === "particuliers"
      ? data.universe
      : categories.includes("entreprises")
      ? "entreprises"
      : staticItem?.universe ?? "particuliers";

  const numericPrice =
    typeof data.price === "number"
      ? data.price
      : parsePriceNumber(String(data.priceDisplay ?? data.price ?? "0"));
  const priceDisplay =
    String(data.priceDisplay ?? "").trim() ||
    (numericPrice > 0
      ? `${numericPrice.toLocaleString("fr-FR")} €`
      : "Sur devis");

  const requiresAccount =
    typeof data.requiresAccount === "boolean"
      ? data.requiresAccount
      : staticItem?.requiresAccount ?? !categories.includes("ibooks");

  const layout: CatalogItem["layout"] =
    data.layout === "spotlight" ||
    data.layout === "feature" ||
    data.layout === "row"
      ? data.layout
      : staticItem?.layout ??
        (categories.includes("ibooks") ? "spotlight" : "row");

  const rawTitle = String(data.title ?? staticItem?.title ?? docId);
  const highlightGold = data.highlightGold
    ? String(data.highlightGold)
    : staticItem?.highlightGold;

  return {
    id: resolvedId,
    title: rawTitle,
    highlightGold,
    tag: String(data.tag ?? staticItem?.tag ?? ""),
    duration: String(data.duration ?? staticItem?.duration ?? ""),
    description: String(data.description ?? staticItem?.description ?? ""),
    price: priceDisplay,
    priceNote: String(data.priceNote ?? staticItem?.priceNote ?? ""),
    ctaLabel: String(
      data.ctaLabel ??
        staticItem?.ctaLabel ??
        (universe === "entreprises" ? "Demander un devis" : "Réserver")
    ),
    image: String(data.image ?? staticItem?.image ?? ""),
    universe,
    categories,
    layout,
    requiresAccount,
    downloadUrl: typeof data.downloadUrl === "string" ? data.downloadUrl : undefined,
    downloadFileName:
      typeof data.downloadFileName === "string" ? data.downloadFileName : undefined,
    ribbon: data.ribbon ? String(data.ribbon) : staticItem?.ribbon,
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
        : staticItem?.badge,
  };
}

export function buildSectionsFromDbDocs(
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
    const staticMatch = STATIC_ITEMS_BY_ID.get(item.id);
    const secNum = String(
      data.sectionNumber ??
        staticMatch?.sectionNumber ??
        (item.categories.includes("ibooks") ? "01" : "02")
    );

    if (!sectionMap.has(secNum)) {
      sectionMap.set(secNum, {
        number: secNum,
        eyebrow: data.eyebrow ? String(data.eyebrow) : undefined,
        title: String(data.sectionTitle ?? `Section ${secNum}`),
        subtitle: String(data.sectionSubtitle ?? ""),
        universe:
          item.universe === "entreprises" ? "entreprises" : "particuliers",
        categories: item.categories,
        items: [],
      });
    }

    sectionMap.get(secNum)!.items.push(item);
  }

  return Array.from(sectionMap.values())
    .sort((a, b) =>
      a.number.localeCompare(b.number, undefined, { numeric: true })
    )
    .filter((sec) => sec.items.length > 0);
}

function getSectionDisplayTitle(sec: CatalogSection): string {
  if (sec.highlightGold && !sec.title) {
    return `${sec.highlightGold} & Détox`;
  }
  return [sec.title, sec.highlightGold].filter(Boolean).join(" ").trim();
}

let cachedSections: CatalogSection[] | null = null;

export function useCatalogProducts() {
  const [sections, setSections] = useState<CatalogSection[]>(
    () => cachedSections ?? []
  );
  const [loading, setLoading] = useState<boolean>(() => cachedSections === null);

  useEffect(() => {
    if (cachedSections === null) {
      setLoading(true);
    }

    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snap) => {
        if (snap.empty) {
          // Avant la fin du seed initial ou si la collection est vide, utiliser le catalogue de référence
          const fallback = SECTION_META.filter((s) => s.items.length > 0);
          cachedSections = fallback;
          setSections(fallback);
        } else {
          const docs = snap.docs.map((d) => ({
            id: d.id,
            data: d.data() as Record<string, any>,
          }));
          const built = buildSectionsFromDbDocs(docs);
          cachedSections = built;
          setSections(built);
        }
        setLoading(false);
      },
      () => {
        const fallback = SECTION_META.filter((s) => s.items.length > 0);
        cachedSections = fallback;
        setSections(fallback);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const allItems = useMemo<EnrichedCatalogItem[]>(() => {
    const list: EnrichedCatalogItem[] = [];
    for (const sec of sections) {
      const sectionTitle = getSectionDisplayTitle(sec);
      for (const item of sec.items) {
        list.push({
          ...item,
          sectionNumber: sec.number,
          sectionTitle,
        });
      }
    }
    return list;
  }, [sections]);

  return { sections, allItems, loading };
}
