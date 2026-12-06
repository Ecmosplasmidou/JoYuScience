import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="min-h-[calc(100svh-160px)] bg-[#faf8f3] flex items-center justify-center px-5 py-20">
      <div className="max-w-[580px] w-full bg-white border border-[#e4ded0] rounded-[28px] p-8 sm:p-12 text-center shadow-[0_8px_30px_rgba(24,34,30,0.05)] space-y-5">
        <span className="w-14 h-14 rounded-2xl bg-[#f5f1e8] border border-[#e4ded0] text-[#96763f] inline-flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </span>

        <span className="block text-xs font-semibold tracking-[0.2em] uppercase text-[#96763f]">
          Erreur 404 • Page introuvable
        </span>

        <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#124837]">
          Cette page n’existe pas ou a été déplacée
        </h1>

        <p className="text-[15px] sm:text-base text-[#5b6963] leading-relaxed">
          Le lien que vous avez suivi semble incorrect ou expiré. Vous pouvez
          revenir à l’accueil ou explorer nos accompagnements et guides
          numériques.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à l’accueil
          </Link>
          <Link
            to="/boutique"
            className="inline-flex items-center justify-center bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] font-semibold text-[15px] px-6 py-3.5 rounded-full border border-[#dcd5c5] transition-colors"
          >
            Voir la boutique
          </Link>
          <Link
            to="/reservation"
            className="inline-flex items-center justify-center bg-white hover:bg-[#faf8f3] text-[#124837] font-semibold text-sm px-5 py-3 rounded-full border border-[#e4ded0] transition-colors"
          >
            Prendre rendez-vous
          </Link>
        </div>
      </div>
    </div>
  );
}
