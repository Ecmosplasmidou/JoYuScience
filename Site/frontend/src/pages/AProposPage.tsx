import { Link } from "react-router-dom";
import { Check, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function AProposPage() {
  const { user } = useAuth();
  const reservationTarget = user
    ? "/reservation"
    : "/connexion?redirect=%2Freservation";

  return (
    <div>
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2.5">
            Parcours &bull; Vision &bull; Synergie Humaine
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            À propos de <span className="text-[#9e7d43]">JoYu Science</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="w-full text-[#141f1b] text-base md:text-lg leading-relaxed">
            Une démarche née de plus de vingt ans d’exploration de l’humain, reliant rigueur scientifique, intelligence émotionnelle et pratiques neurocorporelles pour révéler le potentiel de chacun et des collectifs.
          </p>
        </div>
      </section>

      {/* MON PARCOURS */}
      <section className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-10 items-center">
            <div className="w-full h-[300px] sm:h-[420px] rounded-[26px] overflow-hidden shadow-md">
              <img
                src="/assets/Section_Accompagnement_Christie/accueil-apropos.jpg"
                alt="Christie — Fondatrice de JoYu Science"
                className="w-full h-full object-cover object-[center_20%]"
              />
            </div>

            <div>
              <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
                Plus de 20 ans d’expérience
              </span>
              <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-5">
                Un parcours dédié à l’accompagnement humain
              </h2>
              <p className="text-sm md:text-base text-[#141f1b] mb-4 leading-relaxed">
                Depuis plus de deux décennies, j’accompagne des particuliers, des dirigeants, des managers et des équipes dans leurs moments de transition, de questionnement ou de transformation profonde.
              </p>
              <p className="text-sm md:text-base text-[#141f1b] mb-6 leading-relaxed">
                Convaincue qu’aucune approche unique ne suffit à saisir la richesse de l’être humain, j’ai enrichi ma pratique par des formations spécialisées en <strong>coaching professionnel</strong>, <strong>neurosciences appliquées</strong>, <strong>nutrition vivante (Joy Food®)</strong> et <strong>pratiques neurocorporelles (breathwork, régulation somatique)</strong>.
              </p>

              <ul className="flex flex-col gap-3.5 text-sm md:text-base text-[#141f1b]">
                <li className="flex items-start gap-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <strong>Rigueur &amp; intuition :</strong> une lecture fine des dynamiques individuelles et collectives pour aller directement à l’essentiel.
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-6 h-6 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <strong>Ancrage territorial &amp; rayonnement :</strong> interventions à La Réunion, à l’Île Maurice et à distance en visioconférence.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* VISION & DIMENSION COLLABORATIVE */}
      <section className="py-16 md:py-20 bg-[#f7f4ec] border-y border-[#dfd9ca]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center mb-10">
            <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
              Convictions &amp; Écosystème
            </span>
            <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38]">
              Ma vision et la <span className="text-[#9e7d43]">dimension collaborative</span>
            </h2>
            <div className="w-14 h-0.5 bg-[#b89961] rounded-full mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-[#dfd9ca] rounded-[22px] p-8 shadow-sm">
              <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
                01 &bull; La Vision
              </span>
              <h3 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-4">
                Le leadership commence par l’alignement intérieur
              </h3>
              <p className="text-sm md:text-base text-[#141f1b] mb-4 leading-relaxed">
                Face à la <strong>pression</strong>, à la <strong>surcharge mentale</strong> et à la perte de sens, les solutions purement techniques atteignent leurs limites. Le véritable changement naît de l’intérieur : lorsque le cerveau, le corps et les émotions s’alignent, la présence devient claire, calme et inspirante.
              </p>
              <p className="text-sm md:text-base text-[#141f1b] leading-relaxed">
                C’est ce <strong>leadership personnel</strong> qui rayonne naturellement vers l’extérieur et transforme durablement la qualité des relations, des décisions et de la coopération.
              </p>
            </div>

            <div className="bg-white border border-[#dfd9ca] border-l-4 border-l-[#452e57] rounded-[22px] p-8 shadow-sm">
              <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#452e57] mb-2">
                02 &bull; Le Collectif
              </span>
              <h3 className="font-heading text-2xl font-semibold text-[#452e57] mb-4">
                Une dynamique ouverte et collaborative
              </h3>
              <p className="text-sm md:text-base text-[#141f1b] mb-4 leading-relaxed">
                <strong>JoYu Science</strong> est pensé comme un espace de synergie et de co-création. Selon l’envergure des projets — séminaires d’entreprise, retraites immersives ou programmes de transformation — je m’entoure d’intervenants experts partageant les mêmes valeurs d’exigence et d’humanité.
              </p>
              <p className="text-sm md:text-base text-[#141f1b] leading-relaxed">
                Facilitateurs, praticiens corporels, spécialistes du son ou experts du management 3.0 unissent leurs compétences pour offrir des expériences riches, sur mesure et porteuses de sens.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-gradient-to-br from-[#0f4a38] to-[#0a3528] border-2 border-[#b89961] rounded-[26px] p-7 md:px-10 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4">
              <span className="w-13 h-13 rounded-2xl bg-[#e5cf9e]/20 border border-[#b89961] text-[#e5cf9e] inline-flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </span>
              <div>
                <span className="block text-xs uppercase tracking-[0.14em] text-[#e5cf9e] font-bold mb-1">
                  Rencontrons-nous
                </span>
                <h3 className="font-heading text-xl md:text-2xl font-semibold text-white">
                  Envie d’échanger sur votre projet personnel ou professionnel ?
                </h3>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Link
                to={reservationTarget}
                className="inline-flex items-center justify-center bg-[#e5cf9e] hover:bg-white text-[#141f1b] font-bold text-sm px-6 py-3.5 rounded-full transition-all"
              >
                Prendre rendez-vous &rarr;
              </Link>
              <Link
                to="/methode"
                className="inline-flex items-center justify-center bg-white hover:bg-[#f7f4ec] text-[#0f4a38] font-bold text-sm px-6 py-3.5 rounded-full transition-all"
              >
                Découvrir la méthode &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}