export type EmailType =
  | "session_confirm"
  | "session_24h"
  | "retreat_confirm"
  | "retreat_7d"
  | "retreat_48h"
  | "b2b_dossier"
  | "workshop_confirm"
  | "workshop_24h"
  | "digital_confirm"
  | "digital_24h"
  | "quote_prep";

export function buildSubject(params: {
  type: EmailType;
  offerTitle: string;
  slotLabel?: string;
  companyName?: string;
  quoteRef?: string;
}): string {
  const { type, offerTitle, slotLabel, companyName, quoteRef } = params;

  switch (type) {
    case "session_confirm":
      return `Confirmation de réservation — ${offerTitle} • JoYu Science`;
    case "session_24h":
      return `Rappel (dans 24 h) — ${offerTitle}${slotLabel ? ` (${slotLabel})` : ""} • JoYu Science`;
    case "retreat_confirm":
      return `Inscription confirmée — Retraite ${offerTitle} • JoYu Science`;
    case "retreat_7d":
      return `Préparation & rappel J-7 — Retraite ${offerTitle} • JoYu Science`;
    case "retreat_48h":
      return `Rappel 48 h — Retraite ${offerTitle} • JoYu Science`;
    case "b2b_dossier":
      return `Dossier Entreprise — ${offerTitle}${companyName ? ` (${companyName})` : ""} • JoYu Science`;
    case "workshop_confirm":
      return `Inscription confirmée — ${offerTitle} • JoYu Science`;
    case "workshop_24h":
      return `Rappel (dans 24 h) — ${offerTitle} • JoYu Science`;
    case "digital_confirm":
      return `Accès immédiat — ${offerTitle} • JoYu Science`;
    case "digital_24h":
      return `Rappel (dans 24 h) — Rendez-vous programmé ${offerTitle} • JoYu Science`;
    case "quote_prep":
      return `Préparation de votre devis${quoteRef ? ` (${quoteRef})` : ""} • JoYu Science`;
  }
}