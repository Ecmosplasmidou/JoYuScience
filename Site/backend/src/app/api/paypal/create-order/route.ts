import { NextResponse } from "next/server";
import { getCorsHeaders } from "../../../../lib/cors";
import { createPayPalOrder } from "../../../../lib/paypal";

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Corps JSON invalide ou manquant." },
        { status: 400, headers: corsHeaders }
      );
    }

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Montant de paiement invalide." },
        { status: 400, headers: corsHeaders }
      );
    }

    const currency =
      typeof body.currency === "string" && body.currency.trim()
        ? body.currency.trim().toUpperCase()
        : "EUR";
    const description =
      typeof body.description === "string" ? body.description.trim() : undefined;
    const reference =
      typeof body.reference === "string" ? body.reference.trim() : undefined;

    const result = await createPayPalOrder({
      amount,
      currency,
      description,
      reference,
    });

    return NextResponse.json(
      { ok: true, orderId: result.orderId, status: result.status },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/paypal/create-order] Erreur:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Erreur lors de la création de la commande PayPal.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
