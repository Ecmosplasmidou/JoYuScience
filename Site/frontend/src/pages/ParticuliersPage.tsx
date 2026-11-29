import { Link } from "react-router-dom";
import { Brain, Waves, Users, Check } from "lucide-react";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";
import { BookingWidget } from "../components/sections/BookingWidget";
import { useAuth } from "../context/AuthContext";

const PARTICULIER_OFFERS = [
  {
    title: "JoYu Retraite Premium",
    desc: "Jeûne, énergie, impact et charisme.",
    img: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80",
    requiresAccount: true,
    to: "/reservation?offer=Retraite%20JoYu%20Reset",
  },
  {
    title: "JoYu innov Coaching",
    desc: "Clarté, leadership personnel et guidance.",
    img: "https://images.unsplash.com/photo-1573497620053-ea5300f94f21?auto=format&fit=crop&w=600&q=80",
    requiresAccount: true,
    to: "/reservation?offer=Coaching%20individuel",
  },
  {
    title: "Breathwork, Force Vitale, Kundalini",
    desc: "Régulation, sérénité et force personnelle.",
    img: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80",
    requiresAccount: true,
    to: "/reservation",
  },
  {
    title: "Joy Food® et Vitalité",
    goldPrefix: "Joy Food®",
    titleRest: " et Vitalité",
    desc: "Pour mincir et se renforcer facilement.",
    img: "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=80",
    requiresAccount: false,
    to: "/boutique",
  },
  {
    title: "iBook 70 Clés healthy Joy Food®",
    titleStart: "iBook 70 Clés healthy ",
    goldSuffix: "Joy Food®",
    desc: "Goût, silhouette, santé.",
    img: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80",
    requiresAccount: false,
    to: "/boutique",
  },
];

export function ParticuliersPage() {
    const { user, profile } = useAuth();
    const isEntrepriseConnected =
    Boolean(user) && (profile?.role === "entreprise" || profile?.role === "admin");
    const reservationTarget = user
    ? "/reservation"
    : "/connexion?redirect=%2Freservation";
    

  return (
    <div>
        {isEntrepriseConnected && (
        <div className="bg-[#fbf9fc] border-b border-[#452e57]/20 py-3 px-5">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#452e57] font-semibold">
              Compte Entreprise ({profile?.companyName || user?.email}) : vous disposez d’un accès intégral aux offres Particuliers ainsi qu’aux solutions B2B.
            </span>
            <Link
              to="/entreprises"
              className="font-bold text-[#452e57] hover:underline shrink-0"
            >
              Aller vers l’espace Entreprises &rarr;
            </Link>
          </div>
        </div>
      )}
      {/* 1. HERO PARTICULIERS */}
      <section className="relative w-full min-h-[calc(100svh-76px)] md:min-h-[calc(100svh-84px)] flex items-center justify-center text-center overflow-hidden py-14">
        <img
          src="/assets/particulier/Hero_particulier.jpg"
          alt="Alignement corps esprit et sérénité"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#093124]/35 via-[#0f4a38]/50 to-[#093124]/65" />

        <div className="relative z-10 max-w-[860px] mx-auto px-5 md:px-8 text-white">
          <p className="inline-block text-xs md:text-sm font-bold tracking-[0.12em] uppercase text-white bg-[#093124]/65 backdrop-blur-md border border-[#e5cf9e]/60 px-4 py-1.5 rounded-full mb-5">
            Particuliers <span className="text-[#b89961] mx-1">&middot;</span> Souveraineté &amp; Vitalité
          </p>

          <h1 className="font-heading text-2xl sm:text-4xl lg:text-[2.55rem] font-semibold leading-tight text-white drop-shadow mb-5">
            Pour booster vos relations et manifester{" "}
            <span className="text-[#e5cf9e]">La Vie que vous souhaitez.</span>
          </h1>

          <p className="text-base md:text-lg text-white/95 max-w-[720px] mx-auto mb-8">
            Leadership personnel, énergie, corps, esprit.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-[300px] sm:max-w-none mx-auto">
            <Link
              to={reservationTarget}
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Réserver une séance &rarr;
            </Link>
            <a
              href="#section-offres-particuliers"
              className="min-w-[215px] px-7 py-3.5 rounded-full bg-white hover:bg-[#f7f4ec] text-[#0f4a38] font-bold text-base border-2 border-[#b89961] shadow-xl transition-all"
            >
              Découvrir les offres &darr;
            </a>
          </div>
        </div>
      </section>

      {/* 2. ACCOMPAGNEMENTS JOYU SCIENCE */}
      <section id="section-offres-particuliers" className="py-14 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] text-center mb-8">
            Accompagnements JoYu Science
          </h2>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 no-scrollbar">
            {PARTICULIER_OFFERS.map((offer) => {
              const destination =
                offer.requiresAccount && !user
                  ? `/connexion?redirect=${encodeURIComponent(offer.to)}`
                  : offer.to;

              return (
                <Link
                  key={offer.title}
                  to={destination}
                  className="flex-none w-[75%] sm:w-[44%] lg:w-[calc(25%-12px)] snap-start bg-white border border-[#dfd9ca] hover:border-[#b89961] rounded-[22px] p-3 flex flex-col justify-between shadow-sm hover:-translate-y-1 transition-all"
                >
                  <div className="w-full h-38 rounded-2xl overflow-hidden bg-[#fbf9f4]">
                    <img
                      src={offer.img}
                      alt={offer.title}
                      className="w-full h-full object-cover object-[center_25%]"
                    />
                  </div>
                  <div className="pt-3.5 px-1.5 pb-1 flex flex-col flex-1">
                    <h3 className="font-bold text-[15px] text-[#0f4a38] mb-1.5">
                      {offer.goldPrefix ? (
                        <>
                          <span className="text-[#9e7d43]">{offer.goldPrefix}</span>
                          {offer.titleRest}
                        </>
                      ) : offer.goldSuffix ? (
                        <>
                          {offer.titleStart}
                          <span className="text-[#9e7d43]">{offer.goldSuffix}</span>
                        </>
                      ) : (
                        offer.title
                      )}
                    </h3>
                    <p className="text-xs text-[#2f3b37] leading-relaxed mb-3 flex-1">
                      {offer.desc}
                    </p>
                    <span className="text-[#0f4a38] font-bold text-base">&rarr;</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. MÉTHODE JOYU SCIENCE */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[26px] p-6 sm:p-10">
            <div className="text-center mb-7">
              <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-1">
                La méthode JoYu Science
              </h2>
              <p className="text-sm md:text-base text-[#141f1b]">
                Et si le changement commençait de l’intérieur ?
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.55fr] gap-8 items-center">
              <VennDiagramSvg />

              <div>
                <div className="flex md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-3 overflow-x-auto snap-x snap-mandatory pb-3 md:pb-0 no-scrollbar">
                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center">
                    <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mb-3">
                      <Brain className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">1. Discerner</h4>
                    <p className="text-xs text-[#2f3b37]">
                      Affiner ses perceptions et développer sa lucidité.
                    </p>
                  </div>

                  <span className="hidden md:inline-block self-center text-[#0f4a38] font-bold text-lg">
                    &rarr;
                  </span>

                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center">
                    <span className="w-11 h-11 rounded-full bg-[#b89961]/20 text-[#9e7d43] inline-flex items-center justify-center mb-3">
                      <Waves className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">
                      2. Aligner &amp; Ancrer
                    </h4>
                    <p className="text-xs text-[#2f3b37]">
                      Mobiliser ses <strong>ressources neurocorporelles</strong> et renforcer sa présence.
                    </p>
                  </div>

                  <span className="hidden md:inline-block self-center text-[#0f4a38] font-bold text-lg">
                    &rarr;
                  </span>

                  <div className="min-w-[230px] md:min-w-0 snap-center bg-white border border-[#dfd9ca] rounded-[22px] p-5 text-center">
                    <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] inline-flex items-center justify-center mb-3">
                      <Users className="w-5 h-5" />
                    </span>
                    <h4 className="font-bold text-sm text-[#141f1b] mb-1.5">
                      3. Transformer &amp; Interagir
                    </h4>
                    <p className="text-xs text-[#2f3b37]">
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

      {/* 4. L'ACCOMPAGNEMENT CHRISTIE */}
      <section className="py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-8 lg:gap-11 items-center">
            <div className="w-full h-[270px] sm:h-[360px] rounded-[26px] overflow-hidden shadow-md">
              <img
                src="/assets/Section_Accompagnement_Christie/particu-entrepr.jpg"
                alt="Christie — Accompagnement individuel et retraites"
                className="w-full h-full object-cover object-[center_20%]"
              />
            </div>

            <div>
              <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-6">
                L’accompagnement Christie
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

              <div className="bg-[#fbf9f4] border border-[#dfd9ca] border-l-4 border-l-[#b89961] rounded-2xl p-5 mt-6 text-sm text-[#141f1b]">
                <strong>Modalités &amp; encadrement :</strong> L’accompagnement individuel débute par une séance découverte (89 €), suivie d’un <strong>package de 5 séances</strong> (548 €) ou <strong>10 séances</strong> (998 €). Les retraites incluant jeûne ou jus frais font l’objet d’un questionnaire de santé préalable et d’un encadrement attentif, sans promesse médicale.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BARRE DE RÉSERVATION */}
      <section className="pt-10 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <BookingWidget
            variant="green"
            title="Réservez votre expérience"
            subtitle="Séance découverte (89 €) ou forfait 5 séances"
            showTimeSlots={false}
          />
        </div>
      </section>
    </div>
  );
}