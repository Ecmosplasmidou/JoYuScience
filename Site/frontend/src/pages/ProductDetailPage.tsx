import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  getProductDetailUrl,
  isEntrepriseCatalogItem,
  isItemAllowedForRole,
  isStandaloneProduct,
  parsePriceNumber,
  useCatalogProducts,
  type EnrichedCatalogItem,
} from "../lib/useCatalogProducts";
import {
  formatMinutesHuman,
  resolveServiceRuleForOffer,
  useCalendarAvailability,
} from "../lib/calendarEngine";

interface ProductPedagogicalInfo {
  audience: string;
  formatLabel: string;
  included: string[];
  outcomes: string[];
  practicalNote: string;
}

function buildPedagogicalDetails(item: EnrichedCatalogItem): ProductPedagogicalInfo {
  const hay = `${item.id} ${item.title} ${item.tag} ${item.sectionTitle}`.toLowerCase();
  const isB2B =
    item.universe === "entreprises" || item.categories.includes("entreprises");

  if (isStandaloneProduct(item)) {
    return {
      audience:
        "Toute personne souhaitant renforcer sa vitalité, son alimentation vivante et son équilibre au quotidien, en toute autonomie.",
      formatLabel:
        "Ouvrage numérique (PDF / iBook) lisible sur téléphone, tablette et ordinateur.",
      included: [
        "Accès immédiat après validation de votre commande, sans création de compte obligatoire",
        "Conseils clairs, recettes pratiques et rituels applicables dès aujourd’hui",
        "Document téléchargeable et consultable librement à votre rythme",
      ],
      outcomes: [
        "Retrouver une énergie stable et durable au quotidien",
        "Adopter des habitudes simples, saines et gourmandes",
        "Clarifier votre hygiène de vie physique et mentale",
      ],
      practicalNote:
        "Livraison numérique immédiate après paiement et envoi de confirmation par e-mail.",
    };
  }

  if (isB2B) {
    if (hay.includes("team building") || hay.includes("équipe")) {
      return {
        audience:
          "Équipes opérationnelles, managers, directions et collectifs souhaitant renforcer la cohésion et l’intelligence collective.",
        formatLabel:
          "Sur mesure : demi-journée ou journée complète (sur site ou lieu dédié à La Réunion / Île Maurice).",
        included: [
          "Échange préparatoire pour adapter la journée à la taille et aux enjeux de votre équipe",
          "Pratiques neurocorporelles accessibles à tous et ateliers de coopération active",
          "Temps de débriefing et repères concrets transposables dans le quotidien professionnel",
        ],
        outcomes: [
          "Renforcer la cohésion, l’écoute mutuelle et la fluidité relationnelle",
          "Fédérer les collaborateurs autour d’une dynamique commune",
          "Prévenir les tensions internes et stimuler l’engagement",
        ],
        practicalNote:
          "Prestation modulable sur devis : dates, horaires, lieu et nombre de participants sont adaptés à votre organisation.",
      };
    }

    if (
      hay.includes("séminaire") ||
      hay.includes("seminaire") ||
      hay.includes("conférence") ||
      hay.includes("conference")
    ) {
      return {
        audience:
          "Comités de direction (CODIR), dirigeants, managers et équipes réunis lors d’un séminaire ou événement professionnel.",
        formatLabel:
          "Modulable : conférence (45 min à 2 h) ou séminaire immersif (1 à plusieurs jours).",
        included: [
          "Cadrage préalable avec la direction ou les RH autour de vos enjeux",
          "Intervention alliant neurosciences appliquées, leadership 3.0 et mises en pratique",
          "Temps d’échanges interactifs et synthèse collective",
        ],
        outcomes: [
          "Inspirer et aligner durablement les équipes et décideurs",
          "Transmettre des outils concrets de lucidité et de régulation sous pression",
          "Impulser une posture managériale humaine et performante",
        ],
        practicalNote:
          "Dates, durée (y compris ouverture possible sur plusieurs jours ou week-end) et budget définis sur devis personnalisé.",
      };
    }

    if (hay.includes("coaching") || hay.includes("dirigeant")) {
      return {
        audience:
          "Dirigeants, cadres exécutifs, managers et responsables RH souhaitant un accompagnement confidentiel et ciblé.",
        formatLabel:
          "Séances individuelles en présentiel (La Réunion / Île Maurice) ou en visioconférence.",
        included: [
          "Clarification de votre posture, de vos enjeux décisionnels et de votre charge mentale",
          "Outils de leadership personnel, de discernement et de régulation neurocorporelle",
          "Suivi personnalisé adapté à vos contraintes d’agenda",
        ],
        outcomes: [
          "Prendre des décisions lucides et sereines face à la pression",
          "Affirmer un leadership clair, apaisé et fédérateur",
          "Préserver votre équilibre personnel et votre énergie dans la durée",
        ],
        practicalNote:
          "Accompagnement individuel ou forfait entreprise défini sur devis selon vos objectifs.",
      };
    }

    return {
      audience:
        "Dirigeants, managers, équipes commerciales, officines et collaborateurs souhaitant développer leadership, communication et maîtrise du stress.",
      formatLabel:
        "Sur mesure : demi-journée, journée complète ou parcours sur plusieurs jours consécutifs.",
      included: [
        "Diagnostic initial avec le responsable ou les RH pour cibler vos priorités",
        "Apports issus des neurosciences, du management 3.0 et exercices pratiques",
        "Supports synthétiques et bilan d’impact à chaud et à froid",
      ],
      outcomes: [
        "Améliorer la communication, la coopération et la qualité de vie au travail",
        "Réguler le stress et prévenir l’épuisement professionnel",
        "Renforcer l’autonomie responsabilisante et l’engagement durable",
      ],
      practicalNote:
        "Programme intra-entreprise entièrement adaptable sur devis (dates, rythme et nombre de participants).",
    };
  }

  if (
    item.categories.includes("retraites") ||
    hay.includes("retraite") ||
    hay.includes("7 jours")
  ) {
    return {
      audience:
        "Particuliers souhaitant vivre une parenthèse régénérante de 7 jours pour réaligner le corps, le souffle et l’esprit.",
      formatLabel:
        "Immersion de 7 jours consécutifs en présentiel (La Réunion / Île Maurice).",
      included: [
        "Entretien et questionnaire de bien-être préalables pour préparer votre séjour",
        "Pratiques guidées quotidiennes : respiration, bains sonores, repos et vitalité",
        "Conseils d’intégration pour prolonger les bienfaits de retour chez vous",
      ],
      outcomes: [
        "Apaiser profondément le système nerveux et relâcher la fatigue accumulée",
        "Retrouver votre force vitale, votre clarté et votre présence intérieure",
        "Repartir avec des repères simples d’hygiène de vie",
      ],
      practicalNote:
        "Encadrement attentif dans un cadre bienveillant, sans promesse médicale. Choisissez votre date de début dans le calendrier.",
    };
  }

  if (hay.includes("breathwork") || item.sectionNumber === "05") {
    return {
      audience:
        "Toute personne souhaitant relâcher les tensions nerveuses, apaiser le mental et retrouver un souffle ample et régénérant.",
      formatLabel:
        "Séance guidée en présentiel (La Réunion / Île Maurice) ou accompagnement adapté.",
      included: [
        "Temps d’accueil et d’échange pour poser votre intention",
        "Pratique guidée de respiration consciente et de régulation neurocorporelle",
        "Temps d’intégration calme et de retour à soi en fin de séance",
      ],
      outcomes: [
        "Réguler le stress et apaiser la surcharge émotionnelle",
        "Dénouer les tensions physiques et retrouver une profonde sérénité",
        "Stimuler votre énergie vitale et votre ancrage",
      ],
      practicalNote:
        "Prévoyez simplement une tenue souple et confortable pour la séance.",
    };
  }

  if (
    hay.includes("nutritionnel") ||
    hay.includes("joy food") ||
    item.sectionNumber === "06"
  ) {
    return {
      audience:
        "Particuliers souhaitant améliorer leur vitalité, leur silhouette et leur alimentation de façon naturelle et agréable.",
      formatLabel:
        "Séance individuelle ou atelier pratique • En présentiel ou en visioconférence.",
      included: [
        "Point complet sur vos habitudes actuelles, votre rythme et votre niveau d’énergie",
        "Clés concrètes d’alimentation vivante, jus frais et équilibre Joy Food®",
        "Recommandations simples, personnalisées et faciles à appliquer",
      ],
      outcomes: [
        "Alléger la digestion et soutenir votre vitalité naturelle",
        "Installer des habitudes saines sans frustration",
        "Renforcer durablement votre clarté mentale et votre bien-être",
      ],
      practicalNote:
        "Accompagnement éducatif de bien-être, possible à la séance ou en suivi progressif.",
    };
  }

  return {
    audience:
      "Particuliers souhaitant gagner en clarté, traverser une étape importante ou renforcer leur leadership personnel et relationnel.",
    formatLabel:
      "En visioconférence ou en présentiel (La Réunion / Île Maurice), sur rendez-vous.",
    included: [
      "Clarification bienveillante de votre situation et de vos objectifs",
      "Approche intégrative JoYu Science reliant écoute fine, neurosciences et ancrage corporel",
      "Repères concrets et pistes d’action entre les séances",
    ],
    outcomes: [
      "Prendre du recul et retrouver confiance dans vos choix",
      "Apaiser et enrichir vos relations personnelles et professionnelles",
      "Avancer avec sérénité, cohérence et justesse",
    ],
    practicalNote:
      "Choisissez librement votre date et votre horaire disponible dans l’agenda à l’étape suivante.",
  };
}

function renderTitleWithGold(title: string, highlightGold?: string) {
  if (highlightGold && !title.includes(highlightGold)) {
    return (
      <>
        {title} <span className="text-[#96763f]">{highlightGold}</span>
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
      <span className="text-[#96763f]">{token}</span>
      {title.slice(idx + token.length)}
    </>
  );
}

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { user, profile } = useAuth();
  const { addItem } = useCart();
  const { allItems, loading } = useCatalogProducts();
  const { settings } = useCalendarAvailability();
  const [justAdded, setJustAdded] = useState(false);

  let decodedId = "";
  if (productId) {
    try {
      decodedId = decodeURIComponent(productId);
    } catch {
      decodedId = productId;
    }
  }
  const item = allItems.find((i) => i.id === decodedId);

  if (loading && !item) {
    return (
      <div className="py-24 text-center text-[15px] text-[#5b6963]">
        Chargement de la présentation...
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-[680px] mx-auto px-5 py-20 text-center space-y-5">
        <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
          Offre introuvable
        </h1>
        <p className="text-[15px] text-[#5b6963]">
          Cette prestation n’est plus disponible ou a changé d’adresse dans notre catalogue.
        </p>
        <Link
          to="/boutique"
          className="inline-flex items-center gap-2 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full"
        >
          <ArrowLeft className="w-4 h-4" />
          Retourner à la boutique
        </Link>
      </div>
    );
  }

  if (!isItemAllowedForRole(item, profile?.role)) {
    return (
      <div className="max-w-[600px] mx-auto px-5 py-20 text-center space-y-5">
        <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#463256]">
          Programme Entreprise
        </span>
        <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[#463256]">
          Prestation dédiée aux organisations
        </h1>
        <p className="text-[15px] text-[#33403b] leading-relaxed">
          Vous êtes connecté avec un compte Particulier. Cette intervention sur devis est destinée aux entreprises et équipes professionnelles.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/particuliers"
            className="inline-flex items-center bg-[#124837] text-white font-semibold text-sm px-6 py-3.5 rounded-full"
          >
            Voir les accompagnements Particuliers
          </Link>
          <Link
            to="/boutique"
            className="inline-flex items-center bg-white text-[#18221e] font-semibold text-sm px-6 py-3.5 rounded-full border border-[#dcd5c5]"
          >
            Retour à la boutique
          </Link>
        </div>
      </div>
    );
  }

  const isB2B =
    isEntrepriseCatalogItem(item, profile?.role) &&
    item.universe !== "particuliers";
  const standalone = isStandaloneProduct(item);
  const isBreathwork =
    item.sectionNumber === "05" ||
    item.id.toLowerCase().includes("breathwork") ||
    item.title.toLowerCase().includes("breathwork");
  const serviceRule = resolveServiceRuleForOffer(item, settings);
  const info = buildPedagogicalDetails(item);

  const clientDurationDisplay = standalone
    ? "Lecture libre • Accès immédiat"
    : isBreathwork
    ? "1 h 30"
    : isB2B
    ? item.duration
      ? `${item.duration.replace("*", "")} (modulable sur mesure)`
      : "Demi-journée, journée ou plusieurs jours"
    : serviceRule.mode === "multiday"
    ? `${serviceRule.defaultDaysCount || 7} jours consécutifs`
    : item.duration
    ? item.duration.replace("*", "")
    : formatMinutesHuman(serviceRule.clientDurationMinutes);

  const handleAddToCart = async () => {
    if (!standalone) return;
    await addItem({
      id: item.id,
      title:
        item.highlightGold && !item.title.includes(item.highlightGold)
          ? `${item.title} ${item.highlightGold}`.trim()
          : item.title,
      price: parsePriceNumber(item.price),
      priceNote: item.priceNote,
      image: item.image,
      requiresAccount: false,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  const reservationUrl = `/reservation?offer=${encodeURIComponent(item.id)}`;
  const bookingDestination = user
    ? reservationUrl
    : `/connexion?redirect=${encodeURIComponent(reservationUrl)}`;

  const quoteDestination = `/demande-devis?offer=${encodeURIComponent(item.id)}`;

  const relatedItems = allItems
    .filter(
      (other) =>
        other.id !== item.id &&
        isItemAllowedForRole(other, profile?.role) &&
        (isB2B
          ? other.universe === "entreprises" ||
            other.categories.includes("entreprises")
          : other.universe === "particuliers")
    )
    .slice(0, 3);

  return (
    <div>
      {/* FIL D'ARIANE CLAIR */}
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-4">
        <div className="max-w-[1140px] mx-auto px-5 md:px-8 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-[#5b6963] flex-wrap">
            <Link
              to="/boutique"
              className="font-medium text-[#124837] hover:underline"
            >
              Boutique
            </Link>
            <span>/</span>
            <Link
              to={isB2B ? "/entreprises" : "/particuliers"}
              className={`font-medium hover:underline ${
                isB2B ? "text-[#463256]" : "text-[#124837]"
              }`}
            >
              {isB2B ? "Solutions Entreprises" : "Particuliers"}
            </Link>
            <span>/</span>
            <span className="text-[#18221e] font-medium truncate max-w-[240px] sm:max-w-none">
              {item.title}
            </span>
          </div>

          <Link
            to={isB2B ? "/entreprises#section-solutions-b2b" : "/boutique"}
            className="inline-flex items-center gap-1.5 font-semibold text-sm text-[#124837] hover:text-[#96763f]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour aux offres
          </Link>
        </div>
      </section>

      {/* FICHE EXPLICATIVE PRINCIPALE */}
      <section className="max-w-[1140px] mx-auto px-5 md:px-8 py-10 md:py-16">
        <div className="bg-white border border-[#e4ded0] rounded-[28px] overflow-hidden shadow-[0_8px_32px_rgba(24,34,30,0.05)]">
          {item.ribbon && (
            <div
              className={`text-center text-xs font-semibold tracking-[0.16em] uppercase py-2 px-4 text-[#ead9b5] ${
                isB2B ? "bg-[#463256]" : "bg-[#124837]"
              }`}
            >
              {item.ribbon}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] items-stretch">
            <div className="relative min-h-[260px] sm:min-h-[340px] lg:min-h-full bg-[#f5f1e8] overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            </div>

            <div className="p-7 sm:p-10 flex flex-col justify-between space-y-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                      isB2B ? "text-[#463256]" : "text-[#96763f]"
                    }`}
                  >
                    {item.sectionTitle || item.tag}
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      isB2B
                        ? "bg-[#f7f4fa] text-[#463256] border border-[#e2d9ea]"
                        : standalone
                        ? "bg-[#faf8f3] text-[#96763f] border border-[#e4ded0]"
                        : "bg-[#f5f1e8] text-[#124837]"
                    }`}
                  >
                    {isB2B
                      ? "Intervention Entreprise • Sur devis"
                      : standalone
                      ? "Guide numérique • Sans compte requis"
                      : "Accompagnement sur rendez-vous"}
                  </span>
                </div>

                <h1
                  className={`font-heading text-3xl sm:text-4xl font-medium leading-tight ${
                    isB2B ? "text-[#463256]" : "text-[#124837]"
                  }`}
                >
                  {renderTitleWithGold(item.title, item.highlightGold)}
                </h1>

                {isBreathwork && (
                  <p className="text-sm font-semibold tracking-[0.12em] uppercase text-[#96763f]">
                    Respiration · Libération · Reconnexion
                  </p>
                )}

                <p className="text-base sm:text-[17px] text-[#33403b] leading-relaxed">
                  {item.description}
                </p>

                {/* Repères essentiels sans jargon ni icônes superflues */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                  <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5b6963] mb-1">
                      Durée
                    </span>
                    <strong className="text-[15px] font-semibold text-[#18221e]">
                      {clientDurationDisplay}
                    </strong>
                  </div>

                  <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-4">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5b6963] mb-1">
                      Format &amp; Lieu
                    </span>
                    <strong className="text-[15px] font-semibold text-[#18221e]">
                      {standalone
                        ? "Téléchargement immédiat après achat"
                        : isB2B
                        ? "Dans vos locaux, lieu dédié ou à distance"
                        : "La Réunion, Île Maurice ou visioconférence"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* TARIF & ACTION CLAIRE */}
              <div className="pt-6 border-t border-[#efeae0] flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#5b6963] mb-0.5">
                      {isB2B ? "Base tarifaire indicative" : "Tarif"}
                    </span>
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span
                        className={`font-heading text-2xl sm:text-[28px] font-semibold whitespace-nowrap ${
                          isB2B ? "text-[#463256]" : "text-[#124837]"
                        }`}
                      >
                        {item.price}
                      </span>
                      {item.priceNote && (
                        <span className="text-sm text-[#5b6963]">
                          {item.priceNote}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isB2B ? (
                  <div className="flex">
                    <Link
                      to={quoteDestination}
                      className="w-full sm:w-auto inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full shadow-sm transition-colors whitespace-nowrap"
                    >
                      Demander un devis &rarr;
                    </Link>
                  </div>
                ) : standalone ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`w-full inline-flex items-center justify-center gap-2 font-semibold text-sm sm:text-[15px] px-5 py-3.5 rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                        justAdded
                          ? "bg-[#f5f1e8] text-[#124837] border-[#124837]"
                          : "bg-white hover:bg-[#faf8f3] text-[#124837] border-[#dcd5c5]"
                      }`}
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Ajouté au panier</span>
                        </>
                      ) : (
                        <span>Ajouter au panier</span>
                      )}
                    </button>

                    <Link
                      to={`/paiement?offer=${encodeURIComponent(item.title)}`}
                      className="w-full inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm sm:text-[15px] px-5 py-3.5 rounded-full transition-colors whitespace-nowrap"
                    >
                      Acheter maintenant &rarr;
                    </Link>
                  </div>
                ) : (
                  <div className="flex">
                    <Link
                      to={bookingDestination}
                      className="w-full sm:w-auto inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full shadow-sm transition-colors whitespace-nowrap"
                    >
                      Choisir mon créneau &amp; réserver &rarr;
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* FORMULES & PACKAGES SPÉCIFIQUES — JOYU BREATHWORK & FORCE VITALE */}
        {isBreathwork && (
          <div className="mt-10 bg-[#faf8f3] border border-[#dcd5c5] rounded-[26px] p-6 sm:p-9 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#e4ded0]">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#96763f] mb-1">
                  JoYu Breathwork &amp; Force Vitale • Durée 1 h 30
                </span>
                <h2 className="font-heading text-2xl sm:text-[1.75rem] font-medium text-[#124837]">
                  Les formules proposées
                </h2>
              </div>
              <span className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-white border border-[#dcd5c5] text-[#33403b] self-start sm:self-auto">
                Respiration · Libération · Reconnexion
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Séances à l'unité */}
              <div className="bg-white border border-[#e4ded0] rounded-[22px] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-xl font-medium text-[#124837]">
                    Séances (1 h 30)
                  </h3>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#124837] text-white">
                    Disponible à la réservation
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#faf8f3] border border-[#e4ded0]">
                    <div>
                      <span className="block font-semibold text-[#18221e]">
                        Séance individuelle
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        Accompagnement personnalisé • 1 h 30
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block font-heading text-2xl font-semibold text-[#124837]">
                        125 €
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#faf8f3] border border-[#e4ded0]">
                    <div>
                      <span className="block font-semibold text-[#18221e]">
                        Séance collective
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        Pratique en groupe • 1 h 30
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block font-heading text-2xl font-semibold text-[#124837]">
                        53 €
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        / personne
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Packages de 10 séances sur 2 mois */}
              <div className="bg-white border border-[#e4ded0] rounded-[22px] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-heading text-xl font-medium text-[#124837]">
                    Packages de 10 séances sur 2 mois
                  </h3>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#f5ebd6] text-[#96763f] border border-[#dcd5c5]">
                    Tarif préférentiel
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#faf8f3] border border-[#e4ded0]">
                    <div>
                      <span className="block font-semibold text-[#18221e]">
                        Package individuel
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        10 séances de 1 h 30 sur 2 mois
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block font-heading text-2xl font-semibold text-[#124837]">
                        1 160 €
                      </span>
                      <span className="block text-xs text-[#5b6963] line-through">
                        au lieu de 1 250 €
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#faf8f3] border border-[#e4ded0]">
                    <div>
                      <span className="block font-semibold text-[#18221e]">
                        Package collectif
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        10 séances de 1 h 30 sur 2 mois
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block font-heading text-2xl font-semibold text-[#124837]">
                        485 €
                      </span>
                      <span className="block text-xs text-[#5b6963]">
                        / pers.{" "}
                        <span className="line-through">au lieu de 530 €</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#5b6963]">
              Pour le moment, la réservation directe en ligne concerne les formules séance individuelle (125 €) et séance collective (53 € / personne).
            </p>
          </div>
        )}

        {/* 3 BLOCS PÉDAGOGIQUES POUR BIEN COMPRENDRE L'OFFRE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10">
          <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 space-y-4">
            <span className="block font-heading text-2xl text-[#96763f]">
              01
            </span>
            <h2 className="font-heading text-xl font-medium text-[#18221e]">
              Ce qui est compris
            </h2>
            <ul className="space-y-3 text-[15px] text-[#33403b] leading-relaxed">
              {info.included.map((line, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 space-y-4">
            <span className="block font-heading text-2xl text-[#96763f]">
              02
            </span>
            <h2 className="font-heading text-xl font-medium text-[#18221e]">
              Les bénéfices attendus
            </h2>
            <ul className="space-y-3 text-[15px] text-[#33403b] leading-relaxed">
              {info.outcomes.map((line, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className={`rounded-[24px] p-7 border flex flex-col justify-between space-y-5 ${
              isB2B
                ? "bg-[#f8f6fb] border-[#e2d9ea]"
                : "bg-[#faf8f3] border-[#e4ded0]"
            }`}
          >
            <div className="space-y-3">
              <span className="block font-heading text-2xl text-[#96763f]">
                03
              </span>
              <h2 className="font-heading text-xl font-medium text-[#18221e]">
                À qui s’adresse cette offre ?
              </h2>
              <p className="text-[15px] text-[#33403b] leading-relaxed">
                {info.audience}
              </p>
              <p className="text-sm text-[#5b6963] pt-2 border-t border-[#e4ded0] leading-relaxed">
                <strong className="text-[#18221e]">Déroulement :</strong>{" "}
                {info.formatLabel}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border-l-3 border-l-[#bfa36f] text-sm text-[#33403b] leading-relaxed">
              {info.practicalNote}
            </div>
          </div>
        </div>

        {/* BANNIÈRE DEVIS POUR TOUTE PRESTATION ENTREPRISE */}
        {isB2B && (
          <div className="mt-10 bg-[#463256] text-white rounded-[26px] p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-[680px]">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ead9b5]">
                Intervention sur mesure
              </span>
              <h3 className="font-heading text-2xl font-medium text-white">
                Adaptons ensemble le format, les dates et le nombre de participants
              </h3>
              <p className="text-[15px] text-white/85 leading-relaxed">
                Demi-journée, journée complète ou plusieurs jours consécutifs : décrivez votre contexte et choisissez vos dates envisagées en quelques clics.
              </p>
            </div>
            <Link
              to={quoteDestination}
              className="inline-flex items-center justify-center bg-[#ead9b5] hover:bg-white text-[#18221e] font-semibold text-[15px] px-8 py-4 rounded-full transition-colors shrink-0"
            >
              Demander un devis &rarr;
            </Link>
          </div>
        )}

        {/* AUTRES OFFRES */}
        {relatedItems.length > 0 && (
          <div className="mt-16 pt-12 border-t border-[#e4ded0]">
            <div className="flex items-center justify-between gap-4 mb-7">
              <h2 className="font-heading text-2xl font-medium text-[#124837]">
                Autres accompagnements susceptibles de vous intéresser
              </h2>
              <Link
                to={isB2B ? "/entreprises#section-solutions-b2b" : "/boutique"}
                className="text-[15px] font-semibold text-[#96763f] hover:underline shrink-0"
              >
                Tout voir &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedItems.map((rel) => (
                <Link
                  key={rel.id}
                  to={getProductDetailUrl(rel)}
                  className="group bg-white border border-[#e4ded0] hover:border-[#bfa36f] rounded-[22px] overflow-hidden flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="w-full h-40 overflow-hidden bg-[#f5f1e8]">
                      <img
                        src={rel.image}
                        alt={rel.title}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5 pb-3">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f] mb-1">
                        {rel.sectionTitle || rel.tag}
                      </span>
                      <h3
                        className={`font-heading text-lg font-medium mb-1.5 ${
                          isB2B ? "text-[#463256]" : "text-[#124837]"
                        }`}
                      >
                        {renderTitleWithGold(rel.title, rel.highlightGold)}
                      </h3>
                      <p className="text-sm text-[#5b6963] line-clamp-2">
                        {rel.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-3.5 border-t border-[#efeae0] flex items-center justify-between text-sm font-semibold bg-[#faf8f3]/50">
                    <span className={isB2B ? "text-[#463256]" : "text-[#124837]"}>
                      {rel.price}
                    </span>
                    <span className="text-[#96763f]">Voir le détail &rarr;</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
