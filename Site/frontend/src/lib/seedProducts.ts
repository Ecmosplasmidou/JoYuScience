import { collection, doc, getDocs, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { CATALOG_SECTIONS } from "../data/catalog";

function parseEuroPrice(priceStr: string): number {
  const cleaned = priceStr.replace(/[^\d,.-]/g, "").replace(",", ".");
  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function ensureProductsSeededInFirestore(): Promise<number> {
  const productsCol = collection(db, "products");
  const existing = await getDocs(productsCol);

  // Si les 21 produits sont déjà en base, on ne réécrit pas inutilement
  const totalCatalogItems = CATALOG_SECTIONS.reduce(
    (sum, sec) => sum + sec.items.length,
    0
  );
  if (existing.size >= totalCatalogItems) {
    return existing.size;
  }

  let count = 0;
  for (const section of CATALOG_SECTIONS) {
    for (const item of section.items) {
      const ref = doc(productsCol, item.id);
      await setDoc(
        ref,
        {
          id: item.id,
          sectionNumber: section.number,
          sectionTitle: section.title || section.highlightGold || "",
          title: item.highlightGold
            ? `${item.title} ${item.highlightGold}`.trim()
            : item.title,
          tag: item.tag,
          description: item.description,
          duration: item.duration,
          price: parseEuroPrice(item.price),
          priceDisplay: item.price,
          priceNote: item.priceNote,
          image: item.image,
          universe: item.universe,
          categories: item.categories,
          requiresAccount: item.requiresAccount !== false,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      count++;
    }
  }

  return count;
}