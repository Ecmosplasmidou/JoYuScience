export type UniverseType = "particuliers" | "entreprises" | "mixte";
export type FilterKey =
  | "all"
  | "particuliers"
  | "entreprises"
  | "ibooks"
  | "retraites"
  | "coaching"
  | "ateliers";

export interface CatalogItem {
  id: string;
  title: string;
  highlightGold?: string;
  tag: string;
  description: string;
  duration: string;
  price: string;
  priceNote: string;
  image: string;
  universe: UniverseType;
  categories: FilterKey[];
  layout: "spotlight" | "feature" | "row";
  badge?: { text: string; variant: "gold" | "green" | "plum" };
  ribbon?: string;
  ctaLabel: string;
  requiresAccount?: boolean; // false uniquement pour les iBooks en accès autonome
  downloadUrl?: string;
  downloadFileName?: string;
}

export interface CatalogSection {
  number: string;
  eyebrow?: string;
  title: string;
  highlightGold?: string;
  subtitle: string;
  universe: UniverseType;
  categories: FilterKey[];
  items: CatalogItem[];
}

export const CATALOG_SECTIONS: CatalogSection[] = [
  {
    number: "01",
    title: "iBooks & Guides Numériques",
    subtitle: "Accès immédiat par téléchargement • Lecture libre sur tous vos écrans",
    universe: "particuliers",
    categories: ["particuliers", "ibooks"],
    items: [
      {
        id: "ibook-joy-food",
        title: "70 Clés Healthy",
        highlightGold: "Joy Food®",
        tag: "iBook JOY FOOD® • Lecture libre",
        description:
          "Nutrition, silhouette, vitalité : 70 recettes de jus frais, principes d’alimentation vivante et rituels quotidiens pour soutenir votre énergie physique et mentale.",
        duration: "Lecture libre",
        price: "29,96 €",
        priceNote: "TTC • Lecture libre",
        image:
          "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=800&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ibooks"],
        layout: "spotlight",
        ribbon: "Édition Phare • Accès immédiat",
        ctaLabel: "Commander l’iBook",
        requiresAccount: false,
      },
      {
        id: "autres-ibooks",
        title: "Autres iBooks Bien-être & Leadership",
        tag: "iBook • Lecture libre",
        description:
          "Bien-être, leadership, développement personnel : guides pratiques numériques pour nourrir votre clarté au quotidien.",
        duration: "Lecture libre",
        price: "19,97 €",
        priceNote: "TTC • Lecture libre",
        image:
          "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ibooks"],
        layout: "row",
        ctaLabel: "Commander",
        requiresAccount: false,
      },
    ],
  },
  {
    number: "02",
    title: "Retraites JoYu Premium",
    subtitle: "Immersions de 7 jours • Régénération, respiration et alignement",
    universe: "particuliers",
    categories: ["particuliers", "retraites"],
    items: [
      {
        id: "retraite-joyu-reset",
        title: "JoYu Reset",
        tag: "Retraite Vitalité • 7 jours",
        description:
          "Jeûne au jus, respiration, bains sonores, vitalité : une immersion complète pour régénérer le corps et apaiser l’esprit.",
        duration: "7 jours",
        price: "1 520 €",
        priceNote: "TTC • 7 jours",
        image:
          "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=85",
        universe: "particuliers",
        categories: ["particuliers", "retraites"],
        layout: "feature",
        badge: { text: "Immersion 7 jours", variant: "gold" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "retraite-core-energie",
        title: "JoYu Core Énergie",
        tag: "Retraite Présence • 7 jours",
        description:
          "Force vitale, énergie créatrice, alignement, rayonnement : réveillez votre potentiel et votre présence intérieure.",
        duration: "7 jours",
        price: "1 520 €",
        priceNote: "TTC • 7 jours",
        image:
          "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=800&q=85",
        universe: "particuliers",
        categories: ["particuliers", "retraites"],
        layout: "feature",
        badge: { text: "Alignement 7 jours", variant: "green" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "03",
    title: "Formations en ligne JoYu Science",
    subtitle: "Quatre parcours progressifs pour ancrer la méthode à votre rythme",
    universe: "particuliers",
    categories: ["particuliers", "coaching"],
    items: [
      {
        id: "formation-decouverte",
        title: "JoYu Découverte",
        tag: "Programme • 4 semaines",
        description:
          "Initiation, outils pratiques pour poser les bases de votre alignement au quotidien.",
        duration: "4 semaines",
        price: "269 €",
        priceNote: "TTC • 4 semaines",
        image:
          "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "S’inscrire",
        requiresAccount: true,
      },
      {
        id: "formation-evolution",
        title: "JoYu Évolution",
        tag: "Programme • 2 mois",
        description:
          "Leadership personnel, alignement et consolidation de vos ressources intérieures.",
        duration: "2 mois",
        price: "548 €",
        priceNote: "TTC • 2 mois",
        image:
          "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "S’inscrire",
        requiresAccount: true,
      },
      {
        id: "formation-transformation",
        title: "JoYu Transformation",
        tag: "Programme • 4 mois",
        description:
          "Méthode complète, suivi collectif pour ancrer durablement de nouvelles postures.",
        duration: "4 mois",
        price: "998 €",
        priceNote: "TTC • 4 mois",
        image:
          "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        badge: { text: "Méthode complète", variant: "gold" },
        ctaLabel: "S’inscrire",
        requiresAccount: true,
      },
      {
        id: "formation-premium",
        title: "JoYu Premium",
        tag: "Programme • 6 mois",
        description:
          "Transformation approfondie, suivi individuel sur mesure sur six mois.",
        duration: "6 mois",
        price: "2 600 €",
        priceNote: "TTC • 6 mois",
        image:
          "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "S’inscrire",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "04",
    title: "JoYu Innov Coaching",
    subtitle: "Accompagnement individuel sur mesure • En visioconférence ou présentiel",
    universe: "particuliers",
    categories: ["particuliers", "coaching"],
    items: [
      {
        id: "seance-decouverte",
        title: "Séance découverte",
        tag: "Individuel • 1 h*",
        description:
          "Bilan des besoins et objectifs pour définir votre feuille de route personnalisée.",
        duration: "1 h*",
        price: "89 €",
        priceNote: "TTC • 1 h*",
        image:
          "https://images.unsplash.com/photo-1573497620053-ea5300f94f21?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        badge: { text: "Premier pas", variant: "green" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "coaching-individuel",
        title: "Coaching individuel",
        tag: "Individuel • 1 h à 1 h 30",
        description:
          "Clarté, leadership, alignement : séance dédiée à votre évolution personnelle et relationnelle.",
        duration: "1 h à 1 h 30",
        price: "125 €",
        priceNote: "TTC • 1 h à 1 h 30",
        image:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "package-coaching-5",
        title: "Package coaching",
        tag: "Forfait • 5 séances",
        description:
          "Accompagnement personnalisé sur 5 séances pour ancrer vos nouvelles ressources.",
        duration: "5 séances",
        price: "548 €",
        priceNote: "TTC • 5 séances",
        image:
          "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "package-approfondi-10",
        title: "Package approfondi",
        tag: "Forfait • 10 séances",
        description:
          "Transformation durable sur 10 séances pour un déploiement complet de votre leadership.",
        duration: "10 séances",
        price: "998 €",
        priceNote: "TTC • 10 séances",
        image:
          "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "05",
    title: "JoYu Breathwork & Force Vitale",
    subtitle: "Respiration · Libération · Reconnexion",
    universe: "particuliers",
    categories: ["particuliers", "ateliers"],
    items: [
      {
        id: "breathwork-individuel",
        title: "JoYu Breathwork & Force Vitale — Individuelle",
        tag: "Séance individuelle • 1 h 30",
        description:
          "Respiration · Libération · Reconnexion : séance individuelle guidée pour libérer les tensions, réguler le système nerveux et réactiver votre force vitale.",
        duration: "1 h 30",
        price: "125 €",
        priceNote: "TTC • 1 h 30",
        image:
          "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        badge: { text: "Individuelle", variant: "green" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "breathwork-collectif",
        title: "JoYu Breathwork & Force Vitale — Collective",
        tag: "Séance collective • 1 h 30",
        description:
          "Respiration · Libération · Reconnexion : séance collective de respiration et pratiques neurocorporelles pour stimuler votre vitalité et votre clarté.",
        duration: "1 h 30",
        price: "53 €",
        priceNote: "/ personne • 1 h 30",
        image:
          "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        badge: { text: "Collective", variant: "gold" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "06",
    title: "",
    highlightGold: "Joy Food®",
    subtitle: "Alimentation vivante, jus frais et hygiène vitale",
    universe: "particuliers",
    categories: ["particuliers", "ibooks", "ateliers"],
    items: [
      {
        id: "accompagnement-nutritionnel",
        title: "Accompagnement nutritionnel",
        tag: "Individuel • 1 h*",
        description:
          "Vitalité, silhouette, alimentation : conseils personnalisés pour optimiser votre énergie.",
        duration: "1 h*",
        price: "98 €",
        priceNote: "TTC • 1 h*",
        image:
          "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "atelier-joy-food",
        title: "Atelier",
        highlightGold: "Joy Food®",
        tag: "Atelier • 2 h*",
        description:
          "Nutrition, alimentation saine : découverte pratique des jus frais et clés d’alimentation vivante.",
        duration: "2 h*",
        price: "89 €",
        priceNote: "/ pers. • 2 h*",
        image:
          "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "07",
    eyebrow: "Solutions Entreprises",
    title: "Formations professionnelles",
    subtitle: "Programmes intra-entreprise d’une journée • Dirigeants, managers et équipes",
    universe: "entreprises",
    categories: ["entreprises", "coaching"],
    items: [
      {
        id: "formation-leadership-30",
        title: "Leadership & Management 3.0",
        tag: "Formation • 1 jour",
        description:
          "Management, leadership personnel pour fédérer les équipes et responsabiliser les collaborateurs.",
        duration: "1 jour",
        price: "1 493 €",
        priceNote: "HT • 1 jour",
        image:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=85",
        universe: "entreprises",
        categories: ["entreprises", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "formation-stress-neuro",
        title: "Stress & Ressources neurocorporelles",
        tag: "Formation • 1 jour",
        description:
          "Régulation, prévention des risques psychosociaux et maîtrise de soi sous pression.",
        duration: "1 jour",
        price: "998 €",
        priceNote: "HT • 1 jour",
        image:
          "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=85",
        universe: "entreprises",
        categories: ["entreprises", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "formation-communication",
        title: "Communication & Cohésion",
        tag: "Formation • 1 jour",
        description:
          "Coopération, relations humaines et écoute constructive au sein des collectifs.",
        duration: "1 jour",
        price: "1 295 €",
        priceNote: "HT • 1 jour",
        image:
          "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=85",
        universe: "entreprises",
        categories: ["entreprises", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "formation-officines",
        title: "Officines & Équipes commerciales",
        tag: "Spécialisé • 1 jour",
        description:
          "Vente, conseil, management : posture relationnelle, qualité de conseil et cohésion d’équipe.",
        duration: "1 jour",
        price: "1 295 €",
        priceNote: "HT • 1 jour",
        image:
          "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=85",
        universe: "entreprises",
        categories: ["entreprises", "coaching"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "08",
    title: "Team Building JoYu Science",
    subtitle: "Journée collective pour fédérer et stimuler l’intelligence d’équipe",
    universe: "entreprises",
    categories: ["entreprises", "retraites"],
    items: [
      {
        id: "team-building-collective",
        title: "Expérience collective JoYu Science",
        tag: "Team Building • 1 journée*",
        description:
          "Cohésion, confiance, coopération : une journée immersive alliant dynamiques neurocorporelles et intelligence collective pour renforcer durablement les liens de votre équipe.",
        duration: "1 journée*",
        price: "1 799 €",
        priceNote: "HT • 1 journée*",
        image:
          "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=800&q=85",
        universe: "entreprises",
        categories: ["entreprises", "retraites"],
        layout: "spotlight",
        ribbon: "Cohésion & Intelligence Collective",
        ctaLabel: "Planifier la journée",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "09",
    title: "Ateliers & Conférences",
    subtitle: "Formats collectifs courts et interventions inspirantes",
    universe: "mixte",
    categories: ["particuliers", "entreprises", "ateliers"],
    items: [
      {
        id: "atelier-decouverte",
        title: "Atelier collectif découverte",
        tag: "Atelier • 1 h à 1 h 30",
        description: "Initiation pratique aux outils JoYu Science en petit groupe.",
        duration: "1 h à 1 h 30",
        price: "89 €",
        priceNote: "/ pers. • 1 h à 1 h 30",
        image:
          "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "atelier-approfondi",
        title: "Atelier collectif approfondi",
        tag: "Atelier • 2 à 3 h",
        description:
          "Exploration approfondie des ressources neurocorporelles et de l’alignement.",
        duration: "2 à 3 h",
        price: "125 €",
        priceNote: "/ pers. • 2 à 3 h",
        image:
          "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=85",
        universe: "particuliers",
        categories: ["particuliers", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "atelier-entreprise",
        title: "Atelier entreprise",
        tag: "Entreprise • 1 h 30 à 2 h",
        description:
          "Atelier thématique sur site pour dynamiser la qualité de vie au travail.",
        duration: "1 h 30 à 2 h",
        price: "179 €",
        priceNote: "HT • 1 h 30 à 2 h",
        image:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=85",
        universe: "entreprises",
        categories: ["entreprises", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "conference-courte",
        title: "Conférence courte",
        tag: "Conférence • 45 min à 1 h",
        description:
          "Leadership, neurosciences appliquées : intervention inspirante pour vos événements.",
        duration: "45 min à 1 h",
        price: "269 €",
        priceNote: "HT • 45 min à 1 h",
        image:
          "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=600&q=85",
        universe: "mixte",
        categories: ["particuliers", "entreprises", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
      {
        id: "conference-approfondie",
        title: "Conférence approfondie",
        tag: "Conférence • 1 h 30 à 2 h",
        description:
          "Conférence interactive suivie d’un temps d’échanges et d’applications concrètes.",
        duration: "1 h 30 à 2 h",
        price: "359 €",
        priceNote: "HT • 1 h 30 à 2 h",
        image:
          "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=85",
        universe: "mixte",
        categories: ["particuliers", "entreprises", "ateliers"],
        layout: "row",
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
  {
    number: "10",
    eyebrow: "Accompagnement Dirigeants & CODIR",
    title: "Séminaires & Coaching Entreprises",
    subtitle: "Dispositifs sur mesure pour les décideurs et comités de direction",
    universe: "entreprises",
    categories: ["entreprises", "retraites", "coaching"],
    items: [
      {
        id: "seminaire-joyu-science",
        title: "Séminaire JoYu Science",
        tag: "Séminaire • 1 journée*",
        description:
          "Immersion, leadership, cohésion pour aligner vos équipes dirigeantes et opérationnelles.",
        duration: "1 journée*",
        price: "Dès 2 492 €",
        priceNote: "HT • 1 journée*",
        image:
          "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=85",
        universe: "entreprises",
        categories: ["entreprises", "retraites"],
        layout: "feature",
        badge: { text: "Immersion CODIR", variant: "plum" },
        ctaLabel: "Planifier",
        requiresAccount: true,
      },
      {
        id: "coaching-dirigeant",
        title: "Coaching dirigeant / manager",
        tag: "Individuel • 1 h à 1 h 30*",
        description:
          "Leadership et accompagnement individuel pour soutenir la prise de décision et la posture managériale.",
        duration: "1 h à 1 h 30*",
        price: "179 €",
        priceNote: "HT • 1 h à 1 h 30*",
        image:
          "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=85",
        universe: "entreprises",
        categories: ["entreprises", "coaching"],
        layout: "feature",
        badge: { text: "Exécutif", variant: "gold" },
        ctaLabel: "Réserver",
        requiresAccount: true,
      },
    ],
  },
];