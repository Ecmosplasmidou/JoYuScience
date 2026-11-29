import { Link } from "react-router-dom";
import {
  Brain,
  Layers,
  TrendingUp,
  GraduationCap,
  Users,
  UserCheck,
  Leaf,
  Mic,
  Target,
  Share2,
} from "lucide-react";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { BookingWidget } from "../components/sections/BookingWidget";
import { useAuth } from "../context/AuthContext";
import { Building2, Lock, ArrowRight } from "lucide-react";

const B2B_SOLUTIONS = [
  {
    title: "Formations en entreprise",
    desc: "Leadership, communication et management 3.0",
    img: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
    Icon: GraduationCap,
  },
  {
    title: "Team Building",
    desc: "Cohésion, confiance et intelligence collective",
    img: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=80",
    Icon: Users,
  },
  {
    title: "Accompagnements sur mesure",
    desc: "Dirigeants, managers et RH : parcours personnalisés",
    img: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=80",
    Icon: UserCheck,
  },
  {
    title: "Gestion du stress & performance",
    desc: "Maîtrise du stress, gestion de soi et performance durable",
    img: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80",
    Icon: Leaf,
  },
  {
    title: "Séminaires JoYu Science",
    desc: "Leadership, performance et cohésion humaine",
    img: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=600&q=80",
    Icon: Mic,
  },
];

const RESULTS_PILLARS = [
  {
    kpi: "Motivation & Sens",
    title: "Engagement renforcé",
    desc: "Mobilisation durable des collaborateurs autour d’une vision claire et réduction significative du désengagement.",
    Icon: Target,
  },
  {
    kpi: "Communication 3.0",
    title: "Cohésion d’équipe",
    desc: "Apaisement des tensions relationnelles, écoute active et fluidité de coopération inter-services.",
    Icon: Users,
  },
  {
    kpi: "Prévention RPS & QVT",
    title: "Bien-être & équilibre",
    desc: "Régulation de la surcharge mentale, prévention de l’épuisement et amélioration durable du climat interne.",
    Icon: Leaf,
  },
  {
    kpi: "Fidélisation & Impact",
    title: "Performance durable",
    desc: "Prise de décision lucide sous pression, baisse du turnover et efficacité collective pérenne.",
    Icon: TrendingUp,
  },
  {
    kpi: "Management 3.0",
    title: "Agilité & innovation",
    desc: "Autonomie responsabilisante des managers et capacité d’adaptation sereine face aux transformations.",
    Icon: Share2,
    wideDesktop: true,
  },
];

export function EntreprisesPage() {
    const { user, profile, loading } = useAuth();
    const isParticulierConnected = !loading && Boolean(user) && profile?.role === "particulier";
    const reservationTarget = user
    ? "/reservation?offer=Rendez-vous%20diagnostic%20Entreprise"
    : "/connexion?redirect=%2Freservation%3Foffer%3DRendez-vous%2520diagnostic%2520Entreprise";
    if (isParticulierConnected) {
        return (
        <div className="min-h-[calc(100svh-84px)] bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white py-20 px-5 flex items-center justify-center">
            <div className="max-w-[560px] w-full bg-white border-2 border-[#b89961] rounded-[26px] p-8 sm:p-10 text-center shadow-md space-y-5">
            <span className="w-14 h-14 rounded-2xl bg-[#452e57]/10 text-[#452e57] inline-flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
            </span>

            <div>
                <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#452e57] mb-2">
                Espace Réservé aux Entreprises (B2B)
                </span>
                <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#0f4a38]">
                Accès réservé aux comptes <span className="text-[#452e57]">Entreprise</span>
                </h1>
                <p className="text-sm text-[#2f3b37] mt-3 leading-relaxed">
                Vous êtes actuellement connecté avec un compte <strong>Particulier</strong> ({profile?.email}). Les dispositifs B2B, formations intra-entreprise et demandes de devis sont accessibles uniquement depuis un compte Entreprise.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <Link
                to="/particuliers"
                className="inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-xs sm:text-sm px-6 py-3.5 rounded-full border border-[#b89961] transition-all"
                >
                <span>Retourner à l’espace Particuliers</span>
                <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                to="/boutique"
                className="inline-flex items-center justify-center bg-[#fbf9f4] hover:bg-[#f7f4ec] text-[#0f4a38] font-bold text-xs sm:text-sm px-6 py-3.5 rounded-full border border-[#dfd9ca] transition-all"
                >
                Voir mon catalogue
                </Link>
            </div>
            </div>
        </div>
        );
    }

  return (
    <div>
      {/* 1. HERO ENTREPRISES (VIOLET PRUNE) */}
      <section className="relative w-full min-h-[calc(100svh-76px)] md:min-h-[calc(100svh-84px)] flex items-center justify-center text-center overflow-hidden py-14">
        <img
          src="/assets/entreprises/Hero_entreprise.jpg"
          alt="Dirigeants, managers et équipes en atelier collaboratif"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#311f3f]/40 via-[#452e57]/55 to-[#311f3f]/70" />

        <div className="relative z-10 max-w-[860px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-sm font-bold tracking-[0.12em] uppercase text-white bg-[#311f3f]/70 backdrop-blur-md border border-[#e5cf9e]/60 px-4 py-1.5 rounded-full mb-5">
            Entreprises <span className="text-[#b89961] mx-1">&middot;</span> Dirigeants &bull; Managers &bull; RH &bull; Équipes
          </p>

          <h1 className="font-heading text-2xl sm:text-4xl lg:text-[2.55rem] font-semibold leading-tight text-white drop-shadow mb-5">
            Leadership, nouveau management et{" "}
            <span className="text-[#e5cf9e]">performance durable</span>
          </h1>

          <p className="text-base md:text-lg text-white/95 max-w-[740px] mx-auto mb-8 leading-relaxed">
            Face à un contexte exigeant – <strong>pression</strong> accrue, <strong>surcharge mentale</strong>, <strong>tensions relationnelles</strong>, baisse d’engagement ou <strong>turnover</strong> – JoYu Science accompagne les dirigeants, managers, RH et équipes pour renforcer la performance, la cohésion et la qualité de vie au travail.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[300px] sm:max-w-none mx-auto">
            <Link
              to={reservationTarget}
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-[#452e57] hover:bg-[#311f3f] text-white font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Planifier un échange &rarr;
            </Link>
            <a
              href="#section-solutions-b2b"
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-white hover:bg-[#f7f4ec] text-[#452e57] font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Nos solutions &darr;
            </a>
          </div>
        </div>
      </section>

      {/* 2. ENCADRÉ MÉTHODE JOYU SCIENCE */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[26px] p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr_1.1fr] gap-8 items-center">
              <div className="border-l-3 border-[#b89961] pl-5">
                <h2 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-3">
                  La méthode JoYu Science
                </h2>
                <p className="text-sm text-[#141f1b] leading-relaxed mb-5">
                  Une approche intégrative qui allie neurosciences, <strong>ressources neurocorporelles</strong>, management 3.0 et <strong>leadership personnel</strong>, pour des organisations plus performantes, humaines et durables.
                </p>
                <Link
                  to="/methode"
                  className="inline-flex items-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm px-7 py-3 rounded-full border-2 border-[#b89961] shadow-md transition-all"
                >
                  Découvrir la méthode &rarr;
                </Link>
              </div>

              <VennDiagramSvg />

              <div className="flex flex-col gap-4 lg:border-l lg:border-[#dfd9ca] lg:pl-6">
                <div className="flex items-start gap-3.5">
                  <span className="w-9.5 h-9.5 rounded-xl bg-white border border-[#dfd9ca] text-[#452e57] inline-flex items-center justify-center shrink-0">
                    <Brain className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm text-[#141f1b]">Discerner</h4>
                    <p className="text-xs text-[#2f3b37]">
                      Clarifier les enjeux face à la <strong>pression</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="w-9.5 h-9.5 rounded-xl bg-white border border-[#dfd9ca] text-[#9e7d43] inline-flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm text-[#141f1b]">Aligner &amp; Ancrer</h4>
                    <p className="text-xs text-[#2f3b37]">
                      Réguler la <strong>surcharge mentale</strong> et mobiliser l’énergie
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="w-9.5 h-9.5 rounded-xl bg-white border border-[#dfd9ca] text-[#0f4a38] inline-flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm text-[#141f1b]">Transformer &amp; Interagir</h4>
                    <p className="text-xs text-[#2f3b37]">
                      Prévenir le <strong>désengagement</strong> et le <strong>turnover</strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. NOS SOLUTIONS POUR LES ENTREPRISES */}
      <section id="section-solutions-b2b" className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] text-center mb-9">
            Nos solutions pour les entreprises
          </h2>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar">
            {B2B_SOLUTIONS.map((sol) => (
              <Link
                key={sol.title}
                to={reservationTarget}
                className="flex-none w-[75%] sm:w-[44%] lg:w-[calc(25%-12px)] snap-start bg-white border border-[#dfd9ca] hover:border-[#b89961] rounded-[22px] overflow-hidden flex flex-col text-center shadow-sm hover:-translate-y-1 transition-all group"
              >
                <div className="relative w-full h-38 bg-[#fbf9f4]">
                  <img
                    src={sol.img}
                    alt={sol.title}
                    className="w-full h-full object-cover object-[center_25%]"
                  />
                  <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-10.5 h-10.5 rounded-full bg-[#452e57] text-white border-3 border-white inline-flex items-center justify-center shadow-md">
                    <sol.Icon className="w-4.5 h-4.5" />
                  </span>
                </div>
                <div className="pt-8 px-4 pb-5 flex flex-col items-center flex-1">
                  <h3 className="font-bold text-sm text-[#452e57] mb-2">{sol.title}</h3>
                  <p className="text-xs text-[#2f3b37] leading-relaxed mb-4 flex-1">{sol.desc}</p>
                  <span className="w-7.5 h-7.5 rounded-full border border-[#dfd9ca] group-hover:bg-[#452e57] group-hover:text-white group-hover:border-[#452e57] inline-flex items-center justify-center text-xs transition-colors">
                    &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. DES RÉSULTATS CONCRETS ET MESURABLES */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-gradient-to-br from-[#311f3f] via-[#452e57] to-[#0f4a38] text-white rounded-[26px] border border-[#e5cf9e]/45 px-5 py-9 sm:px-10 sm:py-12 lg:p-14 shadow-2xl">
            <div className="text-center max-w-[760px] mx-auto mb-10">
              <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#e5cf9e] mb-2.5">
                Impact &amp; Suivi d’intervention
              </span>
              <h2 className="font-heading text-2xl md:text-3xl font-semibold text-white mb-3.5">
                Des résultats concrets et mesurables
              </h2>
              <p className="text-sm md:text-base text-white/90 leading-relaxed">
                Chaque programme s’appuie sur un diagnostic initial avec la direction et les ressources humaines, suivi d’une évaluation à chaud et à froid des évolutions managériales et collectives.
              </p>
            </div>

            <div className="flex lg:grid lg:grid-cols-3 gap-4 lg:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-4 lg:pb-0 mb-8 no-scrollbar">
              {RESULTS_PILLARS.map((pillar) => (
                <article
                  key={pillar.title}
                  className={`flex-none w-[82%] sm:w-[60%] lg:w-auto snap-start bg-white/8 backdrop-blur-md border border-[#e5cf9e]/30 hover:border-[#e5cf9e] rounded-[22px] p-6 flex flex-col gap-2.5 transition-all ${
                    pillar.wideDesktop ? "lg:col-span-2" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="w-11 h-11 rounded-2xl bg-[#e5cf9e]/15 border border-[#e5cf9e]/45 text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
                      <pillar.Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#e5cf9e] bg-black/25 px-3 py-1 rounded-full">
                      {pillar.kpi}
                    </span>
                  </div>
                  <h3 className="font-heading text-xl font-semibold text-white">{pillar.title}</h3>
                  <p className="text-sm text-white/90 leading-relaxed">{pillar.desc}</p>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-7 border-t border-[#e5cf9e]/30 text-center">
              <div>
                <strong className="block font-heading text-2xl font-bold text-[#e5cf9e] mb-1">120+</strong>
                <span className="text-xs md:text-sm text-white/90">
                  Organisations, CODIR et équipes accompagnés
                </span>
              </div>
              <div>
                <strong className="block font-heading text-2xl font-bold text-[#e5cf9e] mb-1">3 temps</strong>
                <span className="text-xs md:text-sm text-white/90">
                  Diagnostic initial &bull; Accompagnement &bull; Bilan à froid
                </span>
              </div>
              <div>
                <strong className="block font-heading text-2xl font-bold text-[#e5cf9e] mb-1">Sur mesure</strong>
                <span className="text-xs md:text-sm text-white/90">
                  Programmes adaptés à vos enjeux opérationnels
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BARRE DE PRISE DE RENDEZ-VOUS ENTREPRISES */}
      <section className="pt-8 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <BookingWidget
            variant="plum"
            title="Échangeons sur vos besoins"
            subtitle="Un premier rendez-vous pour étudier ensemble la solution la plus adaptée à votre organisation."
            ctaLabel="Réserver un rendez-vous →"
          />
        </div>
      </section>
    </div>
  );
}