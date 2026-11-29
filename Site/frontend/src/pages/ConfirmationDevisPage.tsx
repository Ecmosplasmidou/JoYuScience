import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  MailCheck,
  Building2,
  Users,
  Calendar,
  FileText,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";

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
      {/* BANNIÈRE DE CONFIRMATION */}
      <section className="bg-gradient-to-br from-[#fbf9fc] via-[#f3edf7] to-white border-b border-[#dfd9ca] py-14 md:py-16">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#452e57] mb-2.5">
            Confirmation Officielle • Devis Entreprise (B2B)
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#452e57]">
            Votre devis a bien été <span className="text-[#9e7d43]">envoyé par e-mail</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="w-full text-[#141f1b] text-base md:text-lg">
            Votre demande d’inscription entreprise a été enregistrée et le devis détaillé vient d’être adressé exclusivement au commanditaire.
          </p>
        </div>
      </section>

      <section className="max-w-[920px] mx-auto px-5 md:px-8 py-12 pb-24">
        <div className="bg-white border-2 border-[#452e57] rounded-[28px] p-7 sm:p-10 shadow-lg space-y-7">
          {/* En-tête référence devis */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#dfd9ca]">
            <div className="flex items-center gap-4">
              <span className="w-14 h-14 rounded-2xl bg-[#f3edf7] border border-[#452e57]/30 text-[#452e57] inline-flex items-center justify-center shrink-0">
                <MailCheck className="w-7 h-7" />
              </span>
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-0.5 rounded-full bg-[#452e57] text-white mb-1">
                  Réf. {quote.quoteNumber}
                </span>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#141f1b]">
                  {quote.offerTitle}
                </h2>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="block text-xs uppercase font-bold text-[#52605b]">
                Estimation totale
              </span>
              <strong className="font-heading text-2xl sm:text-3xl font-bold text-[#452e57]">
                {quote.totalHT > 0
                  ? `${quote.totalHT.toFixed(2).replace(".", ",")} € HT`
                  : "Sur devis"}
              </strong>
            </div>
          </div>

          {/* Alerte destinataire exclusif */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f4ec] border-l-4 border-l-[#b89961] text-xs sm:text-sm text-[#141f1b] leading-relaxed">
            Le devis détaillé ainsi que les prochains e-mails de suivi ont été envoyés{" "}
            <strong>uniquement à l’adresse du commanditaire ({quote.ordererName})</strong> :{" "}
            <strong className="text-[#452e57] underline">{quote.ordererEmail}</strong>.
          </div>

          {/* Détails Société, Créneau et Participants */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#fbf9fc] border border-[#dfd9ca] rounded-2xl p-5 space-y-2 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#452e57]">
                <Building2 className="w-4 h-4" />
                Entreprise &amp; Commanditaire
              </span>
              <p className="font-bold text-[#141f1b] pt-1">{quote.companyName}</p>
              <p className="text-[#52605b]">SIRET : {quote.siret}</p>
              <p className="text-[#141f1b]">
                Commanditaire : <strong>{quote.ordererName}</strong>
              </p>
              <p className="text-[#52605b]">
                {quote.ordererEmail} • {quote.ordererPhone}
              </p>
            </div>

            <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-5 space-y-2 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4a38]">
                <Calendar className="w-4 h-4 text-[#9e7d43]" />
                Créneau &amp; Modalités
              </span>
              <p className="font-bold text-[#141f1b] pt-1">{quote.slotLabel}</p>
              <p className="text-[#52605b]">
                Prestation intra-entreprise / B2B ({quote.participants.length} participant
                {quote.participants.length > 1 ? "s" : ""})
              </p>
              <p className="text-xs text-[#0f4a38] font-semibold inline-flex items-center gap-1.5 pt-1">
                <FileText className="w-3.5 h-3.5" />
                Devis enregistré dans votre espace entreprise
              </p>
            </div>
          </div>

          {/* Liste des participants inscrits */}
          <div className="bg-[#fbf9f4] border border-[#dfd9ca] rounded-2xl p-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#452e57]">
              <Users className="w-4 h-4" />
              Participants inscrits ({quote.participants.length})
            </span>
            <ul className="divide-y divide-[#dfd9ca] text-xs sm:text-sm">
              {quote.participants.map((p, idx) => (
                <li key={idx} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <strong className="text-[#141f1b]">
                    {idx + 1}. {p.firstName} {p.lastName}
                  </strong>
                  <span className="text-[#52605b]">
                    {p.email} • {p.phone}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Boutons d'action */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/mon-espace"
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#452e57] hover:bg-[#311f3f] text-white font-bold text-sm px-6 py-4 rounded-full border border-[#b89961] shadow-md transition-all"
            >
              <span>Suivre mes devis dans Mon espace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/boutique"
              className="inline-flex items-center justify-center gap-2 bg-[#fbf9f4] hover:bg-[#f7f4ec] text-[#0f4a38] font-bold text-sm px-6 py-4 rounded-full border border-[#dfd9ca] transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-[#9e7d43]" />
              <span>Retour à la boutique</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}