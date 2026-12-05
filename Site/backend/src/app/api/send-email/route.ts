import { NextResponse } from "next/server";
import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY || "";
const resend = new Resend(resendApiKey);

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || "JoYu Science <onboarding@resend.dev>";

function getCorsHeaders(origin: string | null) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || "*";
  const resolvedOrigin =
    allowedOrigin === "*" ? origin || "*" : allowedOrigin;

  return {
    "Access-Control-Allow-Origin": resolvedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function buildEmailSubject(params: {
  type?: string;
  subject?: string;
  offerTitle?: string;
  companyName?: string;
  quoteRef?: string;
  isAdminAlert?: boolean;
}): string {
  if (params.subject && params.subject.trim()) {
    return params.subject.trim();
  }

  const offer = params.offerTitle || "Prestation JoYu Science";
  const company = params.companyName ? ` (${params.companyName})` : "";
  const ref = params.quoteRef ? ` [${params.quoteRef}]` : "";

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
    case "workshop_confirm":
    case "collective_workshop":
      return `Inscription confirmée — ${offer} • JoYu Science`;
    case "digital_confirm":
    case "digital_product":
      return `Accès immédiat — ${offer} • JoYu Science`;
    case "session_24h":
      return `Rappel (dans 24 h) — ${offer} • JoYu Science`;
    case "retreat_7d":
      return `Préparation & rappel J-7 — Retraite ${offer} • JoYu Science`;
    case "retreat_48h":
      return `Rappel 48 h — Retraite ${offer} • JoYu Science`;
    case "workshop_24h":
      return `Rappel (dans 24 h) — ${offer} • JoYu Science`;
    case "digital_24h":
      return `Rappel (dans 24 h) — ${offer} • JoYu Science`;
    case "session_confirm":
    case "individual_session":
    default:
      return `Confirmation — ${offer} • JoYu Science`;
  }
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin");
  return NextResponse.json(
    {
      ok: true,
      hasResendKey: Boolean(resendApiKey),
      fromEmail: FROM_EMAIL,
    },
    { status: 200, headers: getCorsHeaders(origin) }
  );
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    if (!resendApiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "RESEND_API_KEY manquante dans l'environnement du backend.",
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
    if (!to) {
      return NextResponse.json(
        { ok: false, error: "Champ 'to' manquant." },
        { status: 400, headers: corsHeaders }
      );
    }

    const subject = buildEmailSubject({
      type: body.type,
      subject: body.subject,
      offerTitle: body.offerTitle,
      companyName: body.companyName,
      quoteRef: body.quoteRef || body.quoteNumber,
      isAdminAlert: Boolean(body.isAdminAlert),
    });

    const html =
      typeof body.html === "string" && body.html.trim()
        ? body.html
        : `<p>${String(body.text || body.offerTitle || "Notification JoYu Science")}</p>`;

    const sendPayload: Record<string, unknown> = {
      from: FROM_EMAIL,
      to,
      subject,
      html,
    };

    // Si vous utilisez un template Resend (ID ou objet) côté appelant, le transmettre proprement
    if (body.template) {
      sendPayload.template = body.template;
    }

    const { data, error } = await resend.emails.send(sendPayload as any);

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
  } catch (err: any) {
    console.error("[/api/send-email] Exception serveur:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Erreur interne du serveur.",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}