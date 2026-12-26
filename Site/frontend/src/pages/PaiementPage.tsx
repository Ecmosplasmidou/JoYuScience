import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Minus,
  Check,
  ArrowLeft,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Download,
  Lock,
  X,
} from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { getApiBaseUrl, normalizeBackendUrl, postApiJson } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem } from "../context/CartContext";
import { parsePriceNumber, useCatalogProducts } from "../lib/useCatalogProducts";
import {
  checkRangeOrSlotConflict,
  syncPublicBusyInterval,
  useCalendarAvailability,
} from "../lib/calendarEngine";
import {
  detectNotificationKind,
  sendPersonalizedEmails,
  type NotificationKind,
} from "../lib/emailNotifications";
import { FULL_EMAIL_REGEX, isSafeHref } from "../lib/validation";
import {
  PayPalButtonsBox,
  type PayPalCaptureResult,
} from "../components/sections/PayPalButtonsBox";

const STRIPE_PUBLISHABLE_KEY = (
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ""
).trim();

const PAYPAL_CLIENT_ID = (
  import.meta.env.VITE_PAYPAL_CLIENT_ID ||
  "AXNMjdkGWb0iJbRzkLo4FpY6GFnxALM7Sgv1M3v9hIudvxfJGt51XA5i3pL7BIkf8dJjXgJD4UXu36ed"
).trim();

const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : null;

const STRIPE_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: "15px",
      color: "#18221e",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      "::placeholder": {
        color: "#8c9691",
      },
    },
    invalid: {
      color: "#b91c1c",
    },
  },
};

interface ParticipantData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

interface CheckoutDraft {
  mode: "particulier" | "entreprise";
  offerId: string;
  offerTitle: string;
  categories?: string[];
  offerTag?: string;
  notificationKind?: NotificationKind;
  price: number;
  participantsCount?: number;
  slotLabel: string;
  slotIso: string;
  dateKey?: string;
  endDateKey?: string;
  isMultiDay?: boolean;
  allDay?: boolean;
  clientStartTime?: string;
  clientEndTime?: string;
  blockedStartTime?: string;
  blockedEndTime?: string;
  clientDurationMinutes?: number;
  blockedDurationMinutes?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  siret?: string;
  ordererFirstName?: string;
  ordererLastName?: string;
  ordererEmail?: string;
  ordererPhone?: string;
  participants?: ParticipantData[];
}

interface PurchasedDownloadItem {
  title: string;
  url: string;
  fallbackUrl?: string;
  fileName: string;
}

interface PaymentPopupState {
  open: boolean;
  status: "success" | "error";
  title: string;
  message: string;
  reference?: string;
  downloads?: PurchasedDownloadItem[];
  accessibleInSpace?: boolean;
}

function buildBackendDownloadUrl(fileName: string, orderId: string): string {
  const baseUrl = getApiBaseUrl();
  return `${baseUrl}/api/download?file=${encodeURIComponent(
    fileName.trim()
  )}&order=${encodeURIComponent(orderId)}`;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = fileName || "produit-joyu-science.pdf";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
}

function decodeDataUriToBlob(dataUri: string): Blob | null {
  try {
    const commaIdx = dataUri.indexOf(",");
    if (commaIdx === -1) return null;
    const header = dataUri.slice(0, commaIdx);
    const base64Data = dataUri.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = atob(base64Data || "");
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

async function triggerDirectDownload(
  url: string,
  fileName: string,
  fallbackUrl?: string
): Promise<void> {
  const safeName = fileName?.trim() || "produit-joyu-science.pdf";
  const candidates = [url, fallbackUrl]
    .map((u) => (typeof u === "string" ? u.trim() : ""))
    .filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);

  if (candidates.length === 0) return;

  // 1. Si une source est un data: URI, téléchargement Blob instantané sans appel réseau
  const dataCandidate = candidates.find((c) => c.startsWith("data:"));
  if (dataCandidate) {
    const blob = decodeDataUriToBlob(dataCandidate);
    if (blob) {
      triggerBlobDownload(blob, safeName);
      return;
    }
  }

  // 2. Téléchargement via fetch -> Blob -> ObjectURL (fiable sur tous navigateurs, même cross-origin)
  for (const candidate of candidates) {
    const isBackendDownload = candidate.includes("/api/download?");
    if (!isBackendDownload && !isSafeHref(candidate)) continue;

    try {
      const res = await fetch(candidate, { method: "GET" });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 0) {
          triggerBlobDownload(blob, safeName);
          return;
        }
      }
    } catch {
      // Essayer la source suivante ou le repli natif ci-dessous
    }
  }

  // 3. Repli natif : iframe invisible pour /api/download (Content-Disposition: attachment) ou lien <a>
  const primary = candidates[0];
  if (primary.includes("/api/download?")) {
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = primary;
    document.body.appendChild(iframe);
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 30000);
    return;
  }

  if (isSafeHref(primary)) {
    const a = document.createElement("a");
    a.href = primary;
    a.download = safeName;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

const DRAFT_STORAGE_KEY = "joyu_checkout_draft_v1";
const PENDING_PAYMENTS_STORAGE_KEY = "joyu_pending_payments_v1";

const UPSELL_IBOOK_JOYFOOD = {
  id: "ibook-joy-food",
  badge: "Recommandé pour prolonger votre séance",
  title: "iBook « 70 Clés Healthy",
  highlightGold: "Joy Food® »",
  subtitle:
    "70 recettes de jus frais et rituels d’alimentation vivante pour soutenir votre vitalité et votre clarté mentale.",
  price: 29.96,
  image:
    "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=500&q=85",
};

const UPSELL_AUTRES_IBOOKS = {
  id: "autres-ibooks",
  badge: "Complément idéal de lecture",
  title: "Pack iBooks Bien-être & Leadership",
  highlightGold: undefined,
  subtitle:
    "Approfondissez votre alignement intérieur et votre posture relationnelle grâce à nos guides pratiques numériques.",
  price: 19.97,
  image:
    "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=500&q=85",
};

function savePendingPaymentLocally(record: Record<string, unknown>) {
  try {
    const raw = localStorage.getItem(PENDING_PAYMENTS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    list.unshift({ ...record, savedLocallyAt: new Date().toISOString() });
    localStorage.setItem(
      PENDING_PAYMENTS_STORAGE_KEY,
      JSON.stringify(list.slice(0, 50))
    );
  } catch {
    // Ignore si le stockage local est indisponible
  }
}

function PaiementPageContent() {
  const stripe = useStripe();
  const elements = useElements();
  const [searchParams, setSearchParams] = useSearchParams();
  const offerParam = searchParams.get("offer");
  const { user, profile, loading } = useAuth();
  const { items: cartItems, updateQuantity, removeItem, clearCart } = useCart();
  const { allItems: catalogItems } = useCatalogProducts();
  const { settings: calendarSettings, busyIntervals } = useCalendarAvailability();

  const [draft, setDraft] = useState<CheckoutDraft | null>(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Quantité initialisée automatiquement selon le nombre total de participants (titulaire + accompagnants)
  const [draftQty, setDraftQty] = useState(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return 1;
      const parsed = JSON.parse(raw) as CheckoutDraft;
      if (parsed.mode === "particulier") {
        return Math.max(
          1,
          parsed.participantsCount ?? 1 + (parsed.participants?.length || 0)
        );
      }
      return Math.max(
        1,
        parsed.participantsCount ?? (parsed.participants?.length || 1)
      );
    } catch {
      return 1;
    }
  });
  const [directOfferQty, setDirectOfferQty] = useState(1);
  const [directOfferRemoved, setDirectOfferRemoved] = useState(false);

  const [directEmail, setDirectEmail] = useState("");
  const [payMethod, setPayMethod] = useState<"cb" | "paypal">("cb");
  const [cardNumberComplete, setCardNumberComplete] = useState(false);
  const [cardExpiryComplete, setCardExpiryComplete] = useState(false);
  const [cardCvcComplete, setCardCvcComplete] = useState(false);
  const [cardNumberError, setCardNumberError] = useState<string | null>(null);
  const [cardExpiryError, setCardExpiryError] = useState<string | null>(null);
  const [cardCvcError, setCardCvcError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    directEmail?: string;
    cardNumber?: string;
    cardExpiry?: string;
    cardCvc?: string;
  }>({});

  const [upsellSelected, setUpsellSelected] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmedDownloads, setConfirmedDownloads] = useState<
    PurchasedDownloadItem[]
  >([]);
  const [confirmedAccessibleInSpace, setConfirmedAccessibleInSpace] =
    useState(false);
  const [quoteRef, setQuoteRef] = useState<string | null>(null);
  const [popup, setPopup] = useState<PaymentPopupState>({
    open: false,
    status: "success",
    title: "",
    message: "",
  });

  useEffect(() => {
    if (profile?.email) {
      setDirectEmail(profile.email);
    }
  }, [profile]);

  const isEntreprise = draft?.mode === "entreprise";
  const isParticulier = draft?.mode === "particulier";
  const hasDirectOffer = Boolean(offerParam) && !draft && !directOfferRemoved;
  const isDirectIbook = !draft && (hasDirectOffer || cartItems.length > 0);

  const requiresAccount =
    isEntreprise || isParticulier || cartItems.some((i) => i.requiresAccount);
  const isBlockedByAuth = !loading && requiresAccount && !user;

  // Construction de la liste unifiée des produits avec gestion de source pour + / - / supprimer
  const summaryItems: Array<
    CartItem & { source: "draft" | "cart" | "direct" }
  > = useMemo(() => {
    const list: Array<CartItem & { source: "draft" | "cart" | "direct" }> = [];

    if (draft) {
      list.push({
        id: draft.offerId,
        title: draft.offerTitle,
        price: draft.price,
        priceNote: isEntreprise ? "HT" : "TTC",
        requiresAccount: true,
        quantity: draftQty,
        slot: draft.slotLabel,
        source: "draft",
      });
    } else if (hasDirectOffer && offerParam) {
      const low = offerParam.toLowerCase();
      const matchedCatalog = catalogItems.find(
        (c) =>
          c.id.toLowerCase() === low ||
          c.title.toLowerCase() === low ||
          c.title.toLowerCase().includes(low)
      );
      const isAutres = low.includes("autres");
      const directId =
        matchedCatalog?.id || (isAutres ? "autres-ibooks" : "ibook-joy-food");
      if (!cartItems.some((c) => c.id === directId)) {
        list.push({
          id: directId,
          title: matchedCatalog?.title || offerParam,
          price: matchedCatalog
            ? parsePriceNumber(matchedCatalog.price) || (isAutres ? 19.97 : 29.96)
            : isAutres
            ? 19.97
            : 29.96,
          priceNote: "TTC",
          requiresAccount: false,
          quantity: directOfferQty,
          source: "direct",
        });
      }
    }

    for (const c of cartItems) {
      list.push({ ...c, source: "cart" });
    }

    return list;
  }, [
    draft,
    draftQty,
    hasDirectOffer,
    offerParam,
    directOfferQty,
    cartItems,
    isEntreprise,
  ]);

  // Actions +, - et Supprimer sur n'importe quel produit dans la page paiement
  const handleItemDelta = async (
    item: CartItem & { source: "draft" | "cart" | "direct" },
    delta: number
  ) => {
    if (item.source === "cart") {
      await updateQuantity(item.id, delta);
    } else if (item.source === "draft") {
      const next = draftQty + delta;
      if (next <= 0) {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraft(null);
      } else {
        setDraftQty(next);
      }
    } else if (item.source === "direct") {
      const next = directOfferQty + delta;
      if (next <= 0) {
        handleRemoveItem(item);
      } else {
        setDirectOfferQty(next);
      }
    }
  };

  const handleRemoveItem = async (
    item: CartItem & { source: "draft" | "cart" | "direct" }
  ) => {
    if (item.source === "cart") {
      await removeItem(item.id);
    } else if (item.source === "draft") {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraft(null);
    } else if (item.source === "direct") {
      setDirectOfferRemoved(true);
      const next = new URLSearchParams(searchParams);
      next.delete("offer");
      setSearchParams(next, { replace: true });
    }
  };

  const activeUpsell =
    summaryItems[0]?.id === "ibook-joy-food"
      ? UPSELL_AUTRES_IBOOKS
      : UPSELL_IBOOK_JOYFOOD;

  const baseAmount = Number(
    summaryItems
      .reduce((sum, item) => sum + item.price * item.quantity, 0)
      .toFixed(2)
  );
  const upsellAmount = upsellSelected && !isEntreprise ? activeUpsell.price : 0;
  const totalAmount = Number((baseAmount + upsellAmount).toFixed(2));

  const recipientEmail = isEntreprise
    ? draft?.ordererEmail || ""
    : isParticulier
    ? draft?.email || ""
    : directEmail;

  const failValidation = (msg: string) => {
    setFormError(msg);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateBeforePayPalCreate = (): string | null => {
    setFormError(null);
    if (isBlockedByAuth || summaryItems.length === 0) {
      return "Votre commande est vide ou nécessite une connexion.";
    }

    if (isDirectIbook) {
      if (!directEmail.trim()) {
        const msg =
          "Veuillez renseigner votre adresse e-mail pour recevoir votre confirmation et votre guide.";
        setFieldErrors((prev) => ({ ...prev, directEmail: msg }));
        return msg;
      }
      if (!FULL_EMAIL_REGEX.test(directEmail.trim())) {
        const msg =
          "Veuillez saisir une adresse e-mail valide (ex. nom@domaine.fr).";
        setFieldErrors((prev) => ({ ...prev, directEmail: msg }));
        return msg;
      }
    }

    if (isParticulier && draft?.dateKey) {
      const conflict = checkRangeOrSlotConflict(
        {
          startDate: draft.dateKey,
          endDate: draft.endDateKey || draft.dateKey,
          allDay: Boolean(draft.allDay || draft.isMultiDay),
          blockedStartTime: draft.blockedStartTime || draft.clientStartTime,
          blockedEndTime: draft.blockedEndTime || draft.clientEndTime,
        },
        calendarSettings,
        busyIntervals
      );
      if (conflict.hasConflict) {
        return (
          conflict.reason ||
          "Ce créneau vient d’être réservé par un autre client. Veuillez retourner sur l’étape précédente pour choisir un autre horaire."
        );
      }
    }

    return null;
  };

  const finalizeConfirmedPayment = async (params: {
    paymentMethod: "stripe" | "paypal";
    transactionId: string;
    refCode: string;
    payerEmail?: string | null;
  }) => {
    const { paymentMethod, transactionId, refCode, payerEmail } = params;
    const providerLabel = paymentMethod === "paypal" ? "PayPal" : "Stripe";
    const resolvedRecipientEmail =
      recipientEmail.trim() || payerEmail?.trim() || "";

    const paymentMeta =
      paymentMethod === "paypal"
        ? { paypalOrderId: transactionId }
        : { stripePaymentIntentId: transactionId };

    // Collecter tous les produits numériques achetés
    const findMatchingCatalogProduct = (id: string, title: string) => {
      const cleanId = id.trim().toLowerCase();
      const cleanTitle = title.trim().toLowerCase();
      return catalogItems.find((c) => {
        const fullTitle = `${c.title} ${c.highlightGold || ""}`
          .trim()
          .toLowerCase();
        return (
          c.id.trim().toLowerCase() === cleanId ||
          c.title.trim().toLowerCase() === cleanTitle ||
          fullTitle === cleanTitle
        );
      });
    };

    const buildDownloadEntry = (
      title: string,
      downloadFileName?: string,
      downloadUrl?: string
    ): PurchasedDownloadItem | null => {
      const cleanFileName = downloadFileName?.trim() || "";
      const normalizedDownloadUrl = normalizeBackendUrl(downloadUrl);
      const cleanDownloadUrl =
        normalizedDownloadUrl && isSafeHref(normalizedDownloadUrl)
          ? normalizedDownloadUrl
          : "";

      if (!cleanFileName && !cleanDownloadUrl) return null;

      const fileName =
        cleanFileName ||
        `${title.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.pdf`;
      const backendUrl = cleanFileName
        ? buildBackendDownloadUrl(cleanFileName, refCode)
        : "";

      // Si downloadUrl est un data: URI, on le privilégie en premier (instantané hors-ligne),
      // sinon on privilégie /api/download avec downloadUrl en fallback fiable.
      const primaryUrl = cleanDownloadUrl.startsWith("data:")
        ? cleanDownloadUrl
        : backendUrl || cleanDownloadUrl;
      const fallbackUrl =
        primaryUrl === backendUrl
          ? cleanDownloadUrl || undefined
          : backendUrl || undefined;

      return {
        title,
        url: primaryUrl,
        fallbackUrl,
        fileName,
      };
    };

    const allDigitalDownloads: PurchasedDownloadItem[] = [];
    if (!isParticulier) {
      for (const item of summaryItems) {
        const catalogProduct = findMatchingCatalogProduct(item.id, item.title);
        const entry = buildDownloadEntry(
          item.title,
          catalogProduct?.downloadFileName,
          catalogProduct?.downloadUrl
        );
        if (entry) {
          allDigitalDownloads.push(entry);
        }
      }
    }
    if (upsellSelected) {
      const upsellTitle = `${activeUpsell.title} ${
        activeUpsell.highlightGold || ""
      }`.trim();
      const upsellCatalog = findMatchingCatalogProduct(
        activeUpsell.id,
        upsellTitle
      );
      const entry = buildDownloadEntry(
        upsellTitle,
        upsellCatalog?.downloadFileName,
        upsellCatalog?.downloadUrl
      );
      if (entry) {
        allDigitalDownloads.push(entry);
      }
    }

    const hasPersonalSpace = Boolean(user);
    // Sans espace client : téléchargement instantané automatique + bouton de secours
    // Avec espace client : produit accessible directement depuis l'espace utilisateur
    const instantDownloads = hasPersonalSpace ? [] : allDigitalDownloads;
    const accessibleInSpace = hasPersonalSpace && allDigitalDownloads.length > 0;

    if (instantDownloads.length > 0) {
      instantDownloads.forEach((dl, idx) => {
        if (idx === 0) {
          void triggerDirectDownload(dl.url, dl.fileName, dl.fallbackUrl);
        } else {
          window.setTimeout(() => {
            void triggerDirectDownload(dl.url, dl.fileName, dl.fallbackUrl);
          }, idx * 450);
        }
      });
    }

    // Afficher immédiatement la popup de confirmation (sans attendre la latence de l'envoi d'e-mail)
    setConfirmedDownloads(instantDownloads);
    setConfirmedAccessibleInSpace(accessibleInSpace);
    setConfirmed(true);
    setPopup({
      open: true,
      status: "success",
      reference: refCode,
      title: isParticulier
        ? "Paiement et séance confirmés"
        : "Paiement confirmé",
      message: `Votre règlement de ${totalAmount
        .toFixed(2)
        .replace(".", ",")} € TTC via ${providerLabel} a bien été validé.${
        resolvedRecipientEmail
          ? ` Un e-mail de confirmation est envoyé à ${resolvedRecipientEmail}.`
          : ""
      }`,
      downloads: instantDownloads,
      accessibleInSpace,
    });

    if (isParticulier && draft && user) {
      const customerFullName = `${draft.firstName || ""} ${
        draft.lastName || ""
      }`.trim();

      const bookingPayload = {
        reference: refCode,
        ...paymentMeta,
        userId: user.uid,
        bookingType: "particulier",
        participantFirstName: draft.firstName,
        participantLastName: draft.lastName,
        customerName: customerFullName,
        customerEmail: draft.email,
        customerPhone: draft.phone,
        participants: draft.participants || [],
        participantsCount: draftQty,
        offerId: draft.offerId,
        offerTitle: draft.offerTitle,
        dateISO: draft.slotIso,
        slotLabel: draft.slotLabel,
        dateKey: draft.dateKey || "",
        endDateKey: draft.endDateKey || draft.dateKey || "",
        isMultiDay: Boolean(
          draft.isMultiDay ||
            (draft.dateKey &&
              draft.endDateKey &&
              draft.dateKey !== draft.endDateKey)
        ),
        allDay: Boolean(
          draft.allDay ||
            draft.isMultiDay ||
            (draft.dateKey &&
              draft.endDateKey &&
              draft.dateKey !== draft.endDateKey)
        ),
        clientStartTime: draft.clientStartTime || "",
        clientEndTime: draft.clientEndTime || "",
        blockedStartTime: draft.blockedStartTime || "",
        blockedEndTime: draft.blockedEndTime || "",
        clientDurationMinutes: draft.clientDurationMinutes || 60,
        blockedDurationMinutes: draft.blockedDurationMinutes || 90,
        amount: totalAmount,
        paymentMethod,
        status: "confirmed",
      };

      const purchasePayload = {
        reference: refCode,
        ...paymentMeta,
        userId: user.uid,
        orderType: "particulier_rdv",
        customerName: customerFullName || "Client Particulier",
        customerEmail: draft.email || "",
        customerPhone: draft.phone || "",
        productId: draft.offerId,
        productTitle: `${draft.offerTitle} (${draft.slotLabel})`,
        quantity: draftQty,
        participantsCount: draftQty,
        participants: draft.participants || [],
        amount: totalAmount,
        paymentMethod,
      };

      try {
        const bookingDoc = await addDoc(collection(db, "bookings"), {
          ...bookingPayload,
          createdAt: serverTimestamp(),
        });

        if (draft.dateKey) {
          await syncPublicBusyInterval({
            id: bookingDoc.id,
            startDate: draft.dateKey,
            endDate: draft.endDateKey || draft.dateKey,
            allDay: Boolean(
              draft.allDay ||
                draft.isMultiDay ||
                (draft.endDateKey && draft.endDateKey !== draft.dateKey)
            ),
            blockedStartTime: draft.blockedStartTime,
            blockedEndTime: draft.blockedEndTime,
            clientStartTime: draft.clientStartTime,
            clientEndTime: draft.clientEndTime,
            status: "confirmed",
            source: "particulier",
            title: draft.offerTitle,
          }).catch(() => {});
        }

        await addDoc(collection(db, "purchases"), {
          ...purchasePayload,
          createdAt: serverTimestamp(),
        });
      } catch (fsErr) {
        console.warn(
          "Écriture Firestore bloquée ou indisponible (repli local activé):",
          fsErr
        );
        savePendingPaymentLocally({ bookingPayload, purchasePayload });
      }

      if (draft.email) {
        const resolvedKind =
          draft.notificationKind ||
          detectNotificationKind({
            isEntreprise: false,
            categories: draft.categories,
            title: draft.offerTitle,
          });

        void sendPersonalizedEmails({
          kind: resolvedKind,
          recipient: {
            email: draft.email,
            firstName: draft.firstName,
            lastName: draft.lastName,
            fullName: customerFullName,
          },
          extraParticipants: (draft.participants || []).map((p) => ({
            email: p.email,
            firstName: p.firstName,
            lastName: p.lastName,
          })),
          offerTitle: draft.offerTitle,
          bookingRef: refCode,
          slotLabel: draft.slotLabel,
          dateKey: draft.dateKey,
          quantity: draftQty,
          participantsCount: draftQty,
          amountLabel: `${baseAmount.toFixed(2).replace(".", ",")} € TTC`,
          accessUrl: `${window.location.origin}/mon-espace`,
        }).catch((err) =>
          console.error("Erreur envoi e-mail confirmation réservation:", err)
        );
      }

      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraft(null);
    } else {
      for (const item of summaryItems) {
        const itemTotal = Number((item.price * item.quantity).toFixed(2));
        const catalogProduct = catalogItems.find((c) => c.id === item.id);
        const resolvedDownloadUrl = catalogProduct?.downloadUrl || "";
        const resolvedFileName = catalogProduct?.downloadFileName || "";
        const itemPurchasePayload = {
          reference: refCode,
          ...paymentMeta,
          userId: user ? user.uid : "guest",
          orderType: "ibook",
          customerName: profile?.fullName || "Client JoYu Science",
          customerEmail: resolvedRecipientEmail,
          productId: item.id,
          productTitle: item.title,
          quantity: item.quantity,
          amount: itemTotal,
          paymentMethod,
          downloadUrl: resolvedDownloadUrl,
          downloadFileName: resolvedFileName,
        };

        try {
          await addDoc(collection(db, "purchases"), {
            ...itemPurchasePayload,
            createdAt: serverTimestamp(),
          });
        } catch (fsErr) {
          console.warn(
            "Écriture Firestore bloquée ou indisponible (repli local activé):",
            fsErr
          );
          savePendingPaymentLocally(itemPurchasePayload);
        }

        if (resolvedRecipientEmail) {
          const resolvedKind = detectNotificationKind({
            isEntreprise: false,
            categories: catalogProduct?.categories,
            title: item.title,
          });

          void sendPersonalizedEmails({
            kind: resolvedKind,
            recipient: {
              email: resolvedRecipientEmail,
              fullName: profile?.fullName || undefined,
            },
            offerTitle: item.title,
            bookingRef: refCode,
            slotLabel: item.slot,
            quantity: item.quantity,
            amountLabel: `${itemTotal.toFixed(2).replace(".", ",")} € TTC`,
            productId: item.id,
            downloadFileName: resolvedFileName || null,
            hasPersonalSpace: Boolean(user),
            accessUrl:
              resolvedDownloadUrl || `${window.location.origin}/mon-espace`,
          }).catch((err) =>
            console.error("Erreur envoi e-mail confirmation commande:", err)
          );
        }
      }
    }

    if (upsellSelected) {
      const upsellTitle = `${activeUpsell.title} ${
        activeUpsell.highlightGold || ""
      }`.trim();
      const upsellCatalog = catalogItems.find((c) => c.id === activeUpsell.id);
      const upsellDownloadUrl = upsellCatalog?.downloadUrl || "";
      const upsellFileName = upsellCatalog?.downloadFileName || "";
      try {
        await addDoc(collection(db, "purchases"), {
          reference: refCode,
          ...paymentMeta,
          userId: user ? user.uid : "guest",
          orderType: "ibook",
          customerName: profile?.fullName || "Client JoYu Science",
          customerEmail: resolvedRecipientEmail,
          productId: activeUpsell.id,
          productTitle: upsellTitle,
          quantity: 1,
          amount: activeUpsell.price,
          paymentMethod,
          downloadUrl: upsellDownloadUrl,
          downloadFileName: upsellFileName,
          createdAt: serverTimestamp(),
        });
      } catch {
        savePendingPaymentLocally({
          reference: refCode,
          ...paymentMeta,
          orderType: "ibook",
          productId: activeUpsell.id,
          productTitle: upsellTitle,
          amount: activeUpsell.price,
          customerEmail: resolvedRecipientEmail,
          downloadUrl: upsellDownloadUrl,
          downloadFileName: upsellFileName,
        });
      }

      if (resolvedRecipientEmail) {
        await sendPersonalizedEmails({
          kind: "digital_product",
          recipient: {
            email: resolvedRecipientEmail,
            firstName: draft?.firstName || draft?.ordererFirstName,
            lastName: draft?.lastName || draft?.ordererLastName,
            fullName: profile?.fullName || undefined,
          },
          offerTitle: upsellTitle,
          bookingRef: refCode,
          amountLabel: `${activeUpsell.price.toFixed(2).replace(".", ",")} € TTC`,
          productId: activeUpsell.id,
          downloadFileName: upsellFileName || null,
          hasPersonalSpace: Boolean(user),
          accessUrl:
            upsellDownloadUrl || `${window.location.origin}/mon-espace`,
        }).catch((err) =>
          console.error(
            "Erreur envoi e-mail confirmation iBook complémentaire:",
            err
          )
        );
      }
    }

    if (cartItems.length > 0) {
      await clearCart();
    }
    setUpsellSelected(false);
  };

  const handlePayPalSuccess = async (result: PayPalCaptureResult) => {
    const refCode = `CMD-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    await finalizeConfirmedPayment({
      paymentMethod: "paypal",
      transactionId: result.captureId || result.orderId,
      refCode,
      payerEmail: result.payerEmail,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (isBlockedByAuth || summaryItems.length === 0) return;

    // Validation Poka-Yoke champ par champ avant envoi
    if (!isEntreprise) {
      const nextErrors: {
        directEmail?: string;
        cardNumber?: string;
        cardExpiry?: string;
        cardCvc?: string;
      } = {};

      if (isDirectIbook) {
        if (!directEmail.trim()) {
          nextErrors.directEmail =
            "Veuillez renseigner votre adresse e-mail pour recevoir votre confirmation et votre guide.";
        } else if (!FULL_EMAIL_REGEX.test(directEmail.trim())) {
          nextErrors.directEmail =
            "Veuillez saisir une adresse e-mail valide (ex. nom@domaine.fr).";
        }
      }

      if (payMethod === "paypal") {
        // Le paiement PayPal est déclenché directement par les boutons PayPal officiels
        return;
      }

      if (!stripe || !elements) {
        setFieldErrors(nextErrors);
        failValidation(
          "Le module de paiement sécurisé Stripe est en cours de chargement (vérifiez qu’aucun bloqueur de publicité ne bloque js.stripe.com) puis réessayez."
        );
        return;
      }

      if (cardNumberError) {
        nextErrors.cardNumber = cardNumberError;
      } else if (!cardNumberComplete) {
        nextErrors.cardNumber =
          "Veuillez renseigner votre numéro de carte bancaire complet.";
      }

      if (cardExpiryError) {
        nextErrors.cardExpiry = cardExpiryError;
      } else if (!cardExpiryComplete) {
        nextErrors.cardExpiry =
          "Veuillez renseigner la date d’expiration de votre carte (MM / AA).";
      }

      if (cardCvcError) {
        nextErrors.cardCvc = cardCvcError;
      } else if (!cardCvcComplete) {
        nextErrors.cardCvc =
          "Veuillez renseigner le code de sécurité (CVC) au dos de votre carte.";
      }

      setFieldErrors(nextErrors);
      const missingList = Object.values(nextErrors).filter(Boolean);
      if (missingList.length > 0) {
        failValidation(
          `Veuillez remplir ou corriger ${
            missingList.length === 1
              ? "le champ obligatoire signalé ci-dessous"
              : `les ${missingList.length} champs obligatoires signalés ci-dessous`
          } avant de valider le paiement.`
        );
        return;
      }

      // Vérification finale de non-chevauchement dans le planning avant débit Stripe
      if (isParticulier && draft?.dateKey) {
        const conflict = checkRangeOrSlotConflict(
          {
            startDate: draft.dateKey,
            endDate: draft.endDateKey || draft.dateKey,
            allDay: Boolean(draft.allDay || draft.isMultiDay),
            blockedStartTime: draft.blockedStartTime || draft.clientStartTime,
            blockedEndTime: draft.blockedEndTime || draft.clientEndTime,
          },
          calendarSettings,
          busyIntervals
        );
        if (conflict.hasConflict) {
          failValidation(
            `Ce créneau n’est plus disponible (${conflict.reason || "déjà réservé"}). Aucun débit n’a été effectué — veuillez choisir une autre date.`
          );
          return;
        }
      }
    }

    setSubmitting(true);

    try {
      if (isEntreprise && draft && user) {
        const refCode = `DEV-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`;

        const quotePayload = {
          quoteNumber: refCode,
          userId: user.uid,
          companyName: draft.companyName,
          siret: draft.siret,
          orderer: {
            firstName: draft.ordererFirstName,
            lastName: draft.ordererLastName,
            email: draft.ordererEmail,
            phone: draft.ordererPhone,
            receivesAllEmails: true,
          },
          participants: draft.participants || [],
          items: summaryItems,
          estimatedTotalHT: totalAmount,
          startDateKey: draft.dateKey || "",
          endDateKey: draft.endDateKey || draft.dateKey || "",
          slotLabel: draft.slotLabel,
          status: "quote_sent",
        };

        const bookingPayload = {
          userId: user.uid,
          bookingType: "entreprise",
          quoteNumber: refCode,
          customerName: `${draft.ordererFirstName || ""} ${
            draft.ordererLastName || ""
          }`.trim(),
          customerEmail: draft.ordererEmail,
          customerPhone: draft.ordererPhone,
          companyName: draft.companyName,
          siret: draft.siret,
          participantsCount: draft.participants?.length || 1,
          offerId: draft.offerId,
          offerTitle: `${draft.offerTitle} (${draft.companyName})`,
          dateISO: draft.slotIso,
          dateKey: draft.dateKey || "",
          endDateKey: draft.endDateKey || draft.dateKey || "",
          isMultiDay: Boolean(
            draft.isMultiDay ||
              (draft.dateKey && draft.endDateKey && draft.dateKey !== draft.endDateKey)
          ),
          allDay: Boolean(
            draft.allDay ||
              draft.isMultiDay ||
              (draft.dateKey && draft.endDateKey && draft.dateKey !== draft.endDateKey)
          ),
          slotLabel: draft.slotLabel,
          amount: totalAmount,
          paymentMethod: "devis_b2b",
          status: "quote_sent",
        };

        try {
          await addDoc(collection(db, "b2b_quotes"), {
            ...quotePayload,
            createdAt: serverTimestamp(),
          });

          await addDoc(collection(db, "bookings"), {
            ...bookingPayload,
            createdAt: serverTimestamp(),
          });
        } catch (fsErr) {
          console.warn(
            "Écriture Firestore bloquée ou indisponible (repli local activé):",
            fsErr
          );
          savePendingPaymentLocally({ quotePayload, bookingPayload });
        }

        if (draft.ordererEmail) {
          await sendPersonalizedEmails({
            kind: "b2b_event",
            recipient: {
              email: draft.ordererEmail,
              firstName: draft.ordererFirstName,
              lastName: draft.ordererLastName,
            },
            companyName: draft.companyName,
            offerTitle: draft.offerTitle,
            quoteNumber: refCode,
            slotLabel: draft.slotLabel,
            dateKey: draft.dateKey,
            amountLabel:
              totalAmount > 0
                ? `${totalAmount.toFixed(2).replace(".", ",")} € HT`
                : "Sur devis",
          }).catch((err) =>
            console.error("Erreur envoi e-mail dossier entreprise:", err)
          );
        }

        setQuoteRef(refCode);
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraft(null);
        setConfirmed(true);
        setPopup({
          open: true,
          status: "success",
          reference: refCode,
          title: "Demande de devis confirmée",
          message: `Votre dossier (${refCode}) a bien été enregistré. Un e-mail de confirmation vient de vous être envoyé à l’adresse ${draft.ordererEmail} : votre devis détaillé vous sera transmis sous 48 h.`,
        });
      } else {
        // Paiement intégré via Stripe (sans quitter la page)
        const refCode = `CMD-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`;
        const cardNumberElement = elements?.getElement(CardNumberElement);
        if (!stripe || !cardNumberElement) {
          throw new Error(
            "Le champ carte bancaire Stripe n’est pas prêt. Veuillez recharger la page."
          );
        }

        const billingName = isParticulier
          ? `${draft?.firstName || ""} ${draft?.lastName || ""}`.trim() ||
            profile?.fullName ||
            "Client JoYu Science"
          : profile?.fullName || "Client JoYu Science";

        const descriptionLabel = summaryItems
          .map((item) =>
            item.quantity > 1 ? `${item.title} (x${item.quantity})` : item.title
          )
          .join(", ");

        const intentData = await postApiJson<{
          ok: true;
          clientSecret: string;
          paymentIntentId: string;
        }>("/api/create-payment-intent", {
          amount: totalAmount,
          currency: "eur",
          customerEmail: recipientEmail.trim() || undefined,
          description: upsellSelected
            ? `${descriptionLabel} + ${activeUpsell.title}`
            : descriptionLabel,
          metadata: {
            reference: refCode,
            customerName: billingName,
            offerTitle: draft?.offerTitle || summaryItems[0]?.title || "Commande",
            slotLabel: draft?.slotLabel || "",
            bookingType: isParticulier ? "particulier" : "boutique",
            participantsCount: String(draftQty),
          },
        });

        const stripeResult = await stripe.confirmCardPayment(
          intentData.clientSecret,
          {
            payment_method: {
              card: cardNumberElement,
              billing_details: {
                name: billingName,
                email: recipientEmail.trim() || undefined,
                phone: draft?.phone || profile?.phone || undefined,
              },
            },
          }
        );

        if (stripeResult.error) {
          throw new Error(
            stripeResult.error.message ||
              "Votre carte bancaire a été refusée. Veuillez vérifier vos informations ou essayer une autre carte."
          );
        }

        if (stripeResult.paymentIntent?.status !== "succeeded") {
          throw new Error(
            "Le paiement n’a pas pu être finalisé. Aucun débit définitif n’a été validé."
          );
        }

        const stripePaymentIntentId = stripeResult.paymentIntent.id;
        await finalizeConfirmedPayment({
          paymentMethod: "stripe",
          transactionId: stripePaymentIntentId,
          refCode,
        });
      }
    } catch (err: any) {
      const errorMsg =
        err?.message ||
        "Une erreur s’est produite lors du traitement de votre règlement. Aucun débit définitif n’a été validé ; vous pouvez réessayer.";
      setFormError(errorMsg);
      setPopup({
        open: true,
        status: "error",
        title: "Le règlement n’a pas abouti",
        message: errorMsg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderPopup = () => {
    if (!popup.open) return null;
    const isSuccess = popup.status === "success";

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-popup-title"
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      >
        <div className="bg-white border border-[#e4ded0] rounded-[26px] max-w-[460px] w-full p-6 sm:p-8 shadow-2xl space-y-5 relative">
          <button
            type="button"
            onClick={() => setPopup((prev) => ({ ...prev, open: false }))}
            aria-label="Fermer la fenêtre"
            className="w-9 h-9 rounded-full bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] inline-flex items-center justify-center absolute top-5 right-5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3.5 pr-8">
            <span
              className={`w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                isSuccess
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <AlertCircle className="w-6 h-6" />
              )}
            </span>
            <div>
              {popup.reference && (
                <span className="block text-xs font-bold uppercase tracking-wider text-[#96763f] mb-1">
                  Réf. {popup.reference}
                </span>
              )}
              <h3
                id="payment-popup-title"
                className={`font-heading text-xl sm:text-2xl font-medium ${
                  isSuccess ? "text-[#124837]" : "text-red-800"
                }`}
              >
                {popup.title}
              </h3>
            </div>
          </div>

          <p className="text-[15px] text-[#33403b] leading-relaxed">
            {popup.message}
          </p>

          {isSuccess && popup.downloads && popup.downloads.length > 0 && (
            <div className="bg-[#faf8f3] border border-[#dcd5c5] rounded-2xl p-4 space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#96763f]">
                Téléchargement lancé automatiquement
              </span>
              <p className="text-xs text-[#5b6963]">
                Votre téléchargement a démarré instantanément. Si besoin, cliquez ci-dessous pour le relancer :
              </p>
              {popup.downloads.map((dl, idx) => (
                <button
                  key={`${dl.title}-${idx}`}
                  type="button"
                  onClick={() =>
                    void triggerDirectDownload(dl.url, dl.fileName, dl.fallbackUrl)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#ead9b5] shrink-0" />
                  <span className="truncate">Télécharger : {dl.title}</span>
                </button>
              ))}
            </div>
          )}

          {isSuccess && popup.accessibleInSpace && (
            <div className="bg-[#f2f7f4] border border-[#124837]/20 rounded-2xl p-4 space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#124837]">
                Disponible dans votre espace client
              </span>
              <p className="text-sm text-[#33403b] leading-relaxed">
                Votre produit est accessible dès maintenant depuis votre espace utilisateur.
              </p>
              <Link
                to="/mon-espace"
                onClick={() => setPopup((prev) => ({ ...prev, open: false }))}
                className="w-full inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors"
              >
                Accéder à mon espace &rarr;
              </Link>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            {isSuccess && user && (
              <Link
                to="/mon-espace"
                onClick={() => setPopup((prev) => ({ ...prev, open: false }))}
                className="inline-flex items-center justify-center bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] font-semibold text-sm px-5 py-3 rounded-full border border-[#dcd5c5]"
              >
                Mon espace
              </Link>
            )}
            <button
              type="button"
              onClick={() => setPopup((prev) => ({ ...prev, open: false }))}
              className={`inline-flex items-center justify-center font-semibold text-sm px-6 py-3 rounded-full transition-colors cursor-pointer ${
                isSuccess
                  ? "bg-[#124837] hover:bg-[#0b3125] text-white"
                  : "bg-red-700 hover:bg-red-800 text-white"
              }`}
            >
              {isSuccess ? "Parfait, merci" : "Fermer et réessayer"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      {renderPopup()}

      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-14 md:py-16">
        <div className="max-w-[1140px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
            {isEntreprise
              ? "Validation Entreprise & Envoi de Devis"
              : "Étape 2 sur 2 • Règlement sécurisé"}
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#124837]">
            Validation &amp;{" "}
            <span className="text-[#96763f]">
              {isEntreprise ? "devis" : "règlement"}
            </span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="w-full text-[#33403b] text-[15px] sm:text-lg leading-relaxed">
            {isEntreprise
              ? "Vérifiez le récapitulatif de votre demande avant l’envoi de votre devis."
              : "Vérifiez votre sélection, renseignez votre mode de règlement et finalisez votre commande en toute simplicité."}
          </p>
        </div>
      </section>

      <section className="max-w-[1140px] mx-auto px-5 md:px-8 py-12 pb-24">
        {user && (
          <div className="mb-8 bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4 flex items-center justify-between gap-4">
            <span className="text-[15px] text-[#33403b]">
              Connecté en tant que{" "}
              <strong className="text-[#18221e]">
                {profile?.fullName || user.email}
              </strong>
              .
            </span>
            <Link
              to="/mon-espace"
              className="text-sm font-semibold text-[#124837] hover:underline shrink-0"
            >
              Mon espace &rarr;
            </Link>
          </div>
        )}

        {summaryItems.length === 0 && !confirmed ? (
          <div className="bg-white border border-[#e4ded0] rounded-[24px] p-10 text-center max-w-[540px] mx-auto space-y-4">
            <p className="font-heading text-2xl font-medium text-[#124837]">
              Aucune commande en cours
            </p>
            <p className="text-[15px] text-[#5b6963] leading-relaxed">
              Votre sélection est actuellement vide. Choisissez un accompagnement ou un guide numérique dans notre boutique.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/boutique"
                className="bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
              >
                Retourner à la boutique &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.08fr] gap-9 items-start"
          >
            {/* COLONNE 1 : RÉCAPITULATIF */}
            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-[24px] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-2xl font-medium text-[#124837]">
                  Votre récapitulatif
                </h2>
                {(isParticulier || isEntreprise) && (
                  <Link
                    to="/reservation"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#124837] hover:text-[#96763f] underline"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Modifier le créneau
                  </Link>
                )}
              </div>

              <div className="bg-white border border-[#e4ded0] rounded-2xl p-5 space-y-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                  Articles &amp; Prestations
                </span>

                <ul className="divide-y divide-[#efeae0]">
                  {summaryItems.map((item) => (
                    <li
                      key={`${item.source}-${item.id}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[15px]"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[#18221e] block">
                          {item.title}
                        </span>
                        {item.slot && (
                          <span className="block text-sm text-[#5b6963] mt-0.5">
                            Créneau : {item.slot}
                          </span>
                        )}
                        <span className="block text-sm text-[#96763f] font-medium mt-0.5">
                          {item.price > 0
                            ? `${item.price.toFixed(2).replace(".", ",")} € / unité`
                            : "Sur devis"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="inline-flex items-center border border-[#dcd5c5] rounded-full bg-[#faf8f3]">
                          <button
                            type="button"
                            onClick={() => handleItemDelta(item, -1)}
                            aria-label="Diminuer la quantité"
                            className="p-2 text-[#18221e] hover:text-[#124837] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleItemDelta(item, 1)}
                            aria-label="Augmenter la quantité"
                            className="p-2 text-[#18221e] hover:text-[#124837] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-semibold text-[#124837] min-w-[78px] text-right">
                          {item.price > 0
                            ? `${(item.price * item.quantity)
                                .toFixed(2)
                                .replace(".", ",")} €`
                            : "Sur devis"}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item)}
                          aria-label={`Supprimer ${item.title}`}
                          title="Supprimer"
                          className="p-1.5 rounded-full text-[#5b6963] hover:text-[#9b2c2c] hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {isParticulier && draft && (
                <div className="bg-white border border-[#e4ded0] rounded-2xl p-5 text-[15px] space-y-1.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                    Participant
                  </span>
                  <p className="font-semibold text-[#18221e]">
                    {draft.firstName} {draft.lastName}
                  </p>
                  <p className="text-sm text-[#5b6963]">
                    {draft.email} • {draft.phone}
                  </p>
                  {draft.participants && draft.participants.length > 0 && (
                    <div className="pt-2.5 mt-2 border-t border-[#efeae0]">
                      <span className="text-sm font-semibold text-[#124837] block mb-1">
                        Participants supplémentaires ({draft.participants.length}) :
                      </span>
                      <ul className="space-y-1 text-sm text-[#33403b]">
                        {draft.participants.map((p, idx) => (
                          <li key={idx}>
                            • {p.firstName} {p.lastName} ({p.email})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {isEntreprise && draft && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#e2d9ea] rounded-2xl p-5 text-[15px] space-y-1">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#463256] mb-1">
                      Commanditaire (destinataire du devis)
                    </span>
                    <p className="font-semibold text-[#18221e]">
                      {draft.companyName}{" "}
                      {draft.siret ? `— SIRET : ${draft.siret}` : ""}
                    </p>
                    <p className="text-[#18221e]">
                      {draft.ordererFirstName} {draft.ordererLastName}
                    </p>
                    <p className="font-medium text-[#463256]">
                      {draft.ordererEmail}
                    </p>
                    <p className="text-sm text-[#5b6963]">
                      {draft.ordererPhone}
                    </p>
                  </div>

                  <div className="bg-white border border-[#e4ded0] rounded-2xl p-5 text-[15px] space-y-2">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#463256]">
                      Participants ({draft.participants?.length || 0})
                    </span>
                    <ul className="divide-y divide-[#efeae0]">
                      {(draft.participants || []).map((p, idx) => (
                        <li key={idx} className="py-1.5 text-sm">
                          <strong>
                            {p.firstName} {p.lastName}
                          </strong>{" "}
                          — {p.email} • {p.phone}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="border-t border-[#e4ded0] pt-4 flex justify-between items-baseline">
                <div>
                  <span className="block font-semibold text-base text-[#18221e]">
                    {isEntreprise ? "Estimation HT" : "Total TTC à régler"}
                  </span>
                  {upsellSelected && !isEntreprise && (
                    <span className="block text-xs text-[#124837] font-medium mt-0.5">
                      Incluant {activeUpsell.title}{" "}
                      {activeUpsell.highlightGold || ""}
                    </span>
                  )}
                </div>
                <span className="font-heading text-3xl font-semibold text-[#124837]">
                  {totalAmount > 0
                    ? `${totalAmount.toFixed(2).replace(".", ",")} €`
                    : "Sur devis"}
                </span>
              </div>
            </div>

            {/* COLONNE 2 : RÈGLEMENT / DEVIS */}
            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-6 sm:p-9 shadow-[0_6px_28px_rgba(24,34,30,0.04)]">
              {formError && (
                <div
                  role="alert"
                  className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-[15px]"
                >
                  {formError}
                </div>
              )}

              {isBlockedByAuth ? (
                <div className="py-8 text-center space-y-5">
                  <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#96763f]">
                    Compte Client
                  </span>
                  <h2 className="font-heading text-2xl font-medium text-[#124837]">
                    Connexion requise pour finaliser
                  </h2>
                  <p className="text-[15px] text-[#33403b] max-w-[420px] mx-auto leading-relaxed">
                    Connectez-vous ou créez votre compte pour confirmer cette séance.
                  </p>
                  <Link
                    to={`/connexion?redirect=${encodeURIComponent("/paiement")}`}
                    className="inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                  >
                    Se connecter / Créer un compte &rarr;
                  </Link>
                </div>
              ) : isEntreprise ? (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl font-medium text-[#463256]">
                    Validation &amp; envoi du devis
                  </h2>

                  <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-5 text-[15px] text-[#33403b] leading-relaxed">
                    Un e-mail de confirmation sera envoyé immédiatement à{" "}
                    <strong className="text-[#463256]">
                      {draft?.ordererEmail}
                    </strong>
                    , puis votre devis détaillé vous sera transmis <strong>sous 48 h</strong>.
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || confirmed}
                    className="w-full inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] disabled:opacity-60 text-white font-semibold text-base px-8 py-4 rounded-full transition-colors cursor-pointer"
                  >
                    {submitting
                      ? "Envoi du devis en cours..."
                      : confirmed
                      ? "Devis envoyé par e-mail ✓"
                      : "Confirmer et recevoir le devis →"}
                  </button>

                  {confirmed && (
                    <div className="p-5 rounded-2xl bg-[#f8f6fb] border border-[#463256]/35 text-[15px] space-y-1">
                      <strong className="block text-[#463256] text-base">
                        Devis {quoteRef} envoyé
                      </strong>
                      <p className="text-[#33403b]">
                        Un e-mail de confirmation a bien été adressé à{" "}
                        <strong className="underline">{recipientEmail}</strong>. Votre devis détaillé vous sera envoyé <strong>sous 48 h</strong>.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <h2 className="font-heading text-2xl font-medium text-[#124837] mb-5">
                    Mode de règlement
                  </h2>

                  {isDirectIbook && (
                    <div className="mb-5">
                      <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                        Adresse e-mail pour recevoir votre guide numérique *
                      </label>
                      <input
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        placeholder="votre.email@exemple.fr"
                        value={directEmail}
                        onChange={(e) => {
                          setFormError(null);
                          setFieldErrors((prev) => ({
                            ...prev,
                            directEmail: undefined,
                          }));
                          setDirectEmail(e.target.value.trim());
                        }}
                        className={`w-full px-4 py-3.5 border rounded-xl text-[15px] bg-white ${
                          fieldErrors.directEmail
                            ? "border-red-500 ring-2 ring-red-100"
                            : "border-[#dcd5c5]"
                        }`}
                      />
                      {fieldErrors.directEmail && (
                        <p className="mt-1.5 text-xs font-semibold text-red-700">
                          {fieldErrors.directEmail}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPayMethod("cb");
                      }}
                      className={`py-3.5 px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        payMethod === "cb"
                          ? "bg-white border-[#124837] text-[#124837] ring-2 ring-[#124837]/15"
                          : "bg-[#faf8f3] border-[#dcd5c5] text-[#33403b]"
                      }`}
                    >
                      Carte Bancaire (Stripe)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPayMethod("paypal");
                      }}
                      className={`py-3.5 px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        payMethod === "paypal"
                          ? "bg-white border-[#003087] text-[#003087] ring-2 ring-[#003087]/15"
                          : "bg-[#faf8f3] border-[#dcd5c5] text-[#33403b]"
                      }`}
                    >
                      PayPal (Comptant ou 4x)
                    </button>
                  </div>

                  {payMethod === "cb" ? (
                    <div className="space-y-4 mb-7">
                      <div>
                        <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                          Numéro de carte *
                        </label>
                        <div
                          className={`w-full px-4 py-3.5 border focus-within:border-[#124837] focus-within:ring-2 focus-within:ring-[#124837]/15 rounded-xl bg-white transition-all ${
                            fieldErrors.cardNumber || cardNumberError
                              ? "border-red-500 ring-2 ring-red-100"
                              : "border-[#dcd5c5]"
                          }`}
                        >
                          <CardNumberElement
                            options={{
                              ...STRIPE_ELEMENT_OPTIONS,
                              showIcon: true,
                              placeholder: "4970 •••• •••• 4242",
                            }}
                            onChange={(e) => {
                              setFormError(null);
                              setCardNumberComplete(e.complete);
                              setCardNumberError(e.error ? e.error.message : null);
                              setFieldErrors((prev) => ({
                                ...prev,
                                cardNumber: e.error ? e.error.message : undefined,
                              }));
                            }}
                          />
                        </div>
                        {(fieldErrors.cardNumber || cardNumberError) && (
                          <p className="mt-1.5 text-xs font-semibold text-red-700">
                            {fieldErrors.cardNumber || cardNumberError}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                            Date d’expiration (MM / AA) *
                          </label>
                          <div
                            className={`w-full px-3.5 py-3.5 border focus-within:border-[#124837] focus-within:ring-2 focus-within:ring-[#124837]/15 rounded-xl bg-white transition-all flex items-center gap-2.5 ${
                              fieldErrors.cardExpiry || cardExpiryError
                                ? "border-red-500 ring-2 ring-red-100"
                                : "border-[#dcd5c5]"
                            }`}
                          >
                            <Calendar className="w-4 h-4 text-[#96763f] shrink-0" />
                            <div className="flex-1 min-w-0">
                              <CardExpiryElement
                                options={{
                                  ...STRIPE_ELEMENT_OPTIONS,
                                  placeholder: "MM / AA",
                                }}
                                onChange={(e) => {
                                  setFormError(null);
                                  setCardExpiryComplete(e.complete);
                                  setCardExpiryError(
                                    e.error ? e.error.message : null
                                  );
                                  setFieldErrors((prev) => ({
                                    ...prev,
                                    cardExpiry: e.error
                                      ? e.error.message
                                      : undefined,
                                  }));
                                }}
                              />
                            </div>
                          </div>
                          {fieldErrors.cardExpiry || cardExpiryError ? (
                            <p className="mt-1.5 text-xs font-semibold text-red-700">
                              {fieldErrors.cardExpiry || cardExpiryError}
                            </p>
                          ) : (
                            <span className="block text-[11px] text-[#5b6963] mt-1">
                              Le « / » s’insère automatiquement (ex. 1228 → 12 / 28).
                            </span>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                            CVC *
                          </label>
                          <div
                            className={`w-full px-4 py-3.5 border focus-within:border-[#124837] focus-within:ring-2 focus-within:ring-[#124837]/15 rounded-xl bg-white transition-all ${
                              fieldErrors.cardCvc || cardCvcError
                                ? "border-red-500 ring-2 ring-red-100"
                                : "border-[#dcd5c5]"
                            }`}
                          >
                            <CardCvcElement
                              options={{
                                ...STRIPE_ELEMENT_OPTIONS,
                                placeholder: "842",
                              }}
                              onChange={(e) => {
                                setFormError(null);
                                setCardCvcComplete(e.complete);
                                setCardCvcError(e.error ? e.error.message : null);
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  cardCvc: e.error ? e.error.message : undefined,
                                }));
                              }}
                            />
                          </div>
                          {(fieldErrors.cardCvc || cardCvcError) && (
                            <p className="mt-1.5 text-xs font-semibold text-red-700">
                              {fieldErrors.cardCvc || cardCvcError}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-[#5b6963] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#96763f] shrink-0" />
                        <span>
                          Vos données bancaires sont chiffrées et traitées directement par Stripe sans quitter cette page.
                        </span>
                      </p>
                    </div>
                  ) : (
                    <PayPalButtonsBox
                      clientId={PAYPAL_CLIENT_ID}
                      amount={totalAmount}
                      description={
                        summaryItems
                          .map((i) =>
                            i.quantity > 1
                              ? `${i.title} (x${i.quantity})`
                              : i.title
                          )
                          .join(", ") +
                        (upsellSelected ? ` + ${activeUpsell.title}` : "")
                      }
                      disabled={submitting || confirmed || totalAmount <= 0}
                      validateBeforeCreate={validateBeforePayPalCreate}
                      onProcessingChange={setSubmitting}
                      onSuccess={handlePayPalSuccess}
                      onError={(msg) => {
                        setFormError(msg);
                        setPopup({
                          open: true,
                          status: "error",
                          title: "Le règlement PayPal n’a pas abouti",
                          message: msg,
                        });
                      }}
                    />
                  )}

                  {/* SUGGESTION COMPLÉMENTAIRE SOBRE */}
                  <div
                    className={`mb-7 rounded-[20px] border transition-all overflow-hidden ${
                      upsellSelected
                        ? "bg-white border-[#124837]"
                        : "bg-[#faf8f3] border-[#dcd5c5]"
                    }`}
                  >
                    <div className="bg-[#f5f1e8] border-b border-[#e4ded0] text-[#96763f] px-5 py-2 text-xs font-semibold tracking-wider uppercase">
                      {activeUpsell.badge}
                    </div>

                    <div className="p-5 flex flex-col sm:flex-row gap-4 items-center">
                      <div className="w-full sm:w-24 h-32 sm:h-24 rounded-xl overflow-hidden bg-[#f5f1e8] border border-[#e4ded0] shrink-0">
                        <img
                          src={activeUpsell.image}
                          alt={activeUpsell.title}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left">
                        <h3 className="font-heading text-lg font-medium text-[#124837] leading-snug">
                          {activeUpsell.title}{" "}
                          {activeUpsell.highlightGold && (
                            <span className="text-[#96763f]">
                              {activeUpsell.highlightGold}
                            </span>
                          )}
                        </h3>
                        <p className="text-sm text-[#33403b] mt-1 leading-relaxed">
                          {activeUpsell.subtitle}
                        </p>

                        <div className="mt-3 pt-3 border-t border-[#efeae0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <span className="font-heading text-lg font-semibold text-[#96763f]">
                            + {activeUpsell.price.toFixed(2).replace(".", ",")} € TTC
                          </span>

                          <button
                            type="button"
                            onClick={() => setUpsellSelected((prev) => !prev)}
                            className={`inline-flex items-center justify-center gap-1.5 px-4.5 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                              upsellSelected
                                ? "bg-[#124837] text-white"
                                : "bg-white hover:bg-[#f5f1e8] text-[#18221e] border border-[#dcd5c5]"
                            }`}
                          >
                            {upsellSelected ? (
                              <>
                                <Check className="w-4 h-4" />
                                Ajouté
                              </>
                            ) : (
                              "+ Ajouter à ma commande"
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {payMethod === "cb" && (
                    <button
                      type="submit"
                      disabled={submitting || confirmed || !stripe}
                      className="w-full inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] disabled:opacity-60 text-white font-semibold text-base px-8 py-4 rounded-full transition-colors cursor-pointer"
                    >
                      {submitting
                        ? "Traitement du paiement sécurisé..."
                        : confirmed
                        ? "Paiement confirmé ✓"
                        : `Confirmer et payer ${totalAmount
                            .toFixed(2)
                            .replace(".", ",")} € →`}
                    </button>
                  )}

                  {confirmed && (
                    <div className="mt-5 p-5 rounded-2xl bg-[#faf8f3] border-l-3 border-l-[#124837] text-[15px] text-[#33403b] space-y-3">
                      <div>
                        <strong className="block text-[#124837] mb-1">
                          Votre commande est confirmée
                        </strong>
                        Un récapitulatif vient d’être envoyé à{" "}
                        <strong>
                          {recipientEmail || "votre adresse e-mail"}
                        </strong>
                        .
                      </div>

                      {confirmedDownloads.length > 0 && (
                        <div className="pt-2 space-y-2">
                          <span className="block text-xs font-bold uppercase tracking-wider text-[#96763f]">
                            Téléchargement lancé automatiquement (relancer si besoin) :
                          </span>
                          <div className="flex flex-col gap-2">
                            {confirmedDownloads.map((dl, idx) => (
                              <button
                                key={`banner-dl-${idx}`}
                                type="button"
                                onClick={() =>
                                  void triggerDirectDownload(
                                    dl.url,
                                    dl.fileName,
                                    dl.fallbackUrl
                                  )
                                }
                                className="inline-flex items-center justify-center gap-2 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors cursor-pointer"
                              >
                                <Download className="w-4 h-4 text-[#ead9b5] shrink-0" />
                                <span>Télécharger : {dl.title}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {confirmedAccessibleInSpace && (
                        <div className="pt-2 space-y-2">
                          <span className="block text-xs font-bold uppercase tracking-wider text-[#124837]">
                            Votre produit est disponible dans votre espace utilisateur :
                          </span>
                          <Link
                            to="/mon-espace"
                            className="inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors"
                          >
                            Accéder à mon espace &rarr;
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export function PaiementPage() {
  return (
    <Elements stripe={stripePromise} options={{ locale: "fr" }}>
      <PaiementPageContent />
    </Elements>
  );
}