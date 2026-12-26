import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from "firebase/storage";
import {
  ShieldCheck,
  Calendar,
  ShoppingBag,
  Users,
  Building2,
  Check,
  X,
  Mail,
  FileText,
  User,
  BookOpen,
  Search,
  Filter,
  PackagePlus,
  Trash2,
  Lock,
  ChevronDown,
  Info,
  CheckCircle2,
  AlertCircle,
  Upload,
  Download,
  UserPlus,
  Plus,
} from "lucide-react";
import { auth, db, getSecondaryAuth, storage } from "../lib/firebase";
import { uploadMediaFile } from "../lib/api";
import { useAuth, type AccountRole } from "../context/AuthContext";
import { CATALOG_SECTIONS } from "../data/catalog";
import { AdminCalendarManager } from "../components/sections/AdminCalendarManager";
import {
  formatDateFrShort,
  syncPublicBusyInterval,
  toDateKey,
} from "../lib/calendarEngine";
import {
  detectNotificationKind,
  sendPersonalizedEmails,
} from "../lib/emailNotifications";
import { isSafeHref } from "../lib/validation";

const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "")
  .trim()
  .toLowerCase();

const AVAILABLE_CATEGORIES: Array<{
  value: string;
  label: string;
  rule: string;
}> = [
  {
    value: "particuliers",
    label: "Particuliers",
    rule: "Visible pour les clients particuliers et les entreprises. Apparaît dans le filtre « Particuliers ».",
  },
  {
    value: "entreprises",
    label: "Entreprises (B2B)",
    rule: "Réservé aux comptes Entreprise. Déclenche le parcours de devis B2B avec ajout obligatoire des participants.",
  },
  {
    value: "ibooks",
    label: "iBooks & Guides numériques",
    rule: "Accessible en achat direct (y compris sans compte si non lié à une séance) et visible dans « iBooks & Guides ».",
  },
  {
    value: "retraites",
    label: "Retraites & Séminaires",
    rule: "Classe l’offre dans la thématique « Retraites & Séminaires » et permet l’inscription de plusieurs participants.",
  },
  {
    value: "coaching",
    label: "Coaching & Formations",
    rule: "Classe l’offre dans la thématique « Coaching & Formations » (accompagnements individuels ou parcours suivis).",
  },
  {
    value: "ateliers",
    label: "Ateliers & Conférences",
    rule: "Classe l’offre dans la thématique « Ateliers & Conférences » et autorise l’ajout de participants supplémentaires.",
  },
];

type AdminTab = "agenda" | "bookings" | "orders" | "approvals" | "clients" | "catalog";
type OrderCategoryFilter = "all" | "particuliers" | "entreprises" | "ibooks";
type ClientRoleFilter = "all" | "particulier" | "entreprise" | "admin";

const SECTION_PRESETS = [
  { number: "01", title: "iBooks & Guides Numériques" },
  { number: "02", title: "Coaching & Accompagnements" },
  { number: "03", title: "Retraites & Séminaires" },
  { number: "04", title: "Solutions Entreprises" },
  { number: "05", title: "Breathwork & Respiration" },
  { number: "06", title: "Joy Food®" },
];

const SHORT_ID_PRESETS = [
  { value: "__auto__", label: "Générer automatiquement depuis le nom du produit" },
  { value: "ibook-joy-food", label: "ibook-joy-food (iBook principal Joy Food®)" },
  { value: "autres-ibooks", label: "autres-ibooks (Pack / Autres iBooks)" },
  { value: "seance-decouverte", label: "seance-decouverte (Séance découverte)" },
  { value: "coaching-individuel", label: "coaching-individuel (Coaching individuel)" },
  { value: "breathwork-individuel", label: "breathwork-individuel (Breathwork individuel)" },
  { value: "breathwork-collectif", label: "breathwork-collectif (Breathwork collectif)" },
  { value: "accompagnement-nutritionnel", label: "accompagnement-nutritionnel (Joy Food® individuel)" },
  { value: "atelier-joy-food", label: "atelier-joy-food (Atelier Joy Food®)" },
  { value: "retraite-joyu-reset", label: "retraite-joyu-reset (Retraite 7 jours)" },
  { value: "formation-entreprise", label: "formation-entreprise (Formation B2B)" },
  { value: "team-building", label: "team-building (Team Building B2B)" },
  { value: "seminaire-entreprise", label: "seminaire-entreprise (Séminaire B2B)" },
];

const DURATION_PRESETS = [
  "Accès immédiat",
  "1 h*",
  "1 h 30*",
  "2 h*",
  "Demi-journée (3 h 30)",
  "Journée complète",
  "7 jours consécutifs",
  "Sur mesure",
];

const PRICE_NOTE_PRESETS = [
  "TTC • Accès immédiat",
  "TTC • 1 h*",
  "TTC • 1 h 30*",
  "TTC • 2 h*",
  "TTC • 7 jours",
  "HT • Sur devis",
  "HT / jour",
];

const TAG_PRESETS = [
  "iBook • Guide numérique",
  "Individuel • 1 h*",
  "Individuel • 1 h 30*",
  "Collectif • 2 h*",
  "Retraite • 7 jours",
  "Atelier • Particuliers",
  "Entreprise • Sur devis",
];

function slugifyProductId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

interface CatalogProductDoc {
  id: string;
  title: string;
  categories: string[];
  description: string;
  duration: string;
  image: string;
  price: number;
  priceDisplay: string;
  priceNote: string;
  requiresAccount: boolean;
  sectionNumber: string;
  sectionTitle: string;
  tag: string;
  universe: string;
  downloadUrl?: string;
  downloadFileName?: string;
}

function toMillis(ts: unknown): number {
  if (!ts || typeof ts !== "object") return 0;
  const obj = ts as { toMillis?: () => number; seconds?: number };
  if (typeof obj.toMillis === "function") return obj.toMillis();
  if (typeof obj.seconds === "number") return obj.seconds * 1000;
  return 0;
}

function parsePriceInt(raw: string): number {
  const cleaned = raw.replace(/[^\d.,-]/g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : Math.max(0, Number(num.toFixed(2)));
}

function readLocalImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format d'image non reconnu."));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function toOrderMillis(ts: unknown): number {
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

function formatAdminOrderDate(ts: unknown): string {
  const ms = toOrderMillis(ts);
  if (!ms) return "—";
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
    return "—";
  }
}

export function AdminPage() {
  const { user, profile, loading, isAdmin, isSuperAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>("agenda");

  // Références pour le défilement automatique vers la zone de modification
  const catalogFormRef = useRef<HTMLFormElement | null>(null);
  const prodTitleInputRef = useRef<HTMLInputElement | null>(null);
  const ibookFileInputRef = useRef<HTMLInputElement | null>(null);

  // Connexion admin
  const [adminEmailInput, setAdminEmailInput] = useState("");
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminLoggingIn, setAdminLoggingIn] = useState(false);

  // Filtres Admin
  const [searchQuery, setSearchQuery] = useState("");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState<OrderCategoryFilter>("all");
  const [bookingTypeFilter, setBookingTypeFilter] = useState<"all" | "particulier" | "entreprise">("all");
  const [clientRoleFilter, setClientRoleFilter] = useState<ClientRoleFilter>("all");

  // Collections Firestore
  const [requests, setRequests] = useState<Array<Record<string, any>>>([]);
  const [bookings, setBookings] = useState<Array<Record<string, any>>>([]);
  const [purchases, setPurchases] = useState<Array<Record<string, any>>>([]);
  const [quotes, setQuotes] = useState<Array<Record<string, any>>>([]);
  const [usersList, setUsersList] = useState<Array<Record<string, any>>>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductDoc[]>([]);

  // Édition de dates B2B (déclaré en haut du composant pour respecter les Rules of Hooks)
  const [b2bDateEdits, setB2bDateEdits] = useState<
    Record<string, { start: string; end: string }>
  >({});

  // Sélection produit existant ou nouveau
  const [selectedProductToEditId, setSelectedProductToEditId] = useState<string>("__new__");

  // Formulaire Ajout / Modification produit Catalogue
  const [prodId, setProdId] = useState("accompagnement-nutritionnel");
  const [prodTitle, setProdTitle] = useState("Accompagnement nutritionnel");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    "particuliers",
    "ibooks",
    "ateliers",
  ]);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [prodDescription, setProdDescription] = useState(
    "Vitalité, silhouette, alimentation : conseils personnalisés pour optimiser votre énergie."
  );
  const [prodDuration, setProdDuration] = useState("1 h*");
  const [imageSourceMode, setImageSourceMode] = useState<"url" | "local">("url");
  const [localFileName, setLocalFileName] = useState("");
  const [prodImage, setProdImage] = useState(
    "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=85"
  );
  const [prodPrice, setProdPrice] = useState("98");
  const [prodPriceDisplay, setProdPriceDisplay] = useState("98 €");
  const [prodPriceNote, setProdPriceNote] = useState("TTC • 1 h*");
  const [prodRequiresAccount, setProdRequiresAccount] = useState(true);
  const [prodSectionNumber, setProdSectionNumber] = useState("06");
  const [prodSectionTitle, setProdSectionTitle] = useState("Joy Food®");
  const [prodTag, setProdTag] = useState("Individuel • 1 h*");
  const [prodUniverse, setProdUniverse] = useState("particuliers");
  const [ibookFileSourceMode, setIbookFileSourceMode] = useState<"local" | "url">("local");
  const [prodDownloadUrl, setProdDownloadUrl] = useState("");
  const [prodDownloadFileName, setProdDownloadFileName] = useState("");
  const [uploadingIbookFile, setUploadingIbookFile] = useState(false);
  const [uploadIbookProgress, setUploadIbookProgress] = useState<number>(0);

  const [catalogStatus, setCatalogStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [catalogPopup, setCatalogPopup] = useState<{
    open: boolean;
    status: "success" | "error";
    title: string;
    message: string;
    details?: string[];
  }>({
    open: false,
    status: "success",
    title: "",
    message: "",
  });
  const [savingProduct, setSavingProduct] = useState(false);

  // Sélection multiple pour suppression en lot (Super Administrateur)
  const [selectedParticulierOrderKeys, setSelectedParticulierOrderKeys] =
    useState<string[]>([]);
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>([]);
  const [selectedIbookOrderIds, setSelectedIbookOrderIds] = useState<string[]>(
    []
  );
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Gestion CRUD Comptes (Admin / Superadmin)
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserRole, setNewUserRole] = useState<AccountRole>("particulier");
  const [newUserCompany, setNewUserCompany] = useState("");
  const [newUserSiret, setNewUserSiret] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);
  const [adminActionBanner, setAdminActionBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Gestion CRUD Commandes manuelles
  const [showAddOrderForm, setShowAddOrderForm] = useState(false);
  const [newOrderUserId, setNewOrderUserId] = useState("");
  const [newOrderCustomerName, setNewOrderCustomerName] = useState("");
  const [newOrderCustomerEmail, setNewOrderCustomerEmail] = useState("");
  const [newOrderProductId, setNewOrderProductId] = useState("");
  const [newOrderAmount, setNewOrderAmount] = useState("29.96");
  const [newOrderQty, setNewOrderQty] = useState("1");
  const [creatingOrder, setCreatingOrder] = useState(false);

  const isAuthorizedAdmin =
    Boolean(user) &&
    (isAdmin ||
      isSuperAdmin ||
      (user?.email || "").trim().toLowerCase() === ADMIN_EMAIL);

  useEffect(() => {
    if (!isAuthorizedAdmin) return;

    const unsubReq = onSnapshot(collection(db, "admin_requests"), (snap) => {
      const items: Array<Record<string, any>> = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, any>),
      }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setRequests(items);
    });

    const unsubBook = onSnapshot(collection(db, "bookings"), (snap) => {
      const items: Array<Record<string, any>> = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, any>),
      }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setBookings(items);
    });

    const unsubPurch = onSnapshot(collection(db, "purchases"), (snap) => {
      const items: Array<Record<string, any>> = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, any>),
      }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setPurchases(items);
    });

    const unsubQuotes = onSnapshot(collection(db, "b2b_quotes"), (snap) => {
      const items: Array<Record<string, any>> = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, any>),
      }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setQuotes(items);
    });

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      const items: Array<Record<string, any>> = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, any>),
      }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setUsersList(items);
    });

    const unsubProducts = onSnapshot(collection(db, "products"), (snap) => {
      const items: CatalogProductDoc[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, any>;
        const priceNum =
          typeof data.price === "number" ? data.price : parsePriceInt(String(data.price ?? "0"));
        return {
          id: String(data.id ?? d.id),
          title: String(data.title ?? d.id),
          categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
          description: String(data.description ?? ""),
          duration: String(data.duration ?? ""),
          image: String(data.image ?? ""),
          price: priceNum,
          priceDisplay: String(data.priceDisplay ?? `${priceNum} €`),
          priceNote: String(data.priceNote ?? ""),
          requiresAccount: Boolean(data.requiresAccount),
          sectionNumber: String(data.sectionNumber ?? ""),
          sectionTitle: String(data.sectionTitle ?? ""),
          tag: String(data.tag ?? ""),
          universe: String(data.universe ?? "particuliers"),
          downloadUrl: typeof data.downloadUrl === "string" ? data.downloadUrl : "",
          downloadFileName:
            typeof data.downloadFileName === "string" ? data.downloadFileName : "",
        };
      });
      setCatalogProducts(items);
    });

    return () => {
      unsubReq();
      unsubBook();
      unsubPurch();
      unsubQuotes();
      unsubUsers();
      unsubProducts();
    };
  }, [isAuthorizedAdmin]);

  const qLow = searchQuery.trim().toLowerCase();

  const particulierOrders = useMemo(() => {
    const fromPurchases = purchases.filter((p) => p.orderType === "particulier_rdv");
    const fromBookings = bookings.filter(
      (b) =>
        b.paymentMethod !== "devis_b2b" &&
        !fromPurchases.some((p) => p.customerEmail === b.customerEmail && p.amount === b.amount)
    );
    const merged = [
      ...fromPurchases.map((p) => ({
        id: `pur-${p.id}`,
        docId: String(p.id),
        collectionName: "purchases" as const,
        title: p.productTitle || "Accompagnement particulier",
        clientName: p.customerName || "Client Particulier",
        email: p.customerEmail || "",
        phone: p.customerPhone || "",
        amount: Number(p.amount || 0),
        status: "Payé & Confirmé",
        createdAt: p.createdAt,
      })),
      ...fromBookings.map((b) => ({
        id: `bk-${b.id}`,
        docId: String(b.id),
        collectionName: "bookings" as const,
        title: `${b.offerTitle || "Accompagnement"} (${b.slotLabel || ""})`,
        clientName: b.customerName || "Client Particulier",
        email: b.customerEmail || "",
        phone: b.customerPhone || "",
        amount: Number(b.amount || 0),
        status: "Payé & Confirmé",
        createdAt: b.createdAt,
      })),
    ].sort((a, b) => toOrderMillis(b.createdAt) - toOrderMillis(a.createdAt));
    if (!qLow) return merged;
    return merged.filter(
      (o) =>
        o.title.toLowerCase().includes(qLow) ||
        o.clientName.toLowerCase().includes(qLow) ||
        o.email.toLowerCase().includes(qLow)
    );
  }, [purchases, bookings, qLow]);

  const filteredQuotes = useMemo(() => {
    if (!qLow) return quotes;
    return quotes.filter(
      (q) =>
        (q.companyName || "").toLowerCase().includes(qLow) ||
        (q.siret || "").toLowerCase().includes(qLow) ||
        (q.quoteNumber || "").toLowerCase().includes(qLow) ||
        (q.orderer?.email || "").toLowerCase().includes(qLow) ||
        (q.orderer?.firstName || "").toLowerCase().includes(qLow) ||
        (q.orderer?.lastName || "").toLowerCase().includes(qLow)
    );
  }, [quotes, qLow]);

  const ibookOrders = useMemo(() => {
    const base = purchases.filter((p) => p.orderType !== "particulier_rdv");
    if (!qLow) return base;
    return base.filter(
      (p) =>
        (p.productTitle || "").toLowerCase().includes(qLow) ||
        (p.customerName || "").toLowerCase().includes(qLow) ||
        (p.customerEmail || "").toLowerCase().includes(qLow)
    );
  }, [purchases, qLow]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const isB2B = Boolean(b.siret) || b.paymentMethod === "devis_b2b";
      if (bookingTypeFilter === "entreprise" && !isB2B) return false;
      if (bookingTypeFilter === "particulier" && isB2B) return false;
      if (!qLow) return true;
      return (
        (b.offerTitle || "").toLowerCase().includes(qLow) ||
        (b.customerName || "").toLowerCase().includes(qLow) ||
        (b.customerEmail || "").toLowerCase().includes(qLow) ||
        (b.companyName || "").toLowerCase().includes(qLow)
      );
    });
  }, [bookings, bookingTypeFilter, qLow]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const role = String(u.role || "particulier");
      if (clientRoleFilter === "admin") {
        if (role !== "admin" && role !== "superadmin") return false;
      } else if (clientRoleFilter !== "all" && role !== clientRoleFilter) {
        return false;
      }
      if (!qLow) return true;
      return (
        (u.fullName || "").toLowerCase().includes(qLow) ||
        (u.email || "").toLowerCase().includes(qLow) ||
        (u.companyName || "").toLowerCase().includes(qLow) ||
        (u.siret || "").toLowerCase().includes(qLow)
      );
    });
  }, [usersList, clientRoleFilter, qLow]);

  const totalOrdersCount = particulierOrders.length + filteredQuotes.length + ibookOrders.length;

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);
    setAdminLoggingIn(true);
    try {
      await signInWithEmailAndPassword(
        auth,
        adminEmailInput.trim(),
        adminPasswordInput
      );
    } catch (err: any) {
      setAdminAuthError(err?.message || "Identifiants administrateur invalides.");
    } finally {
      setAdminLoggingIn(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#52605b]">Chargement...</div>;
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-[calc(100svh-84px)] bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white py-16 px-5 flex items-center justify-center">
        <div className="max-w-[460px] w-full bg-white border-2 border-[#0f4a38] rounded-[26px] p-8 shadow-md space-y-6">
          <div className="text-center">
            <span className="w-13 h-13 rounded-2xl bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </span>
            <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-1">
              Accès Restreint
            </span>
            <h1 className="font-heading text-2xl font-semibold text-[#0f4a38]">
              Connexion Administrateur
            </h1>
            <p className="text-xs text-[#52605b] mt-1.5">
              Cet espace est réservé exclusivement aux administrateurs autorisés.
            </p>
          </div>

          {adminAuthError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
              {adminAuthError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={adminLoggingIn}
              className="w-full bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm py-3.5 rounded-full border border-[#b89961] shadow-md cursor-pointer"
            >
              {adminLoggingIn ? "Connexion..." : "Se connecter à l’administration →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const loadProductIntoForm = (product: CatalogProductDoc | null, shouldScroll = false) => {
    setCatalogStatus(null);
    setCategoryDropdownOpen(false);

    if (!product) {
      setSelectedProductToEditId("__new__");
      setProdId("");
      setProdTitle("");
      setSelectedCategories(["particuliers"]);
      setProdDescription("");
      setProdDuration("");
      setImageSourceMode("url");
      setLocalFileName("");
      setProdImage("");
      setProdPrice("0");
      setProdPriceDisplay("0 €");
      setProdPriceNote("");
      setProdRequiresAccount(true);
      setProdSectionNumber("02");
      setProdSectionTitle("");
      setProdTag("");
      setProdUniverse("particuliers");
      setIbookFileSourceMode("local");
      setProdDownloadUrl("");
      setProdDownloadFileName("");
    } else {
      setSelectedProductToEditId(product.id);
      setProdId(product.id);
      setProdTitle(product.title);
      setSelectedCategories(
        product.categories.length > 0 ? product.categories : ["particuliers"]
      );
      setProdDescription(product.description);
      setProdDuration(product.duration);
      const isDataUrl = product.image.startsWith("data:");
      setImageSourceMode(isDataUrl ? "local" : "url");
      setLocalFileName(isDataUrl ? "Image enregistrée" : "");
      setProdImage(product.image);
      setProdPrice(String(product.price));
      setProdPriceDisplay(product.priceDisplay);
      setProdPriceNote(product.priceNote);
      setProdRequiresAccount(product.requiresAccount);
      setProdSectionNumber(product.sectionNumber);
      setProdSectionTitle(product.sectionTitle);
      setProdTag(product.tag);
      setProdUniverse(product.universe);
      const existingDl = product.downloadUrl || "";
      setIbookFileSourceMode(
        existingDl && !existingDl.startsWith("data:") && !existingDl.includes("firebasestorage")
          ? "url"
          : "local"
      );
      setProdDownloadUrl(existingDl);
      setProdDownloadFileName(product.downloadFileName || "");
    }

    if (shouldScroll) {
      setTimeout(() => {
        catalogFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        prodTitleInputRef.current?.focus();
      }, 60);
    }
  };

  const toggleCategorySelection = (catValue: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catValue) ? prev.filter((c) => c !== catValue) : [...prev, catValue]
    );
  };

  const handleBookingDecision = async (
    booking: Record<string, any>,
    decision: "accepted" | "rejected",
    customDates?: { startDateKey: string; endDateKey: string; allDay: boolean }
  ) => {
    const startKey =
      customDates?.startDateKey ||
      String(booking.dateKey || "") ||
      (booking.dateISO ? toDateKey(new Date(String(booking.dateISO))) : toDateKey(new Date()));
    const endKey = customDates?.endDateKey || String(booking.endDateKey || startKey);
    const isAllDay =
      customDates?.allDay ??
      Boolean(booking.allDay || booking.isMultiDay || startKey !== endKey);

    const updatedSlotLabel = customDates
      ? startKey === endKey
        ? formatDateFrShort(startKey)
        : `Du ${formatDateFrShort(startKey)} au ${formatDateFrShort(endKey)}`
      : booking.slotLabel;

    await updateDoc(doc(db, "bookings", String(booking.id)), {
      status: decision,
      dateKey: startKey,
      endDateKey: endKey,
      allDay: isAllDay,
      isMultiDay: startKey !== endKey || isAllDay,
      slotLabel: updatedSlotLabel,
      reviewedAt: serverTimestamp(),
    });

    if (booking.quoteId) {
      try {
        await updateDoc(doc(db, "b2b_quotes", String(booking.quoteId)), {
          status: decision,
          startDateKey: startKey,
          endDateKey: endKey,
          slotLabel: updatedSlotLabel,
          reviewedAt: serverTimestamp(),
        });
      } catch {
        // Devis déjà supprimé ou absent
      }
    }

    const isB2B =
      booking.paymentMethod === "devis_b2b" ||
      booking.bookingType === "entreprise" ||
      Boolean(booking.siret);

    await syncPublicBusyInterval({
      id: String(booking.id),
      startDate: startKey,
      endDate: endKey,
      allDay: isAllDay,
      blockedStartTime: isAllDay
        ? undefined
        : String(booking.blockedStartTime || booking.clientStartTime || "09:00"),
      blockedEndTime: isAllDay
        ? undefined
        : String(booking.blockedEndTime || booking.clientEndTime || "10:30"),
      clientStartTime: booking.clientStartTime ? String(booking.clientStartTime) : undefined,
      clientEndTime: booking.clientEndTime ? String(booking.clientEndTime) : undefined,
      status: decision,
      source: isB2B ? "entreprise" : "particulier",
      title: String(booking.offerTitle || "Rendez-vous"),
    });

    // Notification par e-mail lors de l'acceptation d'un rendez-vous ou d'un devis B2B
    if (decision === "accepted" && booking.customerEmail) {
      const kind = detectNotificationKind({
        isEntreprise: isB2B,
        categories: Array.isArray(booking.categories) ? booking.categories : [],
        title: String(booking.offerTitle || ""),
      });

      await sendPersonalizedEmails({
        kind,
        recipient: {
          email: String(booking.customerEmail),
          firstName: booking.participantFirstName || undefined,
          lastName: booking.participantLastName || undefined,
          fullName: String(booking.customerName || ""),
        },
        extraParticipants: Array.isArray(booking.participants) ? booking.participants : [],
        companyName: booking.companyName ? String(booking.companyName) : undefined,
        offerTitle: String(booking.offerTitle || "Prestation JoYu Science"),
        quoteNumber: booking.quoteNumber ? String(booking.quoteNumber) : undefined,
        bookingRef: String(booking.id).slice(0, 8).toUpperCase(),
        slotLabel: String(updatedSlotLabel || ""),
        dateKey: startKey,
        amountLabel:
          Number(booking.amount || 0) > 0
            ? `${Number(booking.amount).toFixed(2).replace(".", ",")} € ${isB2B ? "HT" : "TTC"}`
            : undefined,
      }).catch((err) =>
        console.error("Erreur envoi e-mail validation rendez-vous/devis:", err)
      );
    }
  };

  const handleDecision = async (
    reqId: string,
    targetUserId: string,
    decision: "approved" | "rejected"
  ) => {
    await updateDoc(doc(db, "admin_requests", reqId), {
      status: decision,
      reviewedAt: serverTimestamp(),
    });
    if (targetUserId) {
      await updateDoc(doc(db, "users", targetUserId), {
        approvalStatus: decision,
        updatedAt: serverTimestamp(),
      });
    }
  };

  const handleAddOrUpdateCatalogProduct = async (e: FormEvent) => {
    e.preventDefault();
    setCatalogStatus(null);

    const validationErrors: string[] = [];

    if (uploadingIbookFile) {
      validationErrors.push(
        "Un fichier MP4 / PDF est encore en cours de téléversement. Patientez jusqu’à 100 % avant d’enregistrer."
      );
    }
    if (prodTitle.trim().length < 2) {
      validationErrors.push("Le nom du produit doit contenir au moins 2 caractères.");
    }
    const numericPrice = parsePriceInt(prodPrice);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      validationErrors.push("Le prix en chiffres doit être un nombre supérieur ou égal à 0.");
    }
    if (!prodPriceDisplay.trim()) {
      validationErrors.push("Le prix affiché à l’écran est obligatoire (ex. 29,96 € ou Sur devis).");
    }
    if (selectedCategories.length === 0) {
      validationErrors.push("Veuillez sélectionner au moins une catégorie dans le menu déroulant.");
    }
    if (!prodImage.trim() || !isSafeHref(prodImage)) {
      validationErrors.push(
        "Veuillez ajouter une image valide (fichier local ou URL commençant par https:// ou /)."
      );
    }
    if (prodDescription.trim().length < 10) {
      validationErrors.push("La description courte doit contenir au moins 10 caractères.");
    }
    if (
      selectedCategories.includes("ibooks") &&
      prodDownloadUrl.trim() &&
      !isSafeHref(prodDownloadUrl)
    ) {
      validationErrors.push(
        "Le lien du fichier iBook / MP4 est invalide (importez un fichier ou saisissez une URL https://)."
      );
    }

    const isEditingExisting = selectedProductToEditId !== "__new__";
    const cleanId = isEditingExisting
      ? selectedProductToEditId
      : slugifyProductId(prodId.trim() || prodTitle);

    if (!cleanId) {
      validationErrors.push(
        "L’identifiant court du produit est invalide (utilisez des lettres ou chiffres sans espaces)."
      );
    }

    if (validationErrors.length > 0) {
      const summary = validationErrors[0];
      setCatalogStatus({ type: "error", message: summary });
      setCatalogPopup({
        open: true,
        status: "error",
        title: isEditingExisting
          ? "Mise à jour impossible"
          : "Création du produit impossible",
        message:
          "Certains champs sont manquants ou incorrects. Corrigez les points suivants avant de valider :",
        details: validationErrors,
      });
      return;
    }

    setSavingProduct(true);

    try {
      const formattedDisplay =
        prodPriceDisplay.trim() || `${numericPrice.toLocaleString("fr-FR")} €`;

      const payload: CatalogProductDoc = {
        id: cleanId,
        title: prodTitle.trim(),
        categories: selectedCategories,
        description: prodDescription.trim(),
        duration: prodDuration.trim(),
        image: prodImage.trim(),
        price: numericPrice,
        priceDisplay: formattedDisplay,
        priceNote: prodPriceNote.trim(),
        requiresAccount: prodRequiresAccount,
        sectionNumber: prodSectionNumber.trim(),
        sectionTitle: prodSectionTitle.trim(),
        tag: prodTag.trim(),
        universe: prodUniverse.trim(),
        downloadUrl: selectedCategories.includes("ibooks")
          ? prodDownloadUrl.trim()
          : "",
        downloadFileName: selectedCategories.includes("ibooks")
          ? prodDownloadFileName.trim()
          : "",
      };

      const docRef = doc(db, "products", cleanId);
      if (isEditingExisting) {
        try {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch {
          await setDoc(
            docRef,
            { ...payload, updatedAt: serverTimestamp() },
            { merge: true }
          );
        }
      } else {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setSelectedProductToEditId(cleanId);
      setProdId(cleanId);
      const successMsg = isEditingExisting
        ? `Le produit « ${payload.title} » a bien été mis à jour dans le catalogue.`
        : `Le nouveau produit « ${payload.title} » a bien été ajouté au catalogue.`;
      setCatalogStatus({
        type: "success",
        message: successMsg,
      });
      setCatalogPopup({
        open: true,
        status: "success",
        title: isEditingExisting
          ? "Produit mis à jour avec succès"
          : "Produit ajouté avec succès",
        message: successMsg,
        details: [
          `Identifiant : ${cleanId}`,
          `Tarif affiché : ${payload.priceDisplay}`,
          ...(selectedCategories.includes("ibooks")
            ? [
                payload.downloadUrl
                  ? `Fichier joint : ${payload.downloadFileName || "Prêt au téléchargement"}`
                  : "Aucun fichier téléchargeable joint pour le moment",
              ]
            : []),
        ],
      });
    } catch (err: any) {
      const code = String(err?.code || "");
      let reason =
        err?.message ||
        "Une erreur inattendue est survenue lors de l’enregistrement dans Firestore.";
      if (code === "permission-denied") {
        reason =
          "Permissions Firestore insuffisantes : vérifiez que votre compte possède bien le rôle admin ou superadmin.";
      } else if (
        code === "invalid-argument" ||
        reason.toLowerCase().includes("longer than") ||
        reason.toLowerCase().includes("maximum size")
      ) {
        reason =
          "Le document dépasse la taille maximale autorisée par Firestore (1 Mo). Utilisez l’upload serveur / Firebase Storage ou un lien URL pour l’image ou le fichier MP4.";
      }
      setCatalogStatus({
        type: "error",
        message: reason,
      });
      setCatalogPopup({
        open: true,
        status: "error",
        title: isEditingExisting
          ? "Échec de la mise à jour"
          : "Échec de la création du produit",
        message: reason,
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSeedStaticCatalogToDb = async () => {
    setCatalogStatus(null);
    setSavingProduct(true);
    try {
      let count = 0;
      for (const sec of CATALOG_SECTIONS) {
        for (const item of sec.items) {
          const numericPrice = parsePriceInt(item.price);
          await setDoc(doc(db, "products", item.id), {
            id: item.id,
            title: item.title,
            categories: item.categories.map(String),
            description: item.description,
            duration: item.duration,
            image: item.image,
            price: numericPrice,
            priceDisplay: item.price,
            priceNote: item.priceNote,
            requiresAccount: item.requiresAccount ?? true,
            sectionNumber: sec.number,
            sectionTitle: sec.title || sec.highlightGold || "",
            tag: item.tag,
            universe: item.universe,
            updatedAt: serverTimestamp(),
          });
          count++;
        }
      }
      setCatalogStatus({
        type: "success",
        message: `${count} produits du catalogue initial ont été importés dans Firestore.`,
      });
    } catch (err: any) {
      setCatalogStatus({
        type: "error",
        message: err?.message || "Erreur lors de l'importation du catalogue.",
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const showAdminBanner = (type: "success" | "error", message: string) => {
    setAdminActionBanner({ type, message });
    window.setTimeout(() => setAdminActionBanner(null), 5000);
  };

  const handleCreateUserAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!newUserFullName.trim() || !newUserEmail.trim() || newUserPassword.length < 6) {
      showAdminBanner(
        "error",
        "Veuillez renseigner un nom, un e-mail valide et un mot de passe (6 caractères minimum)."
      );
      return;
    }

    if ((newUserRole === "admin" || newUserRole === "superadmin") && !isSuperAdmin) {
      showAdminBanner(
        "error",
        "Seul un Super Administrateur peut créer un compte admin ou superadmin."
      );
      return;
    }

    setCreatingUser(true);
    try {
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        newUserEmail.trim(),
        newUserPassword
      );
      await updateProfile(cred.user, { displayName: newUserFullName.trim() });

      const roles: AccountRole[] =
        newUserRole === "superadmin"
          ? ["superadmin", "admin", "entreprise", "particulier"]
          : newUserRole === "admin"
          ? ["admin", "entreprise", "particulier"]
          : [newUserRole];

      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        role: newUserRole,
        roles,
        fullName: newUserFullName.trim(),
        email: newUserEmail.trim(),
        phone: newUserPhone.trim(),
        companyName: newUserRole === "entreprise" ? newUserCompany.trim() : "",
        siret: newUserRole === "entreprise" ? newUserSiret.replace(/\s+/g, "") : "",
        approvalStatus: "approved",
        createdAt: serverTimestamp(),
      });

      await signOut(secondaryAuth);

      setNewUserFullName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserPhone("");
      setNewUserCompany("");
      setNewUserSiret("");
      setNewUserRole("particulier");
      setShowAddUserForm(false);
      showAdminBanner("success", "Le nouveau compte utilisateur a bien été créé.");
    } catch (err: any) {
      showAdminBanner(
        "error",
        err?.message || "Impossible de créer ce compte utilisateur."
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUserRole = async (targetUser: Record<string, any>, nextRole: AccountRole) => {
    if (!isSuperAdmin) {
      showAdminBanner("error", "Seul le Super Administrateur peut modifier les rôles.");
      return;
    }
    if (String(targetUser.id) === user?.uid && nextRole !== "superadmin") {
      showAdminBanner(
        "error",
        "Vous ne pouvez pas retirer votre propre rôle Super Administrateur."
      );
      return;
    }
    try {
      const roles: AccountRole[] =
        nextRole === "superadmin"
          ? ["superadmin", "admin", "entreprise", "particulier"]
          : nextRole === "admin"
          ? ["admin", "entreprise", "particulier"]
          : [nextRole];
      await updateDoc(doc(db, "users", String(targetUser.id)), {
        role: nextRole,
        roles,
        updatedAt: serverTimestamp(),
      });
      showAdminBanner(
        "success",
        `Rôle de ${targetUser.fullName || targetUser.email} mis à jour : ${nextRole}.`
      );
    } catch (err: any) {
      showAdminBanner("error", err?.message || "Impossible de modifier ce rôle.");
    }
  };

  const handleDeleteUserAccount = async (targetUser: Record<string, any>) => {
    if (!isSuperAdmin) {
      showAdminBanner("error", "Seul le Super Administrateur peut supprimer un compte.");
      return;
    }
    if (String(targetUser.id) === user?.uid) {
      showAdminBanner("error", "Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }
    if (
      !window.confirm(
        `Supprimer définitivement le compte de ${targetUser.fullName || targetUser.email} ?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, "users", String(targetUser.id)));
      showAdminBanner("success", "Compte utilisateur supprimé de la base.");
    } catch (err: any) {
      showAdminBanner("error", err?.message || "Impossible de supprimer ce compte.");
    }
  };

  const handleCreateManualOrder = async (e: FormEvent) => {
    e.preventDefault();
    const selectedProd = catalogProducts.find((p) => p.id === newOrderProductId);
    if (!selectedProd) {
      showAdminBanner("error", "Veuillez sélectionner un produit du catalogue.");
      return;
    }
    if (!newOrderCustomerEmail.trim()) {
      showAdminBanner("error", "Veuillez renseigner l’e-mail du client.");
      return;
    }

    setCreatingOrder(true);
    try {
      const refCode = `ADM-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const isIbook = selectedProd.categories.includes("ibooks");
      const qty = Math.max(1, parseInt(newOrderQty, 10) || 1);
      const amount = Math.max(0, parseFloat(newOrderAmount.replace(",", ".")) || 0);

      await addDoc(collection(db, "purchases"), {
        reference: refCode,
        userId: newOrderUserId || "manual",
        orderType: isIbook ? "ibook" : "particulier_rdv",
        customerName: newOrderCustomerName.trim() || "Client JoYu Science",
        customerEmail: newOrderCustomerEmail.trim(),
        productId: selectedProd.id,
        productTitle: selectedProd.title,
        quantity: qty,
        amount,
        paymentMethod: "manual_admin",
        downloadUrl: selectedProd.downloadUrl || "",
        downloadFileName: selectedProd.downloadFileName || "",
        createdAt: serverTimestamp(),
      });

      await sendPersonalizedEmails({
        kind: isIbook
          ? "digital_product"
          : detectNotificationKind({
              isEntreprise: selectedProd.universe === "entreprises",
              categories: selectedProd.categories,
              title: selectedProd.title,
            }),
        recipient: {
          email: newOrderCustomerEmail.trim(),
          fullName: newOrderCustomerName.trim() || undefined,
        },
        offerTitle: selectedProd.title,
        bookingRef: refCode,
        quantity: qty,
        amountLabel: `${amount.toFixed(2).replace(".", ",")} € TTC`,
        accessUrl: selectedProd.downloadUrl || `${window.location.origin}/mon-espace`,
      }).catch((err) =>
        console.error("Erreur envoi e-mail commande manuelle:", err)
      );

      setShowAddOrderForm(false);
      setNewOrderUserId("");
      setNewOrderCustomerName("");
      setNewOrderCustomerEmail("");
      setNewOrderProductId("");
      setNewOrderQty("1");
      showAdminBanner(
        "success",
        `Commande ${refCode} ajoutée — visible immédiatement dans l’espace du client.`
      );
    } catch (err: any) {
      showAdminBanner("error", err?.message || "Impossible d’ajouter la commande.");
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleDeleteRecord = async (
    colName: "purchases" | "bookings" | "b2b_quotes",
    docId: string,
    label: string
  ) => {
    if (!isSuperAdmin) {
      showAdminBanner(
        "error",
        "La suppression définitive est réservée au Super Administrateur."
      );
      return;
    }
    if (!window.confirm(`Supprimer définitivement « ${label} » ?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, colName, docId));
      if (colName === "bookings") {
        await syncPublicBusyInterval({
          id: docId,
          startDate: toDateKey(new Date()),
          endDate: toDateKey(new Date()),
          allDay: false,
          status: "rejected",
          source: "admin",
        }).catch(() => {});
      }
      showAdminBanner("success", `Élément « ${label} » supprimé.`);
    } catch (err: any) {
      showAdminBanner("error", err?.message || "Suppression impossible.");
    }
  };

  const handleDeleteCatalogProduct = async (productId: string) => {
    if (!isSuperAdmin) {
      setCatalogStatus({
        type: "error",
        message: "La suppression d’un produit du catalogue est réservée au Super Administrateur.",
      });
      return;
    }
    if (!window.confirm(`Supprimer définitivement le produit « ${productId} » ?`)) {
      return;
    }
    setCatalogStatus(null);
    try {
      await deleteDoc(doc(db, "products", productId));
      if (selectedProductToEditId === productId) {
        loadProductIntoForm(null);
      }
      setCatalogStatus({
        type: "success",
        message: `Le produit « ${productId} » a bien été supprimé du catalogue.`,
      });
    } catch (err: any) {
      setCatalogStatus({
        type: "error",
        message: err?.message || "Impossible de supprimer ce produit.",
      });
    }
  };

  const toggleItemSelection = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = (
    allIds: string[],
    currentSelected: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (allIds.length === 0) return;
    const allSelected = allIds.every((id) => currentSelected.includes(id));
    setter(allSelected ? [] : allIds);
  };

  const handleBulkDeleteParticulierOrders = async () => {
    if (!isSuperAdmin) {
      showAdminBanner(
        "error",
        "La suppression définitive est réservée au Super Administrateur."
      );
      return;
    }
    const visibleKeys = new Set(
      particulierOrders.map((o) => `${o.collectionName}::${o.docId}`)
    );
    const targets = selectedParticulierOrderKeys.filter((k) =>
      visibleKeys.has(k)
    );
    if (targets.length === 0) return;

    if (
      !window.confirm(
        `Supprimer définitivement ${targets.length} commande(s) particulier sélectionnée(s) ?`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        targets.map(async (key) => {
          const [colName, docId] = key.split("::") as [
            "purchases" | "bookings",
            string
          ];
          await deleteDoc(doc(db, colName, docId));
          if (colName === "bookings") {
            await syncPublicBusyInterval({
              id: docId,
              startDate: toDateKey(new Date()),
              endDate: toDateKey(new Date()),
              allDay: false,
              status: "rejected",
              source: "admin",
            }).catch(() => {});
          }
        })
      );
      const deletedCount = results.filter((r) => r.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      setSelectedParticulierOrderKeys([]);
      if (failedCount === 0) {
        showAdminBanner(
          "success",
          `${deletedCount} commande(s) particulier supprimée(s).`
        );
      } else {
        showAdminBanner(
          "error",
          `${deletedCount} supprimée(s), ${failedCount} échec(s).`
        );
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeleteQuotes = async () => {
    if (!isSuperAdmin) {
      showAdminBanner(
        "error",
        "La suppression définitive est réservée au Super Administrateur."
      );
      return;
    }
    const visibleIds = new Set(filteredQuotes.map((q) => String(q.id)));
    const targets = selectedQuoteIds.filter((id) => visibleIds.has(id));
    if (targets.length === 0) return;

    if (
      !window.confirm(
        `Supprimer définitivement ${targets.length} devis entreprise sélectionné(s) ?`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        targets.map((docId) => deleteDoc(doc(db, "b2b_quotes", docId)))
      );
      const deletedCount = results.filter((r) => r.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      setSelectedQuoteIds([]);
      if (failedCount === 0) {
        showAdminBanner(
          "success",
          `${deletedCount} devis entreprise supprimé(s).`
        );
      } else {
        showAdminBanner(
          "error",
          `${deletedCount} supprimé(s), ${failedCount} échec(s).`
        );
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeleteIbookOrders = async () => {
    if (!isSuperAdmin) {
      showAdminBanner(
        "error",
        "La suppression définitive est réservée au Super Administrateur."
      );
      return;
    }
    const visibleIds = new Set(ibookOrders.map((p) => String(p.id)));
    const targets = selectedIbookOrderIds.filter((id) => visibleIds.has(id));
    if (targets.length === 0) return;

    if (
      !window.confirm(
        `Supprimer définitivement ${targets.length} commande(s) iBook sélectionnée(s) ?`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        targets.map((docId) => deleteDoc(doc(db, "purchases", docId)))
      );
      const deletedCount = results.filter((r) => r.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      setSelectedIbookOrderIds([]);
      if (failedCount === 0) {
        showAdminBanner(
          "success",
          `${deletedCount} commande(s) iBook supprimée(s).`
        );
      } else {
        showAdminBanner(
          "error",
          `${deletedCount} supprimée(s), ${failedCount} échec(s).`
        );
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeleteUsers = async () => {
    if (!isSuperAdmin) {
      showAdminBanner(
        "error",
        "Seul le Super Administrateur peut supprimer des comptes."
      );
      return;
    }
    const deletableIds = new Set(
      filteredUsers
        .filter((u) => String(u.id) !== user?.uid)
        .map((u) => String(u.id))
    );
    const targets = selectedUserIds.filter((id) => deletableIds.has(id));
    if (targets.length === 0) return;

    if (
      !window.confirm(
        `Supprimer définitivement ${targets.length} compte(s) utilisateur sélectionné(s) ?`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        targets.map((docId) => deleteDoc(doc(db, "users", docId)))
      );
      const deletedCount = results.filter((r) => r.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      setSelectedUserIds([]);
      if (failedCount === 0) {
        showAdminBanner(
          "success",
          `${deletedCount} compte(s) utilisateur supprimé(s).`
        );
      } else {
        showAdminBanner(
          "error",
          `${deletedCount} compte(s) supprimé(s), ${failedCount} échec(s).`
        );
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeleteCatalogProducts = async () => {
    if (!isSuperAdmin) {
      setCatalogStatus({
        type: "error",
        message:
          "La suppression de produits du catalogue est réservée au Super Administrateur.",
      });
      return;
    }
    const visibleIds = new Set(catalogProducts.map((p) => p.id));
    const targets = selectedProductIds.filter((id) => visibleIds.has(id));
    if (targets.length === 0) return;

    if (
      !window.confirm(
        `Supprimer définitivement ${targets.length} produit(s) sélectionné(s) du catalogue ?`
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    setCatalogStatus(null);
    try {
      const results = await Promise.allSettled(
        targets.map((productId) => deleteDoc(doc(db, "products", productId)))
      );
      const deletedCount = results.filter((r) => r.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      if (targets.includes(selectedProductToEditId)) {
        loadProductIntoForm(null);
      }
      setSelectedProductIds([]);
      setCatalogStatus({
        type: failedCount === 0 ? "success" : "error",
        message:
          failedCount === 0
            ? `${deletedCount} produit(s) supprimé(s) du catalogue.`
            : `${deletedCount} produit(s) supprimé(s), ${failedCount} échec(s).`,
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div>
      {/* POPUP SUCCÈS / ERREUR CRÉATION & MISE À JOUR PRODUIT */}
      {catalogPopup.open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#dfd9ca] rounded-[24px] max-w-[480px] w-full p-6 sm:p-8 shadow-2xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setCatalogPopup((prev) => ({ ...prev, open: false }))}
              aria-label="Fermer"
              className="w-9 h-9 rounded-full bg-[#fbf9f4] hover:bg-[#efeae0] text-[#141f1b] inline-flex items-center justify-center absolute top-4 right-4 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5 pr-8">
              <span
                className={`w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                  catalogPopup.status === "success"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {catalogPopup.status === "success" ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <AlertCircle className="w-6 h-6" />
                )}
              </span>
              <h3
                className={`font-heading text-xl sm:text-2xl font-bold ${
                  catalogPopup.status === "success" ? "text-[#0f4a38]" : "text-red-800"
                }`}
              >
                {catalogPopup.title}
              </h3>
            </div>

            <p className="text-sm text-[#2f3b37] leading-relaxed">
              {catalogPopup.message}
            </p>

            {catalogPopup.details && catalogPopup.details.length > 0 && (
              <ul
                className={`rounded-xl p-3.5 text-xs space-y-1.5 list-disc pl-6 ${
                  catalogPopup.status === "success"
                    ? "bg-[#f7f4ec] text-[#0f4a38]"
                    : "bg-red-50 text-red-800"
                }`}
              >
                {catalogPopup.details.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setCatalogPopup((prev) => ({ ...prev, open: false }))}
                className={`px-6 py-2.5 rounded-full text-sm font-bold text-white cursor-pointer ${
                  catalogPopup.status === "success"
                    ? "bg-[#0f4a38] hover:bg-[#093124]"
                    : "bg-red-700 hover:bg-red-800"
                }`}
              >
                {catalogPopup.status === "success" ? "Parfait" : "Corriger"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BANNIÈRE ADMIN */}
      <section className="bg-gradient-to-br from-[#0f4a38] to-[#093124] text-white py-12 border-b border-[#b89961]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase text-[#e5cf9e] mb-2 flex-wrap">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSuperAdmin ? "Super Administrateur (Tous les droits)" : "Administrateur"} •{" "}
                {user?.email || profile?.email || ADMIN_EMAIL}
              </span>
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-white">
              Suivi des commandes, devis, RDV, clients &amp; catalogue
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white/10 border border-[#e5cf9e]/30 rounded-2xl px-4 py-2.5">
              <strong className="block font-heading text-xl text-[#e5cf9e]">
                {totalOrdersCount}
              </strong>
              <span className="text-[11px] text-white/85">Commandes</span>
            </div>
            <div className="bg-white/10 border border-[#e5cf9e]/30 rounded-2xl px-4 py-2.5">
              <strong className="block font-heading text-xl text-[#e5cf9e]">
                {bookings.length}
              </strong>
              <span className="text-[11px] text-white/85">RDV</span>
            </div>
            <div className="bg-white/10 border border-[#e5cf9e]/30 rounded-2xl px-4 py-2.5">
              <strong className="block font-heading text-xl text-[#e5cf9e]">
                {catalogProducts.length}
              </strong>
              <span className="text-[11px] text-white/85">Produits DB</span>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-10 pb-24">
        {adminActionBanner && (
          <div
            className={`mb-6 p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2.5 ${
              adminActionBanner.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-red-50 border-red-300 text-red-800"
            }`}
          >
            {adminActionBanner.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0" />
            )}
            <span>{adminActionBanner.message}</span>
          </div>
        )}

        {/* Onglets principaux */}
        <div className="flex flex-wrap gap-2.5 mb-6">
          <button
            type="button"
            onClick={() => setTab("agenda")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "agenda"
                ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <Calendar className="w-4 h-4 text-[#e5cf9e]" />
            Agenda &amp; Disponibilités
          </button>

          <button
            type="button"
            onClick={() => setTab("bookings")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "bookings"
                ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Rendez-vous &amp; Devis à valider ({bookings.length})
          </button>

          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "orders"
                ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Commandes ({totalOrdersCount})
          </button>

          <button
            type="button"
            onClick={() => setTab("approvals")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "approvals"
                ? "bg-[#452e57] text-white border-[#452e57]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Validations Entreprises sans SIRET
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#e5cf9e] text-[#141f1b] text-xs font-bold">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("clients")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "clients"
                ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <Users className="w-4 h-4" />
            Clients &amp; E-mails ({usersList.length})
          </button>

          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 border cursor-pointer ${
              tab === "catalog"
                ? "bg-[#9e7d43] text-white border-[#9e7d43]"
                : "bg-white text-[#141f1b] border-[#dfd9ca]"
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            Catalogue Produits ({catalogProducts.length})
          </button>
        </div>

        {/* BARRE DE RECHERCHE & FILTRES */}
        {tab !== "catalog" && tab !== "approvals" && tab !== "agenda" && (
          <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-4 mb-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#52605b] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par client, e-mail, entreprise, SIRET ou prestation..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#dfd9ca] bg-white text-xs sm:text-sm focus:outline-none focus:border-[#0f4a38]"
              />
            </div>

            {tab === "orders" && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Filter className="w-4 h-4 text-[#9e7d43] mr-1 hidden sm:inline" />
                {(
                  [
                    { key: "all", label: "Toutes" },
                    { key: "particuliers", label: "Particuliers" },
                    { key: "entreprises", label: "Entreprises & Devis" },
                    { key: "ibooks", label: "iBooks" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setOrderCategoryFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      orderCategoryFilter === f.key
                        ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                        : "bg-white text-[#141f1b] border-[#dfd9ca]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {tab === "bookings" && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { key: "all", label: "Tous les RDV" },
                    { key: "particulier", label: "Particuliers" },
                    { key: "entreprise", label: "Entreprises" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setBookingTypeFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      bookingTypeFilter === f.key
                        ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                        : "bg-white text-[#141f1b] border-[#dfd9ca]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {tab === "clients" && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { key: "all", label: "Tous les profils" },
                    { key: "particulier", label: "Particuliers" },
                    { key: "entreprise", label: "Entreprises" },
                    { key: "admin", label: "Admins & Superadmins" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setClientRoleFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      clientRoleFilter === f.key
                        ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                        : "bg-white text-[#141f1b] border-[#dfd9ca]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ONGLET 0 : AGENDA & DISPONIBILITÉS EN AUTONOMIE */}
        {tab === "agenda" && (
          <AdminCalendarManager
            bookings={bookings}
            isSuperAdmin={isSuperAdmin}
            onBookingDecision={handleBookingDecision}
          />
        )}

        {/* ONGLET 1 : COMMANDES SÉPARÉES */}
        {tab === "orders" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#52605b]">
                {isSuperAdmin
                  ? "Droits Super Administrateur : ajout et suppression de commandes activés."
                  : "Droits Administrateur : ajout de commande activé (suppression réservée au Super Administrateur)."}
              </p>
              <button
                type="button"
                onClick={() => setShowAddOrderForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {showAddOrderForm ? "Fermer le formulaire" : "Ajouter une commande"}
              </button>
            </div>

            {showAddOrderForm && (
              <form
                onSubmit={handleCreateManualOrder}
                className="bg-white border-2 border-[#b89961] rounded-2xl p-6 shadow-xs space-y-4"
              >
                <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                  Ajouter une commande manuelle (visible dans l’espace client)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Sélectionner un client existant
                    </label>
                    <select
                      value={newOrderUserId}
                      onChange={(e) => {
                        const uid = e.target.value;
                        setNewOrderUserId(uid);
                        const found = usersList.find((u) => String(u.id) === uid);
                        if (found) {
                          setNewOrderCustomerName(String(found.fullName || ""));
                          setNewOrderCustomerEmail(String(found.email || ""));
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    >
                      <option value="">-- Saisie libre ou choisir un compte --</option>
                      {usersList.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName || u.email} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Nom du client *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex. Camille Moreau"
                      value={newOrderCustomerName}
                      onChange={(e) => setNewOrderCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      E-mail du client *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="client@exemple.fr"
                      value={newOrderCustomerEmail}
                      onChange={(e) => setNewOrderCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Produit / iBook du catalogue *
                    </label>
                    <select
                      required
                      value={newOrderProductId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setNewOrderProductId(pid);
                        const found = catalogProducts.find((p) => p.id === pid);
                        if (found) {
                          setNewOrderAmount(String(found.price || 0));
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    >
                      <option value="">-- Choisir un produit --</option>
                      {catalogProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.priceDisplay})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Montant TTC (€) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={newOrderAmount}
                      onChange={(e) => setNewOrderAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Quantité</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={newOrderQty}
                      onChange={(e) => setNewOrderQty(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddOrderForm(false)}
                    className="px-4 py-2 rounded-full border border-[#dfd9ca] text-xs font-bold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingOrder}
                    className="px-5 py-2 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
                  >
                    {creatingOrder ? "Enregistrement..." : "Valider la commande →"}
                  </button>
                </div>
              </form>
            )}

            {(orderCategoryFilter === "all" || orderCategoryFilter === "particuliers") && (() => {
              const allPartKeys = particulierOrders.map(
                (o) => `${o.collectionName}::${o.docId}`
              );
              const selectedPartCount = allPartKeys.filter((k) =>
                selectedParticulierOrderKeys.includes(k)
              ).length;
              const allPartSelected =
                allPartKeys.length > 0 &&
                selectedPartCount === allPartKeys.length;

              return (
              <div className="bg-white border border-[#dfd9ca] rounded-2xl overflow-x-auto shadow-xs">
                <div className="p-4 bg-[#f7f4ec] border-b border-[#dfd9ca] font-heading font-bold text-[#0f4a38] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4.5 h-4.5 text-[#9e7d43]" />
                    <span>Commandes Particuliers ({particulierOrders.length})</span>
                  </div>
                  {isSuperAdmin && selectedPartCount > 0 && (
                    <div className="flex items-center gap-2 font-sans text-xs">
                      <span className="text-[#52605b] font-semibold">
                        {selectedPartCount} sélectionnée(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedParticulierOrderKeys([])}
                        className="px-2.5 py-1 rounded-full border border-[#dfd9ca] bg-white hover:bg-[#fbf9f4] text-[#52605b] font-semibold cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        disabled={bulkDeleting}
                        onClick={handleBulkDeleteParticulierOrders}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer ({selectedPartCount})
                      </button>
                    </div>
                  )}
                </div>
                {particulierOrders.length === 0 ? (
                  <p className="p-5 text-sm text-[#52605b]">Aucune commande particulier trouvée.</p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#fbf9f4] border-b border-[#dfd9ca] font-bold">
                      <tr>
                        {isSuperAdmin && (
                          <th className="p-4 w-10">
                            <input
                              type="checkbox"
                              aria-label="Tout sélectionner (Commandes Particuliers)"
                              checked={allPartSelected}
                              onChange={() =>
                                toggleSelectAll(
                                  allPartKeys,
                                  selectedParticulierOrderKeys,
                                  setSelectedParticulierOrderKeys
                                )
                              }
                              className="w-4 h-4 accent-[#0f4a38] cursor-pointer"
                            />
                          </th>
                        )}
                        <th className="p-4">Date</th>
                        <th className="p-4">Prestation</th>
                        <th className="p-4">Client</th>
                        <th className="p-4">E-mail &amp; Téléphone</th>
                        <th className="p-4">Montant TTC</th>
                        <th className="p-4">Statut</th>
                        {isSuperAdmin && <th className="p-4">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfd9ca]">
                      {particulierOrders.map((o) => {
                        const rowKey = `${o.collectionName}::${o.docId}`;
                        const isChecked =
                          selectedParticulierOrderKeys.includes(rowKey);
                        return (
                        <tr key={o.id} className={isChecked ? "bg-red-50/40" : ""}>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <input
                                type="checkbox"
                                aria-label={`Sélectionner ${o.title}`}
                                checked={isChecked}
                                onChange={() =>
                                  toggleItemSelection(
                                    rowKey,
                                    setSelectedParticulierOrderKeys
                                  )
                                }
                                className="w-4 h-4 accent-[#0f4a38] cursor-pointer"
                              />
                            </td>
                          )}
                          <td className="p-4 text-[#52605b] whitespace-nowrap">
                            {formatAdminOrderDate(o.createdAt)}
                          </td>
                          <td className="p-4 font-bold text-[#141f1b]">{o.title}</td>
                          <td className="p-4">{o.clientName}</td>
                          <td className="p-4 text-[#52605b]">
                            {o.email} {o.phone ? `• ${o.phone}` : ""}
                          </td>
                          <td className="p-4 font-bold text-[#0f4a38]">
                            {o.amount.toFixed(2).replace(".", ",")} € TTC
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#f7f4ec] text-[#0f4a38]">
                              {o.status}
                            </span>
                          </td>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteRecord(o.collectionName, o.docId, o.title)
                                }
                                title="Supprimer cette commande"
                                className="p-2 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              );
            })()}

            {(orderCategoryFilter === "all" || orderCategoryFilter === "entreprises") && (() => {
              const allQuoteIds = filteredQuotes.map((q) => String(q.id));
              const selectedQuotesCount = allQuoteIds.filter((id) =>
                selectedQuoteIds.includes(id)
              ).length;
              const allQuotesSelected =
                allQuoteIds.length > 0 &&
                selectedQuotesCount === allQuoteIds.length;

              return (
              <div className="bg-white border border-[#dfd9ca] rounded-2xl overflow-x-auto shadow-xs">
                <div className="p-4 bg-[#f3edf7] border-b border-[#dfd9ca] font-heading font-bold text-[#452e57] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4.5 h-4.5" />
                    <span>Commandes Entreprises &amp; Devis ({filteredQuotes.length})</span>
                  </div>
                  {isSuperAdmin && selectedQuotesCount > 0 && (
                    <div className="flex items-center gap-2 font-sans text-xs">
                      <span className="text-[#452e57] font-semibold">
                        {selectedQuotesCount} sélectionné(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedQuoteIds([])}
                        className="px-2.5 py-1 rounded-full border border-[#dfd9ca] bg-white hover:bg-[#fbf9fc] text-[#52605b] font-semibold cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        disabled={bulkDeleting}
                        onClick={handleBulkDeleteQuotes}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer ({selectedQuotesCount})
                      </button>
                    </div>
                  )}
                </div>
                {filteredQuotes.length === 0 ? (
                  <p className="p-5 text-sm text-[#52605b]">Aucune commande ou devis entreprise trouvé.</p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#fbf9fc] border-b border-[#dfd9ca] font-bold">
                      <tr>
                        {isSuperAdmin && (
                          <th className="p-4 w-10">
                            <input
                              type="checkbox"
                              aria-label="Tout sélectionner (Devis Entreprises)"
                              checked={allQuotesSelected}
                              onChange={() =>
                                toggleSelectAll(
                                  allQuoteIds,
                                  selectedQuoteIds,
                                  setSelectedQuoteIds
                                )
                              }
                              className="w-4 h-4 accent-[#452e57] cursor-pointer"
                            />
                          </th>
                        )}
                        <th className="p-4">Date</th>
                        <th className="p-4">Réf. Devis</th>
                        <th className="p-4">Entreprise &amp; Contact</th>
                        <th className="p-4">Prestation &amp; Dates envisagées</th>
                        <th className="p-4">Participants &amp; Besoins</th>
                        <th className="p-4">Statut</th>
                        {isSuperAdmin && <th className="p-4">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfd9ca]">
                      {filteredQuotes.map((q) => {
                        const qId = String(q.id);
                        const isChecked = selectedQuoteIds.includes(qId);
                        return (
                        <tr key={q.id} className={isChecked ? "bg-red-50/40" : ""}>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <input
                                type="checkbox"
                                aria-label={`Sélectionner devis ${q.quoteNumber || q.companyName}`}
                                checked={isChecked}
                                onChange={() =>
                                  toggleItemSelection(qId, setSelectedQuoteIds)
                                }
                                className="w-4 h-4 accent-[#452e57] cursor-pointer"
                              />
                            </td>
                          )}
                          <td className="p-4 text-[#52605b] whitespace-nowrap">
                            {formatAdminOrderDate(q.createdAt)}
                          </td>
                          <td className="p-4 font-bold text-[#452e57]">{q.quoteNumber}</td>
                          <td className="p-4">
                            <strong>{q.companyName}</strong>
                            {q.siret && (
                              <span className="block text-xs text-[#52605b]">SIRET : {q.siret}</span>
                            )}
                            <span className="block text-xs text-[#141f1b] mt-0.5">
                              {q.contactName || `${q.orderer?.firstName || ""} ${q.orderer?.lastName || ""}`.trim()}
                            </span>
                            <span className="block text-xs text-[#452e57] font-semibold">
                              {q.orderer?.email}
                              {q.orderer?.phone ? ` • ${q.orderer.phone}` : ""}
                            </span>
                          </td>
                          <td className="p-4 text-xs">
                            <strong className="block text-sm text-[#141f1b]">
                              {q.items?.[0]?.title || "Sur mesure"}
                            </strong>
                            <span className="block text-[#52605b] mt-0.5">
                              {q.slotLabel || "Dates à convenir"}
                            </span>
                            <span className="block font-bold text-[#0f4a38] mt-0.5">
                              {q.estimatedTotalHT > 0 ? `${q.estimatedTotalHT} € HT (indicatif)` : "Sur devis"}
                            </span>
                          </td>
                          <td className="p-4 text-xs max-w-[300px]">
                            <strong className="block text-[#452e57] mb-1">
                              {q.participantsCount || (q.participants || []).length || 1} participant(s)
                            </strong>
                            {q.objectivesMessage && (
                              <p className="text-[#2f3b37] bg-[#fbf9fc] border-l-2 border-l-[#452e57] pl-2.5 py-1 rounded-r-lg whitespace-pre-line">
                                {q.objectivesMessage}
                              </p>
                            )}
                            {(q.participants || []).map((p: any, idx: number) => (
                              <div key={idx}>
                                • <strong>{p.firstName} {p.lastName}</strong> ({p.email})
                              </div>
                            ))}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                q.status === "accepted" || q.status === "confirmed"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : q.status === "rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {q.status === "accepted" || q.status === "confirmed"
                                ? "Accepté"
                                : q.status === "rejected"
                                ? "Refusé"
                                : "En attente"}
                            </span>
                          </td>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteRecord(
                                    "b2b_quotes",
                                    String(q.id),
                                    `Devis ${q.quoteNumber || q.companyName}`
                                  )
                                }
                                title="Supprimer ce devis"
                                className="p-2 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              );
            })()}

            {(orderCategoryFilter === "all" || orderCategoryFilter === "ibooks") && (() => {
              const allIbookIds = ibookOrders.map((p) => String(p.id));
              const selectedIbooksCount = allIbookIds.filter((id) =>
                selectedIbookOrderIds.includes(id)
              ).length;
              const allIbooksSelected =
                allIbookIds.length > 0 &&
                selectedIbooksCount === allIbookIds.length;

              return (
              <div className="bg-white border border-[#dfd9ca] rounded-2xl overflow-x-auto shadow-xs">
                <div className="p-4 bg-[#fbf6ea] border-b border-[#dfd9ca] font-heading font-bold text-[#9e7d43] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4.5 h-4.5" />
                    <span>Commandes iBooks &amp; Guides Numériques ({ibookOrders.length})</span>
                  </div>
                  {isSuperAdmin && selectedIbooksCount > 0 && (
                    <div className="flex items-center gap-2 font-sans text-xs">
                      <span className="text-[#9e7d43] font-semibold">
                        {selectedIbooksCount} sélectionnée(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedIbookOrderIds([])}
                        className="px-2.5 py-1 rounded-full border border-[#dfd9ca] bg-white hover:bg-[#fbf9f4] text-[#52605b] font-semibold cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        disabled={bulkDeleting}
                        onClick={handleBulkDeleteIbookOrders}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer ({selectedIbooksCount})
                      </button>
                    </div>
                  )}
                </div>
                {ibookOrders.length === 0 ? (
                  <p className="p-5 text-sm text-[#52605b]">Aucune commande d’iBook trouvée.</p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#fbf9f4] border-b border-[#dfd9ca] font-bold">
                      <tr>
                        {isSuperAdmin && (
                          <th className="p-4 w-10">
                            <input
                              type="checkbox"
                              aria-label="Tout sélectionner (Commandes iBooks)"
                              checked={allIbooksSelected}
                              onChange={() =>
                                toggleSelectAll(
                                  allIbookIds,
                                  selectedIbookOrderIds,
                                  setSelectedIbookOrderIds
                                )
                              }
                              className="w-4 h-4 accent-[#0f4a38] cursor-pointer"
                            />
                          </th>
                        )}
                        <th className="p-4">Date</th>
                        <th className="p-4">iBook / Guide</th>
                        <th className="p-4">Acheteur</th>
                        <th className="p-4">E-mail de livraison</th>
                        <th className="p-4">Montant TTC</th>
                        {isSuperAdmin && <th className="p-4">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfd9ca]">
                      {ibookOrders.map((p) => {
                        const pId = String(p.id);
                        const isChecked = selectedIbookOrderIds.includes(pId);
                        return (
                        <tr key={p.id} className={isChecked ? "bg-red-50/40" : ""}>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <input
                                type="checkbox"
                                aria-label={`Sélectionner ${p.productTitle}`}
                                checked={isChecked}
                                onChange={() =>
                                  toggleItemSelection(
                                    pId,
                                    setSelectedIbookOrderIds
                                  )
                                }
                                className="w-4 h-4 accent-[#0f4a38] cursor-pointer"
                              />
                            </td>
                          )}
                          <td className="p-4 text-[#52605b] whitespace-nowrap">
                            {formatAdminOrderDate(p.createdAt)}
                          </td>
                          <td className="p-4 font-bold">{p.productTitle}</td>
                          <td className="p-4">{p.customerName}</td>
                          <td className="p-4 text-[#52605b]">{p.customerEmail}</td>
                          <td className="p-4 font-bold text-[#0f4a38]">
                            {Number(p.amount || 0).toFixed(2).replace(".", ",")} € TTC
                          </td>
                          {isSuperAdmin && (
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteRecord(
                                    "purchases",
                                    String(p.id),
                                    String(p.productTitle || "Commande iBook")
                                  )
                                }
                                title="Supprimer cette commande"
                                className="p-2 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              );
            })()}
          </div>
        )}

        {/* ONGLET 2 : RENDEZ-VOUS & DEVIS AVEC ACCEPTATION / REFUS SYNCHRONISÉE AU CALENDRIER */}
        {tab === "bookings" && (
          <div className="bg-white border border-[#dfd9ca] rounded-2xl overflow-x-auto shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f7f4ec] border-b border-[#dfd9ca] text-[#0f4a38] font-bold">
                <tr>
                  <th className="p-4">Prestation &amp; Besoins</th>
                  <th className="p-4">Horaire client vs Bloqué agenda</th>
                  <th className="p-4">Client / Entreprise</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4">Actions calendrier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd9ca]">
                {filteredBookings.map((b) => {
                  const isAccepted =
                    b.status === "accepted" || b.status === "confirmed";
                  const isRejected = b.status === "rejected";
                  const isB2B =
                    b.paymentMethod === "devis_b2b" ||
                    b.bookingType === "entreprise" ||
                    Boolean(b.siret);
                  const editRow = b2bDateEdits[b.id] || {
                    start: String(b.dateKey || ""),
                    end: String(b.endDateKey || b.dateKey || ""),
                  };

                  return (
                    <tr key={b.id}>
                      <td className="p-4 max-w-[290px]">
                        <strong className="text-[#141f1b] block">
                          {b.offerTitle}
                        </strong>
                        {b.participantsCount && (
                          <span className="text-xs font-semibold text-[#452e57] block">
                            {b.participantsCount} participant(s)
                            {b.durationFormat ? ` • ${b.durationFormat}` : ""}
                          </span>
                        )}
                        {b.objectivesMessage && (
                          <p className="mt-1 text-xs text-[#52605b] bg-[#fbf9fc] border-l-2 border-l-[#452e57] pl-2 py-1 rounded-r">
                            {b.objectivesMessage}
                          </p>
                        )}
                      </td>
                      <td className="p-4 text-xs">
                        <strong className="block text-[#0f4a38]">
                          {b.slotLabel || "Dates flexibles"}
                        </strong>
                        {b.clientStartTime && b.clientEndTime && !b.allDay && (
                          <span className="block text-[#52605b] mt-0.5">
                            Client : {b.clientStartTime}–{b.clientEndTime}
                          </span>
                        )}
                        {b.blockedStartTime && b.blockedEndTime && !b.allDay && (
                          <span className="block text-[#9e7d43] font-semibold">
                            Bloqué agenda : {b.blockedStartTime}–{b.blockedEndTime}
                          </span>
                        )}
                        {isB2B && !isAccepted && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <input
                              type="date"
                              value={editRow.start}
                              onChange={(e) => {
                                const val = e.target.value;
                                setB2bDateEdits((prev) => ({
                                  ...prev,
                                  [b.id]: {
                                    start: val,
                                    end:
                                      editRow.end && editRow.end >= val
                                        ? editRow.end
                                        : val,
                                  },
                                }));
                              }}
                              className="px-2 py-1 border border-[#dfd9ca] rounded-lg bg-white text-[11px]"
                              title="Date de début à bloquer"
                            />
                            <span>au</span>
                            <input
                              type="date"
                              min={editRow.start}
                              value={editRow.end}
                              onChange={(e) =>
                                setB2bDateEdits((prev) => ({
                                  ...prev,
                                  [b.id]: {
                                    start: editRow.start || e.target.value,
                                    end: e.target.value,
                                  },
                                }))
                              }
                              className="px-2 py-1 border border-[#dfd9ca] rounded-lg bg-white text-[11px]"
                              title="Date de fin à bloquer"
                            />
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <strong>{b.customerName}</strong>
                        {b.companyName && (
                          <span className="block text-xs font-bold text-[#452e57]">
                            {b.companyName}
                          </span>
                        )}
                        <span className="block text-xs text-[#52605b]">
                          {b.customerEmail}
                          {b.customerPhone ? ` • ${b.customerPhone}` : ""}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            isAccepted
                              ? "bg-emerald-100 text-emerald-800"
                              : isRejected
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {isAccepted
                            ? "Accepté (Bloqué)"
                            : isRejected
                            ? "Refusé (Libre)"
                            : "En attente"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {!isAccepted && (
                            <button
                              type="button"
                              onClick={() =>
                                handleBookingDecision(
                                  b,
                                  "accepted",
                                  isB2B && editRow.start
                                    ? {
                                        startDateKey: editRow.start,
                                        endDateKey: editRow.end || editRow.start,
                                        allDay: b.durationFormat !== "Demi-journée",
                                      }
                                    : undefined
                                )
                              }
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Accepter
                            </button>
                          )}
                          {!isRejected && (
                            <button
                              type="button"
                              onClick={() => handleBookingDecision(b, "rejected")}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white hover:bg-red-50 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              Refuser
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ONGLET 3 : VALIDATION ENTREPRISES SANS SIRET */}
        {tab === "approvals" && (
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-semibold text-[#452e57]">
              Demandes d’inscription Entreprise sans SIRET
            </h2>

            {requests.length === 0 ? (
              <p className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-6 text-sm text-[#52605b]">
                Aucune demande d’inscription sans SIRET pour le moment.
              </p>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white border border-[#dfd9ca] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-heading text-lg font-bold text-[#452e57]">
                        {req.companyName}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          req.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : req.status === "rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {req.status === "approved"
                          ? "Acceptée"
                          : req.status === "rejected"
                          ? "Refusée"
                          : "En attente"}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#141f1b]">
                      Contact : <strong>{req.fullName}</strong> • {req.email} • {req.phone}
                    </p>
                    <blockquote className="mt-2 bg-[#fbf9fc] border-l-3 border-l-[#452e57] px-3.5 py-2 rounded-r-xl text-xs sm:text-sm text-[#2f3b37] italic">
                      « {req.message} »
                    </blockquote>
                  </div>

                  {req.status === "pending" && (
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, req.userId, "approved")}
                        className="inline-flex items-center gap-1.5 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Accepter
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, req.userId, "rejected")}
                        className="inline-flex items-center gap-1.5 bg-white hover:bg-red-50 text-red-700 border border-red-200 font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        Refuser
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ONGLET 4 : CLIENTS, ADMINS & COMPTES */}
        {tab === "clients" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#52605b]">
                {isSuperAdmin
                  ? "Super Administrateur : vous pouvez créer des comptes (y compris admin / superadmin), modifier les rôles et supprimer des comptes."
                  : "Administrateur : vous pouvez créer des comptes Particulier / Entreprise. La gestion des rôles admin/superadmin et les suppressions sont réservées au Super Administrateur."}
              </p>
              <button
                type="button"
                onClick={() => setShowAddUserForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {showAddUserForm ? "Fermer le formulaire" : "Ajouter un compte"}
              </button>
            </div>

            {showAddUserForm && (
              <form
                onSubmit={handleCreateUserAccount}
                className="bg-white border-2 border-[#b89961] rounded-2xl p-6 shadow-xs space-y-4"
              >
                <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                  Créer un nouveau compte utilisateur
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Rôle &amp; droits *
                    </label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as AccountRole)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    >
                      <option value="particulier">Particulier (Client)</option>
                      <option value="entreprise">Entreprise (B2B)</option>
                      {isSuperAdmin && (
                        <>
                          <option value="admin">Admin (Accès administration)</option>
                          <option value="superadmin">Superadmin (Tous les droits)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Nom &amp; Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex. Camille Moreau"
                      value={newUserFullName}
                      onChange={(e) => setNewUserFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Adresse e-mail *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="utilisateur@domaine.fr"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Mot de passe initial (6 car. min) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      placeholder="+262 692 00 00 00"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  {newUserRole === "entreprise" && (
                    <>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Nom de l’entreprise
                        </label>
                        <input
                          type="text"
                          placeholder="Société SAS"
                          value={newUserCompany}
                          onChange={(e) => setNewUserCompany(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          SIRET (14 chiffres)
                        </label>
                        <input
                          type="text"
                          maxLength={17}
                          placeholder="123 456 789 00012"
                          value={newUserSiret}
                          onChange={(e) => setNewUserSiret(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddUserForm(false)}
                    className="px-4 py-2 rounded-full border border-[#dfd9ca] text-xs font-bold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="px-5 py-2 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white text-xs font-bold cursor-pointer"
                  >
                    {creatingUser ? "Création..." : "Créer le compte →"}
                  </button>
                </div>
              </form>
            )}

            {(() => {
              const deletableUserIds = filteredUsers
                .filter((u) => String(u.id) !== user?.uid)
                .map((u) => String(u.id));
              const selectedUsersCount = deletableUserIds.filter((id) =>
                selectedUserIds.includes(id)
              ).length;
              const allUsersSelected =
                deletableUserIds.length > 0 &&
                selectedUsersCount === deletableUserIds.length;

              return (
            <div className="bg-white border border-[#dfd9ca] rounded-2xl overflow-x-auto shadow-xs">
              {isSuperAdmin && selectedUsersCount > 0 && (
                <div className="px-4 py-3 bg-red-50/80 border-b border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-red-900">
                    {selectedUsersCount} compte(s) sélectionné(s)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      className="px-3 py-1 rounded-full border border-red-200 bg-white hover:bg-red-50 text-red-900 font-semibold cursor-pointer"
                    >
                      Tout désélectionner
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={handleBulkDeleteUsers}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer la sélection ({selectedUsersCount})
                    </button>
                  </div>
                </div>
              )}
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f7f4ec] border-b border-[#dfd9ca] text-[#0f4a38] font-bold">
                  <tr>
                    {isSuperAdmin && (
                      <th className="p-4 w-10">
                        <input
                          type="checkbox"
                          aria-label="Tout sélectionner (Comptes)"
                          checked={allUsersSelected}
                          disabled={deletableUserIds.length === 0}
                          onChange={() =>
                            toggleSelectAll(
                              deletableUserIds,
                              selectedUserIds,
                              setSelectedUserIds
                            )
                          }
                          className="w-4 h-4 accent-[#0f4a38] cursor-pointer disabled:opacity-40"
                        />
                      </th>
                    )}
                    <th className="p-4">Rôle &amp; Droits</th>
                    <th className="p-4">Nom / Entreprise</th>
                    <th className="p-4">E-mail &amp; Téléphone</th>
                    <th className="p-4">SIRET</th>
                    <th className="p-4">Statut</th>
                    {isSuperAdmin && <th className="p-4">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd9ca]">
                  {filteredUsers.map((u) => {
                    const roleVal = (u.role || "particulier") as AccountRole;
                    const uId = String(u.id);
                    const isSelf = uId === user?.uid;
                    const isChecked = !isSelf && selectedUserIds.includes(uId);
                    return (
                      <tr key={u.id} className={isChecked ? "bg-red-50/40" : ""}>
                        {isSuperAdmin && (
                          <td className="p-4">
                            <input
                              type="checkbox"
                              aria-label={`Sélectionner ${u.fullName || u.email}`}
                              checked={isChecked}
                              disabled={isSelf}
                              onChange={() =>
                                toggleItemSelection(uId, setSelectedUserIds)
                              }
                              className="w-4 h-4 accent-[#0f4a38] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            />
                          </td>
                        )}
                        <td className="p-4">
                          {isSuperAdmin ? (
                            <select
                              value={roleVal}
                              disabled={isSelf}
                              onChange={(e) =>
                                handleUpdateUserRole(u, e.target.value as AccountRole)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#dfd9ca] bg-white text-xs font-bold disabled:opacity-60"
                            >
                              <option value="particulier">Particulier</option>
                              <option value="entreprise">Entreprise</option>
                              <option value="admin">Admin</option>
                              <option value="superadmin">Superadmin</option>
                            </select>
                          ) : (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                roleVal === "superadmin"
                                  ? "bg-[#9e7d43] text-white"
                                  : roleVal === "admin"
                                  ? "bg-[#0f4a38] text-white"
                                  : roleVal === "entreprise"
                                  ? "bg-[#f3edf7] text-[#452e57]"
                                  : "bg-[#f7f4ec] text-[#0f4a38]"
                              }`}
                            >
                              {roleVal === "superadmin"
                                ? "Superadmin"
                                : roleVal === "admin"
                                ? "Admin"
                                : roleVal === "entreprise"
                                ? "Entreprise"
                                : "Particulier"}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <strong>{u.fullName}</strong>
                          {u.companyName && (
                            <span className="block text-xs text-[#452e57] font-semibold">
                              {u.companyName}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[#9e7d43]" />
                            {u.email}
                          </span>
                          <span className="block text-xs text-[#52605b]">{u.phone}</span>
                        </td>
                        <td className="p-4 text-xs">{u.siret || "—"}</td>
                        <td className="p-4 text-xs font-bold">
                          {u.approvalStatus === "pending"
                            ? "En attente"
                            : u.approvalStatus === "rejected"
                            ? "Refusé"
                            : "Actif"}
                        </td>
                        {isSuperAdmin && (
                          <td className="p-4">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDeleteUserAccount(u)}
                              title={
                                isSelf
                                  ? "Impossible de supprimer votre propre compte"
                                  : "Supprimer ce compte"
                              }
                              className="p-2 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
              );
            })()}
          </div>
        )}

        {/* ONGLET 5 : GESTION DU CATALOGUE + RÈGLES DES CATÉGORIES À CÔTÉ */}
        {tab === "catalog" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.85fr] gap-8 items-start">
              {/* FORMULAIRE D'AJOUT / MODIFICATION */}
              <form
                ref={catalogFormRef}
                onSubmit={handleAddOrUpdateCatalogProduct}
                noValidate
                className="bg-white border border-[#dfd9ca] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4 scroll-mt-24"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd9ca] pb-3">
                  <h2 className="font-heading text-xl font-bold text-[#0f4a38]">
                    {selectedProductToEditId === "__new__"
                      ? "Créer un nouveau produit ou service"
                      : `Modifier : ${prodTitle || selectedProductToEditId}`}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadProductIntoForm(null, false)}
                      className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#0f4a38] text-white hover:bg-[#093124] cursor-pointer"
                    >
                      + Nouveau produit
                    </button>
                    <button
                      type="button"
                      onClick={handleSeedStaticCatalogToDb}
                      disabled={savingProduct}
                      className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#f7f4ec] border border-[#b89961] text-[#0f4a38] hover:bg-[#efe9da] cursor-pointer"
                    >
                      Importer catalogue initial
                    </button>
                  </div>
                </div>

                {/* Message de confirmation ou d'erreur */}
                {catalogStatus && (
                  <div
                    className={`p-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-start gap-2.5 ${
                      catalogStatus.type === "success"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                        : "bg-red-50 border-red-300 text-red-800"
                    }`}
                  >
                    {catalogStatus.type === "success" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                    )}
                    <span>{catalogStatus.message}</span>
                  </div>
                )}

                {/* Sélecteur d'un produit existant */}
                <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-xl p-3.5">
                  <label className="block text-xs font-bold text-[#0f4a38] mb-1.5">
                    Modifier un produit déjà enregistré (ou créer un nouveau)
                  </label>
                  <select
                    value={selectedProductToEditId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__new__") {
                        loadProductIntoForm(null, true);
                      } else {
                        const found = catalogProducts.find((item) => item.id === val) || null;
                        loadProductIntoForm(found, true);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white focus:outline-none focus:border-[#0f4a38]"
                  >
                    <option value="__new__">+ Créer un nouveau produit</option>
                    {catalogProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.priceDisplay})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Nom du produit / service *{" "}
                      <span className="font-normal text-[#52605b]">(title)</span>
                    </label>
                    <input
                      ref={prodTitleInputRef}
                      type="text"
                      required
                      placeholder="Ex. iBook 70 Clés Healthy Joy Food®"
                      value={prodTitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProdTitle(val);
                        if (selectedProductToEditId === "__new__") {
                          setProdId(slugifyProductId(val));
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Identifiant court *{" "}
                      <span className="font-normal text-[#52605b]">(id)</span>
                    </label>
                    <div className="space-y-1.5">
                      {selectedProductToEditId === "__new__" && (
                        <select
                          value={
                            SHORT_ID_PRESETS.some((p) => p.value === prodId)
                              ? prodId
                              : "__auto__"
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "__auto__") {
                              setProdId(slugifyProductId(prodTitle));
                            } else {
                              setProdId(val);
                            }
                          }}
                          className="w-full px-3 py-2 border border-[#dfd9ca] rounded-xl text-xs bg-[#fbf9f4]"
                        >
                          {SHORT_ID_PRESETS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        type="text"
                        required
                        disabled={selectedProductToEditId !== "__new__"}
                        placeholder="Ex. ibook-joy-food"
                        value={prodId}
                        onChange={(e) => setProdId(slugifyProductId(e.target.value))}
                        className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-sm font-mono disabled:bg-[#f7f4ec] disabled:text-[#52605b]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Prix en chiffres (€) *{" "}
                      <span className="font-normal text-[#52605b]">(price)</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      placeholder="29.96"
                      value={prodPrice}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setProdPrice(raw);
                        const num = parseFloat(raw.replace(",", "."));
                        if (!Number.isNaN(num)) {
                          setProdPriceDisplay(
                            num === 0
                              ? "Sur devis"
                              : `${num.toFixed(num % 1 === 0 ? 0 : 2).replace(".", ",")} €`
                          );
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Prix affiché à l’écran *{" "}
                      <span className="font-normal text-[#52605b]">(priceDisplay)</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="29,96 € ou Sur devis"
                      value={prodPriceDisplay}
                      onChange={(e) => setProdPriceDisplay(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Précision tarif / durée{" "}
                      <span className="font-normal text-[#52605b]">(priceNote)</span>
                    </label>
                    <select
                      value={
                        PRICE_NOTE_PRESETS.includes(prodPriceNote)
                          ? prodPriceNote
                          : "__custom__"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "__custom__") {
                          setProdPriceNote(e.target.value);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white mb-1.5"
                    >
                      {PRICE_NOTE_PRESETS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value="__custom__">Autre (personnalisé ci-dessous)</option>
                    </select>
                    <input
                      type="text"
                      placeholder="TTC • 1 h*"
                      value={prodPriceNote}
                      onChange={(e) => setProdPriceNote(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#dfd9ca] rounded-lg text-xs bg-[#fbf9f4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Durée indicative{" "}
                      <span className="font-normal text-[#52605b]">(duration)</span>
                    </label>
                    <select
                      value={
                        DURATION_PRESETS.includes(prodDuration)
                          ? prodDuration
                          : "__custom__"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "__custom__") {
                          setProdDuration(e.target.value);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white mb-1.5"
                    >
                      {DURATION_PRESETS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value="__custom__">Autre (personnalisé ci-dessous)</option>
                    </select>
                    <input
                      type="text"
                      placeholder="1 h*"
                      value={prodDuration}
                      onChange={(e) => setProdDuration(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#dfd9ca] rounded-lg text-xs bg-[#fbf9f4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Étiquette courte{" "}
                      <span className="font-normal text-[#52605b]">(tag)</span>
                    </label>
                    <select
                      value={
                        TAG_PRESETS.includes(prodTag) ? prodTag : "__custom__"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "__custom__") {
                          setProdTag(e.target.value);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white mb-1.5"
                    >
                      {TAG_PRESETS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value="__custom__">Autre (personnalisé ci-dessous)</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Individuel • 1 h*"
                      value={prodTag}
                      onChange={(e) => setProdTag(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#dfd9ca] rounded-lg text-xs bg-[#fbf9f4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Public concerné{" "}
                      <span className="font-normal text-[#52605b]">(universe)</span>
                    </label>
                    <select
                      value={prodUniverse}
                      onChange={(e) => setProdUniverse(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    >
                      <option value="particuliers">Particuliers (particuliers)</option>
                      <option value="entreprises">Entreprises (entreprises)</option>
                      <option value="mixte">Les deux (mixte)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">
                      Section de la boutique (remplit automatiquement le numéro &amp; le titre)
                    </label>
                    <select
                      value={
                        SECTION_PRESETS.some((s) => s.number === prodSectionNumber)
                          ? prodSectionNumber
                          : "__custom__"
                      }
                      onChange={(e) => {
                        const match = SECTION_PRESETS.find(
                          (s) => s.number === e.target.value
                        );
                        if (match) {
                          setProdSectionNumber(match.number);
                          setProdSectionTitle(match.title);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    >
                      {SECTION_PRESETS.map((sec) => (
                        <option key={sec.number} value={sec.number}>
                          Section {sec.number} — {sec.title}
                        </option>
                      ))}
                      <option value="__custom__">
                        Section personnalisée ({prodSectionNumber} — {prodSectionTitle})
                      </option>
                    </select>
                  </div>
                </div>

                {/* MENU DÉROULANT À CHOIX MULTIPLE POUR LES CATÉGORIES */}
                <div className="relative space-y-2">
                  <label className="block text-xs font-bold mb-1">
                    Catégories (choix multiple possible) *{" "}
                    <span className="font-normal text-[#52605b]">(categories)</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setCategoryDropdownOpen((prev) => !prev)}
                    className="w-full px-4 py-3 border border-[#dfd9ca] hover:border-[#0f4a38] rounded-xl text-sm bg-white flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#141f1b]">
                      {selectedCategories.length > 0
                        ? `${selectedCategories.length} catégorie(s) sélectionnée(s) : ${selectedCategories.join(", ")}`
                        : "Choisir une ou plusieurs catégories..."}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#52605b] shrink-0 transition-transform ${
                        categoryDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {categoryDropdownOpen && (
                    <div className="border border-[#dfd9ca] rounded-2xl bg-white shadow-lg p-2.5 space-y-1">
                      {AVAILABLE_CATEGORIES.map((cat) => {
                        const checked = selectedCategories.includes(cat.value);
                        return (
                          <label
                            key={cat.value}
                            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm cursor-pointer transition-colors ${
                              checked ? "bg-[#f7f4ec] font-bold text-[#0f4a38]" : "hover:bg-[#fbf9f4]"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCategorySelection(cat.value)}
                                className="accent-[#0f4a38] w-4 h-4"
                              />
                              <span>{cat.label}</span>
                            </div>
                            <span className="text-[11px] font-mono text-[#52605b]">
                              {cat.value}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {selectedCategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedCategories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#f7f4ec] text-[#0f4a38] border border-[#b89961]"
                        >
                          <span>{cat}</span>
                          <button
                            type="button"
                            onClick={() => toggleCategorySelection(cat)}
                            className="hover:text-red-700 cursor-pointer"
                            aria-label={`Retirer ${cat}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Image locale OU lien URL */}
                <div className="space-y-2.5 bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-[#141f1b]">
                      Image du produit (fichier sur l’ordinateur ou lien internet) *{" "}
                      <span className="font-normal text-[#52605b]">(image)</span>
                    </label>
                    <div className="inline-flex rounded-full bg-white border border-[#dfd9ca] p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setImageSourceMode("local")}
                        className={`px-3 py-1 rounded-full cursor-pointer ${
                          imageSourceMode === "local"
                            ? "bg-[#0f4a38] text-white"
                            : "text-[#52605b]"
                        }`}
                      >
                        Fichier local
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageSourceMode("url")}
                        className={`px-3 py-1 rounded-full cursor-pointer ${
                          imageSourceMode === "url"
                            ? "bg-[#0f4a38] text-white"
                            : "text-[#52605b]"
                        }`}
                      >
                        Lien URL
                      </button>
                    </div>
                  </div>

                  {imageSourceMode === "local" ? (
                    <div className="space-y-2">
                      <input
                        type="file"
                        accept="image/*"
                        required={!prodImage}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setLocalFileName(file.name);
                          const dataUrl = await readLocalImageAsDataUrl(file);
                          setProdImage(dataUrl);
                        }}
                        className="w-full text-xs file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#0f4a38] file:text-white hover:file:bg-[#093124] cursor-pointer"
                      />
                      {localFileName && (
                        <p className="text-[11px] text-[#0f4a38] font-semibold">
                          Fichier sélectionné : {localFileName}
                        </p>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="https://images.unsplash.com/..."
                      value={prodImage}
                      onChange={(e) => {
                        setLocalFileName("");
                        setProdImage(e.target.value);
                      }}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                    />
                  )}

                  {prodImage && (
                    <div className="pt-1">
                      <img
                        src={prodImage}
                        alt="Aperçu du produit"
                        className="h-24 w-36 object-cover rounded-xl border border-[#dfd9ca]"
                      />
                    </div>
                  )}
                </div>

                {/* FICHIER TÉLÉCHARGEABLE POUR LES PRODUITS IBOOK */}
                {selectedCategories.includes("ibooks") && (
                  <div className="space-y-3 bg-[#f7f4ec] border-2 border-[#b89961] rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#0f4a38]">
                        <Upload className="w-4 h-4 text-[#9e7d43]" />
                        <span>
                          Fichier téléchargeable après achat (MP4, PDF, ePub, ZIP)
                        </span>
                      </label>
                      <div className="inline-flex rounded-full bg-white border border-[#dfd9ca] p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setIbookFileSourceMode("local")}
                          className={`px-3 py-1 rounded-full cursor-pointer ${
                            ibookFileSourceMode === "local"
                              ? "bg-[#0f4a38] text-white"
                              : "text-[#52605b]"
                          }`}
                        >
                          Importer un fichier
                        </button>
                        <button
                          type="button"
                          onClick={() => setIbookFileSourceMode("url")}
                          className={`px-3 py-1 rounded-full cursor-pointer ${
                            ibookFileSourceMode === "url"
                              ? "bg-[#0f4a38] text-white"
                              : "text-[#52605b]"
                          }`}
                        >
                          Lien direct (URL)
                        </button>
                      </div>
                    </div>

                    {ibookFileSourceMode === "local" ? (
                      <div className="space-y-2">
                        <input
                          ref={ibookFileInputRef}
                          type="file"
                          accept=".mp4,.pdf,.epub,.zip,.doc,.docx,video/mp4,application/pdf,application/epub+zip"
                          disabled={uploadingIbookFile}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setCatalogStatus(null);
                            setUploadingIbookFile(true);
                            setUploadIbookProgress(0);
                            try {
                              const safeId =
                                (prodId || prodTitle || "ibook")
                                  .trim()
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, "-") || "ibook";
                              const cleanFileName = file.name.replace(/[^\w.-]+/g, "_");
                              const isMp4 =
                                file.type === "video/mp4" ||
                                file.name.toLowerCase().endsWith(".mp4");
                              const contentType =
                                file.type || (isMp4 ? "video/mp4" : "application/pdf");

                              try {
                                const fileRef = storageRef(
                                  storage,
                                  `ibooks/${safeId}/${Date.now()}-${cleanFileName}`
                                );
                                const url = await new Promise<string>((resolve, reject) => {
                                  const task = uploadBytesResumable(fileRef, file, {
                                    contentType,
                                  });
                                  task.on(
                                    "state_changed",
                                    (snapshot) => {
                                      const pct = snapshot.totalBytes
                                        ? Math.round(
                                            (snapshot.bytesTransferred /
                                              snapshot.totalBytes) *
                                              100
                                          )
                                        : 0;
                                      setUploadIbookProgress(pct);
                                    },
                                    (err) => reject(err),
                                    async () => {
                                      try {
                                        const dlUrl = await getDownloadURL(
                                          task.snapshot.ref
                                        );
                                        resolve(dlUrl);
                                      } catch (dlErr) {
                                        reject(dlErr);
                                      }
                                    }
                                  );
                                });
                                setProdDownloadUrl(url);
                                setProdDownloadFileName(file.name);
                              } catch {
                                // Repli automatique vers le serveur backend (sans limite de 700 Ko — jusqu'à 100 Mo pour MP4 / PDF)
                                const uploaded = await uploadMediaFile(file);
                                setProdDownloadUrl(uploaded.url);
                                setProdDownloadFileName(uploaded.fileName);
                              }
                            } catch (err: unknown) {
                              setCatalogStatus({
                                type: "error",
                                message:
                                  err instanceof Error
                                    ? err.message
                                    : "Impossible d’importer le fichier iBook / MP4.",
                              });
                            } finally {
                              setUploadingIbookFile(false);
                              setUploadIbookProgress(0);
                            }
                          }}
                          className="w-full text-xs file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#0f4a38] file:text-white hover:file:bg-[#093124] cursor-pointer"
                        />
                        {uploadingIbookFile && (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#9e7d43]">
                              Téléversement du fichier en cours... ({uploadIbookProgress}%)
                            </p>
                            <div className="w-full h-2 rounded-full bg-[#e4ded0] overflow-hidden">
                              <div
                                className="h-full bg-[#0f4a38] transition-all"
                                style={{ width: `${uploadIbookProgress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="url"
                          placeholder="https://.../ma-video.mp4 ou mon-ibook.pdf"
                          value={prodDownloadUrl}
                          onChange={(e) => {
                            setProdDownloadUrl(e.target.value);
                            if (!prodDownloadFileName) {
                              const guessed = e.target.value.split("/").pop()?.split("?")[0] || "";
                              if (guessed) setProdDownloadFileName(guessed);
                            }
                          }}
                          className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Nom du fichier affiché au client (ex: formation-video.mp4 ou guide.pdf)"
                          value={prodDownloadFileName}
                          onChange={(e) => setProdDownloadFileName(e.target.value)}
                          className="w-full px-3.5 py-2 border border-[#dfd9ca] rounded-xl text-xs bg-white"
                        />
                      </div>
                    )}

                    {prodDownloadUrl && (
                      <div className="space-y-3 bg-white border border-[#dfd9ca] rounded-xl px-3.5 py-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-[#0f4a38] block truncate">
                              Fichier actuel : {prodDownloadFileName || "Document iBook / MP4"}
                            </span>
                            <span className="text-[11px] text-[#52605b] block truncate">
                              Sera immédiatement téléchargeable dans l’espace client après paiement.
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <a
                              href={prodDownloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={prodDownloadFileName || undefined}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f7f4ec] hover:bg-[#efe9da] text-[#0f4a38] font-bold border border-[#b89961]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Tester
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                setProdDownloadUrl("");
                                setProdDownloadFileName("");
                                if (ibookFileInputRef.current) {
                                  ibookFileInputRef.current.value = "";
                                }
                                if (selectedProductToEditId !== "__new__") {
                                  try {
                                    await updateDoc(
                                      doc(db, "products", selectedProductToEditId),
                                      {
                                        downloadUrl: "",
                                        downloadFileName: "",
                                        updatedAt: serverTimestamp(),
                                      }
                                    );
                                    setCatalogStatus({
                                      type: "success",
                                      message:
                                        "Le fichier précédent a bien été retiré de ce produit.",
                                    });
                                  } catch {
                                    // Sera retiré lors du clic sur Enregistrer
                                  }
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 font-bold border border-red-200 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Retirer le fichier
                            </button>
                          </div>
                        </div>

                        {(prodDownloadFileName.toLowerCase().endsWith(".mp4") ||
                          prodDownloadUrl.toLowerCase().includes(".mp4") ||
                          prodDownloadUrl.startsWith("data:video/mp4")) && (
                          <video
                            src={prodDownloadUrl}
                            controls
                            className="w-full max-h-48 rounded-lg border border-[#dfd9ca] bg-black"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Description courte *{" "}
                    <span className="font-normal text-[#52605b]">(description)</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Décrivez simplement ce que contient cette offre..."
                    value={prodDescription}
                    onChange={(e) => setProdDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodRequiresAccount}
                    onChange={(e) => setProdRequiresAccount(e.target.checked)}
                    className="accent-[#0f4a38]"
                  />
                  <span>
                    Exiger une connexion compte client pour réserver{" "}
                    <span className="font-normal text-[#52605b]">(requiresAccount)</span>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={savingProduct || uploadingIbookFile}
                  className="w-full bg-[#0f4a38] hover:bg-[#093124] disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-full border border-[#b89961] shadow-md cursor-pointer"
                >
                  {uploadingIbookFile
                    ? `Téléversement du fichier en cours (${uploadIbookProgress}%)...`
                    : savingProduct
                    ? "Enregistrement..."
                    : selectedProductToEditId === "__new__"
                    ? "Ajouter le produit au catalogue →"
                    : "Enregistrer les modifications →"}
                </button>
              </form>

              {/* SECTION À CÔTÉ : EXPLICATION DES RÈGLES DES CATÉGORIES */}
              <aside className="bg-[#fbf9f4] border-2 border-[#b89961] rounded-2xl p-6 shadow-sm space-y-5 lg:sticky lg:top-[104px]">
                <div className="flex items-center gap-2.5 border-b border-[#dfd9ca] pb-3.5">
                  <span className="w-9 h-9 rounded-xl bg-[#0f4a38] text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
                    <Info className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-widest text-[#9e7d43]">
                      Guide pratique
                    </span>
                    <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                      Règles des catégories
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-[#2f3b37] leading-relaxed">
                  Vous pouvez cocher <strong>plusieurs catégories</strong> pour un même produit. Chaque catégorie détermine où l’offre apparaît et comment elle se comporte :
                </p>

                <ul className="space-y-3">
                  {AVAILABLE_CATEGORIES.map((cat) => (
                    <li
                      key={cat.value}
                      className="bg-white border border-[#dfd9ca] rounded-xl p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[#0f4a38]">{cat.label}</strong>
                        <code className="text-[11px] bg-[#f7f4ec] px-2 py-0.5 rounded text-[#9e7d43]">
                          {cat.value}
                        </code>
                      </div>
                      <p className="text-[#52605b] leading-relaxed">{cat.rule}</p>
                    </li>
                  ))}
                </ul>

                <div className="bg-[#f3edf7] border border-[#452e57]/25 rounded-xl p-3.5 text-xs text-[#141f1b] space-y-1">
                  <strong className="text-[#452e57] block">Bon à savoir :</strong>
                  <p className="leading-relaxed">
                    Si un produit contient <strong>entreprises</strong>, il propose l’ajout de participants et l’envoi de devis B2B. S’il est destiné aux <strong>particuliers</strong>, il passe par la réservation et le paiement classique.
                  </p>
                </div>
              </aside>
            </div>

            {/* LISTE DES PRODUITS ENREGISTRÉS EN BASE (MODIFIER / SUPPRIMER) */}
            {(() => {
              const allProdIds = catalogProducts.map((p) => p.id);
              const selectedProdCount = allProdIds.filter((id) =>
                selectedProductIds.includes(id)
              ).length;
              const allProdSelected =
                allProdIds.length > 0 &&
                selectedProdCount === allProdIds.length;

              return (
            <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {isSuperAdmin && catalogProducts.length > 0 && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#52605b] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allProdSelected}
                        onChange={() =>
                          toggleSelectAll(
                            allProdIds,
                            selectedProductIds,
                            setSelectedProductIds
                          )
                        }
                        className="w-4 h-4 accent-[#0f4a38] cursor-pointer"
                      />
                      <span>Tout sélectionner</span>
                    </label>
                  )}
                  <h3 className="font-heading text-lg font-bold text-[#0f4a38]">
                    Produits enregistrés dans la base de données ({catalogProducts.length})
                  </h3>
                </div>

                {isSuperAdmin && selectedProdCount > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#52605b]">
                      {selectedProdCount} sélectionné(s)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedProductIds([])}
                      className="px-3 py-1 rounded-full border border-[#dfd9ca] bg-white hover:bg-[#fbf9f4] text-[#52605b] font-semibold cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={handleBulkDeleteCatalogProducts}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer ({selectedProdCount})
                    </button>
                  </div>
                )}
              </div>

              {catalogProducts.length === 0 ? (
                <p className="text-xs text-[#52605b]">
                  Aucun produit dans la base pour l’instant. Créez-en un ci-dessus ou cliquez sur « Importer catalogue initial ».
                </p>
              ) : (
                <ul className="divide-y divide-[#dfd9ca]">
                  {catalogProducts.map((p) => {
                    const isChecked = selectedProductIds.includes(p.id);
                    return (
                    <li
                      key={p.id}
                      className={`py-3.5 px-2 -mx-2 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors ${
                        isChecked ? "bg-red-50/50" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isSuperAdmin && (
                          <input
                            type="checkbox"
                            aria-label={`Sélectionner ${p.title}`}
                            checked={isChecked}
                            onChange={() =>
                              toggleItemSelection(p.id, setSelectedProductIds)
                            }
                            className="w-4 h-4 mt-1 accent-[#0f4a38] cursor-pointer shrink-0"
                          />
                        )}
                        <div className="space-y-1">
                          <strong className="text-sm text-[#141f1b] block">{p.title}</strong>
                          <span className="text-[#52605b] block">
                            Prix affiché : <strong>{p.priceDisplay}</strong> ({p.price} €) • Public :{" "}
                            <strong>{p.universe}</strong> • Identifiant : <code>{p.id}</code>
                          </span>
                          <span className="text-[#9e7d43] block">
                            Catégories : [{p.categories.join(", ")}] • Section : {p.sectionNumber} (
                            {p.sectionTitle})
                          </span>
                          {p.categories.includes("ibooks") && (
                            <span
                              className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                p.downloadUrl
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-amber-50 text-amber-900 border border-amber-200"
                              }`}
                            >
                              {p.downloadUrl
                                ? `Fichier iBook joint : ${p.downloadFileName || "Prêt au téléchargement"}`
                                : "Aucun fichier iBook joint"}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadProductIntoForm(p, true)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#f7f4ec] hover:bg-[#efe9da] text-[#0f4a38] border border-[#b89961] cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCatalogProduct(p.id)}
                          title={`Supprimer ${p.title}`}
                          className="p-2 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                    );
                  })}
                </ul>
              )}
            </div>
              );
            })()}
          </div>
        )}
      </section>
    </div>
  );
}