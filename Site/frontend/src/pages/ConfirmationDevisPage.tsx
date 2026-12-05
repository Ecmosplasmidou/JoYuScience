import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

export interface SentQuoteSummary {
  quoteNumber: string;
  companyName: string;
  siret: string;
  ordererName: string;
  ordererEmail: string;
  ordererPhone: string;
  offerTitle: string;
  slotLabel: string;
  participants: Array<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }>;
  totalHT: number;
}

export const SENT_QUOTE_STORAGE_KEY = "joyu_sent_quote_summary_v1";

export function ConfirmationDevisPage() {
  const [quote] = useState<SentQuoteSummary | null>(() => {
    try {
      const raw = sessionStorage.getItem(SENT_QUOTE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  if (!quote) {
    return <Navigate to="/boutique" replace />;
  }

  return (
    <div>
      <section className="bg-[#f8f6fb] border-b border-[#e2d9ea] py-14 md:py-16">
        <div className="max-w-[1000px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#463256] mb-2">
            Confirmation • Devis Entreprise
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#463256]">
            Votre demande de devis a bien été{" "}
            <span className="text-[#96763f]">enregistrée</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="w-full text-[#33403b] text-[15px] sm:text-lg leading-relaxed">
            Le récapitulatif de votre demande vient d’être adressé au commanditaire.
          </p>
        </div>
      </section>

      <section className="max-w-[920px] mx-auto px-5 md:px-8 py-12 pb-24">
        <div className="bg-white border border-[#e4ded0] rounded-[26px] p-7 sm:p-10 shadow-sm space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#efeae0]">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#f8f6fb] text-[#463256] border border-[#e2d9ea] mb-2">
                Réf. {quote.quoteNumber}
              </span>
              <h2 className="font-heading text-2xl font-medium text-[#18221e]">
                {quote.offerTitle}
              </h2>
            </div>

            <div className="sm:text-right">
              <span className="block text-xs uppercase font-semibold text-[#5b6963]">
                Estimation indicative
              </span>
              <strong className="font-heading text-2xl sm:text-3xl font-semibold text-[#463256]">
                {quote.totalHT > 0
                  ? `${quote.totalHT.toFixed(2).replace(".", ",")} € HT`
                  : "Sur devis"}
              </strong>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#faf8f3] border-l-3 border-l-[#bfa36f] text-[15px] text-[#33403b] leading-relaxed">
            Les documents et e-mails de suivi sont envoyés à{" "}
            <strong>{quote.ordererName}</strong> :{" "}
            <strong className="text-[#463256] underline">
              {quote.ordererEmail}
            </strong>
            .
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-[15px]">
            <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-5 space-y-1.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#463256]">
                Entreprise &amp; Commanditaire
              </span>
              <p className="font-semibold text-[#18221e]">{quote.companyName}</p>
              {quote.siret && (
                <p className="text-sm text-[#5b6963]">SIRET : {quote.siret}</p>
              )}
              <p className="text-[#33403b]">{quote.ordererName}</p>
              <p className="text-sm text-[#5b6963]">
                {quote.ordererEmail}{" "}
                {quote.ordererPhone ? `• ${quote.ordererPhone}` : ""}
              </p>
            </div>

            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-5 space-y-1.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#96763f]">
                Créneau &amp; Participants
              </span>
              <p className="font-semibold text-[#18221e]">{quote.slotLabel}</p>
              <p className="text-sm text-[#5b6963]">
                {quote.participants.length} participant
                {quote.participants.length > 1 ? "s" : ""} inscrit
                {quote.participants.length > 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {quote.participants.length > 0 && (
            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-2xl p-5 space-y-3">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#463256]">
                Liste des participants ({quote.participants.length})
              </span>
              <ul className="divide-y divide-[#efeae0] text-[15px]">
                {quote.participants.map((p, idx) => (
                  <li
                    key={idx}
                    className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <strong className="text-[#18221e]">
                      {idx + 1}. {p.firstName} {p.lastName}
                    </strong>
                    <span className="text-sm text-[#5b6963]">
                      {p.email} • {p.phone}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/mon-espace"
              className="flex-1 inline-flex items-center justify-center bg-[#463256] hover:bg-[#332340] text-white font-semibold text-[15px] px-6 py-4 rounded-full transition-colors"
            >
              Suivre mes demandes dans Mon espace &rarr;
            </Link>
            <Link
              to="/boutique"
              className="inline-flex items-center justify-center bg-[#faf8f3] hover:bg-[#efeae0] text-[#18221e] font-semibold text-[15px] px-6 py-4 rounded-full border border-[#dcd5c5] transition-colors"
            >
              Retour à la boutique
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
