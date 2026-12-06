export type EmailType =
  | "session_confirm"
  | "session_24h"
  | "retreat_confirm"
  | "retreat_7d"
  | "retreat_48h"
  | "b2b_dossier"
  | "b2b_event"
  | "b2b_quote_prep"
  | "workshop_confirm"
  | "workshop_24h"
  | "digital_confirm"
  | "digital_product"
  | "digital_24h"
  | "quote_prep"
  | "individual_session"
  | "premium_retreat"
  | "collective_workshop";

export function buildSubject(params: {
  type?: EmailType | string;
  subject?: string;
  firstName?: string;
  offerTitle?: string;
  slotLabel?: string;
  companyName?: string;
  quoteRef?: string;
  bookingRef?: string;
  isAdminAlert?: boolean;
}): string {
  if (params.subject && params.subject.trim()) {
    return params.subject.trim();
  }

  const offer = params.offerTitle?.trim() || "Prestation JoYu Science";
  const company = params.companyName ? ` (${params.companyName})` : "";
  const refCode = params.quoteRef || params.bookingRef;
  const ref = refCode ? ` [${refCode}]` : "";
  const slot = params.slotLabel ? ` (${params.slotLabel})` : "";
  const greetingPrefix = params.firstName?.trim()
    ? `${params.firstName.trim()}, `
    : "";

  if (params.isAdminAlert) {
    return `[ALERTE SITE] Nouvelle commande / demande — ${offer}${company}${ref}`;
  }

  switch (params.type) {
    case "b2b_quote_prep":
    case "quote_prep":
      return `${greetingPrefix}confirmation de votre demande de devis${ref} (envoi sous 48 h) — ${offer}${company} • JoYu Science`;
    case "b2b_dossier":
    case "b2b_event":
      return `${greetingPrefix}votre dossier Entreprise${ref} (devis sous 48 h) — ${offer}${company} • JoYu Science`;
    case "retreat_confirm":
    case "premium_retreat":
      return `${greetingPrefix}inscription confirmée${ref} — Retraite ${offer} • JoYu Science`;
    case "retreat_7d":
      return `Préparation & rappel J-7 — Retraite ${offer} • JoYu Science`;
    case "retreat_48h":
      return `Rappel 48 h — Retraite ${offer} • JoYu Science`;
    case "workshop_confirm":
    case "collective_workshop":
      return `${greetingPrefix}inscription confirmée${ref} — ${offer} • JoYu Science`;
    case "workshop_24h":
      return `Rappel (dans 24 h) — ${offer} • JoYu Science`;
    case "digital_confirm":
    case "digital_product":
      return `${greetingPrefix}confirmation d’achat & accès immédiat${ref} — ${offer} • JoYu Science`;
    case "digital_24h":
      return `Rappel (dans 24 h) — Rendez-vous programmé ${offer} • JoYu Science`;
    case "session_24h":
      return `Rappel (dans 24 h) — ${offer}${slot} • JoYu Science`;
    case "session_confirm":
    case "individual_session":
    default:
      return `${greetingPrefix}confirmation de réservation${ref} — ${offer} • JoYu Science`;
  }
}
