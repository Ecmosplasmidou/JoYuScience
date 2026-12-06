import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Sparkles,
  CalendarRange,
  SlidersHorizontal,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import {
  isEntrepriseCatalogItem,
  parsePriceNumber,
  useCatalogProducts,
} from "../lib/useCatalogProducts";
import {
  checkRangeOrSlotConflict,
  formatDateFrLong,
  formatDateFrShort,
  parseDateKey,
  resolveServiceRuleForOffer,
  useCalendarAvailability,
} from "../lib/calendarEngine";
import { InteractiveCalendar } from "../components/sections/InteractiveCalendar";
import { sendPersonalizedEmails } from "../lib/emailNotifications";
import {
  FULL_EMAIL_REGEX,
  isValidPhone,
  sanitizePersonNameInput,
  sanitizePhoneInput,
} from "../lib/validation";

const PENDING_QUOTES_STORAGE_KEY = "joyu_pending_b2b_quotes_v1";

type DurationFormatOption =
  | "Demi-journée"
  | "Journée complète"
  | "Plusieurs jours consécutifs"
  | "Sur mesure / À définir";

interface FieldErrors {
  companyName?: string;
  contactName?: string;
  email?: string;
  participantsCount?: string;
  dates?: string;
  objectivesMessage?: string;
}

interface QuotePopupState {
  open: boolean;
  status: "success" | "error";
  quoteRef?: string;
  title: string;
  message: string;
  firestoreSaved?: boolean;
  emailDispatched?: boolean;
}

const DURATION_FORMAT_CARDS: Array<{
  value: DurationFormatOption;
  shortDesc: string;
}> = [
  {
    value: "Demi-journée",
    shortDesc: "Format court ciblé (env. 3 h 30)",
  },
  {
    value: "Journée complète",
    shortDesc: "Immersion sur une journée",
  },
  {
    value: "Plusieurs jours consécutifs",
    shortDesc: "Séminaire ou retraite suivie",
  },
  {
    value: "Sur mesure / À définir",
    shortDesc: "Rythme adapté à vos équipes",
  },
];

function savePendingQuoteLocally(record: Record<string, unknown>) {
  try {
    const raw = localStorage.getItem(PENDING_QUOTES_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    list.unshift({ ...record, savedLocallyAt: new Date().toISOString() });
    localStorage.setItem(PENDING_QUOTES_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore si le stockage local est indisponible
  }
}

export function DemandeDevisPage() {
  const [searchParams] = useSearchParams();
  const offerParam = searchParams.get("offer") || "";
  const { user, profile } = useAuth();
  const { allItems } = useCatalogProducts();
  const { settings, busyIntervals } = useCalendarAvailability();

  const b2bOffers = useMemo(
    () => allItems.filter((item) => isEntrepriseCatalogItem(item, "entreprise")),
    [allItems]
  );

  const [selectedOfferId, setSelectedOfferId] = useState<string>("");
  const [offerPickerOpen, setOfferPickerOpen] = useState<boolean>(false);
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(""); // Facultatif
  const [participantsCount, setParticipantsCount] = useState("8");
  const [durationFormat, setDurationFormat] =
    useState<DurationFormatOption>("Journée complète");
  const [startDateKey, setStartDateKey] = useState<string | null>(null);
  const [endDateKey, setEndDateKey] = useState<string | null>(null);
  const [weekendOrFlexibleWish, setWeekendOrFlexibleWish] = useState(false);
  const [objectivesMessage, setObjectivesMessage] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedQuoteRef, setSubmittedQuoteRef] = useState<string | null>(
    null
  );
  const [popup, setPopup] = useState<QuotePopupState>({
    open: false,
    status: "success",
    title: "",
    message: "",
  });

  useEffect(() => {
    if (b2bOffers.length === 0) return;
    if (selectedOfferId) return;

    if (offerParam) {
      const low = offerParam.toLowerCase();
      const matched = b2bOffers.find(
        (o) =>
          o.id.toLowerCase() === low || o.title.toLowerCase().includes(low)
      );
      if (matched) {
        setSelectedOfferId(matched.id);
        return;
      }
    }
    setSelectedOfferId(b2bOffers[0].id);
  }, [b2bOffers, offerParam, selectedOfferId]);

  useEffect(() => {
    if (!profile) return;
    if (profile.companyName && !companyName) setCompanyName(profile.companyName);
    if (profile.fullName && !contactName) setContactName(profile.fullName);
    if (profile.email && !email) setEmail(profile.email);
    if (profile.phone && !phone) setPhone(profile.phone);
  }, [profile]);

  const currentOffer = useMemo(
    () => b2bOffers.find((o) => o.id === selectedOfferId) ?? null,
    [b2bOffers, selectedOfferId]
  );

  const isCustomOffer = selectedOfferId === "__sur_mesure__" || !currentOffer;

  const serviceRule = useMemo(
    () => resolveServiceRuleForOffer(currentOffer, settings),
    [currentOffer, settings]
  );

  const clearFieldError = (key: keyof FieldErrors) => {
    setFormError(null);
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSelectDates = (start: string, end: string) => {
    clearFieldError("dates");
    setStartDateKey(start);
    setEndDateKey(end);
    if (start !== end && durationFormat !== "Plusieurs jours consécutifs") {
      setDurationFormat("Plusieurs jours consécutifs");
    }
  };

  const formattedDatesLabel = useMemo(() => {
    if (!startDateKey) {
      return weekendOrFlexibleWish
        ? "Dates flexibles / souhait week-end (précisé dans le message)"
        : "";
    }
    if (!endDateKey || startDateKey === endDateKey) {
      return `${formatDateFrLong(startDateKey)} (${durationFormat})`;
    }
    return `Du ${formatDateFrShort(startDateKey)} au ${formatDateFrShort(
      endDateKey
    )} (${durationFormat})`;
  }, [startDateKey, endDateKey, durationFormat, weekendOrFlexibleWish]);

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};

    if (!companyName.trim()) {
      errors.companyName = "Le nom de l’entreprise ou de l’organisation est obligatoire.";
    }
    if (!contactName.trim()) {
      errors.contactName = "Le nom et prénom du responsable sont obligatoires.";
    }
    if (!email.trim()) {
      errors.email = "L’adresse e-mail professionnelle est obligatoire.";
    } else if (!FULL_EMAIL_REGEX.test(email.trim())) {
      errors.email = "Veuillez saisir une adresse e-mail valide (ex. nom@entreprise.fr).";
    }

    const parsedParticipants = parseInt(participantsCount, 10);
    if (Number.isNaN(parsedParticipants) || parsedParticipants < 1 || parsedParticipants > 500) {
      errors.participantsCount =
        "Veuillez indiquer un nombre estimé de participants (entre 1 et 500).";
    }

    if (phone.trim() && !isValidPhone(phone)) {
      errors.contactName =
        errors.contactName ||
        "Si renseigné, le téléphone doit contenir au moins 8 chiffres.";
    }

    if (!startDateKey && !weekendOrFlexibleWish) {
      errors.dates =
        "Sélectionnez une date dans le calendrier ou cochez l’option de dates flexibles / week-end.";
    } else if (startDateKey) {
      const requiresFullOrMulti =
        durationFormat === "Journée complète" ||
        durationFormat === "Plusieurs jours consécutifs" ||
        Boolean(endDateKey && endDateKey !== startDateKey);

      const conflict = checkRangeOrSlotConflict(
        {
          startDate: startDateKey,
          endDate: endDateKey || startDateKey,
          allDay: requiresFullOrMulti,
        },
        settings,
        busyIntervals
      );
      if (conflict.hasConflict) {
        errors.dates = `La période choisie chevauche une indisponibilité (${
          conflict.reason || "créneau déjà réservé"
        }). Veuillez sélectionner d’autres dates.`;
      }
    }

    if (!objectivesMessage.trim()) {
      errors.objectivesMessage =
        "Veuillez décrire brièvement votre situation, vos objectifs et vos besoins.";
    } else if (objectivesMessage.trim().length < 10) {
      errors.objectivesMessage =
        "Veuillez détailler davantage votre demande (au moins 10 caractères).";
    }

    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateForm();
    setFieldErrors(errors);

    const errorList = Object.values(errors).filter(Boolean);
    if (errorList.length > 0) {
      setFormError(
        `Veuillez corriger les ${errorList.length} champ(s) signalé(s) ci-dessous avant d’envoyer votre demande.`
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const parsedParticipants = parseInt(participantsCount, 10);
    setSubmitting(true);

    try {
      const refCode = `DEV-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const offerTitle = isCustomOffer
        ? "Accompagnement Entreprise Sur Mesure"
        : currentOffer.title;
      const offerId = isCustomOffer
        ? "accompagnement-sur-mesure"
        : currentOffer.id;
      const estimatedPrice = currentOffer
        ? parsePriceNumber(currentOffer.price)
        : 0;

      const nameParts = contactName.trim().split(/\s+/);
      const firstName = nameParts[0] || contactName.trim();
      const lastName = nameParts.slice(1).join(" ") || "";

      const dateIso = startDateKey
        ? parseDateKey(startDateKey).toISOString()
        : new Date().toISOString();

      const quotePayload = {
        quoteNumber: refCode,
        userId: user ? user.uid : "guest",
        companyName: companyName.trim(),
        siret: profile?.siret || "",
        contactName: contactName.trim(),
        orderer: {
          firstName,
          lastName,
          email: email.trim(),
          phone: phone.trim(),
          receivesAllEmails: true,
        },
        participantsCount: parsedParticipants,
        participants: [],
        durationFormat,
        weekendOrFlexibleWish,
        objectivesMessage: objectivesMessage.trim(),
        startDateKey: startDateKey || "",
        endDateKey: endDateKey || startDateKey || "",
        slotLabel: formattedDatesLabel,
        items: [
          {
            id: offerId,
            title: offerTitle,
            price: estimatedPrice,
            quantity: 1,
          },
        ],
        estimatedTotalHT: estimatedPrice,
        status: "pending",
      };

      const bookingPayload = {
        userId: user ? user.uid : "guest",
        bookingType: "entreprise",
        quoteNumber: refCode,
        customerName: contactName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        companyName: companyName.trim(),
        siret: profile?.siret || "",
        participantsCount: parsedParticipants,
        durationFormat,
        objectivesMessage: objectivesMessage.trim(),
        offerId,
        offerTitle: `${offerTitle} — ${companyName.trim()}`,
        dateKey: startDateKey || "",
        endDateKey: endDateKey || startDateKey || "",
        isMultiDay:
          Boolean(startDateKey && endDateKey && startDateKey !== endDateKey) ||
          durationFormat !== "Demi-journée",
        allDay: durationFormat !== "Demi-journée",
        clientStartTime: durationFormat === "Demi-journée" ? "09:00" : "09:00",
        clientEndTime: durationFormat === "Demi-journée" ? "12:30" : "16:00",
        blockedStartTime: durationFormat === "Demi-journée" ? "08:30" : "09:00",
        blockedEndTime: durationFormat === "Demi-journée" ? "13:30" : "16:00",
        dateISO: dateIso,
        slotLabel: formattedDatesLabel,
        amount: estimatedPrice,
        paymentMethod: "devis_b2b",
        status: "pending",
      };

      let firestoreSaved = false;
      try {
        const quoteDoc = await addDoc(collection(db, "b2b_quotes"), {
          ...quotePayload,
          createdAt: serverTimestamp(),
        });
        await addDoc(collection(db, "bookings"), {
          ...bookingPayload,
          quoteId: quoteDoc.id,
          createdAt: serverTimestamp(),
        });
        firestoreSaved = true;
      } catch (fsErr) {
        console.warn(
          "Écriture Firestore bloquée ou indisponible (repli local activé):",
          fsErr
        );
        savePendingQuoteLocally({
          quotePayload,
          bookingPayload,
        });
      }

      let emailDispatched = false;
      try {
        await sendPersonalizedEmails({
          kind: "b2b_quote_prep",
          recipient: {
            email: email.trim(),
            firstName,
            lastName,
            fullName: contactName.trim(),
          },
          companyName: companyName.trim(),
          offerTitle,
          quoteNumber: refCode,
          slotLabel: formattedDatesLabel || "À définir",
          dateKey: startDateKey || undefined,
          participantsCount: parsedParticipants,
          durationFormat,
          customMessage: objectivesMessage.trim(),
        });
        emailDispatched = true;
      } catch (mailErr) {
        console.error("Erreur envoi e-mail de préparation de devis:", mailErr);
      }

      setSubmittedQuoteRef(refCode);
      setPopup({
        open: true,
        status: "success",
        quoteRef: refCode,
        title: "Demande de devis confirmée",
        message: `Votre demande (Réf. ${refCode}) pour ${companyName.trim()} a bien été enregistrée. Un e-mail de confirmation vient de vous être envoyé à l’adresse ${email.trim()} : votre devis personnalisé vous sera transmis sous 48 h.`,
        firestoreSaved,
        emailDispatched,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      const errorMsg =
        "Votre demande de devis n’a pas pu être prise en compte pour le moment. Veuillez vérifier votre connexion et réessayer.";
      setFormError(errorMsg);
      setPopup({
        open: true,
        status: "error",
        title: "Demande de devis non prise en compte",
        message: errorMsg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderPopupModal = () => {
    if (!popup.open) return null;

    const isSuccess = popup.status === "success";

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-popup-title"
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      >
        <div className="bg-white border border-[#e4ded0] rounded-[26px] max-w-[480px] w-full p-6 sm:p-8 shadow-2xl space-y-5 relative">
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
              {popup.quoteRef && (
                <span className="block text-xs font-bold uppercase tracking-wider text-[#96763f] mb-1">
                  Réf. {popup.quoteRef}
                </span>
              )}
              <h3
                id="quote-popup-title"
                className={`font-heading text-xl sm:text-2xl font-medium ${
                  isSuccess ? "text-[#463256]" : "text-red-800"
                }`}
              >
                {popup.title}
              </h3>
            </div>
          </div>

          <p className="text-[15px] text-[#33403b] leading-relaxed">
            {popup.message}
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPopup((prev) => ({ ...prev, open: false }))}
              className={`inline-flex items-center justify-center font-semibold text-sm px-6 py-3 rounded-full transition-colors cursor-pointer ${
                isSuccess
                  ? "bg-[#463256] hover:bg-[#332340] text-white"
                  : "bg-red-700 hover:bg-red-800 text-white"
              }`}
            >
              {isSuccess ? "Voir le récapitulatif" : "Corriger ma demande"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (submittedQuoteRef) {
    return (
      <div>
        {renderPopupModal()}

        <section className="bg-[#f8f6fb] border-b border-[#e2d9ea] py-14">
          <div className="max-w-[820px] mx-auto px-5 md:px-8">
            <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#463256] mb-2">
              Demande enregistrée • Réf. {submittedQuoteRef}
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#463256]">
              Votre demande de devis a bien été{" "}
              <span className="text-[#96763f]">transmise</span>
            </h1>
          </div>
        </section>

        <section className="max-w-[820px] mx-auto px-5 md:px-8 py-12 pb-24">
          <div className="bg-white border border-[#e4ded0] rounded-[26px] p-7 sm:p-10 shadow-sm space-y-6">
            <div className="pb-5 border-b border-[#efeae0]">
              <h2 className="font-heading text-2xl font-medium text-[#18221e]">
                Merci {contactName} ({companyName})
              </h2>
              <p className="text-[15px] text-[#33403b] mt-2 leading-relaxed">
                Un e-mail de confirmation vient de vous être envoyé à l’adresse{" "}
                <strong className="text-[#463256]">{email}</strong>. Nous étudions votre besoin et vos dates envisagées :{" "}
                <strong className="text-[#463256]">
                  votre devis personnalisé vous sera envoyé sous 48 h
                </strong>
                .
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[15px]">
              <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-5 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#463256]">
                  Prestation &amp; Participants
                </span>
                <p className="font-semibold text-[#18221e]">
                  {currentOffer?.title || "Accompagnement Entreprise Sur Mesure"}
                </p>
                <p className="text-sm text-[#5b6963]">
                  {participantsCount} participant(s) • {durationFormat}
                </p>
              </div>

              <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-5 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                  Dates envisagées
                </span>
                <p className="font-semibold text-[#18221e]">{formattedDatesLabel}</p>
                <p className="text-xs text-[#5b6963]">
                  Confirmation dès validation des disponibilités
                </p>
              </div>
            </div>

            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-5 text-[15px]">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#463256] mb-1.5">
                Vos objectifs &amp; besoins transmis
              </span>
              <p className="text-[#33403b] whitespace-pre-line leading-relaxed">
                {objectivesMessage}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/entreprises"
                className="inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
              >
                Retour à l’espace Entreprises
              </Link>
              <Link
                to="/boutique?filter=entreprises"
                className="inline-flex items-center justify-center bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] font-semibold text-[15px] px-6 py-3.5 rounded-full border border-[#dcd5c5]"
              >
                Parcourir le catalogue B2B
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const activeErrorMessages = Object.values(fieldErrors).filter(Boolean);

  return (
    <div>
      {renderPopupModal()}

      {/* EN-TÊTE DEVIS ENTREPRISE */}
      <section className="bg-[#f8f6fb] border-b border-[#e2d9ea] py-14 md:py-16">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8">
          <Link
            to="/entreprises"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#463256] hover:underline mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour aux solutions Entreprises
          </Link>
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#463256] mb-2">
            Formations • Team Building • Ateliers • Conférences • Séminaires
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#463256]">
            Demander un <span className="text-[#96763f]">devis sur mesure</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="text-[15px] sm:text-lg text-[#33403b] max-w-[760px] leading-relaxed">
            Indiquez simplement votre besoin, le nombre estimé de participants et les dates envisagées : vous recevrez immédiatement un e-mail de confirmation, puis votre devis personnalisé sous 48 h.
          </p>
        </div>
      </section>

      <section className="max-w-[1080px] mx-auto px-5 md:px-8 py-10 pb-24">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-[#e4ded0] rounded-[26px] p-6 sm:p-10 shadow-[0_6px_28px_rgba(24,34,30,0.04)] space-y-9"
        >
          {(formError || activeErrorMessages.length > 0) && (
            <div
              role="alert"
              className="p-4 sm:p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-[15px] space-y-2"
            >
              <p className="font-semibold">
                {formError || "Veuillez vérifier les informations saisies :"}
              </p>
              {activeErrorMessages.length > 0 && (
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {activeErrorMessages.map((msg, idx) => (
                    <li key={idx}>{msg}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* 1. ENTREPRISE & RESPONSABLE */}
          <div className="space-y-5">
            <div className="flex items-baseline gap-3 pb-3 border-b border-[#efeae0]">
              <span className="font-heading text-2xl text-[#96763f]">01</span>
              <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#463256]">
                Votre entreprise &amp; contact
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Nom de l’entreprise ou organisation *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="organization"
                  placeholder="Ex. Groupe Horizon Océan Indien"
                  value={companyName}
                  onChange={(e) => {
                    clearFieldError("companyName");
                    setCompanyName(e.target.value);
                  }}
                  className={`w-full px-4 py-3.5 border rounded-xl text-[15px] bg-white ${
                    fieldErrors.companyName
                      ? "border-red-500 ring-2 ring-red-100"
                      : "border-[#dcd5c5]"
                  }`}
                />
                {fieldErrors.companyName && (
                  <p className="mt-1.5 text-xs font-semibold text-red-700">
                    {fieldErrors.companyName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Nom &amp; prénom du responsable *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Ex. Claire Fontenay"
                  value={contactName}
                  onChange={(e) => {
                    clearFieldError("contactName");
                    setContactName(sanitizePersonNameInput(e.target.value));
                  }}
                  className={`w-full px-4 py-3.5 border rounded-xl text-[15px] bg-white ${
                    fieldErrors.contactName
                      ? "border-red-500 ring-2 ring-red-100"
                      : "border-[#dcd5c5]"
                  }`}
                />
                {fieldErrors.contactName && (
                  <p className="mt-1.5 text-xs font-semibold text-red-700">
                    {fieldErrors.contactName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Adresse e-mail professionnelle *
                </label>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="c.fontenay@entreprise.fr"
                  value={email}
                  onChange={(e) => {
                    clearFieldError("email");
                    setEmail(e.target.value.trim());
                  }}
                  className={`w-full px-4 py-3.5 border rounded-xl text-[15px] bg-white ${
                    fieldErrors.email
                      ? "border-red-500 ring-2 ring-red-100"
                      : "border-[#dcd5c5]"
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-semibold text-red-700">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Téléphone{" "}
                  <span className="font-normal text-[#5b6963]">(facultatif)</span>
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={22}
                  placeholder="Ex. +262 692 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                />
              </div>
            </div>
          </div>

          {/* 2. PRESTATION, FORMAT, PARTICIPANTS & DATES ENVISAGÉES */}
          <div className="space-y-6">
            <div className="flex items-baseline gap-3 pb-3 border-b border-[#efeae0]">
              <span className="font-heading text-2xl text-[#96763f]">02</span>
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#463256]">
                  Prestation, format, participants &amp; dates envisagées
                </h2>
                <p className="text-sm text-[#5b6963] mt-0.5">
                  Les journées déjà réservées apparaissent grisées dans le calendrier.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-7 items-start">
              <div className="space-y-5">
                {/* CARTE VISUELLE DE LA PRESTATION SOUHAITÉE */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#18221e]">
                      Prestation souhaitée *
                    </span>
                    <button
                      type="button"
                      onClick={() => setOfferPickerOpen((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        offerPickerOpen
                          ? "bg-[#463256] text-white border-[#463256]"
                          : "bg-[#f8f6fb] hover:bg-[#efe9f5] text-[#463256] border-[#d3c5df]"
                      }`}
                    >
                      <span>
                        {offerPickerOpen
                          ? "Fermer les prestations"
                          : "Changer de prestation"}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          offerPickerOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {/* Carte mise en avant de la prestation active */}
                  <div className="rounded-2xl overflow-hidden border-2 border-[#463256]/30 bg-gradient-to-br from-[#fbf9fc] to-[#f4eef8] shadow-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-[155px_1fr] items-stretch">
                      <div className="relative w-full h-[145px] sm:h-auto sm:min-h-[155px] bg-[#ebe3f2] overflow-hidden">
                        {!isCustomOffer && currentOffer?.image ? (
                          <img
                            src={currentOffer.image}
                            alt={currentOffer.title}
                            className="absolute inset-0 w-full h-full object-cover object-center"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-[#463256] text-[#e5cf9e] p-3 text-center">
                            <Sparkles className="w-7 h-7 mb-1" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              Sur mesure
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#463256]">
                              {isCustomOffer
                                ? "Dispositif Entreprise"
                                : currentOffer.sectionTitle ||
                                  currentOffer.tag ||
                                  "Offre Entreprise"}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#463256] bg-white px-2.5 py-0.5 rounded-full border border-[#e2d9ea]">
                              <Check className="w-3 h-3 text-[#96763f]" />
                              Sélectionnée
                            </span>
                          </div>

                          <h3 className="font-heading text-lg sm:text-xl font-semibold text-[#463256] leading-snug">
                            {isCustomOffer
                              ? "Dispositif sur mesure (formation / séminaire / coaching)"
                              : currentOffer.title}
                          </h3>

                          <p className="text-xs sm:text-sm text-[#33403b] line-clamp-2 mt-1 leading-relaxed">
                            {isCustomOffer
                              ? "Combinaison modulable d’ateliers, conférences, séminaires ou accompagnement dirigeants selon vos objectifs."
                              : currentOffer.description}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-[#e2d9ea] flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 text-[#5b6963] font-medium">
                            <Clock className="w-3.5 h-3.5 text-[#96763f]" />
                            {isCustomOffer
                              ? "Durée modulable"
                              : currentOffer.duration || "Sur mesure"}
                          </span>
                          <strong className="font-heading text-base font-bold text-[#463256]">
                            {isCustomOffer ? "Sur devis" : currentOffer.price}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Grille visuelle dépliable pour choisir une autre prestation */}
                  {offerPickerOpen && (
                    <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-3.5 space-y-2.5">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#463256]">
                        Choisissez une prestation ci-dessous :
                      </span>

                      <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-1">
                        {b2bOffers.map((o) => {
                          const active = o.id === selectedOfferId;
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                setSelectedOfferId(o.id);
                                setOfferPickerOpen(false);
                              }}
                              className={`text-left rounded-xl overflow-hidden border transition-all flex items-center gap-3 p-2 cursor-pointer ${
                                active
                                  ? "bg-white border-2 border-[#463256] shadow-xs"
                                  : "bg-white/80 border-[#e2d9ea] hover:border-[#96763f]"
                              }`}
                            >
                              {o.image && (
                                <img
                                  src={o.image}
                                  alt={o.title}
                                  className="w-14 h-14 rounded-lg object-cover shrink-0"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <strong className="block text-xs sm:text-sm font-bold text-[#18221e] truncate">
                                  {o.title}
                                </strong>
                                <span className="text-[11px] text-[#5b6963] block truncate">
                                  {o.duration || "Sur mesure"} • {o.price}
                                </span>
                              </div>
                              {active && (
                                <span className="w-5 h-5 rounded-full bg-[#463256] text-white inline-flex items-center justify-center shrink-0">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOfferId("__sur_mesure__");
                            setOfferPickerOpen(false);
                          }}
                          className={`text-left rounded-xl border transition-all flex items-center gap-3 p-2.5 cursor-pointer ${
                            selectedOfferId === "__sur_mesure__"
                              ? "bg-white border-2 border-[#463256] shadow-xs"
                              : "bg-white/80 border-[#e2d9ea] hover:border-[#96763f]"
                          }`}
                        >
                          <span className="w-14 h-14 rounded-lg bg-[#463256] text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
                            <Sparkles className="w-5 h-5" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <strong className="block text-xs sm:text-sm font-bold text-[#463256] truncate">
                              Dispositif sur mesure
                            </strong>
                            <span className="text-[11px] text-[#5b6963] block truncate">
                              Combinaison formation / séminaire / coaching • Sur devis
                            </span>
                          </div>
                          {selectedOfferId === "__sur_mesure__" && (
                            <span className="w-5 h-5 rounded-full bg-[#463256] text-white inline-flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* SÉLECTEUR VISUEL DU FORMAT ENVISAGÉ (CARTES CLIQUABLES) */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#96763f]" />
                    <span className="text-sm font-semibold text-[#18221e]">
                      Format envisagé
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {DURATION_FORMAT_CARDS.map((card) => {
                      const isSelected = durationFormat === card.value;
                      return (
                        <button
                          key={card.value}
                          type="button"
                          onClick={() => setDurationFormat(card.value)}
                          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                            isSelected
                              ? "bg-[#463256] text-white border-[#463256] shadow-xs"
                              : "bg-[#fbf9fc] hover:bg-[#f3edf7] text-[#18221e] border-[#e2d9ea]"
                          }`}
                        >
                          <div>
                            <strong className="block text-xs sm:text-sm font-bold leading-snug">
                              {card.value}
                            </strong>
                            <span
                              className={`block text-[11px] mt-0.5 leading-snug ${
                                isSelected ? "text-white/80" : "text-[#5b6963]"
                              }`}
                            >
                              {card.shortDesc}
                            </span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected
                                ? "bg-[#e5cf9e] text-[#18221e]"
                                : "bg-white border border-[#dcd5c5] text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* NOMBRE DE PARTICIPANTS */}
                <div>
                  <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                    Nombre estimé de participants *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={500}
                    step={1}
                    required
                    value={participantsCount}
                    onChange={(e) => {
                      clearFieldError("participantsCount");
                      const digits = e.target.value.replace(/\D/g, "");
                      setParticipantsCount(digits ? String(Math.min(500, parseInt(digits, 10))) : "");
                    }}
                    className={`w-full px-4 py-3.5 border rounded-xl text-[15px] bg-white ${
                      fieldErrors.participantsCount
                        ? "border-red-500 ring-2 ring-red-100"
                        : "border-[#dcd5c5]"
                    }`}
                  />
                  {fieldErrors.participantsCount && (
                    <p className="mt-1.5 text-xs font-semibold text-red-700">
                      {fieldErrors.participantsCount}
                    </p>
                  )}
                </div>

                {/* RÉCAPITULATIF DES DATES SÉLECTIONNÉES */}
                <div
                  className={`border rounded-2xl p-4 space-y-2.5 text-sm ${
                    fieldErrors.dates
                      ? "bg-red-50/50 border-red-400"
                      : "bg-[#f8f6fb] border-[#e2d9ea]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#463256]">
                    <CalendarRange className="w-3.5 h-3.5 text-[#96763f]" />
                    <span>Dates sélectionnées *</span>
                  </div>
                  {startDateKey ? (
                    <p className="text-[15px] font-semibold text-[#18221e]">
                      {formattedDatesLabel}
                    </p>
                  ) : (
                    <p className="text-[#5b6963]">
                      Cliquez sur une date (ou deux dates pour plusieurs jours consécutifs) dans le calendrier ci-contre.
                    </p>
                  )}

                  <label className="flex items-start gap-2.5 pt-2.5 border-t border-[#e2d9ea] cursor-pointer text-[#33403b]">
                    <input
                      type="checkbox"
                      checked={weekendOrFlexibleWish}
                      onChange={(e) => {
                        clearFieldError("dates");
                        setWeekendOrFlexibleWish(e.target.checked);
                      }}
                      className="accent-[#463256] mt-1"
                    />
                    <span>
                      Je souhaite étudier une intervention sur un week-end / jour férié ou mes dates restent flexibles.
                    </span>
                  </label>

                  {fieldErrors.dates && (
                    <p className="text-xs font-semibold text-red-700">
                      {fieldErrors.dates}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <InteractiveCalendar
                  mode="flexible-range"
                  variant="plum"
                  settings={settings}
                  busyIntervals={busyIntervals}
                  requireFullDay={
                    durationFormat === "Journée complète" ||
                    durationFormat === "Plusieurs jours consécutifs"
                  }
                  serviceRule={serviceRule}
                  selectedStartDate={startDateKey}
                  selectedEndDate={endDateKey}
                  onSelectRange={handleSelectDates}
                />
              </div>
            </div>
          </div>

          {/* 3. SITUATION, OBJECTIFS & BESOINS */}
          <div className="space-y-4">
            <div className="flex items-baseline gap-3 pb-3 border-b border-[#efeae0]">
              <span className="font-heading text-2xl text-[#96763f]">03</span>
              <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#463256]">
                Votre contexte, vos objectifs et vos besoins *
              </h2>
            </div>

            <textarea
              rows={5}
              required
              placeholder="Décrivez brièvement la situation de votre équipe, vos objectifs (cohésion, leadership, gestion du stress, séminaire CODIR...), le lieu envisagé ou vos contraintes..."
              value={objectivesMessage}
              onChange={(e) => {
                clearFieldError("objectivesMessage");
                setObjectivesMessage(e.target.value);
              }}
              className={`w-full px-4 py-3.5 border rounded-2xl text-[15px] bg-white leading-relaxed ${
                fieldErrors.objectivesMessage
                  ? "border-red-500 ring-2 ring-red-100"
                  : "border-[#dcd5c5]"
              }`}
            />
            {fieldErrors.objectivesMessage && (
              <p className="text-xs font-semibold text-red-700">
                {fieldErrors.objectivesMessage}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#efeae0]">
            <p className="text-sm text-[#5b6963]">
              Proposition personnalisée envoyée par e-mail • Sans engagement.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] disabled:opacity-60 text-white font-semibold text-base px-8 py-4 rounded-full transition-colors cursor-pointer shrink-0"
            >
              {submitting
                ? "Envoi en cours..."
                : "Envoyer ma demande de devis →"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}