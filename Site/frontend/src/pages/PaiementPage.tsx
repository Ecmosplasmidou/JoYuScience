import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  UserCheck,
  Lock,
  Sparkles,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  MailCheck,
  ArrowLeft,
  Building2,
  Users,
  Trash2,
} from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem } from "../context/CartContext";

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
  price: number;
  slotLabel: string;
  slotIso: string;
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

const DRAFT_STORAGE_KEY = "joyu_checkout_draft_v1";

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

export function PaiementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const offerParam = searchParams.get("offer");
  const { user, profile, loading } = useAuth();
  const { items: cartItems, updateQuantity, removeItem, clearCart } = useCart();

  const [draft, setDraft] = useState<CheckoutDraft | null>(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Quantité pour l'élément issu du draft (réservation) ou d'un lien direct ?offer=...
  const [draftQty, setDraftQty] = useState(1);
  const [directOfferQty, setDirectOfferQty] = useState(1);
  const [directOfferRemoved, setDirectOfferRemoved] = useState(false);

  const [directEmail, setDirectEmail] = useState("");
  const [payMethod, setPayMethod] = useState<"cb" | "paypal">("cb");
  const [upsellSelected, setUpsellSelected] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [quoteRef, setQuoteRef] = useState<string | null>(null);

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
  const summaryItems: Array<CartItem & { source: "draft" | "cart" | "direct" }> = useMemo(() => {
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
      const isAutres = offerParam.toLowerCase().includes("autres");
      const directId = isAutres ? "autres-ibooks" : "ibook-joy-food";
      if (!cartItems.some((c) => c.id === directId)) {
        list.push({
          id: directId,
          title: offerParam,
          price: isAutres ? 19.97 : 29.96,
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
  }, [draft, draftQty, hasDirectOffer, offerParam, directOfferQty, cartItems, isEntreprise]);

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
    summaryItems[0]?.id === "ibook-joy-food" ? UPSELL_AUTRES_IBOOKS : UPSELL_IBOOK_JOYFOOD;

  const baseAmount = Number(
    summaryItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
  const upsellAmount = upsellSelected && !isEntreprise ? activeUpsell.price : 0;
  const totalAmount = Number((baseAmount + upsellAmount).toFixed(2));

  const recipientEmail = isEntreprise
    ? draft?.ordererEmail || ""
    : isParticulier
    ? draft?.email || ""
    : directEmail;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isBlockedByAuth || summaryItems.length === 0) return;
    setSubmitting(true);

    try {
      if (isEntreprise && draft && user) {
        const refCode = `DEV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await addDoc(collection(db, "b2b_quotes"), {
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
          slotLabel: draft.slotLabel,
          status: "quote_sent",
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, "bookings"), {
          userId: user.uid,
          customerName: `${draft.ordererFirstName || ""} ${draft.ordererLastName || ""}`.trim(),
          customerEmail: draft.ordererEmail,
          customerPhone: draft.ordererPhone,
          companyName: draft.companyName,
          siret: draft.siret,
          participantsCount: draft.participants?.length || 1,
          offerId: draft.offerId,
          offerTitle: `${draft.offerTitle} (${draft.companyName})`,
          dateISO: draft.slotIso,
          slotLabel: draft.slotLabel,
          amount: totalAmount,
          paymentMethod: "devis_b2b",
          status: "quote_sent",
          createdAt: serverTimestamp(),
        });

        setQuoteRef(refCode);
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraft(null);
      } else if (isParticulier && draft && user) {
        const customerFullName = `${draft.firstName || ""} ${draft.lastName || ""}`.trim();

        await addDoc(collection(db, "bookings"), {
          userId: user.uid,
          participantFirstName: draft.firstName,
          participantLastName: draft.lastName,
          customerName: customerFullName,
          customerEmail: draft.email,
          customerPhone: draft.phone,
          participants: draft.participants || [],
          offerId: draft.offerId,
          offerTitle: draft.offerTitle,
          dateISO: draft.slotIso,
          slotLabel: draft.slotLabel,
          amount: totalAmount,
          paymentMethod: payMethod,
          status: "confirmed",
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, "purchases"), {
          userId: user.uid,
          orderType: "particulier_rdv",
          customerName: customerFullName || "Client Particulier",
          customerEmail: draft.email || "",
          customerPhone: draft.phone || "",
          productId: draft.offerId,
          productTitle: `${draft.offerTitle} (${draft.slotLabel})`,
          quantity: draftQty,
          amount: totalAmount,
          paymentMethod: payMethod,
          createdAt: serverTimestamp(),
        });

        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraft(null);
      } else {
        for (const item of summaryItems) {
          await addDoc(collection(db, "purchases"), {
            userId: user ? user.uid : "guest",
            orderType: "ibook",
            customerName: profile?.fullName || "Client JoYu Science",
            customerEmail: directEmail.trim(),
            productId: item.id,
            productTitle: item.title,
            quantity: item.quantity,
            amount: Number((item.price * item.quantity).toFixed(2)),
            downloadUrl: "/boutique",
            createdAt: serverTimestamp(),
          });
        }
      }

      if (upsellSelected) {
        await addDoc(collection(db, "purchases"), {
          userId: user ? user.uid : "guest",
          orderType: "ibook",
          customerName: profile?.fullName || "Client JoYu Science",
          customerEmail: recipientEmail.trim(),
          productId: activeUpsell.id,
          productTitle: `${activeUpsell.title} ${activeUpsell.highlightGold || ""}`.trim(),
          quantity: 1,
          amount: activeUpsell.price,
          downloadUrl: "/boutique",
          createdAt: serverTimestamp(),
        });
      }

      if (cartItems.length > 0) {
        await clearCart();
      }

      setUpsellSelected(false);
      setConfirmed(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-14 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2.5">
            {isEntreprise
              ? "Validation Entreprise & Envoi de Devis"
              : "Étape Finale • Règlement Sécurisé"}
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            Page de{" "}
            <span className="text-[#9e7d43]">
              {isEntreprise ? "validation & devis" : "paiement"}
            </span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="w-full text-[#141f1b] text-base md:text-lg">
            {isEntreprise
              ? "Vérifiez le récapitulatif de votre demande, les coordonnées du commanditaire et la liste des participants avant d’envoyer le devis."
              : "Ajustez les quantités si besoin, renseignez vos coordonnées bancaires et finalisez votre commande en toute sécurité."}
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-12 pb-24">
        {user && (
          <div className="mb-8 bg-[#fbf9f4] border border-[#b89961] rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm">
              <UserCheck className="w-5 h-5 text-[#0f4a38] shrink-0" />
              <span>
                Connecté en tant que <strong>{profile?.fullName || user.email}</strong>.
              </span>
            </div>
            <Link to="/mon-espace" className="text-xs font-bold text-[#0f4a38] hover:underline shrink-0">
              Mon espace &rarr;
            </Link>
          </div>
        )}

        {summaryItems.length === 0 && !confirmed ? (
          <div className="bg-white border border-[#dfd9ca] rounded-[24px] p-10 text-center max-w-[540px] mx-auto space-y-4">
            <p className="font-heading text-xl font-semibold text-[#0f4a38]">
              Aucune commande en cours de paiement
            </p>
            <p className="text-sm text-[#52605b]">
              Votre sélection est vide. Choisissez une prestation ou un guide numérique depuis notre boutique.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/boutique"
                className="bg-[#0f4a38] text-white font-bold text-xs px-6 py-3 rounded-full border border-[#b89961]"
              >
                Retourner à la boutique &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.1fr] gap-9 items-start">
            {/* COLONNE 1 : RÉCAPITULATIF AVEC + / - / SUPPRIMER */}
            <div className="bg-gradient-to-br from-[#fdfcf9] to-[#f7f4ec] border border-[#dfd9ca] rounded-[22px] p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-semibold text-[#0f4a38]">
                  Récapitulatif de votre sélection
                </h2>
                {(isParticulier || isEntreprise) && (
                  <Link
                    to="/reservation"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0f4a38] hover:text-[#9e7d43] underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Modifier les infos
                  </Link>
                )}
              </div>

              <div className="bg-white border border-[#dfd9ca] rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0f4a38] inline-flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-[#9e7d43]" />
                  Articles &amp; Prestations
                </div>

                <ul className="divide-y divide-[#dfd9ca]">
                  {summaryItems.map((item) => (
                    <li
                      key={`${item.source}-${item.id}`}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-[#141f1b] block">
                          {item.title}
                        </span>
                        {item.slot && (
                          <span className="block text-xs text-[#52605b]">
                            Créneau : {item.slot}
                          </span>
                        )}
                        <span className="block text-xs text-[#9e7d43] font-semibold">
                          {item.price > 0
                            ? `${item.price.toFixed(2).replace(".", ",")} € / unité`
                            : "Sur devis"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {/* Contrôles + et - */}
                        <div className="inline-flex items-center border border-[#dfd9ca] rounded-full bg-[#fbf9f4]">
                          <button
                            type="button"
                            onClick={() => handleItemDelta(item, -1)}
                            aria-label="Diminuer la quantité"
                            className="p-1.5 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleItemDelta(item, 1)}
                            aria-label="Augmenter la quantité"
                            className="p-1.5 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-bold text-[#0f4a38] min-w-[74px] text-right">
                          {item.price > 0
                            ? `${(item.price * item.quantity).toFixed(2).replace(".", ",")} €`
                            : "Sur devis"}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item)}
                          aria-label={`Supprimer ${item.title}`}
                          title="Supprimer ce produit"
                          className="p-1.5 rounded-full text-[#52605b] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {isParticulier && draft && (
                <div className="bg-white border border-[#dfd9ca] rounded-2xl p-4 text-xs sm:text-sm space-y-2">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#9e7d43]">
                    Coordonnées du réservataire
                  </span>
                  <p className="font-bold text-[#141f1b]">
                    {draft.firstName} {draft.lastName}
                  </p>
                  <p className="text-[#52605b]">
                    {draft.email} • {draft.phone}
                  </p>
                  {draft.participants && draft.participants.length > 0 && (
                    <div className="pt-2 border-t border-[#dfd9ca]">
                      <span className="text-xs font-bold text-[#0f4a38] block mb-1">
                        Participants supplémentaires ({draft.participants.length}) :
                      </span>
                      <ul className="space-y-1 text-xs text-[#2f3b37]">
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
                  <div className="bg-white border border-[#452e57]/30 rounded-2xl p-4 text-xs sm:text-sm space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#452e57] mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      Commanditaire (destinataire du devis)
                    </span>
                    <p className="font-bold text-[#141f1b]">
                      {draft.companyName} — SIRET : {draft.siret}
                    </p>
                    <p className="text-[#141f1b]">
                      {draft.ordererFirstName} {draft.ordererLastName}
                    </p>
                    <p className="font-semibold text-[#452e57]">{draft.ordererEmail}</p>
                    <p className="text-[#52605b]">{draft.ordererPhone}</p>
                  </div>

                  <div className="bg-white border border-[#dfd9ca] rounded-2xl p-4 text-xs sm:text-sm space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#452e57]">
                      <Users className="w-3.5 h-3.5" />
                      Participants ({draft.participants?.length || 0})
                    </span>
                    <ul className="divide-y divide-[#dfd9ca]">
                      {(draft.participants || []).map((p, idx) => (
                        <li key={idx} className="py-1.5 text-xs">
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

              <div className="border-t border-[#dfd9ca] pt-4 flex justify-between items-baseline">
                <div>
                  <span className="block font-bold text-sm">
                    {isEntreprise ? "Estimation HT" : "Total TTC à régler"}
                  </span>
                  {upsellSelected && !isEntreprise && (
                    <span className="block text-[11px] text-[#0f4a38] font-semibold">
                      Incluant {activeUpsell.title} {activeUpsell.highlightGold || ""}
                    </span>
                  )}
                </div>
                <span className="font-heading text-3xl font-semibold text-[#0f4a38]">
                  {totalAmount > 0 ? `${totalAmount.toFixed(2).replace(".", ",")} €` : "Sur devis"}
                </span>
              </div>
            </div>

            {/* COLONNE 2 : RÈGLEMENT / DEVIS + UPSELL + VALIDATION */}
            <div className="bg-white border border-[#dfd9ca] rounded-[22px] p-6 sm:p-8 shadow-sm">
              {isBlockedByAuth ? (
                <div className="py-6 text-center space-y-5">
                  <span className="w-13 h-13 rounded-2xl bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="font-heading text-2xl font-semibold text-[#0f4a38]">
                      Connexion requise pour finaliser
                    </h2>
                    <p className="text-sm text-[#2f3b37] max-w-[420px] mx-auto mt-2">
                      Connectez-vous ou créez votre compte client pour confirmer cette prestation.
                    </p>
                  </div>
                  <Link
                    to={`/connexion?redirect=${encodeURIComponent("/paiement")}`}
                    className="inline-flex items-center justify-center bg-[#0f4a38] text-white font-bold text-sm px-7 py-3.5 rounded-full border border-[#b89961]"
                  >
                    Se connecter / Créer un compte &rarr;
                  </Link>
                </div>
              ) : isEntreprise ? (
                <div className="space-y-6">
                  <h2 className="font-heading text-xl font-semibold text-[#452e57]">
                    Finalisation &amp; Envoi du Devis
                  </h2>

                  <div className="bg-[#fbf9fc] border border-[#dfd9ca] rounded-2xl p-4 text-xs sm:text-sm text-[#141f1b] leading-relaxed">
                    Le devis détaillé ainsi que les prochains e-mails de suivi seront envoyés{" "}
                    <strong>uniquement à l’adresse du commanditaire</strong> :{" "}
                    <strong className="text-[#452e57]">{draft?.ordererEmail}</strong>.
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || confirmed}
                    className="w-full inline-flex items-center justify-center bg-[#452e57] hover:bg-[#311f3f] disabled:opacity-60 text-white font-bold text-sm px-8 py-4 rounded-full border border-[#b89961] shadow-lg transition-all cursor-pointer"
                  >
                    {submitting
                      ? "Envoi du devis en cours..."
                      : confirmed
                      ? "Devis envoyé par e-mail ✓"
                      : "Confirmer et envoyer le devis par e-mail →"}
                  </button>

                  {confirmed && (
                    <div className="p-5 rounded-2xl bg-[#f3edf7] border-2 border-[#452e57] text-sm flex items-start gap-3.5">
                      <MailCheck className="w-6 h-6 text-[#452e57] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <strong className="block text-[#452e57] text-base">
                          Devis {quoteRef} envoyé !
                        </strong>
                        <p className="text-[#141f1b]">
                          Un e-mail contenant votre devis et la confirmation d’inscription a bien été envoyé à l’adresse souhaitée :{" "}
                          <strong className="underline">{recipientEmail}</strong>.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <h2 className="font-heading text-xl font-semibold text-[#0f4a38] mb-5">
                    Coordonnées bancaires &amp; Règlement
                  </h2>

                  {isDirectIbook && (
                    <div className="mb-5">
                      <label className="block text-sm font-bold text-[#141f1b] mb-1.5">
                        Adresse e-mail pour recevoir votre iBook *
                      </label>
                      <input
                        type="email"
                        required
                        pattern="^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
                        placeholder="votre.email@exemple.fr"
                        value={directEmail}
                        onChange={(e) => setDirectEmail(e.target.value)}
                        className="w-full px-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5">
                    <button
                      type="button"
                      onClick={() => setPayMethod("cb")}
                      className={`py-3 px-4 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        payMethod === "cb"
                          ? "bg-white border-[#0f4a38] text-[#0f4a38] ring-2 ring-[#0f4a38]/15"
                          : "bg-[#fbf9f4] border-[#dfd9ca] text-[#141f1b]"
                      }`}
                    >
                      Carte Bancaire (CB / Visa / Mastercard)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMethod("paypal")}
                      className={`py-3 px-4 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        payMethod === "paypal"
                          ? "bg-white border-[#0f4a38] text-[#0f4a38] ring-2 ring-[#0f4a38]/15"
                          : "bg-[#fbf9f4] border-[#dfd9ca] text-[#141f1b]"
                      }`}
                    >
                      PayPal (Comptant ou 4x)
                    </button>
                  </div>

                  {payMethod === "cb" ? (
                    <div className="space-y-4 mb-6">
                      <div>
                        <label className="block text-sm font-bold text-[#141f1b] mb-1.5">
                          Numéro de carte *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="4970 •••• •••• 4242"
                          className="w-full px-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-bold text-[#141f1b] mb-1.5">
                            Date d’expiration *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="09 / 28"
                            className="w-full px-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-[#141f1b] mb-1.5">
                            CVC *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="842"
                            className="w-full px-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#f7f4ec] rounded-2xl p-4 mb-6 text-sm text-[#141f1b]">
                      Vous serez redirigé vers votre espace sécurisé PayPal pour valider votre règlement en une fois ou en 4 échéances.
                    </div>
                  )}

                  {/* UPSELL VISUEL : placé APRÈS les infos bancaires et AVANT le bouton de paiement */}
                  <div
                    className={`mb-6 rounded-[20px] border-2 transition-all overflow-hidden ${
                      upsellSelected
                        ? "bg-white border-[#0f4a38] shadow-md"
                        : "bg-gradient-to-br from-white to-[#fbf6ea] border-[#b89961] shadow-sm"
                    }`}
                  >
                    <div className="bg-[#0f4a38] text-[#e5cf9e] px-4 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{activeUpsell.badge}</span>
                    </div>

                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-center">
                      <div className="w-full sm:w-24 h-32 sm:h-24 rounded-2xl overflow-hidden bg-[#f7f4ec] border border-[#dfd9ca] shrink-0">
                        <img
                          src={activeUpsell.image}
                          alt={activeUpsell.title}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left">
                        <h3 className="font-heading text-base sm:text-lg font-bold text-[#0f4a38] leading-snug">
                          {activeUpsell.title}{" "}
                          {activeUpsell.highlightGold && (
                            <span className="text-[#9e7d43]">{activeUpsell.highlightGold}</span>
                          )}
                        </h3>
                        <p className="text-xs text-[#2f3b37] mt-1 leading-relaxed">
                          {activeUpsell.subtitle}
                        </p>

                        <div className="mt-3 pt-2.5 border-t border-[#dfd9ca]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <span className="font-heading text-lg font-bold text-[#9e7d43]">
                            + {activeUpsell.price.toFixed(2).replace(".", ",")} € TTC
                          </span>

                          <button
                            type="button"
                            onClick={() => setUpsellSelected((prev) => !prev)}
                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              upsellSelected
                                ? "bg-[#0f4a38] text-white"
                                : "bg-[#e5cf9e] hover:bg-[#d8be84] text-[#141f1b]"
                            }`}
                          >
                            {upsellSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Ajouté
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                Ajouter
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || confirmed}
                    className="w-full inline-flex items-center justify-center bg-[#0f4a38] hover:bg-[#093124] disabled:opacity-60 text-white font-bold text-sm px-8 py-4 rounded-full border border-[#b89961] shadow-lg transition-all cursor-pointer"
                  >
                    {submitting
                      ? "Validation en cours..."
                      : confirmed
                      ? "Paiement confirmé ✓"
                      : `Payer ${totalAmount.toFixed(2).replace(".", ",")} € →`}
                  </button>

                  {confirmed && (
                    <div className="mt-5 p-5 rounded-2xl bg-[#fbf9f4] border-l-4 border-l-[#0f4a38] text-sm flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0f4a38] shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-[#0f4a38] mb-1">
                          Votre paiement est confirmé !
                        </strong>
                        Un récapitulatif vient d’être envoyé à{" "}
                        <strong>{recipientEmail || "votre adresse e-mail"}</strong>.
                      </div>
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