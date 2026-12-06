import { postApiJson } from "./api";

const ADMIN_COPY_EMAIL = "joyuscience@gmail.com";

export type NotificationKind =
  | "b2b_quote_prep"
  | "quote_prep"
  | "b2b_event"
  | "individual_session"
  | "premium_retreat"
  | "collective_workshop"
  | "digital_product"
  | "session_confirm"
  | "retreat_confirm"
  | "workshop_confirm"
  | "digital_confirm";

export interface EmailContact {
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
}

export interface SendPersonalizedEmailsInput {
  kind: NotificationKind;
  recipient: EmailContact;
  extraParticipants?: EmailContact[];
  companyName?: string;
  offerTitle: string;
  quoteNumber?: string;
  bookingRef?: string;
  slotLabel?: string;
  dateKey?: string;
  amountLabel?: string;
  accessUrl?: string;
  customMessage?: string;
}

export function detectNotificationKind(params: {
  isEntreprise?: boolean;
  categories?: string[];
  title?: string;
}): NotificationKind {
  if (params.isEntreprise) return "b2b_event";

  const cats = (params.categories || []).map((c) => c.toLowerCase());
  const hay = `${cats.join(" ")} ${(params.title || "").toLowerCase()}`;

  if (cats.includes("retraites") || hay.includes("retraite")) {
    return "premium_retreat";
  }
  if (
    cats.includes("ateliers") ||
    cats.includes("conferences") ||
    hay.includes("atelier") ||
    hay.includes("conférence") ||
    hay.includes("conference")
  ) {
    return "collective_workshop";
  }
  if (
    cats.includes("ibooks") ||
    cats.includes("formations-ligne") ||
    hay.includes("ibook") ||
    hay.includes("en ligne")
  ) {
    return "digital_product";
  }
  return "individual_session";
}

function getDisplayName(contact: EmailContact): string {
  if (contact.firstName?.trim()) return contact.firstName.trim();
  if (contact.fullName?.trim()) return contact.fullName.trim();
  return "Bonjour";
}

function wrapInBrandTemplate(params: {
  accentColor: string;
  kicker: string;
  title: string;
  bodyHtml: string;
}): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#fbf9f4;padding:24px 12px;color:#18221e;">
      <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e4ded0;border-radius:18px;overflow:hidden;box-shadow:0 4px 18px rgba(24,34,30,0.05);">
        <div style="background:${params.accentColor};color:#ffffff;padding:22px 26px;">
          <div style="font-size:11px;font-weight:bold;letter-spacing:0.16em;text-transform:uppercase;color:#e5cf9e;">
            ${params.kicker}
          </div>
          <h1 style="margin:6px 0 0;font-family:Georgia,serif;font-size:22px;font-weight:500;line-height:1.3;color:#ffffff;">
            ${params.title}
          </h1>
        </div>
        <div style="padding:24px 26px;font-size:15px;line-height:1.65;color:#33403b;">
          ${params.bodyHtml}
        </div>
        <div style="background:#faf8f3;border-top:1px solid #efeae0;padding:14px 26px;font-size:12px;color:#6b7872;">
          JoYu Science • Notification automatique
        </div>
      </div>
    </div>
  `;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSafeEmailLink(url?: string): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function buildClientHtml(
  input: SendPersonalizedEmailsInput,
  target: EmailContact
): string {
  const name = escapeHtml(getDisplayName(target));
  const quoteRef = escapeHtml(input.quoteNumber || "");
  const bookingRef = escapeHtml(input.bookingRef || "");
  const offerTitle = escapeHtml(input.offerTitle || "");
  const companyName = escapeHtml(input.companyName || "");
  const slotLabel = escapeHtml(input.slotLabel || "");
  const amountLabel = escapeHtml(input.amountLabel || "");
  const customMessage = escapeHtml(input.customMessage || "").replace(/\n/g, "<br/>");
  const safeAccessUrl =
    getSafeEmailLink(input.accessUrl) ||
    (typeof window !== "undefined" ? `${window.location.origin}/mon-espace` : null);
  const isMauritius = `${input.offerTitle} ${input.customMessage || ""}`
    .toLowerCase()
    .includes("maurice");

  switch (input.kind) {
    case "b2b_quote_prep":
    case "quote_prep":
      return wrapInBrandTemplate({
        accentColor: "#463256",
        kicker: "JoYu Science • Devis Entreprise",
        title: "Préparation de votre devis",
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>${companyName ? ` (${companyName})` : ""},</p>
          <p>Nous avons bien pris en compte votre demande pour <strong>${offerTitle}</strong>${quoteRef ? ` (Réf. <strong>${quoteRef}</strong>)` : ""}.</p>
          <p style="font-weight:bold;color:#463256;background:#f8f6fb;padding:12px 16px;border-radius:10px;">
            Vous recevrez votre devis sous peu.
          </p>
          ${slotLabel ? `<p><strong>Dates / format envisagés :</strong> ${slotLabel}</p>` : ""}
          ${customMessage ? `<p><strong>Contexte &amp; objectifs :</strong><br/>${customMessage}</p>` : ""}
        `,
      });

    case "b2b_event":
      return wrapInBrandTemplate({
        accentColor: "#463256",
        kicker: "JoYu Science • Dossier Entreprise",
        title: `Dossier Entreprise — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>${companyName ? ` (${companyName})` : ""},</p>
          <p>La confirmation, le devis et la facture vous sont adressés en tant que responsable organisateur. Il vous appartient de transmettre les informations aux participants.</p>
          ${quoteRef ? `<p><strong>Référence devis :</strong> ${quoteRef}</p>` : ""}
          ${slotLabel ? `<p><strong>Dates / créneau :</strong> ${slotLabel}</p>` : ""}
          ${amountLabel ? `<p><strong>Montant :</strong> ${amountLabel}</p>` : ""}
        `,
      });

    case "premium_retreat":
    case "retreat_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Retraite & Séminaire",
        title: `Inscription confirmée — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre inscription et votre paiement pour la retraite <strong>${offerTitle}</strong> sont confirmés.</p>
          ${bookingRef ? `<p><strong>Référence :</strong> ${bookingRef}</p>` : ""}
          ${slotLabel ? `<p><strong>Dates :</strong> ${slotLabel}</p>` : ""}
          ${amountLabel ? `<p><strong>Montant réglé :</strong> ${amountLabel}</p>` : ""}
          <p style="background:#faf8f3;border-left:3px solid #96763f;padding:12px 16px;">
            <strong>Informations de déplacement${isMauritius ? " (Île Maurice)" : ""} :</strong><br/>
            ${
              customMessage ||
              (isMauritius
                ? "Les informations de voyage, d’arrivée, de transfert et de formalités à Maurice vous seront transmises suffisamment en avance."
                : "Les informations de voyage et d’accueil vous seront transmises suffisamment en avance.")
            }
          </p>
          <p>Vous recevrez un e-mail de préparation 7 jours avant puis un rappel 48 h avant.</p>
        `,
      });

    case "collective_workshop":
    case "workshop_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Atelier & Conférence",
        title: `Inscription confirmée — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre inscription à <strong>${offerTitle}</strong> est confirmée. Un rappel vous sera envoyé 24 h avant votre rendez-vous.</p>
          ${bookingRef ? `<p><strong>Référence :</strong> ${bookingRef}</p>` : ""}
          ${slotLabel ? `<p><strong>Créneau :</strong> ${slotLabel}</p>` : ""}
          ${amountLabel ? `<p><strong>Montant réglé :</strong> ${amountLabel}</p>` : ""}
        `,
      });

    case "digital_product":
    case "digital_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation d’achat",
        title: `Confirmation & accès immédiat — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre commande pour <strong>${offerTitle}</strong> est confirmée avec accès immédiat au contenu.</p>
          ${bookingRef ? `<p><strong>Référence :</strong> ${bookingRef}</p>` : ""}
          ${amountLabel ? `<p><strong>Montant réglé :</strong> ${amountLabel}</p>` : ""}
          ${safeAccessUrl ? `<p><a href="${safeAccessUrl}" style="display:inline-block;background:#124837;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;">Accéder / Télécharger mon guide</a></p>` : ""}
        `,
      });

    case "individual_session":
    case "session_confirm":
    default:
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation de Séance",
        title: `Confirmation de paiement & séance — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre paiement et votre séance pour <strong>${offerTitle}</strong> sont confirmés. Vous recevrez également un rappel 24 h avant votre rendez-vous.</p>
          ${bookingRef ? `<p><strong>Référence :</strong> ${bookingRef}</p>` : ""}
          ${slotLabel ? `<p><strong>Créneau :</strong> ${slotLabel}</p>` : ""}
          ${amountLabel ? `<p><strong>Montant réglé :</strong> ${amountLabel}</p>` : ""}
          ${safeAccessUrl ? `<p><a href="${safeAccessUrl}" style="color:#124837;font-weight:bold;">Retrouver ma commande dans mon espace</a></p>` : ""}
        `,
      });
  }
}

function buildAdminAlertHtml(input: SendPersonalizedEmailsInput): string {
  return wrapInBrandTemplate({
    accentColor: "#18221e",
    kicker: "Avertissement Propriétaire • JoYu Science",
    title: "Nouvelle activité / paiement reçu sur le site",
    bodyHtml: `
      <p><strong>Type :</strong> ${input.kind}</p>
      <p><strong>Prestation :</strong> ${input.offerTitle}</p>
      ${input.quoteNumber ? `<p><strong>Référence devis :</strong> ${input.quoteNumber}</p>` : ""}
      ${input.bookingRef ? `<p><strong>Référence réservation :</strong> ${input.bookingRef}</p>` : ""}
      ${input.companyName ? `<p><strong>Entreprise :</strong> ${input.companyName}</p>` : ""}
      <p><strong>Client / Contact :</strong> ${input.recipient.fullName || input.recipient.firstName || "—"} (${input.recipient.email})</p>
      ${input.slotLabel ? `<p><strong>Dates / Créneau :</strong> ${input.slotLabel}</p>` : ""}
      ${input.amountLabel ? `<p><strong>Montant :</strong> ${input.amountLabel}</p>` : ""}
      ${input.customMessage ? `<p><strong>Détails :</strong><br/>${input.customMessage}</p>` : ""}
    `,
  });
}

async function postToBackend(payload: Record<string, unknown>): Promise<void> {
  await postApiJson("/api/send-email", payload);
}

export async function sendPersonalizedEmails(
  input: SendPersonalizedEmailsInput
): Promise<void> {
  const allTargets: EmailContact[] = [
    input.recipient,
    ...(input.kind === "b2b_event" ? [] : input.extraParticipants || []),
  ].filter((c) => Boolean(c.email && c.email.trim()));

  const uniqueMap = new Map<string, EmailContact>();
  for (const c of allTargets) {
    const k = c.email.trim().toLowerCase();
    if (!uniqueMap.has(k)) uniqueMap.set(k, c);
  }

  for (const target of uniqueMap.values()) {
    await postToBackend({
      to: target.email.trim(),
      type: input.kind,
      offerTitle: input.offerTitle,
      slotLabel: input.slotLabel,
      companyName: input.companyName,
      quoteRef: input.quoteNumber,
      html: buildClientHtml(input, target),
    });
  }

  try {
    await postToBackend({
      to: ADMIN_COPY_EMAIL,
      type: input.kind,
      isAdminAlert: true,
      offerTitle: input.offerTitle,
      slotLabel: input.slotLabel,
      companyName: input.companyName,
      quoteRef: input.quoteNumber,
      html: buildAdminAlertHtml(input),
    });
  } catch (err) {
    console.warn("[emailNotifications] Copie admin non envoyée:", err);
  }
}