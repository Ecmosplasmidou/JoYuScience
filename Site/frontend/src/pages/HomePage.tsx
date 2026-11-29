import { Link } from "react-router-dom";
import { Brain, Waves, Users, Check } from "lucide-react";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { BookingWidget } from "../components/sections/BookingWidget";
import { AnimatedCounter } from "../components/sections/AnimatedCounter";

const OFFERS = [
  {
    title: "Formations",
    desc: "Leadership · Management · Communication",
    img: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
    to: "/entreprises",
  },
  {
    title: "Team building",
    desc: "Cohésion & intelligence collective",
    img: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=80",
    to: "/entreprises",
  },
  {
    title: "Packages JoYu Coaching",
    desc: "Séances individuelles & parcours personnalisés",
    img: "https://images.unsplash.com/photo-1573497620053-ea5300f94f21?auto=format&fit=crop&w=600&q=80",
    to: "/particuliers",
  },
  {
    title: "Retraites",
    desc: "Vitalité · Respiration · Activation énergie vitale",
    img: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80",
    to: "/particuliers",
  },
  {
    title: "iBook JOY FOOD®",
    gold: "JOY FOOD®",
    desc: "Nutrition · Vitalité",
    img: "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=80",
    to: "/boutique",
  },
  {
    title: "Ateliers & conférences",
    desc: "Pratiques collectives & découvertes",
    img: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
    to: "/boutique",
  },
];

const TESTIMONIALS = [
  {
    text: "« Un accompagnement d’une rare justesse. Dès les premières séances, j’ai retrouvé une clarté intérieure et une sérénité durable dans mes décisions. »",
    name: "Claire Fontenay",
    role: "Directrice des Opérations • Océan Indien",
  },
  {
    text: "« Le parcours de 5 séances suivi de la retraite a transformé ma posture managériale et apaisé durablement la communication avec mes équipes. »",
    name: "Marc-Antoine Hoarau",
    role: "Dirigeant d’entreprise • La Réunion",
  },
  {
    text: "« L’alliance des neurosciences et des pratiques respiratoires offre des outils concrets, immédiatement applicables face à la pression quotidienne. »",
    name: "Sonia Kervadec",
    role: "Directrice des Ressources Humaines",
  },
  {
    text: "« Une présence authentique et bienveillante. Les ateliers collectifs ont recréé un véritable climat de confiance et de cohésion au sein du service. »",
    name: "Laurent Deschamps",
    role: "Responsable d’équipe • Île Maurice",
  },
];

export function HomePage() {
  return (
    <div>
      {/* 1. HERO PLEIN ÉCRAN */}
      <section className="relative w-full min-h-[calc(100svh-76px)] md:min-h-[calc(100svh-84px)] flex items-center justify-center text-center overflow-hidden py-14">
        <img
          src="/assets/accueil/Hero_accueil.jpg"
          alt="Échange naturel et souriant en terrasse ouverte sur la nature tropicale"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#093124]/35 via-[#0f4a38]/50 to-[#093124]/65" />

        <div className="relative z-10 max-w-[860px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-sm font-bold tracking-[0.12em] uppercase text-white bg-[#093124]/65 backdrop-blur-md border border-[#e5cf9e]/60 px-4 py-1.5 rounded-full mb-5">
            Neurosciences <span className="text-[#b89961] mx-1">&middot;</span> Leadership{" "}
            <span className="text-[#b89961] mx-1">&middot;</span> Corps{" "}
            <span className="text-[#b89961] mx-1">&middot;</span> Esprit
          </p>

          <h1 className="font-heading text-2xl sm:text-4xl lg:text-[2.55rem] font-semibold leading-tight text-white drop-shadow mb-5">
            Développer ses capacités et son leadership personnel pour plus de sérénité, de cohésion, d’impact et de performance durable.
          </h1>

          <p className="text-base md:text-lg text-white/95 max-w-[720px] mx-auto mb-8 leading-relaxed">
            Face à l’accélération du monde, à la <strong>pression</strong> et à la <strong>perte de repères</strong>, il devient essentiel de renforcer nos ressources intérieures pour mieux vivre, agir et interagir.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[300px] sm:max-w-none mx-auto">
            <Link
              to="/particuliers"
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Particuliers &rarr;
            </Link>
            <Link
              to="/entreprises"
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-[#452e57] hover:bg-[#311f3f] text-white font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Entreprises &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 2. LA MÉTHODE JOYU SCIENCE */}
      <section className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[26px] p-6 sm:p-9 lg:p-11 shadow-sm">
            <div className="max-w-[780px] mx-auto text-center mb-8">
              <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
                Architecture intégrative
              </span>
              <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-3">
                La méthode JoYu Science
              </h2>
              <p className="text-sm md:text-base text-[#141f1b] leading-relaxed">
                Et si le changement commençait de l’intérieur ? Face à la <strong>pression</strong>, la <strong>perte de repères</strong>, la <strong>surcharge mentale</strong>, les <strong>tensions relationnelles</strong>, le <strong>désengagement</strong> ou le <strong>turnover</strong>, notre méthode relie <strong>ressources neurocorporelles</strong> et <strong>leadership personnel</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.55fr] gap-8 items-center">
              <VennDiagramSvg />

              <div>
                <div className="flex md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-3 overflow-x-auto snap-x snap-mandatory pb-3 md:pb-0 no-scrollbar">
                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center shadow-xs">
                    <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mb-3">
                      <Brain className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">1. Discerner</h4>
                    <p className="text-xs text-[#2f3b37] leading-relaxed">
                      Affiner ses perceptions et développer sa lucidité face à la <strong>pression</strong>.
                    </p>
                  </div>

                  <span className="hidden md:inline-block self-center text-[#0f4a38] font-bold text-lg">&rarr;</span>

                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center shadow-xs">
                    <span className="w-11 h-11 rounded-full bg-[#b89961]/20 text-[#9e7d43] inline-flex items-center justify-center mb-3">
                      <Waves className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">2. Aligner &amp; Ancrer</h4>
                    <p className="text-xs text-[#2f3b37] leading-relaxed">
                      Mobiliser ses <strong>ressources neurocorporelles</strong> et apaiser la <strong>surcharge mentale</strong>.
                    </p>
                  </div>

                  <span className="hidden md:inline-block self-center text-[#0f4a38] font-bold text-lg">&rarr;</span>

                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center shadow-xs">
                    <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mb-3">
                      <Users className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">3. Transformer &amp; Interagir</h4>
                    <p className="text-xs text-[#2f3b37] leading-relaxed">
                      Développer son <strong>leadership personnel</strong> et son impact relationnel.
                    </p>
                  </div>
                </div>

                <div className="text-center mt-7">
                  <Link
                    to="/methode"
                    className="inline-flex items-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm px-8 py-3.5 rounded-full border-2 border-[#b89961] shadow-lg transition-all"
                  >
                    Découvrir la méthode &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CARROUSEL HORIZONTAL DES OFFRES */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] text-center mb-8">
            Offres JoYu Science
          </h2>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar">
            {OFFERS.map((offer) => (
              <Link
                key={offer.title}
                to={offer.to}
                className="flex-none w-[75%] sm:w-[44%] lg:w-[calc(25%-12px)] snap-start bg-white border border-[#dfd9ca] hover:border-[#b89961] rounded-[22px] p-3 flex flex-col justify-between shadow-sm hover:-translate-y-1 transition-all"
              >
                <div className="w-full h-38 rounded-2xl overflow-hidden bg-[#fbf9f4]">
                  <img src={offer.img} alt={offer.title} className="w-full h-full object-cover object-[center_25%]" />
                </div>
                <div className="pt-3.5 px-1.5 pb-1 flex flex-col flex-1">
                  <h3 className="font-bold text-[15px] text-[#0f4a38] mb-1.5">
                    {offer.gold ? (
                      <>
                        iBook <span className="text-[#9e7d43]">{offer.gold}</span>
                      </>
                    ) : (
                      offer.title
                    )}
                  </h3>
                  <p className="text-xs text-[#2f3b37] leading-relaxed mb-3 flex-1">{offer.desc}</p>
                  <span className="text-[#0f4a38] font-bold text-base">&rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. L'ACCOMPAGNEMENT JOYU SCIENCE */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-[26px] p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-8 lg:gap-11 items-center">
              <div className="w-full h-[270px] sm:h-[340px] rounded-[24px] overflow-hidden shadow-md">
                <img
                  src="/assets/Section_Accompagnement_Christie/accueil-apropos.jpg"
                  alt="L’accompagnement JoYu Science"
                  className="w-full h-full object-cover object-[center_20%]"
                />
              </div>

              <div>
                <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
                  Expertise &amp; Présence
                </span>
                <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-5">
                  L’accompagnement JoYu Science
                </h2>

                <ul className="flex flex-col gap-4 text-sm md:text-base text-[#141f1b]">
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Plus de <strong>20 ans d’expérience</strong> dans l’accompagnement humain, enrichis par des formations en coaching, neurosciences appliquées, nutrition et pratiques neurocorporelles.
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Une <strong>approche intégrative, perspicace et innovante</strong>, associant rigueur, intuition et compréhension profonde des mécanismes humains.
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Une <strong>présence authentique</strong>, une écoute fine où les transformations se vivent avec une étonnante fluidité, tout en étant profondes et durables.
                    </span>
                  </li>
                </ul>

                <div className="mt-6">
                  <Link
                    to="/a-propos"
                    className="inline-flex items-center gap-2 font-bold text-sm text-[#0f4a38] hover:text-[#9e7d43] transition-colors"
                  >
                    En découvrir davantage &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CHIFFRES CLÉS AVEC COMPTAGE DYNAMIQUE */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { target: 20, label: "Années d’expérience", sub: "Accompagnement humain & leadership" },
              { target: 1500, label: "Personnes accompagnées", sub: "Séances individuelles, retraites & ateliers" },
              { target: 120, label: "Références entreprises", sub: "Dirigeants, CODIR & équipes accompagnés" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#fbf9f4] border border-[#dfd9ca] border-b-4 border-b-[#b89961] rounded-[22px] p-8 text-center shadow-xs hover:bg-white hover:-translate-y-1 transition-all"
              >
                <span className="block font-heading text-4xl md:text-5xl font-bold text-[#0f4a38] mb-2">
                  <AnimatedCounter target={stat.target} />
                </span>
                <span className="block text-base font-bold text-[#141f1b] mb-1">{stat.label}</span>
                <span className="block text-xs text-[#52605b]">{stat.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TÉMOIGNAGES CLIENTS */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center mb-8">
            <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
              Retours d’expérience
            </span>
            <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38]">
              Témoignages clients
            </h2>
          </div>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar">
            {TESTIMONIALS.map((t) => (
              <article
                key={t.name}
                className="flex-none w-[84%] sm:w-[48%] lg:w-[calc(33.333%-11px)] snap-start bg-white border border-[#dfd9ca] hover:border-[#b89961] rounded-[22px] p-6 flex flex-col justify-between shadow-sm transition-all"
              >
                <p className="text-sm text-[#141f1b] leading-relaxed mb-5">{t.text}</p>
                <div className="border-t border-[#dfd9ca] pt-3">
                  <span className="block text-sm font-bold text-[#0f4a38]">{t.name}</span>
                  <span className="block text-xs text-[#52605b]">{t.role}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. BARRE DE RÉSERVATION */}
      <section className="pt-10 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <BookingWidget
            variant="green"
            eyebrow="Disponibilités en direct"
            title="Réservez votre expérience"
            ctaLabel="Réserver →"
          />
        </div>
      </section>
    </div>
  );
}