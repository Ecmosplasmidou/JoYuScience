import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getCorsHeaders } from "../../../lib/cors";

function getStripeClient(): Stripe | null {
  const secretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!secretKey) return null;
  return new Stripe(secretKey);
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
      configured: Boolean((process.env.STRIPE_SECRET_KEY || "").trim()),
    },
    { status: 200, headers: getCorsHeaders(origin) }
  );
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Configuration Stripe manquante côté serveur (STRIPE_SECRET_KEY).",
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

    const rawAmount = Number(body.amount);
    if (!Number.isFinite(rawAmount) || rawAmount < 0.5) {
      return NextResponse.json(
        {
          ok: false,
          error: "Montant invalide (minimum 0,50 € requis pour un paiement Stripe).",
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const amountInCents = Math.round(rawAmount * 100);
    const currency =
      typeof body.currency === "string" && body.currency.trim()
        ? body.currency.trim().toLowerCase()
        : "eur";

    const customerEmail =
      typeof body.customerEmail === "string" && body.customerEmail.includes("@")
        ? body.customerEmail.trim()
        : undefined;

    const description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 500)
        : "Commande JoYu Science";

    const metadata: Record<string, string> = {};
    if (body.metadata && typeof body.metadata === "object") {
      for (const [k, v] of Object.entries(body.metadata)) {
        if (v !== undefined && v !== null) {
          metadata[String(k).slice(0, 40)] = String(v).slice(0, 500);
        }
      }
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never",
      },
      receipt_email: customerEmail,
      description,
      metadata,
    });

    return NextResponse.json(
      {
        ok: true,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/create-payment-intent] Erreur Stripe:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Impossible d’initialiser le paiement Stripe.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
