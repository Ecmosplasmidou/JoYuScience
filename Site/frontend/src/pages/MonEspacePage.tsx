import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Search,
  ShoppingBag,
} from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import {
  getProductDetailUrl,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";
import { getApiBaseUrl, normalizeBackendUrl } from "../lib/api";
import { isSafeHref } from "../lib/validation";

type OrderPeriodFilter = "all" | "30d" | "3m" | "year";

const PENDING_PAYMENTS_STORAGE_KEY = "joyu_pending_payments_v1";

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === "string") {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof ts === "object") {
    const obj = ts as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === "function") return obj.toMillis();
    if (typeof obj.seconds === "number") return obj.seconds * 1000;
  }
  return 0;
}

function formatOrderDate(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return "";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(new Date(ms))
      .replace(" ", " à ");
  } catch {
    return "";
  }
}

function formatOrderDateLong(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return "Date non renseignée";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(new Date(ms))
      .replace(" ", " ");
  } catch {
    return formatOrderDate(ts) || "Date non renseignée";
  }
}

function formatMonthYearHeading(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return "Commandes antérieures";
  try {
    const raw = new Intl.DateTimeFormat("fr-FR", {
      month: "long",
      year: "numeric",
    }).format(new Date(ms));
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return "Commandes";
  }
}

function formatPaymentMethodLabel(method?: string): string {
  if (!method) return "Payé";
  const m = method.toLowerCase();
  if (m === "paypal") return "Payé • PayPal";
  if (m === "stripe") return "Payé • Carte Bancaire";
  return "Payé";
}

function normalizeMatchText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function triggerFileDownload(url: string, fileName: string) {
  if (!url || !isSafeHref(url)) return;

  if (url.startsWith("data:")) {
    try {
      const [header, base64Data] = url.split(",");
      const mimeMatch = header.match(/data:([^;]+);base64/i);
      const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
      const binary = atob(base64Data || "");
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName || "guide-joyu-science.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      return;
    } catch {
      // Fallback ci-dessous
    }
  }

  const a = document.createElement("a");
  a.href = url;
  a.download = fileName || "guide-joyu-science.pdf";
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function readLocalFallbackPurchases(
  uid: string,
  email: string
): Array<Record<string, any>> {
  try {
    const raw = localStorage.getItem(PENDING_PAYMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const emailLow = email.trim().toLowerCase();
    const results: Array<Record<string, any>> = [];

    for (let i = 0; i < parsed.length; i++) {
      const entry = parsed[i];
      const p = entry?.purchasePayload || entry;
      if (!p || typeof p !== "object") continue;
      if (p.paymentMethod === "devis_b2b" || p.orderType === "devis") continue;
      if (!p.productTitle) continue;

      const matchesUser =
        (p.userId && p.userId === uid) ||
        (emailLow &&
          typeof p.customerEmail === "string" &&
          p.customerEmail.trim().toLowerCase() === emailLow);

      if (matchesUser) {
        results.push({
          ...p,
          id: `local-${p.reference || i}-${p.productId || i}`,
          createdAt: entry.savedLocallyAt || new Date().toISOString(),
        });
      }
    }

    return results;
  } catch {
    return [];
  }
}

function findMatchingCatalogItem(
  purchase: Record<string, any>,
  allItems: EnrichedCatalogItem[]
): EnrichedCatalogItem | undefined {
  const pid = String(purchase.productId || "").trim().toLowerCase();
  if (pid) {
    const byId = allItems.find((item) => item.id.toLowerCase() === pid);
    if (byId) return byId;
  }

  const pTitle = normalizeMatchText(String(purchase.productTitle || ""));
  if (!pTitle) return undefined;

  return allItems.find((item) => {
    const iTitle = normalizeMatchText(
      `${item.title} ${item.highlightGold || ""}`
    );
    if (!iTitle) return false;
    return (
      iTitle === pTitle ||
      pTitle.includes(iTitle) ||
      iTitle.includes(pTitle)
    );
  });
}

export function MonEspacePage() {
  const { user, profile, loading, logout } = useAuth();
  const { allItems } = useCatalogProducts();

  const [bookings, setBookings] = useState<Array<Record<string, any>>>([]);
  const [purchasesByUid, setPurchasesByUid] = useState<
    Array<Record<string, any>>
  >([]);
  const [purchasesByEmail, setPurchasesByEmail] = useState<
    Array<Record<string, any>>
  >([]);
  const [quotes, setQuotes] = useState<Array<Record<string, any>>>([]);
  const [orderPeriod, setOrderPeriod] = useState<OrderPeriodFilter>("all");
  const [orderSearch, setOrderSearch] = useState("");

  const isEntreprise =
    profile?.role === "entreprise" ||
    profile?.role === "admin" ||
    profile?.role === "superadmin";

  useEffect(() => {
    if (!user) return;

    const unsubBook = onSnapshot(
      query(collection(db, "bookings"), where("userId", "==", user.uid)),
      (snap) => {
        const list: Array<Record<string, any>> = snap.docs
          .map(
            (d) =>
              ({ id: d.id, ...(d.data() as Record<string, any>) }) as Record<
                string,
                any
              >
          )
          .filter((b) => b.paymentMethod !== "devis_b2b")
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setBookings(list);
      },
      () => {}
    );

    const unsubPurchUid = onSnapshot(
      query(collection(db, "purchases"), where("userId", "==", user.uid)),
      (snap) => {
        setPurchasesByUid(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Record<string, any>),
          }))
        );
      },
      () => {}
    );

    const userEmail = (user.email || profile?.email || "").trim();
    const unsubPurchEmail = userEmail
      ? onSnapshot(
          query(
            collection(db, "purchases"),
            where("customerEmail", "==", userEmail)
          ),
          (snap) => {
            setPurchasesByEmail(
              snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Record<string, any>),
              }))
            );
          },
          () => {}
        )
      : () => {};

    const unsubQuotes = onSnapshot(
      query(collection(db, "b2b_quotes"), where("userId", "==", user.uid)),
      (snap) => {
        const list: Array<Record<string, any>> = snap.docs
          .map(
            (d) =>
              ({ id: d.id, ...(d.data() as Record<string, any>) }) as Record<
                string,
                any
              >
          )
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setQuotes(list);
      },
      () => {}
    );

    return () => {
      unsubBook();
      unsubPurchUid();
      unsubPurchEmail();
      unsubQuotes();
    };
  }, [user, profile?.email]);

  // Fusionne achats Firestore (uid + email) et repli local, hors demandes de devis
  const paidPurchases = useMemo(() => {
    if (!user) return [];
    const byKey = new Map<string, Record<string, any>>();

    for (const p of [...purchasesByUid, ...purchasesByEmail]) {
      if (p.paymentMethod === "devis_b2b" || p.orderType === "devis") continue;
      byKey.set(String(p.id), p);
    }

    const localFallbacks = readLocalFallbackPurchases(
      user.uid,
      user.email || profile?.email || ""
    );
    for (const lp of localFallbacks) {
      const alreadyPresent = Array.from(byKey.values()).some(
        (existing) =>
          existing.reference &&
          lp.reference &&
          existing.reference === lp.reference &&
          existing.productId === lp.productId
      );
      if (!alreadyPresent) {
        byKey.set(String(lp.id), lp);
      }
    }

    return Array.from(byKey.values())
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      .map((p) => {
        const catalogMatch = findMatchingCatalogItem(p, allItems);
        const normalizedCatalogUrl = normalizeBackendUrl(
          catalogMatch?.downloadUrl
        );
        const normalizedPurchaseUrl = normalizeBackendUrl(
          typeof p.downloadUrl === "string" && p.downloadUrl !== "/boutique"
            ? p.downloadUrl
            : ""
        );
        const resolvedFileName =
          catalogMatch?.downloadFileName ||
          (typeof p.downloadFileName === "string" ? p.downloadFileName : "") ||
          "";

        const resolvedDownloadUrl =
          (normalizedCatalogUrl && isSafeHref(normalizedCatalogUrl)
            ? normalizedCatalogUrl
            : "") ||
          (normalizedPurchaseUrl && isSafeHref(normalizedPurchaseUrl)
            ? normalizedPurchaseUrl
            : "") ||
          (resolvedFileName
            ? `${getApiBaseUrl()}/api/download?file=${encodeURIComponent(
                resolvedFileName
              )}&order=${encodeURIComponent(String(p.reference || p.id || ""))}`
            : "");

        const displayFileName =
          resolvedFileName ||
          `${String(catalogMatch?.id || p.productId || "guide-joyu")}.pdf`;

        const titleLow = String(p.productTitle || "").toLowerCase();
        const isDigital =
          p.orderType === "ibook" ||
          Boolean(catalogMatch?.categories.includes("ibooks")) ||
          catalogMatch?.sectionNumber === "01" ||
          titleLow.includes("ibook") ||
          titleLow.includes("e-book") ||
          titleLow.includes("ebook") ||
          Boolean(resolvedDownloadUrl);

        return {
          ...p,
          _catalogMatch: catalogMatch,
          _isDigital: isDigital,
          _downloadUrl: resolvedDownloadUrl,
          _downloadFileName: displayFileName,
        } as Record<string, any> & {
          _catalogMatch: EnrichedCatalogItem | undefined;
          _isDigital: boolean;
          _downloadUrl: string;
          _downloadFileName: string;
        };
      });
  }, [user, profile?.email, purchasesByUid, purchasesByEmail, allItems]);

  const purchasedEbooks = useMemo(
    () => paidPurchases.filter((p) => p._isDigital),
    [paidPurchases]
  );

  // Regroupement façon Amazon "Vos commandes" : par référence de commande + tri décroissant par date + filtre période/recherche
  const groupedOrdersByMonth = useMemo(() => {
    const now = Date.now();
    const currentYear = new Date().getFullYear();
    const q = orderSearch.trim().toLowerCase();

    const filtered = paidPurchases.filter((p) => {
      const ms = toMillis(p.createdAt);
      if (orderPeriod === "30d" && ms > 0 && now - ms > 30 * 86400 * 1000) {
        return false;
      }
      if (orderPeriod === "3m" && ms > 0 && now - ms > 92 * 86400 * 1000) {
        return false;
      }
      if (
        orderPeriod === "year" &&
        ms > 0 &&
        new Date(ms).getFullYear() !== currentYear
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.productTitle || ""} ${p.reference || ""} ${
          p.paymentMethod || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Regrouper les articles d'une même commande (même référence) dans une seule carte commande
    type OrderGroup = {
      orderKey: string;
      reference: string;
      createdAt: unknown;
      createdAtMs: number;
      paymentMethod: string;
      totalAmount: number;
      items: typeof paidPurchases;
    };

    const orderMap = new Map<string, OrderGroup>();
    for (const p of filtered) {
      const ref = String(p.reference || "").trim();
      const key = ref || `single-${p.id}`;
      const ms = toMillis(p.createdAt);
      const existing = orderMap.get(key);
      if (existing) {
        existing.items.push(p);
        existing.totalAmount = Number(
          (existing.totalAmount + Number(p.amount || 0)).toFixed(2)
        );
        if (ms > existing.createdAtMs) {
          existing.createdAtMs = ms;
          existing.createdAt = p.createdAt;
        }
      } else {
        orderMap.set(key, {
          orderKey: key,
          reference: ref,
          createdAt: p.createdAt,
          createdAtMs: ms,
          paymentMethod: String(p.paymentMethod || ""),
          totalAmount: Number(p.amount || 0),
          items: [p],
        });
      }
    }

    const sortedOrders = Array.from(orderMap.values()).sort(
      (a, b) => b.createdAtMs - a.createdAtMs
    );

    // Regrouper par Mois / Année pour un repérage chronologique immédiat
    const monthBuckets: Array<{ monthLabel: string; orders: OrderGroup[] }> = [];
    for (const order of sortedOrders) {
      const monthLabel = formatMonthYearHeading(order.createdAt);
      const last = monthBuckets[monthBuckets.length - 1];
      if (last && last.monthLabel === monthLabel) {
        last.orders.push(order);
      } else {
        monthBuckets.push({ monthLabel, orders: [order] });
      }
    }
    return monthBuckets;
  }, [paidPurchases, orderPeriod, orderSearch]);

  const totalFilteredOrdersCount = useMemo(
    () =>
      groupedOrdersByMonth.reduce((sum, bucket) => sum + bucket.orders.length, 0),
    [groupedOrdersByMonth]
  );

  if (loading) {
    return (
      <div className="py-20 text-center text-[15px] text-[#5b6963]">
        Chargement de votre espace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/connexion?redirect=/mon-espace" replace />;
  }

  const renderEbooksDownloadCard = () => {
    if (purchasedEbooks.length === 0) return null;

    return (
      <div className="bg-gradient-to-br from-[#faf8f3] to-white border-2 border-[#bfa36f] rounded-[24px] p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4ded0] pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#124837] text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#96763f]">
                Bibliothèque numérique
              </span>
              <h2 className="font-heading text-2xl font-medium text-[#124837]">
                Mes e-books &amp; guides à télécharger ({purchasedEbooks.length})
              </h2>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {purchasedEbooks.map((eb) => (
            <div
              key={`eb-${eb.id}`}
              className="bg-white border border-[#e4ded0] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start gap-3.5">
                {eb._catalogMatch?.image && (
                  <img
                    src={eb._catalogMatch.image}
                    alt={eb.productTitle}
                    className="w-16 h-16 rounded-xl object-cover border border-[#e4ded0] shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <strong className="block font-heading text-lg font-medium text-[#124837] leading-snug">
                    {eb.productTitle}
                  </strong>
                  <span className="block text-xs text-[#5b6963] mt-1">
                    {formatOrderDate(eb.createdAt)
                      ? `Commandé le ${formatOrderDate(eb.createdAt)} • `
                      : ""}
                    {eb.reference ? `Réf. ${eb.reference} • ` : ""}
                    {Number(eb.amount || 0)
                      .toFixed(2)
                      .replace(".", ",")}{" "}
                    € TTC
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#efeae0] flex items-center justify-between gap-3">
                {eb._downloadUrl ? (
                  <>
                    <span className="text-xs text-[#5b6963] truncate">
                      {eb._downloadFileName}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerFileDownload(
                          eb._downloadUrl,
                          eb._downloadFileName
                        )
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Download className="w-4 h-4 text-[#e5cf9e]" />
                      Télécharger mon e-book
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
                    Fichier en cours de mise en ligne par l’administrateur
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderPurchasedProductsCard = () => (
    <div className="space-y-6">
      {/* En-tête + Barre de filtres façon Amazon "Vos commandes" */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#96763f] mb-1">
            Historique chronologique
          </span>
          <h2 className="font-heading text-2xl sm:text-[1.75rem] font-medium text-[#124837] inline-flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#96763f]" />
            <span>Mes commandes ({totalFilteredOrdersCount})</span>
          </h2>
        </div>

        {paidPurchases.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5b6963] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Rechercher un produit ou une réf…"
                className="w-full sm:w-[240px] pl-9 pr-3.5 py-2 rounded-full border border-[#dcd5c5] bg-white text-sm text-[#18221e]"
              />
            </div>

            <select
              value={orderPeriod}
              onChange={(e) =>
                setOrderPeriod(e.target.value as OrderPeriodFilter)
              }
              aria-label="Filtrer par période"
              className="px-4 py-2 rounded-full border border-[#dcd5c5] bg-white text-sm font-medium text-[#18221e] cursor-pointer"
            >
              <option value="all">Toutes les commandes</option>
              <option value="30d">30 derniers jours</option>
              <option value="3m">3 derniers mois</option>
              <option value="year">
                Cette année ({new Date().getFullYear()})
              </option>
            </select>
          </div>
        )}
      </div>

      {paidPurchases.length === 0 ? (
        <div className="bg-white border border-[#e4ded0] rounded-[24px] p-8 text-[15px] text-[#5b6963]">
          Aucun achat enregistré pour le moment.{" "}
          <Link
            to="/boutique"
            className="text-[#124837] font-semibold underline"
          >
            Découvrir la boutique &rarr;
          </Link>
        </div>
      ) : groupedOrdersByMonth.length === 0 ? (
        <div className="bg-white border border-[#e4ded0] rounded-[24px] p-8 text-center space-y-3">
          <p className="text-[15px] text-[#5b6963]">
            Aucune commande ne correspond à votre filtre actuel.
          </p>
          <button
            type="button"
            onClick={() => {
              setOrderPeriod("all");
              setOrderSearch("");
            }}
            className="px-5 py-2 rounded-full bg-[#faf8f3] hover:bg-[#efeae0] border border-[#dcd5c5] text-sm font-semibold text-[#124837] cursor-pointer"
          >
            Afficher toutes mes commandes
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedOrdersByMonth.map((bucket) => (
            <div key={bucket.monthLabel} className="space-y-4">
              {/* Séparateur chronologique Mois / Année */}
              <div className="flex items-center gap-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#96763f] shrink-0">
                  {bucket.monthLabel}
                </h3>
                <div className="h-px flex-1 bg-[#e4ded0]" />
                <span className="text-xs text-[#5b6963] shrink-0">
                  {bucket.orders.length}{" "}
                  {bucket.orders.length > 1 ? "commandes" : "commande"}
                </span>
              </div>

              {/* Cartes de commande style Amazon */}
              <div className="space-y-4">
                {bucket.orders.map((order) => (
                  <article
                    key={order.orderKey}
                    className="bg-white border border-[#dcd5c5] rounded-[22px] overflow-hidden shadow-[0_4px_18px_rgba(24,34,30,0.03)]"
                  >
                    {/* Bandeau d'en-tête de commande (Date, Total, Statut, N° de commande) */}
                    <div className="bg-[#f5f1e8] border-b border-[#e4ded0] px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5b6963]">
                          Commande effectuée le
                        </span>
                        <strong className="block text-[13px] text-[#18221e] mt-0.5">
                          {formatOrderDateLong(order.createdAt)}
                        </strong>
                      </div>

                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5b6963]">
                          Total
                        </span>
                        <strong className="block text-[13px] text-[#124837] mt-0.5">
                          {order.totalAmount.toFixed(2).replace(".", ",")} € TTC
                        </strong>
                      </div>

                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5b6963]">
                          Statut
                        </span>
                        <span className="inline-flex items-center gap-1 mt-0.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          {formatPaymentMethodLabel(order.paymentMethod)}
                        </span>
                      </div>

                      <div className="sm:text-right">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5b6963]">
                          N° de commande
                        </span>
                        <span className="block text-[13px] font-semibold text-[#18221e] mt-0.5 truncate">
                          {order.reference || "Confirmée"}
                        </span>
                      </div>
                    </div>

                    {/* Produits contenus dans cette commande */}
                    <ul className="divide-y divide-[#efeae0]">
                      {order.items.map((p) => {
                        const productUrl = p._catalogMatch
                          ? getProductDetailUrl(p._catalogMatch)
                          : p.productId
                          ? getProductDetailUrl(String(p.productId))
                          : "/boutique";

                        return (
                          <li
                            key={p.id}
                            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-4 min-w-0">
                              {p._catalogMatch?.image ? (
                                <Link
                                  to={productUrl}
                                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[#f5f1e8] border border-[#e4ded0] shrink-0 block"
                                >
                                  <img
                                    src={p._catalogMatch.image}
                                    alt={p.productTitle}
                                    className="w-full h-full object-cover object-center"
                                  />
                                </Link>
                              ) : (
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#faf8f3] border border-[#e4ded0] flex items-center justify-center text-[#96763f] shrink-0">
                                  {p._isDigital ? (
                                    <BookOpen className="w-6 h-6" />
                                  ) : (
                                    <ShoppingBag className="w-6 h-6" />
                                  )}
                                </div>
                              )}

                              <div className="min-w-0 space-y-1">
                                <Link
                                  to={productUrl}
                                  className="font-heading text-lg font-medium text-[#124837] hover:text-[#96763f] transition-colors leading-snug block"
                                >
                                  {p.productTitle}
                                </Link>

                                <div className="text-xs text-[#5b6963] flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span>
                                    Montant :{" "}
                                    <strong className="text-[#18221e]">
                                      {Number(p.amount || 0)
                                        .toFixed(2)
                                        .replace(".", ",")}{" "}
                                      € TTC
                                    </strong>
                                  </span>
                                  {Number(p.quantity || 1) > 1 && (
                                    <span>Quantité : {p.quantity}</span>
                                  )}
                                  {Number(p.participantsCount || 0) > 1 && (
                                    <span>
                                      {p.participantsCount} participants
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Actions rapides à droite */}
                            <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                              {p._isDigital && p._downloadUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    triggerFileDownload(
                                      p._downloadUrl,
                                      p._downloadFileName
                                    )
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 px-4.5 py-2 rounded-full bg-[#124837] hover:bg-[#0b3326] text-white text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-[#ead9b5]" />
                                  Télécharger l’e-book
                                </button>
                              )}

                              <Link
                                to={productUrl}
                                className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] text-xs font-semibold border border-[#dcd5c5] transition-colors"
                              >
                                Voir le produit
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <section
        className={`py-14 border-b ${
          isEntreprise
            ? "bg-[#f8f6fb] border-[#e2d9ea]"
            : "bg-[#faf8f3] border-[#e4ded0]"
        }`}
      >
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span
              className={`block text-xs font-semibold tracking-[0.18em] uppercase mb-2 ${
                isEntreprise ? "text-[#463256]" : "text-[#96763f]"
              }`}
            >
              {isEntreprise ? "Espace Entreprise (B2B)" : "Espace Personnel"}
            </span>
            <h1
              className={`font-heading text-3xl sm:text-4xl font-medium ${
                isEntreprise ? "text-[#463256]" : "text-[#124837]"
              }`}
            >
              {isEntreprise && profile?.companyName
                ? profile.companyName
                : profile?.fullName || "Mon espace"}
            </h1>
            <p className="text-[15px] text-[#5b6963] mt-1.5">
              Contact :{" "}
              <strong className="text-[#18221e]">{profile?.fullName}</strong> •{" "}
              {profile?.email}
              {isEntreprise && profile?.siret
                ? ` • SIRET : ${profile.siret}`
                : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="px-5 py-2.5 rounded-full border border-[#dcd5c5] bg-white hover:bg-[#f5f1e8] text-sm font-semibold text-[#18221e] self-start sm:self-center cursor-pointer"
          >
            Se déconnecter
          </button>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24 space-y-10">
        {renderEbooksDownloadCard()}

        {isEntreprise ? (
          <>
            <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-5 text-[15px] text-[#33403b]">
              <strong className="text-[#463256]">Suivi de vos demandes :</strong>{" "}
              tous vos devis et confirmations sont adressés à{" "}
              <strong>{profile?.email}</strong>.
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-heading text-2xl font-medium text-[#463256] inline-flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-[#96763f]" />
                  <span>
                    Mes demandes de devis &amp; interventions ({quotes.length})
                  </span>
                </h2>
                <Link
                  to="/demande-devis"
                  className="px-5 py-2.5 rounded-full bg-[#463256] hover:bg-[#332340] text-white text-sm font-semibold transition-colors"
                >
                  Nouvelle demande de devis &rarr;
                </Link>
              </div>

              {quotes.length === 0 ? (
                <div className="bg-white border border-[#e4ded0] rounded-2xl p-8 text-[15px] text-[#5b6963]">
                  Aucun devis enregistré pour le moment.{" "}
                  <Link
                    to="/demande-devis"
                    className="text-[#463256] font-semibold underline"
                  >
                    Demander un devis sur mesure &rarr;
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotes.map((q) => (
                    <div
                      key={q.id}
                      className="bg-white border border-[#e4ded0] rounded-2xl p-6 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efeae0] pb-3.5">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#463256]">
                              Réf. {q.quoteNumber} • {q.slotLabel}
                              {formatOrderDate(q.createdAt)
                                ? ` • Demandé le ${formatOrderDate(q.createdAt)}`
                                : ""}
                            </span>
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                q.status === "accepted" ||
                                q.status === "confirmed"
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : q.status === "rejected"
                                  ? "bg-red-50 text-red-800 border border-red-200"
                                  : "bg-amber-50 text-amber-900 border border-amber-200"
                              }`}
                            >
                              {q.status === "accepted" ||
                              q.status === "confirmed"
                                ? "Accepté & Planifié"
                                : q.status === "rejected"
                                ? "Dates non disponibles"
                                : "En attente de validation"}
                            </span>
                          </div>
                          <h3 className="font-heading text-xl font-medium text-[#18221e]">
                            {q.items?.[0]?.title || "Programme Entreprise"}
                          </h3>
                        </div>
                        <span className="font-heading text-xl font-semibold text-[#463256]">
                          {q.estimatedTotalHT > 0
                            ? `${q.estimatedTotalHT} € HT`
                            : "Sur devis"}
                        </span>
                      </div>

                      <div className="text-sm text-[#5b6963]">
                        Responsable :{" "}
                        <strong className="text-[#18221e]">
                          {q.contactName ||
                            `${q.orderer?.firstName || ""} ${
                              q.orderer?.lastName || ""
                            }`.trim()}
                        </strong>{" "}
                        ({q.orderer?.email})
                        {q.participantsCount
                          ? ` • ${q.participantsCount} participant(s)`
                          : ""}
                      </div>

                      {q.objectivesMessage && (
                        <div className="bg-[#faf8f3] rounded-xl p-4 text-sm text-[#33403b] leading-relaxed">
                          {q.objectivesMessage}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {paidPurchases.length > 0 && renderPurchasedProductsCard()}
          </>
        ) : (
          <div className="space-y-10">
            {renderPurchasedProductsCard()}

            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 shadow-xs space-y-4">
              <h2 className="font-heading text-2xl font-medium text-[#124837] inline-flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#96763f]" />
                <span>Mes rendez-vous ({bookings.length})</span>
              </h2>
              {bookings.length === 0 ? (
                <p className="text-[15px] text-[#5b6963]">
                  Aucune séance réservée pour le moment.{" "}
                  <Link
                    to="/reservation"
                    className="text-[#124837] font-semibold underline"
                  >
                    Réserver une séance &rarr;
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#efeae0] text-[15px]">
                  {bookings.map((b) => (
                    <li
                      key={b.id}
                      className="py-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <strong className="block text-[#18221e]">
                          {b.offerTitle}
                        </strong>
                        <span className="block text-sm text-[#5b6963]">
                          {b.slotLabel} — {b.amount} €
                        </span>
                        {formatOrderDate(b.createdAt) && (
                          <span className="block text-xs text-[#5b6963] mt-0.5">
                            Commandé le {formatOrderDate(b.createdAt)}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                          b.status === "accepted" || b.status === "confirmed"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : b.status === "rejected"
                            ? "bg-red-50 text-red-800 border border-red-200"
                            : "bg-amber-50 text-amber-900 border border-amber-200"
                        }`}
                      >
                        {b.status === "accepted" || b.status === "confirmed"
                          ? "Confirmé"
                          : b.status === "rejected"
                          ? "Refusé"
                          : "En attente"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
