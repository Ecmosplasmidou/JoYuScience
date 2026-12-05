import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function AProposPage() {
  const { user } = useAuth();
  const reservationTarget = user
    ? "/reservation"
    : "/connexion?redirect=%2Freservation";

  return (
    <div>
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2.5">
            Parcours &bull; Vision &bull; Synergie Humaine
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.6rem] font-medium text-[#124837]">
            À propos de <span className="text-[#96763f]">JoYu Science</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="max-w-[820px] text-[#33403b] text-base sm:text-lg leading-relaxed">
            Une démarche née de plus de vingt ans d’exploration de l’humain, reliant rigueur scientifique, intelligence émotionnelle et pratiques neurocorporelles pour révéler le potentiel de chacun et des collectifs.
          </p>
        </div>
      </section>

      {/* MON PARCOURS */}
      <section className="py-16 md:py-22">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.78fr_1.22fr] gap-10 lg:gap-14 items-center">
            <div className="w-full h-[310px] sm:h-[430px] rounded-[26px] overflow-hidden">
              <img
                src="/assets/Section_Accompagnement_Christie/accueil-apropos.jpg"
                alt="Christie — Fondatrice de JoYu Science"
                className="w-full h-full object-cover object-[center_20%]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                Plus de 20 ans d’expérience
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-5">
                Un parcours dédié à l’accompagnement humain
              </h2>
              <p className="text-[15px] sm:text-base text-[#33403b] mb-4 leading-relaxed">
                Depuis plus de deux décennies, j’accompagne des particuliers, des dirigeants, des managers et des équipes dans leurs étapes de transition, de questionnement ou de transformation profonde.
              </p>
              <p className="text-[15px] sm:text-base text-[#33403b] mb-7 leading-relaxed">
                Convaincue qu’aucune approche isolée ne suffit à saisir la richesse de l’être humain, j’ai enrichi ma pratique par des formations spécialisées en <strong className="text-[#18221e]">coaching professionnel</strong>, <strong className="text-[#18221e]">neurosciences appliquées</strong>, <strong className="text-[#18221e]">nutrition vivante (Joy Food®)</strong> et <strong className="text-[#18221e]">pratiques neurocorporelles (breathwork, régulation somatique)</strong>.
              </p>

              <ul className="flex flex-col gap-4 text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                <li className="flex items-start gap-3.5">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>
                    <strong className="text-[#18221e]">Rigueur &amp; intuition :</strong> une lecture fine des dynamiques individuelles et collectives pour aller directement à l’essentiel.
                  </span>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-2 h-2 rounded-full bg-[#96763f] shrink-0 mt-2.5" />
                  <span>
                    <strong className="text-[#18221e]">Ancrage territorial &amp; rayonnement :</strong> interventions à La Réunion, à l’Île Maurice et à distance en visioconférence.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* VISION & DIMENSION COLLABORATIVE */}
      <section className="py-16 md:py-22 bg-[#f5f1e8] border-y border-[#e4ded0]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center mb-11">
            <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
              Convictions &amp; Écosystème
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
              Ma vision et la <span className="text-[#96763f]">dimension collaborative</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-8 sm:p-9">
              <span className="block font-heading text-2xl text-[#96763f] mb-2">
                01
              </span>
              <h3 className="font-heading text-2xl font-medium text-[#124837] mb-4">
                Le leadership commence par l’alignement intérieur
              </h3>
              <p className="text-[15px] sm:text-base text-[#33403b] mb-4 leading-relaxed">
                Face à la pression, à la surcharge mentale et à la perte de sens, les réponses purement techniques atteignent vite leurs limites. Lorsque le cerveau, le corps et les émotions s’alignent, la présence devient claire, calme et inspirante.
              </p>
              <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                C’est ce leadership personnel qui rayonne naturellement vers l’extérieur et transforme durablement la qualité des décisions et de la coopération.
              </p>
            </div>

            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-8 sm:p-9">
              <span className="block font-heading text-2xl text-[#463256] mb-2">
                02
              </span>
              <h3 className="font-heading text-2xl font-medium text-[#463256] mb-4">
                Une dynamique ouverte et collaborative
              </h3>
              <p className="text-[15px] sm:text-base text-[#33403b] mb-4 leading-relaxed">
                JoYu Science est pensé comme un espace de synergie. Selon l’envergure des projets — séminaires d’entreprise, retraites immersives ou programmes de transformation — je m’entoure d’intervenants partageant les mêmes exigences d’humanité et de sérieux.
              </p>
              <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                Facilitateurs, praticiens corporels et spécialistes du management 3.0 conjuguent leurs compétences pour créer des expériences riches et sur mesure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 pb-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#124837] rounded-[28px] p-8 sm:p-11 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="max-w-[640px]">
              <span className="block text-xs uppercase tracking-[0.16em] text-[#ead9b5] font-semibold mb-2">
                Rencontrons-nous
              </span>
              <h3 className="font-heading text-2xl sm:text-3xl font-medium text-white">
                Envie d’échanger sur votre besoin personnel ou votre organisation ?
              </h3>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to={reservationTarget}
                className="inline-flex items-center justify-center bg-[#ead9b5] hover:bg-white text-[#18221e] font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
              >
                Réserver une séance &rarr;
              </Link>
              <Link
                to="/demande-devis"
                className="inline-flex items-center justify-center bg-white/15 hover:bg-white/25 text-white font-semibold text-[15px] px-7 py-3.5 rounded-full border border-white/30 transition-colors"
              >
                Demander un devis B2B
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
