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
  | "digital_24h"
  | "quote_prep"
  | "individual_session"
  | "premium_retreat"
  | "collective_workshop"
  | "digital_product";

export function buildSubject(params: {
  type?: EmailType | string;
  subject?: string;
  offerTitle?: string;
  slotLabel?: string;
  companyName?: string;
  quoteRef?: string;
  isAdminAlert?: boolean;
}): string {
  if (params.subject && params.subject.trim()) {
    return params.subject.trim();
  }

  const offer = params.offerTitle?.trim() || "Prestation JoYu Science";
  const company = params.companyName ? ` (${params.companyName})` : "";
  const ref = params.quoteRef ? ` [${params.quoteRef}]` : "";
  const slot = params.slotLabel ? ` (${params.slotLabel})` : "";

  if (params.isAdminAlert) {
    return `[ALERTE SITE] Nouvelle demande — ${offer}${company}${ref}`;
  }

  switch (params.type) {
    case "b2b_quote_prep":
    case "quote_prep":
      return `Préparation de votre devis${ref} — ${offer}${company} • JoYu Science`;
    case "b2b_dossier":
    case "b2b_event":
      return `Dossier Entreprise — ${offer}${company} • JoYu Science`;
    case "retreat_confirm":
    case "premium_retreat":
      return `Inscription confirmée — Retraite ${offer} • JoYu Science`;
    case "retreat_7d":
      return `Préparation & rappel J-7 — Retraite ${offer} • JoYu Science`;
    case "retreat_48h":
      return `Rappel 48 h — Retraite ${offer} • JoYu Science`;
    case "workshop_confirm":
    case "collective_workshop":
      return `Inscription confirmée — ${offer} • JoYu Science`;
    case "workshop_24h":
      return `Rappel (dans 24 h) — ${offer} • JoYu Science`;
    case "digital_confirm":
    case "digital_product":
      return `Accès immédiat — ${offer} • JoYu Science`;
    case "digital_24h":
      return `Rappel (dans 24 h) — Rendez-vous programmé ${offer} • JoYu Science`;
    case "session_24h":
      return `Rappel (dans 24 h) — ${offer}${slot} • JoYu Science`;
    case "session_confirm":
    case "individual_session":
    default:
      return `Confirmation — ${offer} • JoYu Science`;
  }
}
