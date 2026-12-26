interface VennDiagramSvgProps {
  className?: string;
}

export function VennDiagramSvg({ className }: VennDiagramSvgProps) {
  return (
    <div className="flex justify-center items-center w-full mx-auto">
      <svg
        className={`block w-full h-auto mx-auto ${
          className || "max-w-[265px] sm:max-w-[320px]"
        }`}
        viewBox="0 0 360 325"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Schéma des 3 piliers : Cerveau (Neurosciences, Neuroplasticité), Corps et Interactions avec l'Homme de Vitruve"
      >
        <defs>
          <clipPath id="vitruve-clip">
            <circle cx="180" cy="174" r="47" />
          </clipPath>
          <radialGradient id="vitruve-green-bg" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#16634b" />
            <stop offset="70%" stopColor="#0f4a38" />
            <stop offset="100%" stopColor="#093124" />
          </radialGradient>
        </defs>

        {/* Trois cercles entrelacés */}
        <circle cx="180" cy="112" r="92" fill="rgba(69, 46, 87, 0.20)" stroke="#452e57" strokeWidth="1.8" />
        <circle cx="122" cy="206" r="92" fill="rgba(15, 74, 56, 0.20)" stroke="#0f4a38" strokeWidth="1.8" />
        <circle cx="238" cy="206" r="92" fill="rgba(184, 153, 97, 0.24)" stroke="#9a7b42" strokeWidth="1.8" />

        {/* Médaillon central vert profond pour faire ressortir l'Homme de Vitruve en blanc */}
        <circle cx="180" cy="174" r="51" fill="url(#vitruve-green-bg)" stroke="#b89961" strokeWidth="2.5" />
        <circle cx="180" cy="174" r="45" fill="none" stroke="rgba(229, 207, 158, 0.45)" strokeWidth="1" />

        <image
          href="/assets/homme-de-V/homme-de-vitruve.png"
          x="133"
          y="126"
          width="95"
          height="95"
          preserveAspectRatio="xMidYMid meet"
          clipPath="url(#vitruve-clip)"
        />

        {/* Libellés des 3 cercles */}
        <text x="180" y="54" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="14" fontWeight="700" fill="#311f3f">
          Cerveau
        </text>
        <text x="180" y="71" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11.5" fontWeight="600" fill="#1b2622">
          Neurosciences
        </text>
        <text x="180" y="86" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11.5" fontWeight="600" fill="#1b2622">
          Neuroplasticité
        </text>

        <text x="92" y="228" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="14" fontWeight="700" fill="#093124">
          Corps
        </text>
        <text x="92" y="244" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11" fontWeight="600" fill="#1b2622">
          Ressources
        </text>
        <text x="92" y="257" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11" fontWeight="600" fill="#1b2622">
          neurocorporelles
        </text>

        <text x="268" y="228" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="14" fontWeight="700" fill="#311f3f">
          Interactions
        </text>
        <text x="268" y="244" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11" fontWeight="600" fill="#1b2622">
          Leadership &amp;
        </text>
        <text x="268" y="257" textAnchor="middle" fontFamily="'DM Sans', sans-serif" fontSize="11" fontWeight="600" fill="#1b2622">
          communication
        </text>
      </svg>
    </div>
  );
}