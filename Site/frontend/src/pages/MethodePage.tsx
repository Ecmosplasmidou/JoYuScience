import { Link } from "react-router-dom";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";

export function MethodePage() {
  return (
    <div>
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2.5">
            Approche Intégrative &bull; Neurosciences &bull; Corps &bull; Esprit
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[2.6rem] font-medium text-[#124837]">
            La méthode <span className="text-[#96763f]">JoYu Science</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="max-w-[820px] text-[#33403b] text-base sm:text-lg leading-relaxed">
            Et si le changement commençait de l’intérieur ? Face à la pression accrue, à la perte de repères, à la surcharge mentale ou aux tensions relationnelles, JoYu Science mobilise les ressources neurocorporelles et le leadership personnel pour une transformation durable.
          </p>
        </div>
      </section>

      {/* 1. SCHÉMA + 3 PILIERS */}
      <section className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f5f1e8] border border-[#e4ded0] rounded-[28px] p-7 sm:p-11 mb-14">
            <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.45fr] gap-10 items-center">
              <VennDiagramSvg />
              <div>
                <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
                  Singularité de l’approche
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837] mb-4">
                  Agir sur le prisme intérieur plutôt que sur les seuls symptômes
                </h2>
                <p className="text-[15px] sm:text-base text-[#33403b] mb-4 leading-relaxed">
                  Sous l’effet de la pression ou de la surcharge mentale, les seules injonctions intellectuelles ne suffisent plus : nos automatismes émotionnels et corporels reprennent le dessus.
                </p>
                <p className="text-[15px] sm:text-base text-[#33403b] leading-relaxed">
                  JoYu Science unifie <strong className="text-[#18221e]">Cerveau, Corps et Interactions</strong> pour restaurer la clarté mentale, réguler le système nerveux et développer un leadership personnel juste et serein.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            <article className="bg-white border border-[#e4ded0] rounded-[24px] overflow-hidden shadow-[0_6px_24px_rgba(24,34,30,0.04)]">
              <img
                src="https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=800&q=85"
                alt="Neurosciences et clarté mentale"
                className="w-full h-52 object-cover"
              />
              <div className="p-7">
                <span className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#96763f] mb-2">
                  Pilier 01 &bull; Cerveau
                </span>
                <h3 className="font-heading text-xl font-medium text-[#124837] mb-2.5">
                  Neurosciences &amp; Clarté
                </h3>
                <p className="text-[15px] text-[#33403b] leading-relaxed">
                  Comprendre les mécanismes du cerveau face à l’incertitude, dépasser la perte de repères et restaurer la capacité de discernement.
                </p>
              </div>
            </article>

            <article className="bg-white border border-[#e4ded0] rounded-[24px] overflow-hidden shadow-[0_6px_24px_rgba(24,34,30,0.04)]">
              <img
                src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=85"
                alt="Ressources neurocorporelles et respiration"
                className="w-full h-52 object-cover"
              />
              <div className="p-7">
                <span className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#96763f] mb-2">
                  Pilier 02 &bull; Corps
                </span>
                <h3 className="font-heading text-xl font-medium text-[#124837] mb-2.5">
                  Ressources Neurocorporelles
                </h3>
                <p className="text-[15px] text-[#33403b] leading-relaxed">
                  Mobiliser le souffle (breathwork), l’ancrage et l’hygiène vitale pour apaiser durablement le système nerveux et prévenir l’épuisement.
                </p>
              </div>
            </article>

            <article className="bg-white border border-[#e4ded0] rounded-[24px] overflow-hidden shadow-[0_6px_24px_rgba(24,34,30,0.04)]">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=85"
                alt="Leadership et Communication 3.0"
                className="w-full h-52 object-cover"
              />
              <div className="p-7">
                <span className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#96763f] mb-2">
                  Pilier 03 &bull; Interactions
                </span>
                <h3 className="font-heading text-xl font-medium text-[#124837] mb-2.5">
                  Leadership &amp; Communication 3.0
                </h3>
                <p className="text-[15px] text-[#33403b] leading-relaxed">
                  Cultiver d’abord son alignement intérieur pour rayonner vers l’extérieur et apaiser durablement les relations.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 2. LES TROIS MOUVEMENTS */}
      <section className="py-16 md:py-20 bg-[#faf8f3] border-y border-[#e4ded0]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center mb-12">
            <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
              Déroulé pédagogique
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-medium text-[#124837]">
              Les trois mouvements de la{" "}
              <span className="text-[#96763f]">transformation</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            <div className="bg-white border border-[#e4ded0] border-t-3 border-t-[#124837] rounded-[24px] p-8">
              <span className="block font-heading text-3xl text-[#124837] mb-3">
                01
              </span>
              <h4 className="font-heading text-xl font-medium text-[#18221e] mb-2.5">
                Discerner
              </h4>
              <p className="text-[15px] text-[#33403b] leading-relaxed mb-4">
                Clarifier les enjeux, affiner ses perceptions et identifier les freins invisibles avec lucidité.
              </p>
              <span className="text-xs font-semibold text-[#96763f] uppercase tracking-wider">
                Lucidité &amp; diagnostic
              </span>
            </div>

            <div className="bg-white border border-[#e4ded0] border-t-3 border-t-[#bfa36f] rounded-[24px] p-8">
              <span className="block font-heading text-3xl text-[#96763f] mb-3">
                02
              </span>
              <h4 className="font-heading text-xl font-medium text-[#18221e] mb-2.5">
                Aligner &amp; Ancrer
              </h4>
              <p className="text-[15px] text-[#33403b] leading-relaxed mb-4">
                Réguler la pression, mobiliser ses ressources neurocorporelles et consolider sa présence intérieure.
              </p>
              <span className="text-xs font-semibold text-[#96763f] uppercase tracking-wider">
                Énergie &amp; ancrage
              </span>
            </div>

            <div className="bg-white border border-[#e4ded0] border-t-3 border-t-[#463256] rounded-[24px] p-8">
              <span className="block font-heading text-3xl text-[#463256] mb-3">
                03
              </span>
              <h4 className="font-heading text-xl font-medium text-[#18221e] mb-2.5">
                Transformer &amp; Interagir
              </h4>
              <p className="text-[15px] text-[#33403b] leading-relaxed mb-4">
                Déployer son leadership personnel et installer une coopération sereine et constructive.
              </p>
              <span className="text-xs font-semibold text-[#463256] uppercase tracking-wider">
                Impact &amp; cohésion
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. APPLICATIONS CONCRÈTES */}
      <section className="py-16 md:py-22">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <article className="bg-[#f2f7f4] border-2 border-[#124837]/25 rounded-[24px] overflow-hidden flex flex-col justify-between shadow-[0_8px_28px_rgba(18,72,55,0.06)]">
              <div>
                <img
                  src="https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=900&q=85"
                  alt="Services Particuliers"
                  className="w-full h-52 object-cover"
                />
                <div className="p-6 sm:p-8">
                  <span className="inline-block text-xs font-semibold tracking-[0.16em] uppercase text-white bg-[#124837] px-3 py-1 rounded-full mb-3">
                    Services Particuliers
                  </span>
                  <h3 className="font-heading text-2xl font-medium text-[#124837] mb-4">
                    Souveraineté personnelle &amp; vitalité
                  </h3>
                  <ul className="flex flex-col gap-3 text-[15px] text-[#33403b] leading-relaxed mb-7">
                    <li className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#124837] shrink-0 mt-2.5" />
                      <span>
                        Apaiser la surcharge mentale par le breathwork et les pratiques neurocorporelles.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#124837] shrink-0 mt-2.5" />
                      <span>
                        Développer sa clarté, sa confiance et la qualité de ses relations.
                      </span>
                    </li>
                  </ul>
                  <Link
                    to="/particuliers"
                    className="inline-flex items-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                  >
                    Découvrir les Services Particuliers &rarr;
                  </Link>
                </div>
              </div>
            </article>

            <article className="bg-[#f6f2fa] border-2 border-[#463256]/25 rounded-[24px] overflow-hidden flex flex-col justify-between shadow-[0_8px_28px_rgba(70,50,86,0.07)]">
              <div>
                <img
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=85"
                  alt="Services Entreprises"
                  className="w-full h-52 object-cover"
                />
                <div className="p-6 sm:p-8">
                  <span className="inline-block text-xs font-semibold tracking-[0.16em] uppercase text-white bg-[#463256] px-3 py-1 rounded-full mb-3">
                    Services Entreprises
                  </span>
                  <h3 className="font-heading text-2xl font-medium text-[#463256] mb-4">
                    Performance durable &amp; cohésion humaine
                  </h3>
                  <ul className="flex flex-col gap-3 text-[15px] text-[#33403b] leading-relaxed mb-7">
                    <li className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#463256] shrink-0 mt-2.5" />
                      <span>
                        Incarner un management 3.0 fondé sur la clarté et la responsabilisation.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#463256] shrink-0 mt-2.5" />
                      <span>
                        Prévenir l’épuisement et renforcer durablement la qualité de vie au travail.
                      </span>
                    </li>
                  </ul>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/entreprises"
                      className="inline-flex items-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
                    >
                      Découvrir les Services Entreprises &rarr;
                    </Link>
                    <Link
                      to="/demande-devis"
                      className="inline-flex items-center bg-white hover:bg-[#efe9f5] text-[#463256] font-semibold text-sm px-5 py-3.5 rounded-full border border-[#463256]/30"
                    >
                      Demander un devis
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
