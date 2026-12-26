import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getCorsHeaders } from "../../../lib/cors";
import { buildSubject } from "../../../lib/emailSubject";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "JoYu Science <contact@joyuscience.com>"
  );
}

function getDefaultReplyTo(): string {
  return (process.env.RESEND_REPLY_TO || "joyuscience@gmail.com").trim();
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h1|h2|h3|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin");
  return NextResponse.json(
    {
      ok: true,
      hasResendKey: Boolean((process.env.RESEND_API_KEY || "").trim()),
      fromEmail: getFromEmail(),
    },
    { status: 200, headers: getCorsHeaders(origin) }
  );
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
    if (!resendApiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "RESEND_API_KEY manquante dans l’environnement du backend.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Corps JSON invalide ou manquant." },
        { status: 400, headers: corsHeaders }
      );
    }

    const to = typeof body.to === "string" ? body.to.trim() : "";
    if (!to || !EMAIL_REGEX.test(to)) {
      return NextResponse.json(
        { ok: false, error: "Adresse destinataire ('to') invalide ou manquante." },
        { status: 400, headers: corsHeaders }
      );
    }

    const subject = buildSubject({
      type: body.type,
      subject: body.subject,
      firstName: typeof body.firstName === "string" ? body.firstName : undefined,
      offerTitle: body.offerTitle,
      slotLabel: body.slotLabel,
      companyName: body.companyName,
      quoteRef: body.quoteRef || body.quoteNumber,
      bookingRef: body.bookingRef,
      isAdminAlert: Boolean(body.isAdminAlert),
    });

    const html =
      typeof body.html === "string" && body.html.trim()
        ? body.html
        : `<p>${String(body.text || body.offerTitle || "Notification JoYu Science")}</p>`;

    const text =
      typeof body.text === "string" && body.text.trim()
        ? body.text.trim()
        : htmlToPlainText(html);

    const replyTo =
      typeof body.replyTo === "string" && EMAIL_REGEX.test(body.replyTo.trim())
        ? body.replyTo.trim()
        : getDefaultReplyTo();

    const sendPayload: Record<string, unknown> = {
      from: getFromEmail(),
      to,
      subject,
      html,
      text,
      replyTo,
    };

    if (body.template) {
      sendPayload.template = body.template;
    }

    const resend = new Resend(resendApiKey);
    const { data, error } = await resend.emails.send(
      sendPayload as unknown as Parameters<typeof resend.emails.send>[0]
    );

    if (error) {
      console.error("[/api/send-email] Erreur Resend:", error);
      return NextResponse.json(
        {
          ok: false,
          error: error.message || "Erreur renvoyée par Resend.",
          resendError: error,
        },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { ok: true, id: data?.id || null, to, subject },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/send-email] Exception serveur:", err);
    const message =
      err instanceof Error ? err.message : "Erreur interne du serveur.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
