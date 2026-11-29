import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  UserCheck,
  Lock,
  Building2,
  Users,
  UserPlus,
  Trash2,
  User,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { addDoc, collection, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { CATALOG_SECTIONS, type UniverseType } from "../data/catalog";
import { SENT_QUOTE_STORAGE_KEY } from "./ConfirmationDevisPage";

interface Participant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface DbOfferItem {
  id: string;
  title: string;
  price: number;
  priceDisplay: string;
  priceNote: string;
  duration: string;
  tag: string;
  description: string;
  universe: UniverseType;
  categories: string[];
  sectionNumber?: string;
  sectionTitle?: string;
  requiresAccount: boolean;
  allowsMultipleParticipants: boolean;
}

const SLOTS = [
  { label: "Jeu. 15 Avr. • 09h00", iso: "2027-04-15T09:00:00.000Z" },
  { label: "Jeu. 15 Avr. • 11h00", iso: "2027-04-15T11:00:00.000Z" },
  { label: "Jeu. 15 Avr. • 14h00", iso: "2027-04-15T14:00:00.000Z" },
  { label: "Ven. 16 Avr. • 10h30", iso: "2027-04-16T10:30:00.000Z" },
];

const DRAFT_STORAGE_KEY = "joyu_checkout_draft_v1";
const FULL_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function parseNumericPrice(val: unknown, fallbackStr?: string): number {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  const raw = String(val ?? fallbackStr ?? "0")
    .replace(/[^\d,.-]/g, "")
    .replace(",", ".");
  const parsed = parseFloat(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function isCollectiveOffer(categories: string[], tag: string, title: string): boolean {
  const haystack = `${categories.join(" ")} ${tag} ${title}`.toLowerCase();
  return (
    categories.includes("entreprises") ||
    categories.includes("retraites") ||
    categories.includes("ateliers") ||
    haystack.includes("collectif") ||
    haystack.includes("atelier") ||
    haystack.includes("retraite") ||
    haystack.includes("séminaire") ||
    haystack.includes("team building") ||
    haystack.includes("conférence")
  );
}

function getFallbackCatalogOffers(): DbOfferItem[] {
  const items: DbOfferItem[] = [];
  for (const sec of CATALOG_SECTIONS) {
    for (const item of sec.items) {
      if (item.categories.includes("ibooks") && sec.number === "01") continue;
      const numericPrice = parseNumericPrice(item.price);
      const cats = item.categories.map(String);
      items.push({
        id: item.id,
        title: item.title,
        price: numericPrice,
        priceDisplay: item.price,
        priceNote: item.priceNote,
        duration: item.duration,
        tag: item.tag,
        description: item.description,
        universe: item.universe,
        categories: cats,
        sectionNumber: sec.number,
        sectionTitle: sec.title || sec.highlightGold || "",
        requiresAccount: item.requiresAccount ?? true,
        allowsMultipleParticipants: isCollectiveOffer(cats, item.tag, item.title),
      });
    }
  }
  return items;
}

function isCompleteEmail(value: string): boolean {
  return FULL_EMAIL_REGEX.test(value.trim());
}

function isValidPhone(value: string): boolean {
  const digitsOnly = value.replace(/[^\d]/g, "");
  return digitsOnly.length >= 8;
}

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

export function ReservationPage() {
  const [searchParams] = useSearchParams();
  const initialOffer = searchParams.get("offer");
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();

  const [dbOffers, setDbOffers] = useState<DbOfferItem[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadOffersFromDatabase = async () => {
      setOffersLoading(true);
      try {
        const snap = await getDocs(collection(db, "products"));
        if (!active) return;

        if (!snap.empty) {
          const mapped: DbOfferItem[] = snap.docs
            .map((d) => {
              const data = d.data();
              const cats: string[] = Array.isArray(data.categories)
                ? data.categories.map(String)
                : [];
              const univ: UniverseType =
                data.universe === "entreprises" ||
                data.universe === "mixte" ||
                data.universe === "particuliers"
                  ? data.universe
                  : cats.includes("entreprises")
                  ? "entreprises"
                  : "particuliers";
              const numericPrice = parseNumericPrice(data.price, data.priceDisplay);
              const titleStr = String(data.title || d.id);
              const tagStr = String(data.tag || "");

              return {
                id: String(data.id || d.id),
                title: titleStr,
                price: numericPrice,
                priceDisplay:
                  String(data.priceDisplay || "") ||
                  `${numericPrice.toLocaleString("fr-FR")} €`,
                priceNote: String(data.priceNote || ""),
                duration: String(data.duration || ""),
                tag: tagStr,
                description: String(data.description || ""),
                universe: univ,
                categories: cats,
                sectionNumber: data.sectionNumber ? String(data.sectionNumber) : undefined,
                sectionTitle: data.sectionTitle ? String(data.sectionTitle) : undefined,
                requiresAccount:
                  typeof data.requiresAccount === "boolean" ? data.requiresAccount : true,
                allowsMultipleParticipants:
                  typeof data.allowsMultipleParticipants === "boolean"
                    ? data.allowsMultipleParticipants
                    : isCollectiveOffer(cats, tagStr, titleStr),
              };
            })
            .filter((item) => !(item.categories.includes("ibooks") && item.sectionNumber === "01"));

          setDbOffers(mapped.length > 0 ? mapped : getFallbackCatalogOffers());
        } else {
          setDbOffers(getFallbackCatalogOffers());
        }
      } catch {
        if (active) {
          setDbOffers(getFallbackCatalogOffers());
        }
      } finally {
        if (active) setOffersLoading(false);
      }
    };

    loadOffersFromDatabase();
    return () => {
      active = false;
    };
  }, []);

  const availableOffers = useMemo(() => {
    if (profile?.role === "entreprise" || profile?.role === "admin") {
      return dbOffers;
    }
    return dbOffers.filter(
      (o) => o.universe === "particuliers" && !o.categories.includes("entreprises")
    );
  }, [dbOffers, profile?.role]);

  const currentOffer = useMemo(() => {
    if (availableOffers.length === 0) return undefined;
    if (!initialOffer) return availableOffers[0];
    const low = initialOffer.toLowerCase();
    return (
      availableOffers.find(
        (o) =>
          o.title.toLowerCase().includes(low) ||
          o.id.toLowerCase() === low
      ) ?? availableOffers[0]
    );
  }, [initialOffer, availableOffers]);

  const [selectedSlotIdx, setSelectedSlotIdx] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Infos Particulier / Réservataire individuel
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Participants supplémentaires (facultatifs, uniquement si l'offre Particulier est collective)
  const [extraParticipants, setExtraParticipants] = useState<Participant[]>([]);

  // Infos Commanditaire Entreprise (uniquement lorsque la prestation choisie est une prestation Entreprise)
  const [companyName, setCompanyName] = useState("");
  const [siret, setSiret] = useState("");
  const [ordererFirstName, setOrdererFirstName] = useState("");
  const [ordererLastName, setOrdererLastName] = useState("");
  const [ordererEmail, setOrdererEmail] = useState("");
  const [ordererPhone, setOrdererPhone] = useState("");

  // Liste obligatoire des participants pour une prestation Entreprise
  const [participants, setParticipants] = useState<Participant[]>([
    { id: "p-1", firstName: "", lastName: "", email: "", phone: "" },
  ]);

  useEffect(() => {
    if (profile) {
      const { firstName: fn, lastName: ln } = splitName(profile.fullName || "");
      if (fn) {
        setFirstName(fn);
        setOrdererFirstName(fn);
      }
      if (ln) {
        setLastName(ln);
        setOrdererLastName(ln);
      }
      if (profile.email) {
        setEmail(profile.email);
        setOrdererEmail(profile.email);
      }
      if (profile.phone) {
        setPhone(profile.phone);
        setOrdererPhone(profile.phone);
      }
      if (profile.companyName) setCompanyName(profile.companyName);
      if (profile.siret) setSiret(profile.siret);
    }
  }, [profile]);

  const currentSlot = SLOTS[selectedSlotIdx] ?? SLOTS[0];
  const isEntrepriseOffer =
    currentOffer?.universe === "entreprises" ||
    Boolean(currentOffer?.categories.includes("entreprises"));
  const isBlockedByAuth = !loading && !user;

  const handleAddEntrepriseParticipant = () => {
    setFormError(null);
    setParticipants((prev) => [
      ...prev,
      { id: `p-${Date.now()}-${prev.length + 1}`, firstName: "", lastName: "", email: "", phone: "" },
    ]);
  };

  const handleRemoveEntrepriseParticipant = (id: string) => {
    setFormError(null);
    setParticipants((prev) => (prev.length > 1 ? prev.filter((p) => p.id !== id) : prev));
  };

  const handleEntrepriseParticipantChange = (
    id: string,
    field: keyof Omit<Participant, "id">,
    value: string
  ) => {
    setFormError(null);
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleAddParticulierParticipant = () => {
    setFormError(null);
    setExtraParticipants((prev) => [
      ...prev,
      { id: `ep-${Date.now()}-${prev.length + 1}`, firstName: "", lastName: "", email: "", phone: "" },
    ]);
  };

  const handleRemoveParticulierParticipant = (id: string) => {
    setFormError(null);
    setExtraParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleParticulierParticipantChange = (
    id: string,
    field: keyof Omit<Participant, "id">,
    value: string
  ) => {
    setFormError(null);
    setExtraParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const validateParticipantsList = (
    list: Array<{ firstName: string; lastName: string; email: string; phone: string }>,
    initialEmails: string[] = [],
    initialNames: string[] = []
  ): string | null => {
    const seenEmails = new Set<string>(initialEmails);
    const seenNames = new Set<string>(initialNames);

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const num = i + 1;

      if (!p.firstName.trim()) {
        return `Veuillez renseigner le prénom du participant #${num}.`;
      }
      if (!p.lastName.trim()) {
        return `Veuillez renseigner le nom du participant #${num}.`;
      }
      if (!p.email.trim()) {
        return `Veuillez renseigner l’adresse e-mail du participant #${num}.`;
      }
      if (!isCompleteEmail(p.email)) {
        return `L’adresse e-mail du participant #${num} (« ${p.email.trim()} ») est invalide : veuillez saisir une adresse complète avec une extension (.fr, .com, etc.).`;
      }
      if (!p.phone.trim() || !isValidPhone(p.phone)) {
        return `Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres) pour le participant #${num}.`;
      }

      const cleanEmail = p.email.trim().toLowerCase();
      const cleanFullName = `${p.firstName.trim().toLowerCase()} ${p.lastName.trim().toLowerCase()}`;

      if (seenEmails.has(cleanEmail)) {
        return `L’adresse e-mail « ${p.email.trim()} » est déjà utilisée pour un autre participant. Chaque participant doit avoir une adresse e-mail différente.`;
      }
      if (seenNames.has(cleanFullName)) {
        return `« ${p.firstName.trim()} ${p.lastName.trim()} » est déjà inscrit(e). Veuillez ne pas ajouter deux fois la même personne.`;
      }
      seenEmails.add(cleanEmail);
      seenNames.add(cleanFullName);
    }
    return null;
  };

  const handleContinueToPayment = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (isBlockedByAuth || !currentOffer) return;

    // Parcours Prestation Entreprise : validation claire + envoi direct du devis + redirection vers /confirmation-devis
    if (isEntrepriseOffer) {
      if (!companyName.trim()) {
        setFormError("Veuillez indiquer le nom de votre entreprise.");
        return;
      }

      const cleanSiret = siret.replace(/\s+/g, "").trim();
      if (!cleanSiret) {
        setFormError("Veuillez saisir le numéro SIRET de votre entreprise.");
        return;
      }
      if (!/^\d{14}$/.test(cleanSiret)) {
        setFormError(
          "Le numéro SIRET doit contenir exactement 14 chiffres (exemple : 123 456 789 00012)."
        );
        return;
      }

      if (!ordererFirstName.trim()) {
        setFormError("Veuillez renseigner le prénom de la personne qui passe la commande.");
        return;
      }
      if (!ordererLastName.trim()) {
        setFormError("Veuillez renseigner le nom de la personne qui passe la commande.");
        return;
      }
      if (!ordererEmail.trim()) {
        setFormError("Veuillez renseigner l’adresse e-mail du commanditaire pour l’envoi du devis.");
        return;
      }
      if (!isCompleteEmail(ordererEmail)) {
        setFormError(
          "L’adresse e-mail du commanditaire est invalide : veuillez saisir une adresse complète avec extension (exemple : nom@entreprise.fr ou .com)."
        );
        return;
      }
      if (!ordererPhone.trim() || !isValidPhone(ordererPhone)) {
        setFormError(
          "Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres) pour le commanditaire."
        );
        return;
      }

      const participantsError = validateParticipantsList(participants);
      if (participantsError) {
        setFormError(participantsError);
        return;
      }

      setSubmittingQuote(true);
      try {
        const refCode = `DEV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const ordererFullName = `${ordererFirstName.trim()} ${ordererLastName.trim()}`.trim();
        const cleanParticipants = participants.map((p) => ({
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          email: p.email.trim(),
          phone: p.phone.trim(),
        }));

        await addDoc(collection(db, "b2b_quotes"), {
          quoteNumber: refCode,
          userId: user!.uid,
          companyName: companyName.trim(),
          siret: cleanSiret,
          orderer: {
            firstName: ordererFirstName.trim(),
            lastName: ordererLastName.trim(),
            email: ordererEmail.trim(),
            phone: ordererPhone.trim(),
            receivesAllEmails: true,
          },
          participants: cleanParticipants,
          items: [
            {
              id: currentOffer.id,
              title: currentOffer.title,
              price: currentOffer.price,
              quantity: 1,
            },
          ],
          estimatedTotalHT: currentOffer.price,
          slotLabel: currentSlot.label,
          status: "quote_sent",
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, "bookings"), {
          userId: user!.uid,
          customerName: ordererFullName,
          customerEmail: ordererEmail.trim(),
          customerPhone: ordererPhone.trim(),
          companyName: companyName.trim(),
          siret: cleanSiret,
          participantsCount: cleanParticipants.length,
          offerId: currentOffer.id,
          offerTitle: `${currentOffer.title} (${companyName.trim()})`,
          dateISO: currentSlot.iso,
          slotLabel: currentSlot.label,
          amount: currentOffer.price,
          paymentMethod: "devis_b2b",
          status: "quote_sent",
          createdAt: serverTimestamp(),
        });

        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        sessionStorage.setItem(
          SENT_QUOTE_STORAGE_KEY,
          JSON.stringify({
            quoteNumber: refCode,
            companyName: companyName.trim(),
            siret: cleanSiret,
            ordererName: ordererFullName,
            ordererEmail: ordererEmail.trim(),
            ordererPhone: ordererPhone.trim(),
            offerTitle: currentOffer.title,
            slotLabel: currentSlot.label,
            participants: cleanParticipants,
            totalHT: currentOffer.price,
          })
        );

        navigate("/confirmation-devis");
      } catch {
        setFormError(
          "Impossible d’envoyer votre demande de devis pour le moment. Veuillez vérifier votre connexion internet et réessayer."
        );
      } finally {
        setSubmittingQuote(false);
      }
      return;
    }

    // Parcours Prestation Particulier
    if (!firstName.trim()) {
      setFormError("Veuillez renseigner votre prénom.");
      return;
    }
    if (!lastName.trim()) {
      setFormError("Veuillez renseigner votre nom.");
      return;
    }
    if (!email.trim()) {
      setFormError("Veuillez renseigner votre adresse e-mail.");
      return;
    }
    if (!isCompleteEmail(email)) {
      setFormError(
        "Votre adresse e-mail est invalide : veuillez saisir une adresse complète avec une extension (exemple : prenom.nom@domaine.fr ou .com)."
      );
      return;
    }
    if (!phone.trim() || !isValidPhone(phone)) {
      setFormError(
        "Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres) afin de recevoir vos rappels de rendez-vous."
      );
      return;
    }

    const extraError = validateParticipantsList(
      extraParticipants,
      [email.trim().toLowerCase()],
      [`${firstName.trim().toLowerCase()} ${lastName.trim().toLowerCase()}`]
    );
    if (extraError) {
      setFormError(extraError);
      return;
    }

    const payload = {
      mode: "particulier" as const,
      offerId: currentOffer.id,
      offerTitle: currentOffer.title,
      price: currentOffer.price,
      slotLabel: currentSlot.label,
      slotIso: currentSlot.iso,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      participants: extraParticipants.map((p) => ({
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        email: p.email.trim(),
        phone: p.phone.trim(),
      })),
    };

    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    navigate(`/paiement?offer=${encodeURIComponent(currentOffer.title)}`);
  };

  return (
    <div>
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-14 md:py-16">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2.5">
            Étape 1 •{" "}
            {isEntrepriseOffer ? "Commanditaire & Participants" : "Coordonnées & Créneau"}
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            Informations de <span className="text-[#9e7d43]">réservation</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="w-full text-[#141f1b] text-base md:text-lg">
            {isEntrepriseOffer
              ? "Renseignez les informations de la personne qui passe la commande (seule destinataire du devis et des e-mails), puis ajoutez les participants à la prestation entreprise."
              : "Renseignez vos coordonnées et choisissez votre créneau avant de passer directement à la page de paiement."}
          </p>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24">
        {user && (
          <div className="mb-8 bg-[#fbf9f4] border border-[#b89961] rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm">
              <UserCheck className="w-5 h-5 text-[#0f4a38] shrink-0" />
              <span>
                Connecté en tant que <strong>{profile?.fullName || user.email}</strong>{" "}
                <span className="text-xs uppercase font-bold px-2 py-0.5 rounded-full bg-[#f7f4ec] border border-[#dfd9ca] ml-1">
                  {profile?.role === "entreprise" ? "Compte Entreprise" : "Compte Particulier"}
                </span>
              </span>
            </div>
            <Link to="/mon-espace" className="text-xs font-bold text-[#0f4a38] hover:underline shrink-0">
              Mon espace &rarr;
            </Link>
          </div>
        )}

        {offersLoading ? (
          <div className="py-16 text-center text-sm text-[#52605b]">
            Chargement de la prestation depuis la base de données...
          </div>
        ) : isBlockedByAuth ? (
          <div className="bg-white border border-[#dfd9ca] rounded-[24px] p-10 text-center max-w-[540px] mx-auto space-y-5 shadow-sm">
            <span className="w-13 h-13 rounded-2xl bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </span>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#0f4a38]">
                Connectez-vous pour réserver
              </h2>
              <p className="text-sm text-[#2f3b37] mt-2 leading-relaxed">
                Un compte Particulier ou Entreprise est requis pour réserver un accompagnement ou une formation.
              </p>
            </div>
            <Link
              to={`/connexion?redirect=${encodeURIComponent(
                initialOffer ? `/reservation?offer=${initialOffer}` : "/reservation"
              )}`}
              className="inline-flex items-center justify-center bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm px-7 py-3.5 rounded-full border border-[#b89961] shadow-md"
            >
              Se connecter / S’inscrire &rarr;
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleContinueToPayment}
            noValidate
            className="bg-white border border-[#dfd9ca] rounded-[24px] p-6 sm:p-9 shadow-sm space-y-7"
          >
            {formError && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 text-red-900 text-xs sm:text-sm flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold mb-0.5">
                    Vérification des informations requise
                  </strong>
                  <span>{formError}</span>
                </div>
              </div>
            )}

            {/* Prestation récupérée depuis la base de données + Créneau */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 pb-6 border-b border-[#dfd9ca] items-center">
              <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#9e7d43] mb-1">
                    {isEntrepriseOffer ? "Prestation Entreprise (Devis B2B)" : "Séance / Prestation"}
                  </span>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0f4a38]">
                    {currentOffer?.title}
                  </h2>
                  <p className="text-xs text-[#52605b] mt-0.5">
                    {currentOffer?.priceDisplay}{" "}
                    {currentOffer?.priceNote ? `• ${currentOffer.priceNote}` : ""}
                  </p>
                </div>
                <Link
                  to="/boutique"
                  className="text-xs font-bold text-[#0f4a38] hover:text-[#9e7d43] underline shrink-0"
                >
                  Changer
                </Link>
              </div>

              <div>
                <label className="text-sm font-bold text-[#141f1b] mb-2 inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#9e7d43]" />
                  Créneau souhaité *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SLOTS.map((slot, idx) => (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => setSelectedSlotIdx(idx)}
                      className={`px-3 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedSlotIdx === idx
                          ? "bg-[#0f4a38] text-white border-[#0f4a38]"
                          : "bg-white text-[#141f1b] border-[#dfd9ca] hover:border-[#b89961]"
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {isEntrepriseOffer ? (
              <div className="space-y-8">
                <div className="bg-[#fbf9fc] border-2 border-[#452e57]/30 rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center gap-2.5 mb-2">
                    <span className="w-8 h-8 rounded-xl bg-[#452e57] text-white inline-flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="font-heading text-lg sm:text-xl font-bold text-[#452e57]">
                        1. Personne qui passe la commande (Commanditaire)
                      </h2>
                      <p className="text-xs text-[#52605b]">
                        Seule cette personne recevra le devis et les prochains e-mails de suivi.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Nom de l’entreprise *
                      </label>
                      <input
                        type="text"
                        placeholder="Ex. Horizon Conseil"
                        value={companyName}
                        onChange={(e) => {
                          setFormError(null);
                          setCompanyName(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Numéro SIRET (14 chiffres) *
                      </label>
                      <input
                        type="text"
                        placeholder="123 456 789 00012"
                        value={siret}
                        onChange={(e) => {
                          setFormError(null);
                          setSiret(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Prénom du commanditaire *
                      </label>
                      <input
                        type="text"
                        placeholder="Claire"
                        value={ordererFirstName}
                        onChange={(e) => {
                          setFormError(null);
                          setOrdererFirstName(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Nom du commanditaire *
                      </label>
                      <input
                        type="text"
                        placeholder="Laurent"
                        value={ordererLastName}
                        onChange={(e) => {
                          setFormError(null);
                          setOrdererLastName(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        E-mail du commanditaire (devis) *
                      </label>
                      <input
                        type="email"
                        placeholder="c.laurent@entreprise.fr"
                        value={ordererEmail}
                        onChange={(e) => {
                          setFormError(null);
                          setOrdererEmail(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Téléphone du commanditaire *
                      </label>
                      <input
                        type="tel"
                        placeholder="+262 692 00 00 00"
                        value={ordererPhone}
                        onChange={(e) => {
                          setFormError(null);
                          setOrdererPhone(e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="w-4.5 h-4.5 text-[#452e57]" />
                      <h2 className="font-heading text-lg sm:text-xl font-bold text-[#141f1b]">
                        2. Participants à la formation ({participants.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEntrepriseParticipant}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#f3edf7] hover:bg-[#e6d9ef] text-[#452e57] font-bold text-xs border border-[#452e57]/30 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Ajouter un participant
                    </button>
                  </div>

                  <div className="space-y-4">
                    {participants.map((p, index) => (
                      <div
                        key={p.id}
                        className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#452e57]">
                            Participant #{index + 1}
                          </span>
                          {participants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEntrepriseParticipant(p.id)}
                              className="text-xs text-[#52605b] hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Retirer
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <input
                            type="text"
                            placeholder="Prénom *"
                            value={p.firstName}
                            onChange={(e) =>
                              handleEntrepriseParticipantChange(p.id, "firstName", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Nom *"
                            value={p.lastName}
                            onChange={(e) =>
                              handleEntrepriseParticipantChange(p.id, "lastName", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="email"
                            placeholder="E-mail complet (.fr, .com) *"
                            value={p.email}
                            onChange={(e) =>
                              handleEntrepriseParticipantChange(p.id, "email", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="tel"
                            placeholder="Téléphone *"
                            value={p.phone}
                            onChange={(e) =>
                              handleEntrepriseParticipantChange(p.id, "phone", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <User className="w-4.5 h-4.5 text-[#0f4a38]" />
                    <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0f4a38]">
                      Coordonnées du participant
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Prénom *
                      </label>
                      <input
                        type="text"
                        placeholder="Camille"
                        value={firstName}
                        onChange={(e) => {
                          setFormError(null);
                          setFirstName(e.target.value);
                        }}
                        className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Nom *
                      </label>
                      <input
                        type="text"
                        placeholder="Moreau"
                        value={lastName}
                        onChange={(e) => {
                          setFormError(null);
                          setLastName(e.target.value);
                        }}
                        className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Adresse e-mail complète *
                      </label>
                      <input
                        type="email"
                        placeholder="camille.moreau@email.fr"
                        value={email}
                        onChange={(e) => {
                          setFormError(null);
                          setEmail(e.target.value);
                        }}
                        className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                        Téléphone *
                      </label>
                      <input
                        type="tel"
                        placeholder="+262 692 14 28 90"
                        value={phone}
                        onChange={(e) => {
                          setFormError(null);
                          setPhone(e.target.value);
                        }}
                        className="w-full px-4 py-3 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>

                {currentOffer?.allowsMultipleParticipants && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Users className="w-4.5 h-4.5 text-[#0f4a38]" />
                        <h3 className="font-heading text-base sm:text-lg font-bold text-[#0f4a38]">
                          Participants supplémentaires (facultatif • {extraParticipants.length})
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddParticulierParticipant}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#f7f4ec] hover:bg-[#efe9da] text-[#0f4a38] font-bold text-xs border border-[#b89961] transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#9e7d43]" />
                        Ajouter un participant
                      </button>
                    </div>

                    {extraParticipants.map((p, idx) => (
                      <div
                        key={p.id}
                        className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0f4a38]">
                            Participant supplémentaire #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveParticulierParticipant(p.id)}
                            className="text-xs text-[#52605b] hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Retirer
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <input
                            type="text"
                            placeholder="Prénom *"
                            value={p.firstName}
                            onChange={(e) =>
                              handleParticulierParticipantChange(p.id, "firstName", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Nom *"
                            value={p.lastName}
                            onChange={(e) =>
                              handleParticulierParticipantChange(p.id, "lastName", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="email"
                            placeholder="E-mail complet *"
                            value={p.email}
                            onChange={(e) =>
                              handleParticulierParticipantChange(p.id, "email", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                          <input
                            type="tel"
                            placeholder="Téléphone *"
                            value={p.phone}
                            onChange={(e) =>
                              handleParticulierParticipantChange(p.id, "phone", e.target.value)
                            }
                            className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submittingQuote}
                className={`w-full sm:w-auto inline-flex items-center justify-center text-white font-bold text-sm px-8 py-4 rounded-full border border-[#b89961] shadow-lg transition-all cursor-pointer disabled:opacity-60 ${
                  isEntrepriseOffer
                    ? "bg-[#452e57] hover:bg-[#311f3f]"
                    : "bg-[#0f4a38] hover:bg-[#093124]"
                }`}
              >
                {isEntrepriseOffer
                  ? submittingQuote
                    ? "Envoi du devis en cours..."
                    : "Valider et recevoir le devis par e-mail →"
                  : "Continuer vers la page de paiement →"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}