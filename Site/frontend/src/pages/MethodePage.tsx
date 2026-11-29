import { Link } from "react-router-dom";
import { Brain, Waves, Users, Check } from "lucide-react";
import { VennDiagramSvg } from "../components/sections/VennDiagramSvg";

export function MethodePage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2.5">
            Approche Intégrative &bull; Neurosciences &bull; Corps &bull; Esprit
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            La méthode <span className="text-[#9e7d43]">JoYu Science</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="w-full text-[#141f1b] text-base md:text-lg leading-relaxed">
            Et si le changement commençait de l’intérieur ? Face à un contexte exigeant marqué par la{" "}
            <strong>pression</strong> accrue, la <strong>perte de repères</strong>, la{" "}
            <strong>surcharge mentale</strong>, les <strong>tensions relationnelles</strong>, le{" "}
            <strong>désengagement</strong> ou le <strong>turnover</strong>, <strong>JoYu Science</strong> mobilise les{" "}
            <strong>ressources neurocorporelles</strong> et le <strong>leadership personnel</strong> pour une transformation durable.
          </p>
        </div>
      </section>

      {/* 1. SCHÉMA + 3 PILIERS */}
      <section className="py-16">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[26px] p-6 sm:p-10 mb-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-8 items-center">
              <VennDiagramSvg />
              <div>
                <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
                  Originalité de l’approche
                </span>
                <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38] mb-4">
                  Agir sur le prisme intérieur plutôt que sur les seuls symptômes
                </h2>
                <p className="text-sm md:text-base text-[#141f1b] mb-3.5 leading-relaxed">
                  Sous l’effet de la <strong>pression</strong> ou de la <strong>surcharge mentale</strong>, les injonctions intellectuelles ne suffisent plus : nos automatismes émotionnels et corporels reprennent le dessus.
                </p>
                <p className="text-sm md:text-base text-[#141f1b] leading-relaxed">
                  <strong>JoYu Science</strong> unifie <strong>Cerveau, Corps et Interactions</strong> pour restaurer la clarté mentale, activer les <strong>ressources neurocorporelles</strong> et développer un <strong>leadership personnel</strong> rayonnant.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            <article className="bg-white border border-[#dfd9ca] rounded-[22px] overflow-hidden shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=800&q=85"
                alt="Neurosciences et clarté mentale"
                className="w-full h-52 object-cover"
              />
              <div className="p-6">
                <span className="block text-xs font-bold tracking-[0.14em] uppercase text-[#9e7d43] mb-1.5">
                  Pilier 01 &bull; Cerveau
                </span>
                <h3 className="font-heading text-xl font-semibold text-[#0f4a38] mb-2.5">
                  Neurosciences &amp; Clarté
                </h3>
                <p className="text-sm text-[#141f1b] leading-relaxed">
                  Comprendre les mécanismes du cerveau face à l’incertitude, dépasser la <strong>perte de repères</strong> et restaurer la capacité de discernement.
                </p>
              </div>
            </article>

            <article className="bg-white border border-[#dfd9ca] border-t-3 border-t-[#0f4a38] rounded-[22px] overflow-hidden shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=85"
                alt="Ressources neurocorporelles et respiration"
                className="w-full h-52 object-cover"
              />
              <div className="p-6">
                <span className="block text-xs font-bold tracking-[0.14em] uppercase text-[#9e7d43] mb-1.5">
                  Pilier 02 &bull; Corps
                </span>
                <h3 className="font-heading text-xl font-semibold text-[#0f4a38] mb-2.5">
                  Ressources Neurocorporelles
                </h3>
                <p className="text-sm text-[#141f1b] leading-relaxed">
                  Mobiliser ses <strong>ressources neurocorporelles</strong> par la respiration (breathwork), l’ancrage et la vitalité pour prévenir la <strong>surcharge mentale</strong>.
                </p>
              </div>
            </article>

            <article className="bg-white border border-[#dfd9ca] rounded-[22px] overflow-hidden shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=85"
                alt="Leadership et Communication 3.0"
                className="w-full h-52 object-cover"
              />
              <div className="p-6">
                <span className="block text-xs font-bold tracking-[0.14em] uppercase text-[#9e7d43] mb-1.5">
                  Pilier 03 &bull; Interactions
                </span>
                <h3 className="font-heading text-xl font-semibold text-[#0f4a38] mb-2.5">
                  Leadership &amp; Communication 3.0
                </h3>
                <p className="text-sm text-[#141f1b] leading-relaxed">
                  Cultiver d’abord son <strong>leadership personnel</strong> pour rayonner vers l’extérieur et apaiser les <strong>tensions relationnelles</strong>.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 2. LES TROIS MOUVEMENTS : Vert (1er), Gold (2e), Violet (3e) */}
      <section className="py-16 bg-[#f7f4ec] border-y border-[#dfd9ca]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="text-center mb-10">
            <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
              Le déroulé pédagogique
            </span>
            <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#0f4a38]">
              Les trois mouvements de la <span className="text-[#9e7d43]">transformation</span>
            </h2>
            <div className="w-14 h-0.5 bg-[#b89961] rounded-full mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border-2 border-[#0f4a38] rounded-[22px] p-7 text-center shadow-sm">
              <span className="inline-block text-[11px] font-bold tracking-widest uppercase px-3.5 py-1 rounded-full bg-[#0f4a38]/10 text-[#0f4a38]">
                Étape 01
              </span>
              <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] flex items-center justify-center mx-auto my-3">
                <Brain className="w-5 h-5" />
              </span>
              <h4 className="font-heading text-xl font-semibold text-[#141f1b] mb-2">1. Discerner</h4>
              <p className="text-sm text-[#2f3b37] mb-3">
                Clarifier les enjeux, affiner ses perceptions et identifier les freins invisibles.
              </p>
              <span className="text-xs font-bold text-[#9e7d43] uppercase tracking-wider">
                Lucidité &amp; diagnostic
              </span>
            </div>

            <div className="bg-white border-2 border-[#b89961] rounded-[22px] p-7 text-center shadow-md">
              <span className="inline-block text-[11px] font-bold tracking-widest uppercase px-3.5 py-1 rounded-full bg-[#b89961]/20 text-[#7d602c]">
                Étape 02
              </span>
              <span className="w-11 h-11 rounded-full bg-[#b89961]/20 text-[#9e7d43] flex items-center justify-center mx-auto my-3">
                <Waves className="w-5 h-5" />
              </span>
              <h4 className="font-heading text-xl font-semibold text-[#141f1b] mb-2">2. Aligner &amp; Ancrer</h4>
              <p className="text-sm text-[#2f3b37] mb-3">
                Réguler la <strong>pression</strong>, mobiliser ses <strong>ressources neurocorporelles</strong> et consolider sa présence.
              </p>
              <span className="text-xs font-bold text-[#9e7d43] uppercase tracking-wider">
                Énergie &amp; ancrage
              </span>
            </div>

            <div className="bg-white border-2 border-[#452e57] rounded-[22px] p-7 text-center shadow-sm">
              <span className="inline-block text-[11px] font-bold tracking-widest uppercase px-3.5 py-1 rounded-full bg-[#452e57]/12 text-[#452e57]">
                Étape 03
              </span>
              <span className="w-11 h-11 rounded-full bg-[#0f4a38]/10 text-[#0f4a38] flex items-center justify-center mx-auto my-3">
                <Users className="w-5 h-5" />
              </span>
              <h4 className="font-heading text-xl font-semibold text-[#141f1b] mb-2">3. Transformer &amp; Interagir</h4>
              <p className="text-sm text-[#2f3b37] mb-3">
                Rayonner par son <strong>leadership personnel</strong> et installer une coopération durable.
              </p>
              <span className="text-xs font-bold text-[#9e7d43] uppercase tracking-wider">
                Impact &amp; cohésion
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. APPLICATIONS CONCRÈTES */}
      <section className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <article className="bg-[#f7f4ec] border border-[#dfd9ca] rounded-[22px] overflow-hidden flex flex-col justify-between shadow-sm">
              <div>
                <img
                  src="https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=900&q=85"
                  alt="Univers Particuliers"
                  className="w-full h-56 object-cover"
                />
                <div className="p-7">
                  <span className="block text-xs font-bold tracking-[0.16em] uppercase text-[#9e7d43] mb-1.5">
                    Univers Particuliers
                  </span>
                  <h3 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-3">
                    Souveraineté personnelle &amp; vitalité
                  </h3>
                  <ul className="flex flex-col gap-3 text-sm text-[#141f1b] mb-6">
                    <li className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        Apaiser la <strong>surcharge mentale</strong> par le breathwork et les <strong>ressources neurocorporelles</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#0f4a38] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        Développer son <strong>leadership personnel</strong>, sa confiance et sa capacité d’action.
                      </span>
                    </li>
                  </ul>
                  <Link
                    to="/particuliers"
                    className="inline-flex items-center bg-[#0f4a38] hover:bg-[#093124] text-white font-semibold text-sm px-6 py-3 rounded-full transition-all"
                  >
                    Explorer l’univers Particuliers &rarr;
                  </Link>
                </div>
              </div>
            </article>

            <article className="bg-white border border-[#dfd9ca] border-l-4 border-l-[#452e57] rounded-[22px] overflow-hidden flex flex-col justify-between shadow-sm">
              <div>
                <img
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=85"
                  alt="Univers Entreprises"
                  className="w-full h-56 object-cover"
                />
                <div className="p-7">
                  <span className="block text-xs font-bold tracking-[0.16em] uppercase text-[#452e57] mb-1.5">
                    Dirigeants, Managers, RH &amp; Équipes
                  </span>
                  <h3 className="font-heading text-2xl font-semibold text-[#452e57] mb-3">
                    Performance durable &amp; cohésion humaine
                  </h3>
                  <ul className="flex flex-col gap-3 text-sm text-[#141f1b] mb-6">
                    <li className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#452e57] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        Incarner un nouveau management fondé sur le <strong>leadership personnel</strong> et la responsabilisation.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#452e57] text-white inline-flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>
                        Prévenir l’épuisement et renforcer durablement la qualité de vie au travail (QVT).
                      </span>
                    </li>
                  </ul>
                  <Link
                    to="/entreprises"
                    className="inline-flex items-center bg-[#452e57] hover:bg-[#311f3f] text-white font-semibold text-sm px-6 py-3 rounded-full transition-all"
                  >
                    Explorer l’univers Entreprises &rarr;
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}