import { Link } from "react-router-dom";
import { VennDiagramSvg } from "./VennDiagramSvg";

export interface MethodeStep {
  num: string;
  title: string;
  desc: string;
}

interface CompactMethodeSectionProps {
  eyebrow?: string;
  title?: string;
  intro?: string;
  steps?: MethodeStep[];
  ctaLabel?: string;
  accent?: "green" | "plum";
}

const DEFAULT_STEPS: MethodeStep[] = [
  {
    num: "01",
    title: "Discerner",
    desc: "Affiner ses perceptions, prendre du recul et retrouver sa lucidité face à la pression.",
  },
  {
    num: "02",
    title: "Aligner & Ancrer",
    desc: "Mobiliser ses ressources neurocorporelles pour apaiser durablement la surcharge mentale.",
  },
  {
    num: "03",
    title: "Transformer",
    desc: "Développer son leadership personnel et instaurer des relations fluides et constructives.",
  },
];

export function CompactMethodeSection({
  eyebrow = "Approche intégrative",
  title = "La méthode JoYu Science",
  intro = "Et si le changement commençait de l’intérieur ? Notre méthode relie clarté cognitive, régulation corporelle et qualité des interactions.",
  steps = DEFAULT_STEPS,
  ctaLabel = "Comprendre la méthode en détail →",
  accent = "green",
}: CompactMethodeSectionProps) {
  const isPlum = accent === "plum";

  return (
    <section className="py-10 md:py-16">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8">
        <div className="bg-[#f5f1e8] border border-[#e4ded0] rounded-[24px] sm:rounded-[28px] p-5 sm:p-9 lg:p-10">
          {/* En-tête compact */}
          <div className="max-w-[740px] mx-auto text-center mb-6 sm:mb-9">
            <span
              className={`block text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase mb-1.5 sm:mb-2 ${
                isPlum ? "text-[#463256]" : "text-[#96763f]"
              }`}
            >
              {eyebrow}
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-[2.1rem] font-medium text-[#124837] mb-2 sm:mb-3">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-[#33403b] leading-relaxed">
              {intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.42fr] gap-6 lg:gap-10 items-center">
            <VennDiagramSvg className="max-w-[230px] sm:max-w-[295px]" />

            <div>
              {/* Mobile : bloc unifié très compact pour éviter un long défilement vertical */}
              <div className="md:hidden bg-white border border-[#e4ded0] rounded-[18px] divide-y divide-[#efeae0] shadow-[0_4px_16px_rgba(24,34,30,0.03)]">
                {steps.map((step) => (
                  <div
                    key={step.num}
                    className="flex items-start gap-3 px-4 py-3"
                  >
                    <span className="font-heading text-base font-semibold text-[#96763f] bg-[#f5f1e8] w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5">
                      {step.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-semibold text-[#18221e] leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[13.5px] text-[#33403b] leading-snug mt-0.5">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablette & Desktop : 3 encadrés équilibrés */}
              <div className="hidden md:grid grid-cols-3 gap-4">
                {steps.map((step) => (
                  <div
                    key={step.num}
                    className="bg-white border border-[#e4ded0] rounded-[20px] p-5 shadow-[0_4px_16px_rgba(24,34,30,0.03)]"
                  >
                    <span className="block font-heading text-xl text-[#96763f] mb-1.5">
                      {step.num}
                    </span>
                    <h3 className="font-heading text-lg font-semibold text-[#18221e] mb-1.5 leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#33403b] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 sm:mt-7 flex justify-center lg:justify-start">
                <Link
                  to="/methode"
                  className={`inline-flex items-center font-semibold text-sm sm:text-[15px] px-6 sm:px-7 py-3 sm:py-3.5 rounded-full text-white transition-colors ${
                    isPlum
                      ? "bg-[#463256] hover:bg-[#332340]"
                      : "bg-[#124837] hover:bg-[#0b3326]"
                  }`}
                >
                  {ctaLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
