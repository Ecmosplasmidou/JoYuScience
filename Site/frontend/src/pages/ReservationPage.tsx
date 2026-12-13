import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Trash2,
  Clock,
  Check,
  ChevronDown,
  Sparkles,
  Building2,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  isEntrepriseCatalogItem,
  isStandaloneProduct,
  parsePriceNumber,
  useCatalogProducts,
} from "../lib/useCatalogProducts";
import {
  addDaysToKey,
  formatDateFrLong,
  formatDateFrShort,
  formatMinutesHuman,
  getAvailableSlotsForDay,
  isMultiDayRangeAvailable,
  parseDateKey,
  resolveServiceRuleForOffer,
  toDateKey,
  useCalendarAvailability,
} from "../lib/calendarEngine";
import { InteractiveCalendar } from "../components/sections/InteractiveCalendar";
import { detectNotificationKind } from "../lib/emailNotifications";
import {
  sanitizePersonNameInput,
  sanitizePhoneInput,
} from "../lib/validation";

interface Participant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

const DRAFT_STORAGE_KEY = "joyu_checkout_draft_v1";
const FULL_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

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

function isCollectiveOffer(
  categories: string[],
  tag: string,
  title: string
): boolean {
  const haystack = `${categories.join(" ")} ${tag} ${title}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Une séance explicitement individuelle n'autorise pas plusieurs participants
  if (haystack.includes("individuel") && !haystack.includes("collecti")) {
    return false;
  }

  return (
    categories.includes("retraites") ||
    categories.includes("ateliers") ||
    haystack.includes("collecti") ||
    haystack.includes("atelier") ||
    haystack.includes("retraite") ||
    haystack.includes("groupe")
  );
}

export function ReservationPage() {
  const [searchParams] = useSearchParams();
  const initialOfferParam = searchParams.get("offer");
  const initialDateParam = searchParams.get("date");
  const initialTimeParam = searchParams.get("time");

  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const { allItems, loading: offersLoading } = useCatalogProducts();
  const { settings, busyIntervals } = useCalendarAvailability();

  const bookableOffers = useMemo(() => {
    const nonIbooks = allItems.filter(
      (item) => !(isStandaloneProduct(item) && item.sectionNumber === "01")
    );
    if (
      profile?.role === "entreprise" ||
      profile?.role === "admin" ||
      profile?.role === "superadmin"
    ) {
      return nonIbooks;
    }
    return nonIbooks.filter(
      (o) =>
        o.universe === "particuliers" && !o.categories.includes("entreprises")
    );
  }, [allItems, profile?.role]);

  const [selectedOfferId, setSelectedOfferId] = useState<string>("");
  const [offerPickerOpen, setOfferPickerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (bookableOffers.length === 0) return;
    if (selectedOfferId && bookableOffers.some((o) => o.id === selectedOfferId)) {
      return;
    }

    if (initialOfferParam) {
      const low = initialOfferParam.toLowerCase();
      const found = bookableOffers.find(
        (o) =>
          o.id.toLowerCase() === low ||
          o.title.toLowerCase() === low ||
          o.title.toLowerCase().includes(low)
      );
      if (found) {
        setSelectedOfferId(found.id);
        return;
      }
    }

    const defaultDiscovery = bookableOffers.find(
      (o) => o.id === "seance-decouverte"
    );
    setSelectedOfferId(defaultDiscovery?.id || bookableOffers[0].id);
  }, [bookableOffers, initialOfferParam, selectedOfferId]);

  const currentOffer = useMemo(
    () =>
      bookableOffers.find((o) => o.id === selectedOfferId) ?? bookableOffers[0],
    [bookableOffers, selectedOfferId]
  );

  const isEntrepriseOffer = Boolean(
    currentOffer &&
      isEntrepriseCatalogItem(currentOffer, "entreprise") &&
      currentOffer.universe !== "particuliers"
  );

  const serviceRule = useMemo(
    () => resolveServiceRuleForOffer(currentOffer, settings),
    [currentOffer, settings]
  );

  const isMultiDayOffer = serviceRule.mode === "multiday";
  const multiDayCount = serviceRule.defaultDaysCount || 7;
  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    initialDateParam && initialDateParam >= todayKey ? initialDateParam : null
  );
  const [selectedEndDateKey, setSelectedEndDateKey] = useState<string | null>(
    null
  );
  const [selectedStartTime, setSelectedStartTime] = useState<string>(
    initialTimeParam || ""
  );

  useEffect(() => {
    if (!currentOffer || isEntrepriseOffer) return;

    if (isMultiDayOffer) {
      if (selectedDateKey) {
        const check = isMultiDayRangeAvailable(
          selectedDateKey,
          multiDayCount,
          serviceRule.allowSpanClosedDays !== false,
          settings,
          busyIntervals,
          todayKey
        );
        if (check.available) {
          setSelectedEndDateKey(check.endDateKey);
          return;
        }
      }

      for (let i = 0; i < 90; i++) {
        const candidate = addDaysToKey(todayKey, i);
        const check = isMultiDayRangeAvailable(
          candidate,
          multiDayCount,
          serviceRule.allowSpanClosedDays !== false,
          settings,
          busyIntervals,
          todayKey
        );
        if (check.available) {
          setSelectedDateKey(candidate);
          setSelectedEndDateKey(check.endDateKey);
          return;
        }
      }
      setSelectedDateKey(null);
      setSelectedEndDateKey(null);
      return;
    }

    if (selectedDateKey) {
      const slots = getAvailableSlotsForDay(
        selectedDateKey,
        serviceRule,
        settings,
        busyIntervals,
        todayKey
      );
      if (slots.length > 0) {
        setSelectedEndDateKey(selectedDateKey);
        if (!slots.some((s) => s.clientStartTime === selectedStartTime)) {
          setSelectedStartTime(slots[0].clientStartTime);
        }
        return;
      }
    }

    for (let i = 0; i < 60; i++) {
      const candidate = addDaysToKey(todayKey, i);
      const slots = getAvailableSlotsForDay(
        candidate,
        serviceRule,
        settings,
        busyIntervals,
        todayKey
      );
      if (slots.length > 0) {
        setSelectedDateKey(candidate);
        setSelectedEndDateKey(candidate);
        setSelectedStartTime(slots[0].clientStartTime);
        return;
      }
    }
    setSelectedDateKey(null);
    setSelectedStartTime("");
  }, [
    currentOffer,
    isEntrepriseOffer,
    isMultiDayOffer,
    multiDayCount,
    serviceRule,
    settings,
    busyIntervals,
    todayKey,
  ]);

  const availableSlotsForSelectedDay = useMemo(() => {
    if (!selectedDateKey || isMultiDayOffer || isEntrepriseOffer) return [];
    return getAvailableSlotsForDay(
      selectedDateKey,
      serviceRule,
      settings,
      busyIntervals,
      todayKey
    );
  }, [
    selectedDateKey,
    isMultiDayOffer,
    isEntrepriseOffer,
    serviceRule,
    settings,
    busyIntervals,
    todayKey,
  ]);

  const activeSlot = useMemo(() => {
    if (availableSlotsForSelectedDay.length === 0) return null;
    return (
      availableSlotsForSelectedDay.find(
        (s) => s.clientStartTime === selectedStartTime
      ) ?? availableSlotsForSelectedDay[0]
    );
  }, [availableSlotsForSelectedDay, selectedStartTime]);

  const [formError, setFormError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [extraParticipants, setExtraParticipants] = useState<Participant[]>([]);

  useEffect(() => {
    if (profile) {
      const { firstName: fn, lastName: ln } = splitName(profile.fullName || "");
      if (fn) setFirstName(fn);
      if (ln) setLastName(ln);
      if (profile.email) setEmail(profile.email);
      if (profile.phone) setPhone(profile.phone);
    }
  }, [profile]);

  const isBlockedByAuth = !loading && !user;

  const allowsExtraParticipants = Boolean(
    currentOffer &&
      isCollectiveOffer(
        currentOffer.categories,
        currentOffer.tag,
        currentOffer.title
      )
  );

  // Réinitialiser les participants supplémentaires si l'utilisateur bascule vers une séance individuelle
  useEffect(() => {
    if (!allowsExtraParticipants && extraParticipants.length > 0) {
      setExtraParticipants([]);
    }
  }, [allowsExtraParticipants, extraParticipants.length]);

  const totalParticipantsCount =
    1 + (allowsExtraParticipants ? extraParticipants.length : 0);
  const unitPrice = currentOffer ? parsePriceNumber(currentOffer.price) : 0;
  const totalBookingAmount = Number(
    (unitPrice * totalParticipantsCount).toFixed(2)
  );

  const failValidation = (message: string) => {
    setFormError(message);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddParticulierParticipant = () => {
    setFormError(null);
    setExtraParticipants((prev) => [
      ...prev,
      {
        id: `ep-${Date.now()}-${prev.length + 1}`,
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
      },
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
    const cleaned =
      field === "firstName" || field === "lastName"
        ? sanitizePersonNameInput(value)
        : field === "phone"
        ? sanitizePhoneInput(value)
        : field === "email"
        ? value.trim()
        : value;
    setExtraParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: cleaned } : p))
    );
  };

  const validateParticipantsList = (
    list: Array<{
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    }>,
    initialEmails: string[] = [],
    initialNames: string[] = []
  ): string | null => {
    const seenEmails = new Set<string>(initialEmails);
    const seenNames = new Set<string>(initialNames);

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const num = i + 1;
      if (!p.firstName.trim())
        return `Veuillez renseigner le prénom du participant #${num}.`;
      if (!p.lastName.trim())
        return `Veuillez renseigner le nom du participant #${num}.`;
      if (!p.email.trim() || !isCompleteEmail(p.email)) {
        return `Veuillez saisir une adresse e-mail valide pour le participant #${num}.`;
      }
      if (!p.phone.trim() || !isValidPhone(p.phone)) {
        return `Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres) pour le participant #${num}.`;
      }

      const cleanEmail = p.email.trim().toLowerCase();
      const cleanFullName = `${p.firstName.trim().toLowerCase()} ${p.lastName
        .trim()
        .toLowerCase()}`;
      if (seenEmails.has(cleanEmail)) {
        return `L’adresse e-mail « ${p.email.trim()} » est déjà utilisée.`;
      }
      if (seenNames.has(cleanFullName)) {
        return `« ${p.firstName.trim()} ${p.lastName.trim()} » est déjà inscrit(e).`;
      }
      seenEmails.add(cleanEmail);
      seenNames.add(cleanFullName);
    }
    return null;
  };

  const handleContinueToPayment = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (isBlockedByAuth || !currentOffer) return;

    if (isEntrepriseOffer) {
      navigate(`/demande-devis?offer=${encodeURIComponent(currentOffer.id)}`);
      return;
    }

    if (!selectedDateKey) {
      failValidation(
        "Veuillez sélectionner une date disponible dans le calendrier."
      );
      return;
    }

    let slotLabel = "";
    let slotIso = "";
    let endDateKey = selectedDateKey;
    let clientStartTime = "";
    let clientEndTime = "";
    let blockedStartTime = "";
    let blockedEndTime = "";

    if (isMultiDayOffer) {
      const check = isMultiDayRangeAvailable(
        selectedDateKey,
        multiDayCount,
        serviceRule.allowSpanClosedDays !== false,
        settings,
        busyIntervals,
        todayKey
      );
      if (!check.available) {
        failValidation(
          "Cette période vient d’être réservée ou n’est plus disponible. Veuillez choisir une autre date de départ."
        );
        return;
      }
      endDateKey = check.endDateKey;
      slotLabel = `Du ${formatDateFrShort(
        selectedDateKey
      )} au ${formatDateFrShort(endDateKey)} (${multiDayCount} jours)`;
      slotIso = parseDateKey(selectedDateKey).toISOString();
    } else {
      const freshSlots = getAvailableSlotsForDay(
        selectedDateKey,
        serviceRule,
        settings,
        busyIntervals,
        todayKey
      );
      const verifiedSlot = freshSlots.find(
        (s) => s.clientStartTime === activeSlot?.clientStartTime
      );
      if (!verifiedSlot) {
        failValidation(
          "Ce créneau vient d’être réservé. Veuillez sélectionner un autre horaire disponible."
        );
        return;
      }
      slotLabel = verifiedSlot.fullLabel;
      slotIso = verifiedSlot.iso;
      clientStartTime = verifiedSlot.clientStartTime;
      clientEndTime = verifiedSlot.clientEndTime;
      blockedStartTime = verifiedSlot.blockedStartTime;
      blockedEndTime = verifiedSlot.blockedEndTime;
    }

    if (!firstName.trim()) {
      failValidation("Veuillez renseigner votre prénom.");
      return;
    }
    if (!lastName.trim()) {
      failValidation("Veuillez renseigner votre nom.");
      return;
    }
    if (!email.trim() || !isCompleteEmail(email)) {
      failValidation(
        "Veuillez saisir une adresse e-mail valide (ex: prenom.nom@domaine.fr)."
      );
      return;
    }
    if (!phone.trim() || !isValidPhone(phone)) {
      failValidation(
        "Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres) pour vos confirmations."
      );
      return;
    }

    const activeExtraParticipants = allowsExtraParticipants
      ? extraParticipants
      : [];

    const extraError = validateParticipantsList(
      activeExtraParticipants,
      [email.trim().toLowerCase()],
      [`${firstName.trim().toLowerCase()} ${lastName.trim().toLowerCase()}`]
    );
    if (extraError) {
      failValidation(extraError);
      return;
    }

    const numericPrice = parsePriceNumber(currentOffer.price);
    const participantsCount = 1 + activeExtraParticipants.length;
    const blockedTotalMin =
      serviceRule.prepBeforeMinutes +
      serviceRule.clientDurationMinutes +
      serviceRule.bufferAfterMinutes;

    const notificationKind = detectNotificationKind({
      isEntreprise: isEntrepriseOffer,
      categories: currentOffer.categories,
      title: currentOffer.title,
    });

    const payload = {
      mode: "particulier" as const,
      offerId: currentOffer.id,
      offerTitle: currentOffer.title,
      categories: currentOffer.categories,
      offerTag: currentOffer.tag,
      notificationKind,
      price: numericPrice,
      participantsCount,
      slotLabel,
      slotIso,
      dateKey: selectedDateKey,
      endDateKey,
      isMultiDay: isMultiDayOffer,
      allDay: isMultiDayOffer,
      clientStartTime,
      clientEndTime,
      blockedStartTime,
      blockedEndTime,
      clientDurationMinutes: serviceRule.clientDurationMinutes,
      blockedDurationMinutes: blockedTotalMin,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      participants: activeExtraParticipants.map((p) => ({
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        email: p.email.trim(),
        phone: p.phone.trim(),
      })),
    };

    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    navigate(`/paiement?offer=${encodeURIComponent(currentOffer.title)}`);
  };

  const clientDurationLabel = isMultiDayOffer
    ? `${multiDayCount} jours consécutifs`
    : formatMinutesHuman(serviceRule.clientDurationMinutes);

  return (
    <div>
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-14 md:py-16">
        <div className="max-w-[1080px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
            Étape 1 sur 2 • Choix du créneau &amp; Coordonnées
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#124837]">
            Réserver votre <span className="text-[#96763f]">séance</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="w-full text-[#33403b] text-[15px] sm:text-lg leading-relaxed">
            Sélectionnez votre prestation, puis choisissez votre jour et votre horaire disponible dans le calendrier.
          </p>
        </div>
      </section>

      <section className="max-w-[1080px] mx-auto px-5 md:px-8 py-10 pb-24">
        {user && (
          <div className="mb-8 bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4 flex items-center justify-between gap-4">
            <span className="text-[15px] text-[#33403b]">
              Connecté en tant que{" "}
              <strong className="text-[#18221e]">
                {profile?.fullName || user.email}
              </strong>
            </span>
            <Link
              to="/mon-espace"
              className="text-sm font-semibold text-[#124837] hover:underline shrink-0"
            >
              Mon espace &rarr;
            </Link>
          </div>
        )}

        {offersLoading && bookableOffers.length === 0 ? (
          <div className="py-16 text-center text-[15px] text-[#5b6963]">
            Chargement des disponibilités...
          </div>
        ) : isBlockedByAuth ? (
          <div className="bg-white border border-[#e4ded0] rounded-[26px] p-9 sm:p-11 text-center max-w-[540px] mx-auto space-y-5 shadow-xs">
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#96763f]">
              Espace Client
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
              Connectez-vous pour réserver un créneau
            </h2>
            <p className="text-[15px] text-[#33403b] leading-relaxed">
              Votre espace client vous permet de choisir vos horaires dans l’agenda et de retrouver vos rendez-vous. Pour une intervention Entreprise, vous pouvez demander un devis sans compte.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/connexion?redirect=${encodeURIComponent(
                  window.location.pathname + window.location.search
                )}`}
                className="inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
              >
                Se connecter / S’inscrire &rarr;
              </Link>
              <Link
                to="/demande-devis"
                className="inline-flex items-center justify-center bg-[#f8f6fb] hover:bg-[#efe9f5] text-[#463256] font-semibold text-sm px-6 py-3.5 rounded-full border border-[#e2d9ea]"
              >
                Demander un devis Entreprise
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleContinueToPayment}
            noValidate
            className="bg-white border border-[#e4ded0] rounded-[26px] p-6 sm:p-10 shadow-[0_6px_28px_rgba(24,34,30,0.04)] space-y-9"
          >
            {formError && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-[15px]"
              >
                {formError}
              </div>
            )}

            {/* 1. CARTE VISUELLE DE LA PRESTATION CHOISIE + SÉLECTEUR VISUEL */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-heading text-2xl text-[#96763f]">01</span>
                  <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#124837]">
                    Prestation choisie
                  </h2>
                </div>

                {bookableOffers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setOfferPickerOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                      offerPickerOpen
                        ? "bg-[#124837] text-white border-[#124837]"
                        : "bg-[#faf8f3] hover:bg-[#f2ece0] text-[#124837] border-[#bfa36f]"
                    }`}
                  >
                    <span>
                      {offerPickerOpen
                        ? "Fermer le catalogue des offres"
                        : `Changer d’offre (${bookableOffers.length})`}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        offerPickerOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>

              {currentOffer && (
                <div
                  className={`rounded-[24px] overflow-hidden border-2 transition-all shadow-xs ${
                    isEntrepriseOffer
                      ? "border-[#463256] bg-gradient-to-br from-[#fbf9fc] to-[#f4eef8]"
                      : "border-[#bfa36f] bg-gradient-to-br from-[#faf8f3] via-white to-[#f6f1e6]"
                  }`}
                >
                  <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] items-stretch">
                    {/* Visuel pleine hauteur bord à bord à gauche */}
                    <div className="relative w-full h-[210px] md:h-auto md:min-h-[225px] overflow-hidden bg-[#efeae0]">
                      {currentOffer.image ? (
                        <img
                          src={currentOffer.image}
                          alt={currentOffer.title}
                          className="absolute inset-0 w-full h-full object-cover object-center"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#96763f]">
                          <Sparkles className="w-10 h-10 opacity-50" />
                        </div>
                      )}
                      <span
                        className={`absolute top-3 left-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs ${
                          isEntrepriseOffer
                            ? "bg-[#463256] text-white"
                            : "bg-[#124837] text-white"
                        }`}
                      >
                        {isEntrepriseOffer ? (
                          <>
                            <Building2 className="w-3 h-3 text-[#e5cf9e]" />
                            Entreprise
                          </>
                        ) : (
                          <>
                            <Check className="w-3 h-3 text-[#e5cf9e]" />
                            Offre sélectionnée
                          </>
                        )}
                      </span>
                    </div>

                    {/* Détails éditoriaux de l'offre */}
                    <div className="p-6 sm:p-7 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider ${
                              isEntrepriseOffer ? "text-[#463256]" : "text-[#96763f]"
                            }`}
                          >
                            {currentOffer.sectionTitle
                              ? `${currentOffer.sectionTitle}${
                                  currentOffer.tag ? ` • ${currentOffer.tag}` : ""
                                }`
                              : currentOffer.tag || "Accompagnement JoYu Science"}
                          </span>

                          <Link
                            to={`/boutique/${encodeURIComponent(currentOffer.id)}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#124837] hover:text-[#96763f] underline underline-offset-4"
                          >
                            <span>Voir la fiche complète</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>

                        <h3
                          className={`font-heading text-2xl sm:text-[26px] font-semibold leading-snug mb-2 ${
                            isEntrepriseOffer ? "text-[#463256]" : "text-[#124837]"
                          }`}
                        >
                          {currentOffer.title}
                        </h3>

                        {currentOffer.description && (
                          <p className="text-sm sm:text-[15px] text-[#33403b] leading-relaxed line-clamp-3">
                            {currentOffer.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#e4ded0] flex flex-wrap items-center justify-between gap-4">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e4ded0] text-xs sm:text-sm font-semibold text-[#18221e]">
                          <Clock
                            className={`w-4 h-4 ${
                              isEntrepriseOffer ? "text-[#463256]" : "text-[#96763f]"
                            }`}
                          />
                          <span>
                            Durée :{" "}
                            <strong>
                              {isEntrepriseOffer
                                ? "Sur mesure"
                                : clientDurationLabel}
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2.5">
                          {currentOffer.priceNote && (
                            <span className="text-xs font-medium text-[#5b6963]">
                              {currentOffer.priceNote}
                            </span>
                          )}
                          <span
                            className={`font-heading text-2xl sm:text-3xl font-semibold ${
                              isEntrepriseOffer ? "text-[#463256]" : "text-[#124837]"
                            }`}
                          >
                            {currentOffer.price}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* GRILLE VISUELLE DÉPLIABLE POUR CHANGER D'OFFRE EN UN CLIC */}
              {offerPickerOpen && (
                <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#96763f]">
                      Cliquez sur une prestation pour la sélectionner
                    </span>
                    <span className="text-xs text-[#5b6963]">
                      {bookableOffers.length} offre(s) disponible(s)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                    {bookableOffers.map((offer) => {
                      const active = offer.id === currentOffer?.id;
                      const offerIsB2B =
                        isEntrepriseCatalogItem(offer, "entreprise") &&
                        offer.universe !== "particuliers";

                      return (
                        <button
                          key={offer.id}
                          type="button"
                          onClick={() => {
                            setFormError(null);
                            setSelectedOfferId(offer.id);
                            setOfferPickerOpen(false);
                          }}
                          className={`group text-left rounded-2xl overflow-hidden border transition-all flex items-stretch cursor-pointer ${
                            active
                              ? offerIsB2B
                                ? "bg-[#f8f6fb] border-2 border-[#463256] shadow-sm"
                                : "bg-white border-2 border-[#124837] shadow-sm"
                              : "bg-white border-[#e4ded0] hover:border-[#bfa36f]"
                          }`}
                        >
                          <div className="relative w-24 sm:w-28 shrink-0 bg-[#efeae0] overflow-hidden">
                            {offer.image && (
                              <img
                                src={offer.image}
                                alt={offer.title}
                                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                              />
                            )}
                          </div>

                          <div className="p-3.5 flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                            <div>
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className={`text-[10px] font-bold uppercase tracking-wider truncate ${
                                    offerIsB2B ? "text-[#463256]" : "text-[#96763f]"
                                  }`}
                                >
                                  {offer.sectionTitle ||
                                    offer.tag ||
                                    "Accompagnement"}
                                </span>
                                {active && (
                                  <span
                                    className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 text-white ${
                                      offerIsB2B ? "bg-[#463256]" : "bg-[#124837]"
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </span>
                                )}
                              </div>
                              <strong className="block font-heading text-sm sm:text-base font-semibold text-[#18221e] leading-snug line-clamp-2 mt-0.5">
                                {offer.title}
                              </strong>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#efeae0] text-xs">
                              <span className="text-[#5b6963] truncate">
                                {offer.duration || "Sur rendez-vous"}
                              </span>
                              <strong
                                className={`font-heading text-sm font-bold shrink-0 ${
                                  offerIsB2B ? "text-[#463256]" : "text-[#124837]"
                                }`}
                              >
                                {offer.price}
                              </strong>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {isEntrepriseOffer ? (
              <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-7 sm:p-9 text-center space-y-4">
                <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#463256]">
                  Intervention Entreprise
                </span>
                <h2 className="font-heading text-2xl font-medium text-[#463256]">
                  Programme modulable sur devis
                </h2>
                <p className="text-[15px] text-[#33403b] max-w-[600px] mx-auto leading-relaxed">
                  Les formations professionnelles, team building, séminaires, ateliers et conférences entreprises sont adaptés sur mesure (dates, durée et nombre de participants).
                </p>
                <div className="pt-2">
                  <Link
                    to={`/demande-devis?offer=${encodeURIComponent(
                      currentOffer?.id || ""
                    )}`}
                    className="inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-[15px] px-8 py-4 rounded-full"
                  >
                    Accéder au formulaire Demander un devis &rarr;
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* 2. CALENDRIER FONCTIONNEL & CRÉNEAUX DISPONIBLES */}
                <div className="space-y-5 pb-7 border-b border-[#efeae0]">
                  <div className="flex items-baseline gap-3">
                    <span className="font-heading text-2xl text-[#96763f]">02</span>
                    <div>
                      <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#124837]">
                        {isMultiDayOffer
                          ? `Choisissez votre date de début (${multiDayCount} jours)`
                          : "Choisissez votre date et votre horaire"}
                      </h2>
                      <p className="text-sm text-[#5b6963] mt-0.5">
                        Durée de votre séance : <strong>{clientDurationLabel}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 items-start">
                    <InteractiveCalendar
                      mode={isMultiDayOffer ? "fixed-range" : "slot"}
                      variant="green"
                      settings={settings}
                      busyIntervals={busyIntervals}
                      serviceRule={serviceRule}
                      selectedStartDate={selectedDateKey}
                      selectedEndDate={selectedEndDateKey}
                      fixedDaysCount={multiDayCount}
                      onSelectRange={(start, end) => {
                        setFormError(null);
                        setSelectedDateKey(start);
                        setSelectedEndDateKey(end);
                      }}
                    />

                    <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-6 space-y-4">
                      {!selectedDateKey ? (
                        <p className="text-[15px] text-[#5b6963]">
                          Cliquez sur un jour disponible dans le calendrier pour afficher les horaires.
                        </p>
                      ) : isMultiDayOffer ? (
                        <div className="space-y-2.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                            Période d’immersion retenue
                          </span>
                          <p className="font-heading text-xl font-medium text-[#124837]">
                            Du {formatDateFrLong(selectedDateKey)} au{" "}
                            {formatDateFrLong(
                              selectedEndDateKey || selectedDateKey
                            )}
                          </p>
                          <p className="text-[15px] text-[#33403b] leading-relaxed">
                            Ces {multiDayCount} journées consécutives sont disponibles et seront réservées pour votre retraite.
                          </p>
                        </div>
                      ) : (
                        <>
                          <div>
                            <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                              Horaires disponibles le
                            </span>
                            <h3 className="font-heading text-xl font-medium text-[#124837] mt-0.5">
                              {formatDateFrLong(selectedDateKey)}
                            </h3>
                          </div>

                          {availableSlotsForSelectedDay.length === 0 ? (
                            <p className="text-[15px] text-[#5b6963]">
                              Aucun créneau libre sur cette journée pour une durée de{" "}
                              {clientDurationLabel}. Veuillez choisir une autre date.
                            </p>
                          ) : (
                            <div className="grid grid-cols-2 gap-2.5">
                              {availableSlotsForSelectedDay.map((slot) => {
                                const isSelected =
                                  activeSlot?.clientStartTime ===
                                  slot.clientStartTime;
                                return (
                                  <button
                                    key={slot.clientStartTime}
                                    type="button"
                                    onClick={() => {
                                      setFormError(null);
                                      setSelectedStartTime(slot.clientStartTime);
                                    }}
                                    className={`px-4 py-3 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                                      isSelected
                                        ? "bg-[#124837] text-white border-[#124837]"
                                        : "bg-white text-[#18221e] border-[#dcd5c5] hover:border-[#bfa36f]"
                                    }`}
                                  >
                                    {slot.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {activeSlot && (
                            <div className="pt-3 border-t border-[#e4ded0] text-sm text-[#33403b] flex items-center justify-between">
                              <span>Créneau choisi :</span>
                              <strong className="text-[#124837]">
                                {activeSlot.fullLabel}
                              </strong>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. COORDONNÉES DU PARTICIPANT */}
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-heading text-2xl text-[#96763f]">03</span>
                      <h2 className="font-heading text-xl sm:text-2xl font-medium text-[#124837]">
                        Vos coordonnées
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                          Prénom *
                        </label>
                        <input
                          type="text"
                          autoComplete="given-name"
                          maxLength={60}
                          placeholder="Camille"
                          value={firstName}
                          onChange={(e) => {
                            setFormError(null);
                            setFirstName(sanitizePersonNameInput(e.target.value));
                          }}
                          className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                          Nom *
                        </label>
                        <input
                          type="text"
                          autoComplete="family-name"
                          maxLength={60}
                          placeholder="Moreau"
                          value={lastName}
                          onChange={(e) => {
                            setFormError(null);
                            setLastName(sanitizePersonNameInput(e.target.value));
                          }}
                          className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                          Adresse e-mail *
                        </label>
                        <input
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="camille.moreau@email.fr"
                          value={email}
                          onChange={(e) => {
                            setFormError(null);
                            setEmail(e.target.value.trim());
                          }}
                          className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                          Téléphone *
                        </label>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={22}
                          placeholder="+262 692 14 28 90"
                          value={phone}
                          onChange={(e) => {
                            setFormError(null);
                            setPhone(sanitizePhoneInput(e.target.value));
                          }}
                          className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {allowsExtraParticipants && (
                    <div className="space-y-4 pt-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h3 className="font-heading text-lg font-medium text-[#124837]">
                          Participants supplémentaires (facultatif •{" "}
                          {extraParticipants.length})
                        </h3>
                        <button
                          type="button"
                          onClick={handleAddParticulierParticipant}
                          className="inline-flex items-center px-4 py-2 rounded-full bg-[#faf8f3] hover:bg-[#efeae0] text-[#124837] font-semibold text-sm border border-[#dcd5c5] transition-colors cursor-pointer self-start sm:self-auto"
                        >
                          + Ajouter un participant
                        </button>
                      </div>

                      {extraParticipants.map((p, idx) => (
                        <div
                          key={p.id}
                          className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#124837]">
                              Participant supplémentaire #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveParticulierParticipant(p.id)
                              }
                              className="text-sm text-[#5b6963] hover:text-[#9b2c2c] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              Retirer
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <input
                              type="text"
                              placeholder="Prénom *"
                              value={p.firstName}
                              onChange={(e) =>
                                handleParticulierParticipantChange(
                                  p.id,
                                  "firstName",
                                  e.target.value
                                )
                              }
                              className="w-full px-3.5 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                            />
                            <input
                              type="text"
                              placeholder="Nom *"
                              value={p.lastName}
                              onChange={(e) =>
                                handleParticulierParticipantChange(
                                  p.id,
                                  "lastName",
                                  e.target.value
                                )
                              }
                              className="w-full px-3.5 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                            />
                            <input
                              type="email"
                              placeholder="E-mail *"
                              value={p.email}
                              onChange={(e) =>
                                handleParticulierParticipantChange(
                                  p.id,
                                  "email",
                                  e.target.value
                                )
                              }
                              className="w-full px-3.5 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                            />
                            <input
                              type="tel"
                              placeholder="Téléphone *"
                              value={p.phone}
                              onChange={(e) =>
                                handleParticulierParticipantChange(
                                  p.id,
                                  "phone",
                                  e.target.value
                                )
                              }
                              className="w-full px-3.5 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#efeae0]">
                  <div className="space-y-0.5">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5b6963]">
                      {totalParticipantsCount > 1
                        ? `Total pour ${totalParticipantsCount} participants (${currentOffer?.price} × ${totalParticipantsCount})`
                        : "Total de la réservation"}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-heading text-2xl sm:text-3xl font-semibold text-[#124837]">
                        {totalBookingAmount.toLocaleString("fr-FR", {
                          minimumFractionDigits:
                            totalBookingAmount % 1 === 0 ? 0 : 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        €
                      </span>
                      <span className="text-xs text-[#5b6963]">
                        TTC
                        {totalParticipantsCount > 1
                          ? " • Confirmation envoyée à chaque participant"
                          : ""}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base px-8 py-4 rounded-full transition-colors cursor-pointer shrink-0"
                  >
                    Continuer vers le règlement &rarr;
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </section>
    </div>
  );
}