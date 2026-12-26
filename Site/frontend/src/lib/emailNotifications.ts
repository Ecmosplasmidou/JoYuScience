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
  quantity?: number;
  participantsCount?: number;
  durationFormat?: string;
  amountLabel?: string;
  accessUrl?: string;
  customMessage?: string;
  productId?: string;
  downloadFileName?: string | null;
  hasPersonalSpace?: boolean;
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
    hay.includes("e-book") ||
    hay.includes("ebook") ||
    hay.includes("en ligne")
  ) {
    return "digital_product";
  }
  return "individual_session";
}

function getFirstName(contact: EmailContact): string {
  if (contact.firstName?.trim()) return contact.firstName.trim();
  if (contact.fullName?.trim()) return contact.fullName.trim().split(/\s+/)[0];
  return "";
}

function getDisplayName(contact: EmailContact): string {
  if (contact.firstName?.trim() && contact.lastName?.trim()) {
    return `${contact.firstName.trim()} ${contact.lastName.trim()}`;
  }
  if (contact.firstName?.trim()) return contact.firstName.trim();
  if (contact.fullName?.trim()) return contact.fullName.trim();
  return "Madame, Monsieur";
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
          <p style="margin-top:22px;">Bien chaleureusement,<br/><strong>L’équipe JoYu Science</strong></p>
        </div>
        <div style="background:#faf8f3;border-top:1px solid #efeae0;padding:14px 26px;font-size:12px;color:#6b7872;">
          JoYu Science • E-mail de confirmation personnalisé — vous pouvez répondre directement à ce message.
        </div>
      </div>
    </div>
  `;
}

function buildSummaryBox(rows: Array<[string, string | undefined]>): string {
  const validRows = rows.filter(([, val]) => Boolean(val && val.trim()));
  if (validRows.length === 0) return "";
  return `
    <div style="background:#faf8f3;border:1px solid #e4ded0;border-radius:12px;padding:14px 18px;margin:16px 0;font-size:14px;">
      ${validRows
        .map(
          ([label, value]) =>
            `<div style="margin:4px 0;"><strong style="color:#18221e;">${label} :</strong> ${value}</div>`
        )
        .join("")}
    </div>
  `;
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
  const durationFormat = escapeHtml(input.durationFormat || "");
  const amountLabel = escapeHtml(input.amountLabel || "");
  const quantityLabel =
    input.quantity && input.quantity > 1 ? String(input.quantity) : "";
  const participantsLabel = input.participantsCount
    ? `${input.participantsCount} participant(s)`
    : "";
  const customMessage = escapeHtml(input.customMessage || "").replace(
    /\n/g,
    "<br/>"
  );
  const safeAccessUrl =
    getSafeEmailLink(input.accessUrl) ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/mon-espace`
      : null);
  const isMauritius = `${input.offerTitle} ${input.customMessage || ""}`
    .toLowerCase()
    .includes("maurice");

  switch (input.kind) {
    case "b2b_quote_prep":
    case "quote_prep":
      return wrapInBrandTemplate({
        accentColor: "#463256",
        kicker: "JoYu Science • Confirmation de demande de devis",
        title: `Demande de devis enregistrée${quoteRef ? ` (${quoteRef})` : ""}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>${companyName ? ` (${companyName})` : ""},</p>
          <p>Nous vous confirmons la bonne réception de votre demande de devis pour <strong>${offerTitle}</strong>.</p>
          <div style="font-weight:bold;color:#463256;background:#f8f6fb;border-left:4px solid #463256;padding:14px 16px;border-radius:10px;margin:16px 0;">
            Votre devis personnalisé vous sera envoyé par e-mail sous 48 h.
          </div>
          ${buildSummaryBox([
            ["Référence devis", quoteRef],
            ["Entreprise", companyName],
            ["Prestation", offerTitle],
            ["Format", durationFormat],
            ["Participants", participantsLabel],
            ["Dates envisagées", slotLabel],
          ])}
          ${
            customMessage
              ? `<p><strong>Vos objectifs &amp; contexte :</strong><br/>${customMessage}</p>`
              : ""
          }
        `,
      });

    case "b2b_event":
      return wrapInBrandTemplate({
        accentColor: "#463256",
        kicker: "JoYu Science • Dossier Entreprise",
        title: `Confirmation de dossier Entreprise — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>${companyName ? ` (${companyName})` : ""},</p>
          <p>Votre dossier Entreprise pour <strong>${offerTitle}</strong> est bien enregistré. En tant que responsable organisateur, vous recevez l’ensemble des éléments pour votre équipe.</p>
          <div style="font-weight:bold;color:#463256;background:#f8f6fb;border-left:4px solid #463256;padding:14px 16px;border-radius:10px;margin:16px 0;">
            Votre devis détaillé vous sera envoyé sous 48 h.
          </div>
          ${buildSummaryBox([
            ["Référence devis", quoteRef],
            ["Entreprise", companyName],
            ["Prestation", offerTitle],
            ["Dates / créneau", slotLabel],
            ["Estimation HT", amountLabel],
          ])}
        `,
      });

    case "premium_retreat":
    case "retreat_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation d’inscription Retraite",
        title: `Inscription confirmée — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Merci pour votre confiance ! Votre paiement et votre inscription à la retraite <strong>${offerTitle}</strong> sont confirmés.</p>
          ${buildSummaryBox([
            ["Référence", bookingRef],
            ["Retraite", offerTitle],
            ["Dates", slotLabel],
            ["Montant réglé", amountLabel],
          ])}
          <p style="background:#faf8f3;border-left:3px solid #96763f;padding:12px 16px;border-radius:8px;">
            <strong>Informations de déplacement${isMauritius ? " (Île Maurice)" : ""} :</strong><br/>
            ${
              customMessage ||
              (isMauritius
                ? "Les informations de voyage, d’arrivée, de transfert et de formalités à Maurice vous seront transmises suffisamment en avance."
                : "Les informations de voyage et d’accueil vous seront transmises suffisamment en avance.")
            }
          </p>
          <p>Vous recevrez un e-mail de préparation 7 jours avant votre départ, puis un rappel 48 h avant.</p>
          ${
            safeAccessUrl
              ? `<p><a href="${safeAccessUrl}" style="display:inline-block;background:#124837;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;">Consulter mon espace client</a></p>`
              : ""
          }
        `,
      });

    case "collective_workshop":
    case "workshop_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation Atelier & Conférence",
        title: `Inscription confirmée — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre achat et votre inscription à <strong>${offerTitle}</strong> sont confirmés. Un rappel vous sera automatiquement envoyé 24 h avant la séance.</p>
          ${buildSummaryBox([
            ["Référence", bookingRef],
            ["Atelier / Conférence", offerTitle],
            ["Créneau", slotLabel],
            ["Quantité", quantityLabel],
            ["Montant réglé", amountLabel],
          ])}
          ${
            safeAccessUrl
              ? `<p><a href="${safeAccessUrl}" style="display:inline-block;background:#124837;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;">Retrouver mon inscription</a></p>`
              : ""
          }
        `,
      });

    case "digital_product":
    case "digital_confirm":
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation d’achat iBook / Guide",
        title: `Merci pour votre commande — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Votre achat de <strong>${offerTitle}</strong> est confirmé ! Votre fichier est disponible immédiatement depuis votre espace personnel.</p>
          ${buildSummaryBox([
            ["Référence commande", bookingRef],
            ["Produit acheté", offerTitle],
            ["Quantité", quantityLabel],
            ["Montant réglé", amountLabel],
          ])}
          ${
            safeAccessUrl
              ? `<p><a href="${safeAccessUrl}" style="display:inline-block;background:#124837;color:#ffffff;padding:11px 20px;border-radius:999px;text-decoration:none;font-weight:bold;">Télécharger mon produit / Accéder à mon espace</a></p>`
              : ""
          }
        `,
      });

    case "individual_session":
    case "session_confirm":
    default:
      return wrapInBrandTemplate({
        accentColor: "#124837",
        kicker: "JoYu Science • Confirmation de paiement & séance",
        title: `Séance confirmée — ${offerTitle}`,
        bodyHtml: `
          <p>Bonjour <strong>${name}</strong>,</p>
          <p>Merci pour votre commande ! Votre paiement et votre rendez-vous pour <strong>${offerTitle}</strong> sont confirmés. Vous recevrez également un rappel 24 h avant votre séance.</p>
          ${buildSummaryBox([
            ["Référence", bookingRef],
            ["Prestation", offerTitle],
            ["Créneau réservé", slotLabel],
            ["Quantité", quantityLabel],
            ["Montant réglé", amountLabel],
          ])}
          ${
            safeAccessUrl
              ? `<p><a href="${safeAccessUrl}" style="display:inline-block;background:#124837;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;">Retrouver ma commande dans mon espace</a></p>`
              : ""
          }
        `,
      });
  }
}

function buildAdminAlertHtml(input: SendPersonalizedEmailsInput): string {
  return wrapInBrandTemplate({
    accentColor: "#18221e",
    kicker: "Notification Propriétaire • JoYu Science",
    title: "Nouvelle commande ou demande de devis reçue",
    bodyHtml: `
      ${buildSummaryBox([
        ["Type", escapeHtml(input.kind)],
        ["Prestation / Produit", escapeHtml(input.offerTitle)],
        ["Référence devis", input.quoteNumber ? escapeHtml(input.quoteNumber) : undefined],
        ["Référence commande", input.bookingRef ? escapeHtml(input.bookingRef) : undefined],
        ["Entreprise", input.companyName ? escapeHtml(input.companyName) : undefined],
        [
          "Client",
          `${escapeHtml(getDisplayName(input.recipient))} (${escapeHtml(input.recipient.email)})`,
        ],
        ["Dates / Créneau", input.slotLabel ? escapeHtml(input.slotLabel) : undefined],
        [
          "Participants",
          input.participantsCount ? `${input.participantsCount} participant(s)` : undefined,
        ],
        ["Quantité", input.quantity && input.quantity > 1 ? String(input.quantity) : undefined],
        ["Montant", input.amountLabel ? escapeHtml(input.amountLabel) : undefined],
      ])}
      ${
        input.customMessage
          ? `<p><strong>Détails / Message :</strong><br/>${escapeHtml(input.customMessage).replace(/\n/g, "<br/>")}</p>`
          : ""
      }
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
      firstName: getFirstName(target),
      type: input.kind,
      offerTitle: input.offerTitle,
      slotLabel: input.slotLabel,
      companyName: input.companyName,
      quoteRef: input.quoteNumber,
      bookingRef: input.bookingRef,
      orderId: input.bookingRef,
      productId: input.productId,
      downloadFileName: input.downloadFileName ?? undefined,
      hasPersonalSpace: input.hasPersonalSpace,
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
      bookingRef: input.bookingRef,
      html: buildAdminAlertHtml(input),
    });
  } catch (err) {
    console.warn("[emailNotifications] Copie admin non envoyée:", err);
  }
}
