import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getAdminDb } from "../../../../lib/firebaseAdmin";
import { buildSubject, type EmailType } from "../../../../lib/emailSubject";

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || "JoYu Science <contact@joyuscience.com>";

interface BookingPerson {
  email?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
}

function getEventTimestampMs(data: Record<string, unknown>): number | null {
  if (typeof data.dateISO === "string" && data.dateISO.trim()) {
    const parsed = Date.parse(data.dateISO);
    if (!Number.isNaN(parsed)) {
      if (typeof data.clientStartTime === "string" && /^\d{2}:\d{2}$/.test(data.clientStartTime)) {
        const [hh, mm] = data.clientStartTime.split(":").map(Number);
        const base = new Date(parsed);
        base.setHours(hh, mm, 0, 0);
        return base.getTime();
      }
      return parsed;
    }
  }

  if (typeof data.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.dateKey)) {
    const [y, m, d] = data.dateKey.split("-").map(Number);
    let hh = 9;
    let mm = 0;
    if (typeof data.clientStartTime === "string" && /^\d{2}:\d{2}$/.test(data.clientStartTime)) {
      [hh, mm] = data.clientStartTime.split(":").map(Number);
    }
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  }

  return null;
}

function classifyBooking(data: Record<string, unknown>):
  | "b2b_skip"
  | "retreat"
  | "workshop_conference"
  | "online_course_scheduled"
  | "individual_session" {
  const bookingType = String(data.bookingType || "").toLowerCase();
  const paymentMethod = String(data.paymentMethod || "").toLowerCase();
  const categories = Array.isArray(data.categories)
    ? data.categories.map((c: unknown) => String(c).toLowerCase())
    : [];
  const offerTitle = String(data.offerTitle || "").toLowerCase();
  const hay = `${bookingType} ${paymentMethod} ${categories.join(" ")} ${offerTitle}`;

  // 3. Entreprises : pas de rappels automatiques individuels
  if (
    bookingType === "entreprise" ||
    paymentMethod === "devis_b2b" ||
    categories.includes("entreprises") ||
    hay.includes("team building") ||
    hay.includes("séminaire") ||
    hay.includes("seminaire")
  ) {
    return "b2b_skip";
  }

  // 2. Retraites JoYu Premium
  if (categories.includes("retraites") || hay.includes("retraite")) {
    return "retreat";
  }

  // 4. Ateliers et conférences pour particuliers
  if (
    categories.includes("ateliers") ||
    categories.includes("conferences") ||
    hay.includes("atelier") ||
    hay.includes("conférence") ||
    hay.includes("conference")
  ) {
    return "workshop_conference";
  }

  // 5. Formations en ligne avec rendez-vous programmés
  if (
    categories.includes("formations-ligne") ||
    hay.includes("formation en ligne") ||
    hay.includes("en ligne")
  ) {
    const hasScheduled =
      Boolean(data.hasScheduledSession) ||
      Boolean(data.dateKey) ||
      Boolean(data.slotLabel);
    return hasScheduled ? "online_course_scheduled" : "b2b_skip";
  }

  // iBooks purs : pas de rappel horaire
  if (categories.includes("ibooks") || hay.includes("ibook")) {
    return "b2b_skip";
  }

  // 1. Séances individuelles, coaching, Breathwork et Joy Food® & Détox
  return "individual_session";
}

function collectRecipients(data: Record<string, unknown>): BookingPerson[] {
  const list: BookingPerson[] = [];
  if (typeof data.customerEmail === "string" && data.customerEmail.trim()) {
    list.push({
      email: data.customerEmail.trim(),
      firstName: typeof data.participantFirstName === "string" ? data.participantFirstName : "",
      lastName: typeof data.participantLastName === "string" ? data.participantLastName : "",
      fullName: typeof data.customerName === "string" ? data.customerName : "",
    });
  }
  if (Array.isArray(data.participants)) {
    for (const p of data.participants) {
      if (p && typeof p === "object" && typeof (p as Record<string, unknown>).email === "string") {
        const part = p as Record<string, unknown>;
        const email = String(part.email).trim();
        if (email) {
          const fn = typeof part.firstName === "string" ? part.firstName : "";
          const ln = typeof part.lastName === "string" ? part.lastName : "";
          const full = typeof part.fullName === "string" ? part.fullName : `${fn} ${ln}`.trim();
          list.push({
            email,
            firstName: fn,
            lastName: ln,
            fullName: full,
          });
        }
      }
    }
  }

  const seen = new Set<string>();
  return list.filter((person) => {
    const key = (person.email || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function formatFirstName(person: BookingPerson): string {
  if (person.firstName?.trim()) return person.firstName.trim();
  if (person.fullName?.trim()) return person.fullName.trim().split(/\s+/)[0];
  return "Bonjour";
}

function buildReminderHtml(params: {
  firstName: string;
  offerTitle: string;
  slotLabel: string;
  windowLabel: string;
  travelInfo?: string;
}): string {
  const travelSection = params.travelInfo
    ? `
      <div style="background:#faf8f3;border-left:3px solid #96763f;padding:12px 16px;margin:14px 0;border-radius:8px;">
        <strong>Informations de voyage &amp; déplacement :</strong><br/>
        ${params.travelInfo}
      </div>
    `
    : "";

  return `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e4ded0;border-radius:18px;overflow:hidden;color:#18221e;">
      <div style="background:#124837;color:#ffffff;padding:22px 26px;">
        <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#e5cf9e;margin-bottom:6px;">
          JoYu Science • ${params.windowLabel}
        </div>
        <h2 style="margin:0;font-family:Georgia,serif;font-size:21px;font-weight:500;">
          Rappel — ${params.offerTitle}
        </h2>
      </div>
      <div style="padding:24px 26px;font-size:15px;line-height:1.65;color:#33403b;">
        <p>Bonjour <strong>${params.firstName}</strong>,</p>
        <p>Nous vous adressons ce rappel concernant <strong>${params.offerTitle}</strong> (${params.windowLabel}).</p>
        <p><strong>Date / Créneau :</strong> ${params.slotLabel || "À confirmer"}</p>
        ${travelSection}
        <p>À très bientôt,</p>
        <p><strong>L’équipe JoYu Science</strong></p>
      </div>
    </div>
  `;
}

export async function GET(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = req.headers.get("authorization");
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
      }
    }

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "Configuration e-mail manquante: RESEND_API_KEY." },
        { status: 500 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const db = getAdminDb();
    const snap = await db
      .collection("bookings")
      .where("status", "in", ["pending", "confirmed", "accepted"])
      .get();

    const now = Date.now();
    const hourMs = 60 * 60 * 1000;

    // Fenêtres de déclenchement (exécutées toutes les heures)
    const isWithin24hWindow = (eventMs: number) => {
      const diff = eventMs - now;
      return diff > 23 * hourMs && diff <= 25 * hourMs;
    };

    const isWithin48hWindow = (eventMs: number) => {
      const diff = eventMs - now;
      return diff > 47 * hourMs && diff <= 49 * hourMs;
    };

    const isWithin7dWindow = (eventMs: number) => {
      const diff = eventMs - now;
      return diff > (7 * 24 - 1) * hourMs && diff <= (7 * 24 + 1) * hourMs;
    };

    let sentCount = 0;

    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const category = classifyBooking(data);
      if (category === "b2b_skip") continue;

      const eventMs = getEventTimestampMs(data);
      if (!eventMs) continue;

      const recipients = collectRecipients(data);
      if (recipients.length === 0) continue;

      const offerTitle = String(data.offerTitle || "Votre rendez-vous");
      const slotLabel = String(data.slotLabel || data.dateKey || "");

      const sendToAll = async (
        emailType: EmailType,
        windowLabel: string,
        travelInfo?: string
      ) => {
        const subject = buildSubject({
          type: emailType,
          offerTitle,
          slotLabel,
        });

        for (const person of recipients) {
          const html = buildReminderHtml({
            firstName: formatFirstName(person),
            offerTitle,
            slotLabel,
            windowLabel,
            travelInfo,
          });

          const { error } = await resend.emails.send({
            from: FROM_EMAIL,
            to: person.email!.trim(),
            subject,
            html,
          });
          if (error) {
            throw new Error(`Échec de l’envoi à ${person.email}: ${error.message}`);
          }
          sentCount++;
        }
      };

      if (category === "retreat") {
        const isMauritius = `${offerTitle} ${data.travelNotes || ""} ${data.objectivesMessage || ""}`
          .toLowerCase()
          .includes("maurice");
        const travelInfo =
          data.travelNotes ||
          (isMauritius
            ? "Informations de voyage à Maurice : pensez à vérifier vos modalités d’arrivée, transferts locaux, hébergement et formalités d’entrée suffisamment en avance."
            : "Informations de déplacement : veillez à anticiper vos modalités d’accès, de transport et de séjour suffisamment en avance.");

        if (!data.reminder7dSent && isWithin7dWindow(eventMs)) {
          await sendToAll("retreat_7d", "Préparation & rappel dans 7 jours", travelInfo);
          await docSnap.ref.update({ reminder7dSent: true });
        }

        if (!data.reminder48hSent && isWithin48hWindow(eventMs)) {
          await sendToAll("retreat_48h", "Rappel dans 48 heures", travelInfo);
          await docSnap.ref.update({ reminder48hSent: true });
        }
      } else if (
        category === "individual_session" ||
        category === "workshop_conference" ||
        category === "online_course_scheduled"
      ) {
        if (!data.reminder24hSent && isWithin24hWindow(eventMs)) {
          const emailType: EmailType =
            category === "workshop_conference"
              ? "workshop_24h"
              : category === "online_course_scheduled"
              ? "digital_24h"
              : "session_24h";

          await sendToAll(emailType, "Rappel dans 24 heures");
          await docSnap.ref.update({ reminder24hSent: true });
        }
      }
    }

    return NextResponse.json({ ok: true, sentCount });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erreur exécution cron rappels";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}